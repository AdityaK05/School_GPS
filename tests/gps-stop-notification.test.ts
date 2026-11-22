import { describe, it, expect, beforeEach } from 'vitest';
import { GeofenceArrivalService } from '../apps/api/src/services/geofence-arrival/geofence-arrival.service';
import { MemoryContainer } from '../apps/api/src/repositories/memory.repository';
import { NotificationService } from '../apps/api/src/domain/notifications/notification.service';
import { MockNotificationProvider } from '../apps/api/src/domain/notifications/provider.interface';
import { GPSService } from '../apps/api/src/domain/gps/gps.service';
import { JourneyService } from '../apps/api/src/domain/journey/journey.service';

describe('GPS Geofence Stop Arrival & Parent Notification Service', () => {
  let container: MemoryContainer;
  let notificationProvider: MockNotificationProvider;
  let notificationService: NotificationService;
  let geofenceArrivalService: GeofenceArrivalService;
  let journeyService: JourneyService;
  let gpsService: GPSService;

  const schoolId = '11111111-1111-1111-1111-111111111111';
  const busId = '66666666-6666-6666-6666-666666666612';
  const tripId = '88888888-8888-8888-8888-888888888801';
  const routeId = '77777777-7777-7777-7777-777777777701';
  const stop1Id = 's1111111-1111-1111-1111-111111111101';
  const stop2Id = 's1111111-1111-1111-1111-111111111102';
  const student1Id = 'c1111111-1111-1111-1111-111111111101';
  const guardianUserId = '55555555-5555-5555-5555-555555555555';

  beforeEach(async () => {
    GeofenceArrivalService.clearDebounceCache();
    container = new MemoryContainer();
    notificationProvider = new MockNotificationProvider();
    notificationService = new NotificationService(
      container.notificationRepo,
      container.studentRepo,
      notificationProvider
    );

    journeyService = new JourneyService(
      container.journeyRepo,
      container.tripRepo,
      container.studentRepo,
      container.routeRepo,
      container.exceptionRepo,
      notificationService
    );

    gpsService = new GPSService(
      container.gpsRepo,
      container.deviceRepo,
      container.busRepo,
      container.tripRepo,
      container.routeRepo,
      container.exceptionRepo,
      journeyService
    );

    geofenceArrivalService = new GeofenceArrivalService(
      container.tripRepo,
      container.routeRepo,
      container.studentRepo,
      container.busRepo,
      notificationService,
      300000 // 5-minute debounce
    );
    gpsService.setGeofenceArrivalService(geofenceArrivalService);

    // Seed Route & Stops
    await container.routeRepo.createRoute({
      id: routeId,
      schoolId,
      name: 'North Corridor Express',
      code: 'RT-NCR-01',
      direction: 'MORNING',
      status: 'ACTIVE',
    });

    await container.routeRepo.createStop({
      id: stop1Id,
      schoolId,
      routeId,
      name: 'Sector 62 Metro Gate #2',
      latitude: 28.6280,
      longitude: 77.3649,
      sequence: 1,
      geofenceRadiusMeters: 75,
      expectedArrivalTime: '07:15:00',
    });

    await container.routeRepo.createStop({
      id: stop2Id,
      schoolId,
      routeId,
      name: 'Shipra Sun City Gate #4',
      latitude: 28.6360,
      longitude: 77.3715,
      sequence: 2,
      geofenceRadiusMeters: 75,
      expectedArrivalTime: '07:25:00',
    });

    // Seed Bus & GPS Device
    await container.busRepo.create({
      id: busId,
      schoolId,
      busNumber: 'Bus 12',
      registrationNumber: 'UP-16-BT-9912',
      capacity: 40,
      status: 'ACTIVE',
    });

    await container.deviceRepo.createGps({
      id: 'd1111111-1111-1111-1111-111111111112',
      schoolId,
      busId,
      provider: 'TELTONIKA',
      externalDeviceId: 'GPS-BUS-12-TELT',
      status: 'ONLINE',
      lastSeenAt: new Date().toISOString(),
    });

    // Seed Student & Guardian
    await container.studentRepo.create({
      id: student1Id,
      schoolId,
      admissionNumber: 'ADM-2024-001',
      firstName: 'Aarav',
      lastName: 'Sharma',
      className: 'Grade 5',
      section: 'A',
      rfidCardId: 'CARD-AARAV-01',
      status: 'ACTIVE',
    });

    container.db.guardians.set('g1111111-1111-1111-1111-111111111101', {
      id: 'g1111111-1111-1111-1111-111111111101',
      userId: guardianUserId,
      studentId: student1Id,
      relationship: 'FATHER',
      notificationEnabled: true,
    });

    // Seed Active Trip & Manifest
    await container.tripRepo.create({
      id: tripId,
      schoolId,
      routeId,
      busId,
      driverId: '33333333-3333-3333-3333-333333333333',
      attendantId: '44444444-4444-4444-4444-444444444444',
      tripDate: new Date().toISOString().split('T')[0],
      direction: 'MORNING',
      status: 'IN_PROGRESS',
      startedAt: new Date().toISOString(),
    });

    await container.tripRepo.createTripStudent({
      id: 'ts111111-1111-1111-1111-111111111101',
      schoolId,
      tripId,
      studentId: student1Id,
      expectedBoardingStopId: stop1Id,
      expectedExitStopId: stop2Id,
      boardingStatus: 'PENDING',
      exitStatus: 'PENDING',
    });
  });

  it('1. Accurately detects bus arrival within stop geofence perimeter and dispatches notification', async () => {
    // Bus coordinates right at Sector 62 stop (distance = ~0m)
    const result = await geofenceArrivalService.evaluateLocation({
      busId,
      tripId,
      schoolId,
      latitude: 28.6280,
      longitude: 77.3649,
      speed: 15,
      recordedAt: new Date().toISOString(),
    });

    expect(result).not.toBeNull();
    expect(result!.stopId).toBe(stop1Id);
    expect(result!.stopName).toBe('Sector 62 Metro Gate #2');
    expect(result!.distanceMeters).toBeLessThanOrEqual(10);
    expect(result!.debounced).toBe(false);
    expect(result!.studentsNotified.length).toBe(1);
    expect(result!.studentsNotified[0].studentName).toBe('Aarav Sharma');

    // Confirm notification was sent via NotificationService
    const notifications = await container.notificationRepo.findByUser(guardianUserId);
    expect(notifications.length).toBeGreaterThan(0);
    expect(notifications[0].title).toContain('Bus Arrived');
  });

  it('2. Enforces debounce window to prevent repeated notifications while vehicle dwells at stop', async () => {
    // First fix at stop
    const firstArrival = await geofenceArrivalService.evaluateLocation({
      busId,
      tripId,
      schoolId,
      latitude: 28.6280,
      longitude: 77.3649,
      speed: 0,
      recordedAt: new Date().toISOString(),
    });
    expect(firstArrival!.debounced).toBe(false);
    expect(firstArrival!.studentsNotified.length).toBe(1);

    // Second fix 30 seconds later while idling at the same stop
    const repeatArrival = await geofenceArrivalService.evaluateLocation({
      busId,
      tripId,
      schoolId,
      latitude: 28.6280,
      longitude: 77.3649,
      speed: 0,
      recordedAt: new Date().toISOString(),
    });

    expect(repeatArrival).not.toBeNull();
    expect(repeatArrival!.debounced).toBe(true);
    expect(repeatArrival!.studentsNotified.length).toBe(0);

    // Ensure notification count remains exactly 1 (no spam)
    const notifications = await container.notificationRepo.findByUser(guardianUserId);
    expect(notifications.length).toBe(1);
  });

  it('3. Returns null when vehicle is in transit between stops outside any geofence', async () => {
    // Bus is midway between Stop 1 and Stop 2 (e.g. 500m away)
    const transitFix = await geofenceArrivalService.evaluateLocation({
      busId,
      tripId,
      schoolId,
      latitude: 28.6310,
      longitude: 77.3670,
      speed: 42,
      recordedAt: new Date().toISOString(),
    });

    expect(transitFix).toBeNull();
  });

  it('4. Automatically triggers geofence evaluation during live GPS ingestion in GPSService', async () => {
    const ingestRes = await gpsService.ingestLocation({
      deviceId: 'GPS-BUS-12-TELT',
      latitude: 28.6280,
      longitude: 77.3649,
      speed: 12,
      heading: 90,
      accuracy: 3.5,
      recordedAt: new Date().toISOString(),
    });

    expect(ingestRes.stopReached).toBe(stop1Id);

    // Verify notification was delivered to Aarav's guardian
    const notifications = await container.notificationRepo.findByUser(guardianUserId);
    expect(notifications.length).toBe(1);
    expect(notifications[0].title).toBe('Bus Arrived at Sector 62 Metro Gate #2');
  });
});
