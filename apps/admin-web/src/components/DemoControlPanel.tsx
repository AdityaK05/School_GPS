import React, { useState } from 'react';
import { useTheme } from '../theme/ThemeContext';
import { radii, shadows } from '../theme/design-system';
import {
  Play,
  Navigation,
  UserCheck,
  MapPin,
  LogOut,
  CheckCircle2,
  RotateCcw,
  TriangleAlert,
  Radio,
  ClockAlert,
  ShieldAlert,
  X,
  Server,
  Activity,
  Check,
} from 'lucide-react';

interface DemoControlPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onActionComplete?: () => void;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://school-gps-api.onrender.com';
const DEMO_TOKEN = 'test-token:22222222-2222-2222-2222-222222222222:SCHOOL_ADMIN:11111111-1111-1111-1111-111111111111';

// Authoritative Demo Entities
const DEMO_TRIP_ID = '88888888-8888-8888-8888-888888888801';
const DEMO_BUS_ID = '66666666-6666-6666-6666-666666666612';
const DEMO_GPS_DEVICE = 'GPS-BUS-12-TELT';
const DEMO_RFID_READER = 'RFID-BUS-12-GATE';
const DEMO_STUDENT_CARD = 'CARD-AARAV-01'; // Aarav Sharma (Assigned to Bus 12)
const WRONG_BUS_CARD = 'CARD-KABIR-99';   // Kabir Mehta (Assigned to Bus 08)
const STOP_1_SECTOR_62 = 'b1111111-1111-1111-1111-111111111101';
const STOP_CAMPUS = 'b1111111-1111-1111-1111-111111111104';

