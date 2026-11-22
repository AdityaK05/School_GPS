import {
  Stop,
  Student,
  Trip,
  Bus,
  Notification,
} from '@school-transport-platform/shared-types';
import { isWithinGeofence, calculateHaversineDistanceMeters } from '@school-transport-platform/utils';
import { THRESHOLDS } from '@school-transport-platform/constants';
import {
  ITripRepository,
  IRouteRepository,
  IStudentRepository,
  IBusRepository,
} from '../../repositories/interfaces';
import { NotificationService } from '../../domain/notifications/notification.service';
import crypto from 'crypto';

export interface GeofenceEvaluationParams {
  busId: string;
  tripId?: string;
  schoolId: string;
  latitude: number;
  longitude: number;
  speed?: number;
  recordedAt: string;
}

export interface StopArrivalAlertResult {
  stopId: string;
  stopName: string;
  distanceMeters: number;
  studentsNotified: Array<{
    studentId: string;
    studentName: string;
    guardianCount: number;
  }>;
  debounced: boolean;
}

export class GeofenceArrivalService {
  // In-Memory Debounce Cache: key = `${tripId}:${stopId}`, value = timestamp of last notification
  // Prevents spamming parents with repeated push alerts when bus dwells at a stop for several minutes
  private static debounceCache = new Map<string, number>();

  // Default debounce window: 5 minutes (300,000 ms)
  private readonly debounceWindowMs: number;

  constructor(
    private tripRepo: ITripRepository,
    private routeRepo: IRouteRepository,
    private studentRepo: IStudentRepository,
    private busRepo: IBusRepository,
    private notificationService: NotificationService,
    debounceWindowMs = 5 * 60 * 1000
  ) {
    this.debounceWindowMs = debounceWindowMs;
  }

  /**
   * Primary Evaluation Pipeline:
   * 1. Resolves active trip & corridor stops
   * 2. Checks geofence perimeter (50m - 100m) for each stop
   * 3. For any reached stop, debounces repeat triggers
   * 4. Identifies all students assigned to that stop
   * 5. Dispatches instant push notifications to parents ("Child has reached stop")
   */
  public async evaluateLocation(
    params: GeofenceEvaluationParams
  ): Promise<StopArrivalAlertResult | null> {
    const { busId, schoolId, latitude, longitude, recordedAt } = params;

    // 1. Resolve active trip for the vehicle
    let tripId = params.tripId;
    let activeTrip: Trip | null = null;

    if (tripId) {
      activeTrip = await this.tripRepo.findById(tripId);
    } else {
      activeTrip = await this.tripRepo.findActiveTripByBus(busId);
      if (activeTrip) tripId = activeTrip.id;
    }

    if (!activeTrip || !tripId) {
      return null; // Bus is not currently on an active route trip
    }

    const bus = await this.busRepo.findById(busId);
    const busLabel = bus ? (bus.fleetNumber || bus.registrationNumber) : 'School Bus';

    // 2. Fetch all sequential geofenced stops for this route corridor
    const stops = await this.routeRepo.findStopsByRoute(activeTrip.routeId);
    if (!stops || stops.length === 0) return null;

    // 3. Evaluate each stop geofence
    for (const stop of stops) {
      const radius = stop.geofenceRadiusMeters || THRESHOLDS.DEFAULT_STOP_GEOFENCE_RADIUS_METERS || 75;
      const distanceMeters = calculateHaversineDistanceMeters(latitude, longitude, stop.latitude, stop.longitude);
      const isInside = distanceMeters <= radius;

      if (isInside) {
        // Bus has arrived at this stop!
        const debounceKey = `${tripId}:${stop.id}`;
        const lastNotifiedAt = GeofenceArrivalService.debounceCache.get(debounceKey);
        const now = Date.now();

        if (lastNotifiedAt && now - lastNotifiedAt < this.debounceWindowMs) {
          // Already notified recently during this stop dwell — skip duplicate spam
          return {
            stopId: stop.id,
            stopName: stop.name,
            distanceMeters: Math.round(distanceMeters),
            studentsNotified: [],
            debounced: true,
          };
        }

        // Mark as notified in debounce cache
        GeofenceArrivalService.debounceCache.set(debounceKey, now);

        // 4. Find all students whose assigned stop is this stop
        const tripStudents = await this.tripRepo.findTripStudents(tripId);
        const assignedStudents = tripStudents.filter(
          (ts) => ts.expectedExitStopId === stop.id || ts.expectedBoardingStopId === stop.id
        );

        const studentsNotified: StopArrivalAlertResult['studentsNotified'] = [];

        for (const ts of assignedStudents) {
          const student = await this.studentRepo.findById(ts.studentId);
          if (!student) continue;

          const studentFullName = `${student.firstName} ${student.lastName}`;

          // Formulate personalized push notification
          const title = `Bus Arrived at ${stop.name}`;
          const body = `Bus ${busLabel} has arrived at ${stop.name}. ${student.firstName} has reached the designated stop.`;

          // Dispatch push notification to all authorized guardians of this student
          const delivered = await this.notificationService.notifyGuardians(
            student.id,
            schoolId,
            'BUS_APPROACHING' as any, // Standard shared type compatible
            title,
            body
          );

          studentsNotified.push({
            studentId: student.id,
            studentName: studentFullName,
            guardianCount: delivered.length,
          });
        }

        return {
          stopId: stop.id,
          stopName: stop.name,
          distanceMeters: Math.round(distanceMeters),
          studentsNotified,
          debounced: false,
        };
      }
    }

    return null; // Bus is in transit between stops
  }

  /**
   * Reset debounce cache (useful for automated testing or when trip restarts)
   */
  public static clearDebounceCache(): void {
    GeofenceArrivalService.debounceCache.clear();
  }
}
