# Fleet Telematics Service (Team Ownership: Fleet & Hardware Engineering)

## 1. Service Mission & Scope
The Fleet Telematics Service is responsible for real-time ingestion, validation, and health monitoring of all hardware tracking devices (Teltonika GPS units, OBD-II trackers, in-bus RFID gateways, and mobile tracker fallbacks) across the entire school bus network.

## 2. 10,000 Concurrent User / Device Scalability Target
- **Ingestion Throughput:** Designed for 10,000 connected vehicle devices pinging at 10-second intervals = **1,000 GPS fixes/sec sustained**, with burst tolerance up to 3,500 req/sec.
- **Latency SLO:** p95 < 25ms, p99 < 50ms ingestion-to-persistence latency.
- **Dual Timestamp Ingestion:** Every telemetry fix stores both `recorded_at` (hardware GPS fix time) and `received_at` (server arrival time) to detect delayed transmission and store-and-forward playback accurately.
- **Telematics Freshness Gate:** Automatically marks devices `OFFLINE` and creates a `GPS_UNAVAILABLE` exception whenever telemetry age exceeds 60 seconds. Recovers automatically when a fresh fix arrives.

## 3. Interfaces & Contracts
- **Inbound Endpoints:**
  - `POST /api/v1/gps/events`: Ingest raw or normalized vehicle GPS fixes.
  - `POST /api/v1/devices/gps/pair`: Pair physical IMEI to school bus.
  - `GET /api/v1/devices/gps/:id/health`: Telematics health and heartbeat status.
- **Outbound Events:**
  - `BUS_LOCATION_UPDATE`: Published when bus changes position.
  - `GPS_RECOVERED`: Emitted when previously offline unit resumes transmission.
  - `GPS_UNAVAILABLE`: Triggered when unit exceeds 60s silence threshold.

## 4. Developer Onboarding (Job Posting Reference)
- **Role:** Fleet Telematics Software Engineer
- **Tech Stack:** Node.js / TypeScript, PostGIS, MQTT / TCP Socket Protocols, Supabase / PostgreSQL.
- **Key Deliverable:** Maintain zero-packet-drop telemetry ingestion pipeline and sub-50ms processing time.
