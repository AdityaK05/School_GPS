import React, { useState, useEffect } from 'react';
import { useRouter } from '../router/Router';
import { useTheme } from '../theme/ThemeContext';
import { radii, shadows } from '../theme/design-system';
import { StatusBadge } from '../components/ui/SharedComponents';
import { ApiClient } from '@school-transport-platform/client-sdk';
import { TriangleAlert, CircleCheck, AlertCircle, Clock, BusFront, MapPin, ArrowRight } from 'lucide-react';

interface ExceptionsPageProps {
  apiClient: ApiClient;
}

export const ExceptionsPage: React.FC<ExceptionsPageProps> = ({ apiClient }) => {
  const { navigate } = useRouter();
  const { colors, isDark } = useTheme();
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'RESOLVED'>('OPEN');

  const [exceptions, setExceptions] = useState([
    {
      id: 'ex_01',
      title: 'Student Exit Not Recorded',
      type: 'MISSING_EXIT',
      severity: 'CRITICAL',
      studentName: 'Aarav Sharma (Class 7-B)',
      busNumber: 'Bus 12',
      stopName: 'Sector 62 Metro Gate #2',
      time: '07:49 AM',
      description: 'Bus reached stop 5 min ago. Student RFID exit scan has not been recorded by attendant.',
      actionRequired: 'Verify student physical presence or record manual confirmation.',
      status: 'OPEN',
    },
    {
      id: 'ex_02',
      title: 'Location Signal Unavailable',
      type: 'GPS_SIGNAL_LOST',
      severity: 'WARNING',
      studentName: 'Corridor Transit',
      busNumber: 'Bus 14',
      stopName: 'Ring Road Corridor',
      time: '07:41 AM',
      description: 'No location update received for 8 minutes (>60s threshold exceeded).',
      actionRequired: 'Attendant cellular connection check requested.',
      status: 'OPEN',
    },
    {
      id: 'ex_03',
      title: 'Wrong Bus Boarding Prevented',
      type: 'WRONG_BUS_BOARDING',
      severity: 'RESOLVED',
      studentName: 'Kabir Malhotra (Class 6-A)',
      busNumber: 'Bus 12 (Assigned: Bus 07)',
      stopName: 'Stop 1: Sector 62',
      time: '07:38 AM',
      description: 'Student attempted to tap card on Bus 12. State machine blocked unauthorized boarding.',
      actionRequired: 'Resolved: Attendant directed student to assigned Bus 07.',
      status: 'RESOLVED',
    },
  ]);

  const formatExceptionTitle = (type: string): string => {
    switch (type) {
      case 'BOARDING_MISSING':
        return 'Student Not Marked as Boarded';
      case 'EXIT_MISSING':
        return 'Student Exit Not Recorded';
      case 'GPS_UNAVAILABLE':
        return 'Bus GPS Not Updating';
      case 'WRONG_BUS':
        return 'Student Scanned on Wrong Bus';
      case 'WRONG_STOP_EXIT':
        return 'Exit Recorded at Unexpected Stop';
      case 'DUPLICATE_SCAN':
        return 'Duplicate RFID Scan';
      default:
        return type.replace(/_/g, ' ');
    }
  };

  const formatActionRequired = (type: string): string => {
    switch (type) {
      case 'WRONG_BUS':
        return 'Contact Bus Attendant immediately to transfer student to correct assigned bus.';
      case 'EXIT_MISSING':
        return 'Verify student physical presence or record manual confirmation with guardian.';
      case 'GPS_UNAVAILABLE':
        return 'Check cellular signal or hardware power for vehicle telemetry unit.';
      case 'WRONG_STOP_EXIT':
        return 'Confirm guardian authorization for drop-off at unexpected location.';
      case 'BOARDING_MISSING':
        return 'Verify whether student boarded or is absent today.';
      default:
        return 'Review incident details and record verification note before clearing.';
    }
  };

  useEffect(() => {
    apiClient
      .getExceptions()
      .then((apiEx) => {
        if (apiEx && apiEx.length > 0) {
          const mapped = apiEx.map((ex: any) => ({
            id: ex.id,
            title: formatExceptionTitle(ex.type),
            type: ex.type,
            severity: ex.severity || 'CRITICAL',
            studentName: ex.studentId ? `Student ${ex.studentId === 'c1111111-1111-1111-1111-111111111101' ? 'Aarav Sharma' : ex.studentId === 'c1111111-1111-1111-1111-111111111103' ? 'Kabir Mehta' : ex.studentId.slice(0, 8)}` : 'Fleet Telemetry',
            busNumber: 'Bus 12',
            stopName: 'Sector 62 Corridor',
            time: new Date(ex.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            description: ex.description || 'Deterministic safety policy alert flagged by safety engine.',
            actionRequired: formatActionRequired(ex.type),
            status: ex.status || 'OPEN',
          }));
          setExceptions(mapped);
        }
      })
      .catch(() => {});
  }, [apiClient]);

  const filtered = exceptions.filter((e) => filter === 'ALL' || e.status === filter);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '1100px' }}>
      {/* Page Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div style={{ fontSize: '13px', fontWeight: 700, color: colors.danger, textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <TriangleAlert size={15} strokeWidth={2} />
            Safety First Triage
          </div>
          <h1 style={{ fontSize: '28px', fontWeight: 800, color: colors.textPrimary, margin: '4px 0 2px 0', letterSpacing: '-0.02em' }}>
            Safety Exceptions &amp; Alerts
          </h1>
          <p style={{ fontSize: '14px', color: colors.textSecondary, margin: 0 }}>
            Proactive alerts requiring administrative review or safety verification.
          </p>
        </div>

        {/* Filter buttons */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {[
            { id: 'OPEN', label: 'Action Required (2)' },
            { id: 'RESOLVED', label: 'Resolved (1)' },
            { id: 'ALL', label: 'All Alerts' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as any)}
              style={{
                padding: '7px 14px',
                borderRadius: radii.md,
                border: filter === tab.id ? `1px solid ${colors.danger}` : `1px solid ${colors.border}`,
                backgroundColor: filter === tab.id ? colors.dangerLight : colors.card,
                color: filter === tab.id ? colors.danger : colors.textSecondary,
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Exceptions List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {filtered.map((item) => (
          <div
            key={item.id}
            onClick={() => navigate(`/exceptions/${item.id}`)}
            style={{
              backgroundColor: colors.card,
              borderRadius: radii.lg,
              border: `1px solid ${item.status === 'OPEN' ? colors.dangerBorder : colors.border}`,
              padding: '24px',
              boxShadow: shadows.card,
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = colors.danger;
              e.currentTarget.style.boxShadow = shadows.md;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = item.status === 'OPEN' ? colors.dangerBorder : colors.border;
              e.currentTarget.style.boxShadow = shadows.card;
            }}
          >
            {/* Top row: Title & Severity */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: radii.md,
                    backgroundColor: item.status === 'OPEN' ? colors.dangerLight : colors.successLight,
                    border: `1px solid ${item.status === 'OPEN' ? colors.dangerBorder : colors.successBorder}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {item.status === 'OPEN' ? (
                    <TriangleAlert size={18} strokeWidth={2} color={colors.danger} />
                  ) : (
                    <CircleCheck size={18} strokeWidth={2} color={colors.success} />
                  )}
                </div>
                <div>
                  <h3 style={{ fontSize: '17px', fontWeight: 800, color: item.status === 'OPEN' ? colors.danger : colors.textPrimary, margin: 0 }}>
                    {item.title}
                  </h3>
                  <div style={{ fontSize: '12px', color: colors.textSecondary, marginTop: '2px', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span>Target: <strong>{item.studentName}</strong></span>
                    <span>&bull;</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      <BusFront size={12} strokeWidth={2} />
                      {item.busNumber}
                    </span>
                    <span>&bull;</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                      <MapPin size={12} strokeWidth={2} />
                      {item.stopName}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', color: colors.textMuted, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} strokeWidth={2} />
                  {item.time}
                </span>
                <StatusBadge
                  type={item.status === 'OPEN' ? 'danger' : 'success'}
                  label={item.status === 'OPEN' ? 'Action Required' : 'Resolved'}
                />
              </div>
            </div>

            {/* Description & Action */}
            <div
              style={{
                padding: '12px 16px',
                backgroundColor: colors.canvasBg,
                borderRadius: radii.md,
                border: `1px solid ${colors.borderLight}`,
                fontSize: '13px',
                color: colors.textPrimary,
                lineHeight: 1.5,
              }}
            >
              <div>{item.description}</div>
              <div style={{ fontSize: '12px', color: item.status === 'OPEN' ? colors.danger : colors.success, fontWeight: 700, marginTop: '4px' }}>
                {item.actionRequired}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 700, color: colors.primary }}>
              <span>View Safety Dossier &amp; Resolve</span>
              <ArrowRight size={13} strokeWidth={2} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
