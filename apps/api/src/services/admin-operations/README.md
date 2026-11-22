# Admin Operations Service (Team Ownership: Fleet Control & Compliance)

## 1. Service Mission & Scope
The Admin Operations Service powers the command center for school principals, transport directors, and dispatchers. It provides live fleet visibility, safety exception lifecycle management, and regulatory audit compliance.

## 2. Safety State Machine & Exception Triage
- **Deterministic Journey Pipeline:** Enforces immutable state transitions:
  `EXPECTED` &rarr; `BOARDED` &rarr; `ONBOARD` &rarr; `ARRIVING` &rarr; `EXIT_RECORDED` &rarr; `COMPLETED`
- **Automated Safety Exceptions:**
  - `WRONG_BUS`: Triggers if a student scans a badge on an unassigned vehicle.
  - `MISSING_EXIT`: Evaluates a 5-minute grace period after a bus reaches the student's designated stop.
  - `ROUTE_DEVIATION`: Alerts when vehicle wanders beyond the 500m route buffer.
  - `GPS_UNAVAILABLE`: Flags telemetry drops exceeding 60 seconds.
- **Immutable Append-Only Audit Ledger:** Tracks every manual override, driver change, and exception resolution with cryptographic user attribution.

## 3. Interfaces & Contracts
- **Inbound Endpoints:**
  - `GET /api/v1/dashboard/overview`: High-level operations overview KPIs.
  - `GET /api/v1/exceptions`: List open/resolved safety exceptions.
  - `POST /api/v1/exceptions/:id/resolve`: Resolve exception with mandatory reason.
  - `POST /api/v1/manual-override`: Supervised attendant attendance override.
  - `GET /api/v1/audit-logs`: Immutable audit trail.

## 4. Developer Onboarding (Job Posting Reference)
- **Role:** Enterprise Operations & Compliance Backend Engineer
- **Tech Stack:** TypeScript, Node.js, Finite State Machines, PostgreSQL Audit Log.
- **Key Deliverable:** Zero safety blindspots and 100% auditable passenger accountability.
