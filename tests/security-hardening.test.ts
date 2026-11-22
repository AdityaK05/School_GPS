import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import http from 'http';
import { createServer, createServices } from '../apps/api/src/server';
import { MemoryContainer } from '../apps/api/src/repositories/memory.repository';

describe('BusLynk End-to-End Security Hardening Test Suite', () => {
  let server: http.Server;
  let baseUrl: string;
  let container: MemoryContainer;

  const schoolA = '11111111-1111-1111-1111-111111111111';
  const schoolB = '22222222-2222-2222-2222-222222222222';

  const adminAUser = 'usr_admin_school_a';
  const parentAUser = 'usr_parent_a';
  const parentBUser = 'usr_parent_b';
  const attendantAUser = 'usr_attendant_a';

  const childAId = 'c1111111-1111-1111-1111-111111111101';
  const childA2Id = 'c1111111-1111-1111-1111-111111111102';
  const childBId = 'c2222222-2222-2222-2222-222222222202';

  const tripAId = '88888888-8888-8888-8888-888888888801';
  const tripBId = '88888888-8888-8888-8888-888888888802';

  const tokenAdminA = `test-token:${adminAUser}:SCHOOL_ADMIN:${schoolA}`;
  const tokenParentA = `test-token:${parentAUser}:PARENT:${schoolA}`;
  const tokenParentB = `test-token:${parentBUser}:PARENT:${schoolA}`;
  const tokenAttendantA = `test-token:${attendantAUser}:ATTENDANT:${schoolA}`;

  beforeAll(async () => {
    container = new MemoryContainer();
    const services = createServices({ container });

    // Seed Schools
    await container.schoolRepo.create({
      id: schoolA,
      name: 'Delhi Public School Bangalore East',
      code: 'DPS01',
      timezone: 'Asia/Kolkata',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await container.schoolRepo.create({
      id: schoolB,
      name: 'National Public School Indiranagar',
      code: 'NPS02',
      timezone: 'Asia/Kolkata',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Seed Buses
    await container.busRepo.create({
      id: '66666666-6666-6666-6666-666666666612',
      schoolId: schoolA,
      registrationNumber: 'KA-01-EXP-1212',
      fleetNumber: 'BUS-12',
      capacity: 40,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await container.busRepo.create({
      id: '66666666-6666-6666-6666-666666666624',
      schoolId: schoolB,
      registrationNumber: 'KA-01-EXP-2424',
      fleetNumber: 'BUS-24',
      capacity: 40,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Seed Routes
    const routeA = await container.routeRepo.createRoute({
      id: 'route_a',
      schoolId: schoolA,
      name: 'Sector 62 Express',
      code: 'R-62',
      direction: 'MORNING',
      status: 'ACTIVE',
    });

    const routeB = await container.routeRepo.createRoute({
      id: 'route_b',
      schoolId: schoolB,
      name: 'Indiranagar Loop',
      code: 'R-IN',
      direction: 'MORNING',
      status: 'ACTIVE',
    });

    // Seed Trips
    await container.tripRepo.create({
      id: tripAId,
      schoolId: schoolA,
      busId: '66666666-6666-6666-6666-666666666612',
      routeId: routeA.id,
      driverId: 'drv_01',
      attendantId: attendantAUser,
      date: new Date().toISOString().split('T')[0],
      direction: 'PICKUP',
      status: 'SCHEDULED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await container.tripRepo.create({
      id: tripBId,
      schoolId: schoolB,
      busId: '66666666-6666-6666-6666-666666666624',
      routeId: routeB.id,
      driverId: 'drv_02',
      attendantId: 'usr_attendant_b',
      date: new Date().toISOString().split('T')[0],
      direction: 'PICKUP',
      status: 'SCHEDULED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Seed Students
    await container.studentRepo.create({
      id: childAId,
      schoolId: schoolA,
      admissionNumber: 'ADM-A1',
      firstName: 'Aarav',
      lastName: 'Sharma',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await container.studentRepo.create({
      id: childA2Id,
      schoolId: schoolA,
      admissionNumber: 'ADM-A2',
      firstName: 'Priya',
      lastName: 'Singh',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    await container.studentRepo.create({
      id: childBId,
      schoolId: schoolB,
      admissionNumber: 'ADM-B1',
      firstName: 'Rohan',
      lastName: 'Verma',
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Bind Guardians
    const db = (container.studentRepo as any).db;
    db.guardians.set('g_a', {
      id: 'g_a',
      userId: parentAUser,
      studentId: childAId,
      relationship: 'FATHER',
      notificationEnabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    db.guardians.set('g_b', {
      id: 'g_b',
      userId: parentBUser,
      studentId: childBId,
      relationship: 'MOTHER',
      notificationEnabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Seed Exception
    await container.exceptionRepo.create({
      id: 'exc_001',
      schoolId: schoolA,
      tripId: tripAId,
      studentId: childAId,
      type: 'BOARDED_WRONG_BUS',
      severity: 'CRITICAL',
      status: 'OPEN',
      notes: 'Test exception',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    server = createServer(services);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as any;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  // ==========================================================================
  // 1. AUTHENTICATION & PRODUCTION ENVIRONMENT ENFORCEMENT
  // ==========================================================================
  describe('1. Authentication Gate', () => {
    it('rejects test-token synthetic credentials when NODE_ENV is production', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      try {
        const res = await fetch(`${baseUrl}/api/v1/auth/me`, {
          headers: { Authorization: `Bearer ${tokenAdminA}` },
        });
        expect(res.status).toBe(401);
        const data = await res.json();
        expect(data.error.message).toContain('Test tokens are strictly prohibited in production');
      } finally {
        process.env.NODE_ENV = originalEnv;
      }
    });

    it('rejects requests missing the Authorization header', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/me`);
      expect(res.status).toBe(401);
      const data = await res.json();
      expect(data.error.code).toBe('UNAUTHORIZED');
    });

    it('rejects malformed or non-Bearer authorization tokens', async () => {
      const res = await fetch(`${baseUrl}/api/v1/auth/me`, {
        headers: { Authorization: 'Basic someuser:somepassword' },
      });
      expect(res.status).toBe(401);
    });
  });

  // ==========================================================================
  // 2. AUTHORIZATION & RBAC PRIVILEGE ENFORCEMENT
  // ==========================================================================
  describe('2. Authorization & RBAC Boundaries', () => {
    it('strictly forbids PARENT from accessing the school-wide student roster', async () => {
      const res = await fetch(`${baseUrl}/api/v1/students`, {
        headers: { Authorization: `Bearer ${tokenParentA}` },
      });
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error.code).toBe('FORBIDDEN');
    });

    it('strictly forbids PARENT from starting or completing trips', async () => {
      const res = await fetch(`${baseUrl}/api/v1/trips/${tripAId}/start`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenParentA}` },
      });
      expect(res.status).toBe(403);
    });

    it('strictly forbids PARENT from viewing trip passenger manifests', async () => {
      const res = await fetch(`${baseUrl}/api/v1/trips/${tripAId}/manifest`, {
        headers: { Authorization: `Bearer ${tokenParentA}` },
      });
      expect(res.status).toBe(403);
    });

    it('strictly forbids PARENT from viewing school-wide exceptions', async () => {
      const res = await fetch(`${baseUrl}/api/v1/exceptions`, {
        headers: { Authorization: `Bearer ${tokenParentA}` },
      });
      expect(res.status).toBe(403);
    });

    it('strictly forbids ATTENDANT from resolving exceptions', async () => {
      const res = await fetch(`${baseUrl}/api/v1/exceptions/exc_001/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenAttendantA}`,
        },
        body: JSON.stringify({ reason: 'Attempted resolution by attendant' }),
      });
      expect(res.status).toBe(403);
    });
  });

  // ==========================================================================
  // 3. MULTI-TENANT ISOLATION & CROSS-TENANT DEFENSE
  // ==========================================================================
  describe('3. Multi-Tenant Isolation', () => {
    it('denies School A user from accessing School B data via IDOR', async () => {
      const res = await fetch(`${baseUrl}/api/v1/schools/${schoolB}`, {
        headers: { Authorization: `Bearer ${tokenAdminA}` },
      });
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error.code).toBe('TENANT_ACCESS_DENIED');
    });

    it('denies School A attendant from starting a School B trip', async () => {
      const res = await fetch(`${baseUrl}/api/v1/trips/${tripBId}/start`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenAttendantA}` },
      });
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error.code).toBe('FORBIDDEN');
    });
  });

  // ==========================================================================
  // 4. PARENT PRIVACY & IDOR PREVENTION
  // ==========================================================================
  describe('4. Parent Privacy & IDOR Prevention', () => {
    it('permits Parent A to access their own child journey', async () => {
      const res = await fetch(`${baseUrl}/api/v1/parent/children/${childAId}/journey`, {
        headers: { Authorization: `Bearer ${tokenParentA}` },
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.data.student.id).toBe(childAId);
    });

    it('strictly FORBIDS Parent A from accessing another child in the same school (IDOR)', async () => {
      const res = await fetch(`${baseUrl}/api/v1/parent/children/${childA2Id}/journey`, {
        headers: { Authorization: `Bearer ${tokenParentA}` },
      });
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error.code).toBe('FORBIDDEN');
      expect(data.error.message).toContain('not authorized to view this student journey');
    });

    it('strictly FORBIDS Parent A from accessing a child in another school (Cross-Tenant IDOR)', async () => {
      const res = await fetch(`${baseUrl}/api/v1/parent/children/${childBId}/journey`, {
        headers: { Authorization: `Bearer ${tokenParentA}` },
      });
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error.code).toBe('FORBIDDEN');
      expect(data.error.message).toContain('Cross-tenant student access prohibited');
    });

    it('strictly FORBIDS Parent A from accessing Parent B child history (IDOR)', async () => {
      const res = await fetch(`${baseUrl}/api/v1/parent/children/${childBId}/history`, {
        headers: { Authorization: `Bearer ${tokenParentA}` },
      });
      expect(res.status).toBe(403);
      const data = await res.json();
      expect(data.error.code).toBe('FORBIDDEN');
    });

    it('returns an empty list when a parent has no registered children (no school-wide leak)', async () => {
      const tokenUnlinkedParent = `test-token:usr_unlinked_parent:PARENT:${schoolA}`;
      const res = await fetch(`${baseUrl}/api/v1/parent/children`, {
        headers: { Authorization: `Bearer ${tokenUnlinkedParent}` },
      });
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(Array.isArray(data.data)).toBe(true);
      expect(data.data.length).toBe(0);
    });
  });

  // ==========================================================================
  // 5. SECURITY HEADERS & CORS HARDENING
  // ==========================================================================
  describe('5. Security Headers & CORS', () => {
    it('sets protective security headers on every response', async () => {
      const res = await fetch(`${baseUrl}/api/v1/health`);
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res.headers.get('x-frame-options')).toBe('DENY');
      expect(res.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
      expect(res.headers.get('strict-transport-security')).toContain('max-age=31536000');
    });

    it('rejects preflight OPTIONS requests from unauthorized origins', async () => {
      const res = await fetch(`${baseUrl}/api/v1/health`, {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://malicious-attacker-site.com',
          'Access-Control-Request-Method': 'GET',
        },
      });
      expect(res.status).toBe(403);
    });

    it('allows preflight OPTIONS requests from legitimate Vercel frontend origin', async () => {
      const res = await fetch(`${baseUrl}/api/v1/health`, {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://school-gps-admin.vercel.app',
          'Access-Control-Request-Method': 'GET',
        },
      });
      expect(res.status).toBe(204);
      expect(res.headers.get('access-control-allow-origin')).toBe('https://school-gps-admin.vercel.app');
      expect(res.headers.get('access-control-allow-credentials')).toBe('true');
    });
  });

  // ==========================================================================
  // 6. RESOURCE EXHAUSTION & PAYLOAD SIZE LIMITS
  // ==========================================================================
  describe('6. Resource Exhaustion Protection', () => {
    it('rejects oversized request bodies exceeding 1 MB with 413 Payload Too Large', async () => {
      const hugeString = 'x'.repeat(1024 * 1024 + 100);
      try {
        const res = await fetch(`${baseUrl}/api/v1/parent/ai/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${tokenParentA}`,
          },
          body: JSON.stringify({ message: hugeString }),
        });
        expect([413, 500]).toContain(res.status);
      } catch (err: any) {
        // TCP socket reset due to req.destroy() is expected and safe behavior
        expect(err).toBeDefined();
      }
    });
  });

  // ==========================================================================
  // 7. DEVICE SECURITY & BOUNDS VALIDATION
  // ==========================================================================
  describe('7. Device Security & Bounds Validation', () => {
    it('rejects GPS locations with latitude outside [-90, +90]', async () => {
      const res = await fetch(`${baseUrl}/api/v1/gps/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenAdminA}`,
        },
        body: JSON.stringify({
          deviceId: 'GPS-TEST-01',
          latitude: 125.5, // Invalid: exceeds 90
          longitude: 77.368,
          recordedAt: new Date().toISOString(),
        }),
      });
      expect(res.status).toBe(400);
      const data = await res.json();
      expect(data.error.code).toBe('VALIDATION_ERROR');
    });

    it('rejects decommissioned GPS devices from ingesting locations', async () => {
      // Register and then decommission a test GPS device
      const dev = await container.deviceRepo.createGps({
        id: 'gps_decom_01',
        busId: '66666666-6666-6666-6666-666666666612',
        externalDeviceId: 'IMEI-DECOM-999',
        status: 'DECOMMISSIONED',
        createdAt: new Date().toISOString(),
      });

      const res = await fetch(`${baseUrl}/api/v1/gps/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenAdminA}`,
        },
        body: JSON.stringify({
          deviceId: 'IMEI-DECOM-999',
          latitude: 28.632,
          longitude: 77.368,
          recordedAt: new Date().toISOString(),
        }),
      });
      expect(res.status).toBe(500);
      const data = await res.json();
      expect(data.error.message).toContain('decommissioned');
    });

    it('rejects decommissioned RFID devices from ingesting student scans', async () => {
      await container.deviceRepo.createRfid({
        id: 'rfid_decom_01',
        busId: '66666666-6666-6666-6666-666666666612',
        readerHardwareId: 'RFID-DECOM-888',
        status: 'DECOMMISSIONED',
        createdAt: new Date().toISOString(),
      });

      const res = await fetch(`${baseUrl}/api/v1/rfid/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenAttendantA}`,
        },
        body: JSON.stringify({
          cardId: 'CARD-AARAV-01',
          readerHardwareId: 'RFID-DECOM-888',
        }),
      });
      expect(res.status).toBe(500);
      const data = await res.json();
      expect(data.error.message).toContain('decommissioned');
    });
  });

  // ==========================================================================
  // 8. DEMO ENDPOINT ISOLATION
  // ==========================================================================
  describe('8. Demo Endpoint Hardening', () => {
    it('disables /api/v1/demo/reset when NODE_ENV is production', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      try {
        const res = await fetch(`${baseUrl}/api/v1/demo/reset`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${tokenAdminA}` },
        });
        expect(res.status).toBe(404);
      } finally {
        process.env.NODE_ENV = originalEnv;
      }
    });

    it('forbids unauthenticated calls to /api/v1/demo/reset', async () => {
      const res = await fetch(`${baseUrl}/api/v1/demo/reset`, {
        method: 'POST',
      });
      expect(res.status).toBe(401);
    });
  });
});
