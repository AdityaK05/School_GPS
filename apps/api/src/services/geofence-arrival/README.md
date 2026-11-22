# Geofence Arrival Service (Team Ownership: Realtime Event Processing)

## 1. Service Mission & Scope
The Geofence Arrival Service powers the primary consumer-grade experience of School_GPS:
Detecting when a school bus crosses a stop's geofence perimeter and instantly notifying guardians that their child has reached their stop—**without requiring physical RFID cards**.

## 2. Scalability & Spam Prevention Architecture
- **In-Memory Debounce Engine:** Implements a high-throughput time-window debounce cache (`${tripId}:${stopId}`) with a 5-minute sliding window. Even if a vehicle dwells at a bus stop for 5 minutes sending 20 consecutive GPS fixes, **exactly one notification is dispatched**.
- **Student Resolution:** Matches the arrived stop against all assigned students in the trip manifest and personalizes push notifications per child.
- **Zero-Hardware Mode:** Enables schools to launch student tracking on Day 1 using simple smartphone GPS or vehicle GPS units before deploying physical RFID badges.

## 3. Interfaces & Contracts
- **Inbound Endpoints:**
  - `POST /api/v1/gps/stop-arrival`: Evaluate bus location fix against route stops and trigger parent push alerts.
- **Core Pipeline:**
  1. Resolves active route corridor and sequential geofenced stops.
  2. Calculates Haversine distance against each stop (default radius: 75m).
  3. Checks debounce cache to prevent duplicate alerts.
  4. Dispatches personalized FCM push alerts to authorized guardians.

## 4. Developer Onboarding (Job Posting Reference)
- **Role:** Realtime Systems Engineer
- **Tech Stack:** TypeScript, Node.js, Spatial Geometry, FCM Push Notifications.
- **Key Deliverable:** Sub-100ms end-to-end notification delivery from GPS fix to parent smartphone.
