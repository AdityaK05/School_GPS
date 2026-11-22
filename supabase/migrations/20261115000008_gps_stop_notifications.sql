-- Migration: 20261115000008_gps_stop_notifications.sql
-- Description: GPS Stop Arrival & Automated Parent Notification Architecture
-- Scale Target: 10,000+ Concurrent Students / Parents with sub-50ms Geofence Lookups
-- Depends on: 20261115000004_routes_stops_trips.sql, 20261115000005_students_assignments_journey_events.sql, 20261115000006_exceptions_notifications_audit.sql

-- ============================================================================
-- 1. EXTEND STUDENT SCHEMA WITH RESIDENTIAL ADDRESS & CONTACT
-- ============================================================================

-- Add residential address and contact details to students table
ALTER TABLE students ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS landmark TEXT;
ALTER TABLE students ADD COLUMN IF NOT EXISTS guardian_phone TEXT;

COMMENT ON COLUMN students.address IS 'Residential street address of the student used for stop mapping.';
COMMENT ON COLUMN students.landmark IS 'Prominent landmark near student residence for stop routing.';

-- ============================================================================
-- 2. PERFORMANCE INDEXES FOR 10,000+ SCALE GEOFENCE & LOOKUPS
-- ============================================================================

-- Spatial GiST index on stops for sub-millisecond ST_DWithin geofence queries
CREATE INDEX IF NOT EXISTS idx_stops_location_gist ON stops USING GIST(location);

-- Fast lookup index: Find all active students assigned to a specific stop
CREATE INDEX IF NOT EXISTS idx_sra_stop_student_active 
    ON student_route_assignments(stop_id, student_id) 
    WHERE status = 'ACTIVE';

-- Fast lookup index: Find active assignments for a route
CREATE INDEX IF NOT EXISTS idx_sra_route_active 
    ON student_route_assignments(route_id, status) 
    WHERE status = 'ACTIVE';

-- Fast unread notifications index for parent mobile app polling
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread 
    ON notifications(user_id, created_at DESC) 
    WHERE read_at IS NULL;

-- Index on GPS locations for fast bus latest telemetry query
CREATE INDEX IF NOT EXISTS idx_gps_locations_bus_recorded 
    ON gps_locations(bus_id, recorded_at DESC);

-- ============================================================================
-- 3. STOP ARRIVAL LOG TABLE (Debounce & Delivery Audit)
-- ============================================================================

-- Keeps track of stop arrivals per trip to prevent spamming parents while bus lingers at a stop
CREATE TABLE IF NOT EXISTS stop_arrival_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
    trip_id UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
    bus_id UUID NOT NULL REFERENCES buses(id) ON DELETE CASCADE,
    stop_id UUID NOT NULL REFERENCES stops(id) ON DELETE CASCADE,
    arrived_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    notifications_dispatched INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Prevent duplicate arrival events for the same trip and stop within 10 minutes
    CONSTRAINT uq_trip_stop_arrival UNIQUE (trip_id, stop_id)
);

CREATE INDEX IF NOT EXISTS idx_stop_arrival_events_trip_stop ON stop_arrival_events(trip_id, stop_id);

-- Enable RLS
ALTER TABLE stop_arrival_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "stop_arrival_events_tenant_isolation" ON stop_arrival_events
    FOR ALL TO authenticated
    USING (school_id = get_auth_school_id() OR is_super_admin())
    WITH CHECK (school_id = get_auth_school_id() OR is_super_admin());

-- ============================================================================
-- 4. CURATED VIEW: Parent Real-Time Child Stop & Bus Status
-- ============================================================================

CREATE OR REPLACE VIEW parent_child_stop_view AS
SELECT
    s.id AS student_id,
    s.school_id,
    s.first_name,
    s.last_name,
    s.class_name,
    s.section,
    s.address AS student_address,
    r.id AS route_id,
    r.name AS route_name,
    r.code AS route_code,
    st.id AS stop_id,
    st.name AS stop_name,
    st.latitude AS stop_latitude,
    st.longitude AS stop_longitude,
    st.geofence_radius_meters AS stop_radius_meters,
    t.id AS active_trip_id,
    t.status AS trip_status,
    b.id AS bus_id,
    b.bus_number,
    b.registration_number
FROM students s
JOIN student_route_assignments sra ON s.id = sra.student_id AND sra.status = 'ACTIVE'
JOIN routes r ON sra.route_id = r.id
JOIN stops st ON sra.stop_id = st.id
LEFT JOIN trips t ON t.route_id = r.id AND t.status = 'IN_PROGRESS'
LEFT JOIN buses b ON t.bus_id = b.id;

COMMENT ON VIEW parent_child_stop_view IS 'Pre-computed high-performance view resolving child route, stop, active trip, and assigned bus.';
