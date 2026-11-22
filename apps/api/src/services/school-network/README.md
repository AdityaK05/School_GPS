# School Network Service (Team Ownership: Core School Network & GIS)

## 1. Service Mission & Scope
The School Network Service manages the topological infrastructure of school transportation: school campuses, bus routes, sequential stops, student home addresses, and dynamic route assignments.

## 2. 10,000 Student Scalability Target
- **Spatial Indexing:** Stops and student locations use PostGIS `geometry(Point, 4326)` with spatial GiST indexes for sub-millisecond geofence lookups.
- **Denormalized Tenant Isolation:** All entities carry immutable `school_id` foreign keys indexed with composite `(school_id, status)` indexes, guaranteeing strict multi-tenant boundary isolation.
- **Route Corridor Geometry:** Supports line string route definitions with sequence-ordered stop buffers (50m to 150m geofence radii).

## 3. Interfaces & Contracts
- **Inbound Endpoints:**
  - `GET /api/v1/schools/:id/routes`: List active routes for a school.
  - `POST /api/v1/routes`: Create route corridors.
  - `POST /api/v1/stops`: Register geofenced stops with spatial coordinates.
  - `POST /api/v1/students`: Enroll student with address and assigned stop.
  - `POST /api/v1/assignments`: Assign student to route and pickup/drop stop.

## 4. Developer Onboarding (Job Posting Reference)
- **Role:** Backend GIS & Network Engineer
- **Tech Stack:** TypeScript, PostGIS, GeoJSON, Supabase PostgreSQL, Vitest.
- **Key Deliverable:** High-performance spatial querying and automated route-to-stop optimization.