export const DemoControlPanel: React.FC<DemoControlPanelProps> = ({
  isOpen,
  onClose,
  onActionComplete,
}) => {
  const { colors, isDark } = useTheme();
  const [loadingAction, setLoadingAction] = useState<string | null>(null);
  const [waypointStep, setWaypointStep] = useState<number>(0);
  const [lastLog, setLastLog] = useState<{
    message: string;
    type: 'success' | 'error' | 'info';
    timestamp: string;
  } | null>(null);

  if (!isOpen) return null;

  const executeApi = async (
    actionName: string,
    endpoint: string,
    method = 'POST',
    body?: unknown
  ) => {
    setLoadingAction(actionName);
    const timeStr = new Date().toLocaleTimeString();
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${DEMO_TOKEN}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      const json = await res.json().catch(() => ({}));
      if (res.ok && json.success !== false) {
        setLastLog({
          message: `${actionName}: Verified by Backend Engine`,
          type: 'success',
          timestamp: timeStr,
        });
        if (onActionComplete) onActionComplete();
      } else {
        const errMsg = json.error?.message || json.message || `HTTP ${res.status}`;
        setLastLog({
          message: `${actionName} Error: ${errMsg}`,
          type: 'error',
          timestamp: timeStr,
        });
      }
    } catch (err: any) {
      setLastLog({
        message: `${actionName} Network Error: ${err.message}`,
        type: 'error',
        timestamp: timeStr,
      });
    } finally {
      setLoadingAction(null);
    }
  };

  // 1. Core School Journey Steps
  const handleStartTrip = () => {
    executeApi('Start Trip', `/api/v1/trips/${DEMO_TRIP_ID}/start`, 'POST');
  };

  const handleMoveBus = () => {
    const waypoints = [
      { lat: 28.6280, lng: 77.3649, speed: 32, label: 'Sector 62 Metro' },
      { lat: 28.6320, lng: 77.3680, speed: 44, label: 'Mid-Corridor Express' },
      { lat: 28.6360, lng: 77.3715, speed: 28, label: 'Shipra Sun City' },
      { lat: 28.6410, lng: 77.3780, speed: 36, label: 'Indirapuram' },
      { lat: 28.6495, lng: 77.3890, speed: 12, label: 'Approaching Campus' },
    ];
    const nextIdx = (waypointStep + 1) % waypoints.length;
    setWaypointStep(nextIdx);
    const pt = waypoints[nextIdx];

    executeApi(`Move Bus -> ${pt.label}`, '/api/v1/gps/events', 'POST', {
      deviceId: DEMO_GPS_DEVICE,
      latitude: pt.lat,
      longitude: pt.lng,
      speed: pt.speed,
      recordedAt: new Date().toISOString(),
    });
  };

  const handleBoardStudent = () => {
    executeApi('RFID Boarding: Aarav Sharma', '/api/v1/rfid/scan', 'POST', {
      readerHardwareId: DEMO_RFID_READER,
      cardId: DEMO_STUDENT_CARD,
    });
  };

  const handleReachStop = () => {
    executeApi('Bus Reached Stop (Sector 62)', '/api/v1/journey-events', 'POST', {
      tripId: DEMO_TRIP_ID,
      busId: DEMO_BUS_ID,
      stopId: STOP_1_SECTOR_62,
      eventType: 'BUS_REACHED_STOP',
      eventTimestamp: new Date().toISOString(),
      idempotencyKey: crypto.randomUUID(),
      source: 'GPS',
      deviceId: DEMO_GPS_DEVICE,
    });
  };

  const handleExitStudent = () => {
    executeApi('RFID Exit: Aarav Sharma', '/api/v1/rfid/scan', 'POST', {
      readerHardwareId: DEMO_RFID_READER,
      cardId: DEMO_STUDENT_CARD,
    });
  };

  const handleCompleteTrip = () => {
    executeApi('Complete Trip', `/api/v1/trips/${DEMO_TRIP_ID}/complete`, 'POST');
  };

  const handleResetDemo = () => {
    setWaypointStep(0);
    executeApi('Reset Demo to Initial State', '/api/v1/demo/reset', 'POST');
  };

  // 2. Safety Demonstrations
  const handleWrongBus = () => {
    executeApi('Safety Alert: Wrong Bus Scan', '/api/v1/rfid/scan', 'POST', {
      readerHardwareId: DEMO_RFID_READER,
      cardId: WRONG_BUS_CARD,
    });
  };

  const handleDuplicateRfid = () => {
    executeApi('Warning: Duplicate RFID Scan', '/api/v1/rfid/scan', 'POST', {
      readerHardwareId: DEMO_RFID_READER,
      cardId: DEMO_STUDENT_CARD,
    });
  };

  const handleGpsOffline = () => {
    executeApi('Warning: Bus GPS Stale (>60s)', '/api/v1/gps/events', 'POST', {
      deviceId: DEMO_GPS_DEVICE,
      latitude: 28.6280,
      longitude: 77.3649,
      speed: 0,
      recordedAt: new Date(Date.now() - 300000).toISOString(),
    });
  };

  const handleGpsRecovered = () => {
    executeApi('GPS Signal Restored', '/api/v1/gps/events', 'POST', {
      deviceId: DEMO_GPS_DEVICE,
      latitude: 28.6320,
      longitude: 77.3680,
      speed: 40,
      recordedAt: new Date().toISOString(),
    });
  };

  const handleMissingExit = () => {
    executeApi('Critical: Missing Student Exit Check', `/api/v1/trips/${DEMO_TRIP_ID}/check-grace-period`, 'POST');
  };

  const handleWrongStopExit = () => {
    executeApi('Critical: Exit at Unexpected Stop', '/api/v1/journey-events', 'POST', {
      tripId: DEMO_TRIP_ID,
      busId: DEMO_BUS_ID,
      studentId: 'c1111111-1111-1111-1111-111111111101',
      stopId: 'b1111111-1111-1111-1111-111111111102',
      eventType: 'STUDENT_EXIT',
      eventTimestamp: new Date().toISOString(),
      idempotencyKey: crypto.randomUUID(),
      source: 'RFID',
      deviceId: DEMO_RFID_READER,
    });
  };

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        width: '420px',
        maxWidth: '92vw',
        maxHeight: '88vh',
        backgroundColor: colors.card,
        borderRadius: radii.lg,
        border: `1px solid ${colors.border}`,
        boxShadow: shadows.lg,
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        fontSize: '13px',
      }}
    >
      {/* Header with Clear Distinction Banner */}
      <div
        style={{
          padding: '14px 18px',
          backgroundColor: '#0F172A',
          color: '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Activity size={18} color="#2563EB" strokeWidth={2.4} />
          <div>
            <div style={{ fontWeight: 800, fontSize: '13px', letterSpacing: '-0.01em' }}>
              BusLynk Pitch Simulator
            </div>
            <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 600 }}>
              Live Presentation Controller
            </div>
          </div>
        </div>
        <button
          onClick={onClose}
          title="Close Pitch Simulator"
          style={{
            background: 'none',
            border: 'none',
            color: '#94a3b8',
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <X size={18} />
        </button>
      </div>

      {/* Architecture Honesty Banner (Mandatory per Section 5) */}
      <div
        style={{
          padding: '8px 14px',
          backgroundColor: 'rgba(37, 99, 235, 0.08)',
          borderBottom: `1px solid ${colors.border}`,
          fontSize: '11px',
          color: colors.primary,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontWeight: 600,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Radio size={13} strokeWidth={2.2} />
          <span>SIMULATED HARDWARE FEED</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: colors.textSecondary }}>
          <Server size={12} />
          <span style={{ fontSize: '10px' }}>REAL EVENT ENGINE</span>
        </div>
      </div>

      {/* Main Interactive Controls */}
      <div style={{ padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
        {/* Section A: Deterministic Standard Journey */}
        <div>
          <div style={{ fontSize: '11px', fontWeight: 700, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
            1. Standard School Journey (BUS-12)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              onClick={handleStartTrip}
              disabled={!!loadingAction}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                borderRadius: radii.md,
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                color: colors.textPrimary,
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <Play size={14} color="#2563EB" strokeWidth={2.2} />
              <span>Start Trip</span>
            </button>

            <button
              onClick={handleMoveBus}
              disabled={!!loadingAction}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                borderRadius: radii.md,
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                color: colors.textPrimary,
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <Navigation size={14} color="#2563EB" strokeWidth={2.2} />
              <span>Move Bus (GPS)</span>
            </button>

            <button
              onClick={handleBoardStudent}
              disabled={!!loadingAction}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                borderRadius: radii.md,
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                color: colors.textPrimary,
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <UserCheck size={14} color="#16a34a" strokeWidth={2.2} />
              <span>Board Aarav (RFID)</span>
            </button>

            <button
              onClick={handleReachStop}
              disabled={!!loadingAction}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                borderRadius: radii.md,
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                color: colors.textPrimary,
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <MapPin size={14} color="#2563EB" strokeWidth={2.2} />
              <span>Reach Stop</span>
            </button>

            <button
              onClick={handleExitStudent}
              disabled={!!loadingAction}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                borderRadius: radii.md,
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                color: colors.textPrimary,
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <LogOut size={14} color="#16a34a" strokeWidth={2.2} />
              <span>Exit Aarav (RFID)</span>
            </button>

            <button
              onClick={handleCompleteTrip}
              disabled={!!loadingAction}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 12px',
                borderRadius: radii.md,
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                color: colors.textPrimary,
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <CheckCircle2 size={14} color="#2563EB" strokeWidth={2.2} />
              <span>Complete Journey</span>
            </button>
          </div>
        </div>

        {/* Section B: Safety Demonstrations (Key School Value) */}
        <div>
          <div style={{ fontSize: '11px', fontWeight: 700, color: colors.danger, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
            2. Safety Exceptions Demonstrations
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <button
              onClick={handleWrongBus}
              disabled={!!loadingAction}
              title="Kabir scans on Bus 12 instead of assigned Bus 08"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 10px',
                borderRadius: radii.md,
                backgroundColor: colors.dangerLight,
                border: `1px solid ${colors.dangerBorder}`,
                color: colors.danger,
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <TriangleAlert size={14} />
              <span>Wrong Bus</span>
            </button>

            <button
              onClick={handleDuplicateRfid}
              disabled={!!loadingAction}
              title="Taps RFID card twice in same state"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 10px',
                borderRadius: radii.md,
                backgroundColor: 'rgba(234, 179, 8, 0.1)',
                border: '1px solid rgba(234, 179, 8, 0.3)',
                color: '#ca8a04',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <Radio size={14} />
              <span>Duplicate Scan</span>
            </button>

            <button
              onClick={handleGpsOffline}
              disabled={!!loadingAction}
              title="Simulates loss of cellular telemetry fix (>60s)"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 10px',
                borderRadius: radii.md,
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                color: colors.textPrimary,
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <ClockAlert size={14} color="#f59e0b" />
              <span>GPS Offline (&gt;60s)</span>
            </button>

            <button
              onClick={handleGpsRecovered}
              disabled={!!loadingAction}
              title="Simulates GPS reconnection"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 10px',
                borderRadius: radii.md,
                backgroundColor: colors.card,
                border: `1px solid ${colors.border}`,
                color: colors.textPrimary,
                fontSize: '11px',
                fontWeight: 600,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <Check size={14} color="#16a34a" />
              <span>GPS Recovered</span>
            </button>

            <button
              onClick={handleMissingExit}
              disabled={!!loadingAction}
              title="Flags student onboard after stop departed"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 10px',
                borderRadius: radii.md,
                backgroundColor: colors.dangerLight,
                border: `1px solid ${colors.dangerBorder}`,
                color: colors.danger,
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <ShieldAlert size={14} />
              <span>Missing Exit</span>
            </button>

            <button
              onClick={handleWrongStopExit}
              disabled={!!loadingAction}
              title="Student alights at non-assigned stop"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 10px',
                borderRadius: radii.md,
                backgroundColor: colors.dangerLight,
                border: `1px solid ${colors.dangerBorder}`,
                color: colors.danger,
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              <TriangleAlert size={14} />
              <span>Wrong Stop Exit</span>
            </button>
          </div>
        </div>

        {/* Section C: Reset Button */}
        <button
          onClick={handleResetDemo}
          disabled={!!loadingAction}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '10px 14px',
            borderRadius: radii.md,
            backgroundColor: colors.card,
            border: `1px solid ${colors.border}`,
            color: colors.textSecondary,
            fontSize: '12px',
            fontWeight: 700,
            cursor: 'pointer',
            marginTop: '4px',
            transition: 'all 0.15s ease',
          }}
        >
          <RotateCcw size={14} strokeWidth={2} />
          <span>Reset Demo to Initial State</span>
        </button>
      </div>

      {/* Live Event Log Console */}
      {lastLog && (
        <div
          style={{
            padding: '10px 16px',
            backgroundColor:
              lastLog.type === 'error'
                ? colors.dangerLight
                : 'rgba(22, 163, 74, 0.08)',
            borderTop: `1px solid ${
              lastLog.type === 'error' ? colors.dangerBorder : 'rgba(22, 163, 74, 0.2)'
            }`,
            fontSize: '11px',
            color: lastLog.type === 'error' ? colors.danger : '#15803d',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontWeight: 600,
          }}
        >
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '300px' }}>
            {lastLog.message}
          </span>
          <span style={{ fontSize: '10px', color: colors.textMuted }}>{lastLog.timestamp}</span>
        </div>
      )}
    </div>
  );
};
