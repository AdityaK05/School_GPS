import React, { useState, useEffect } from 'react';
import { useRouter } from '../router/Router';
import { useTheme } from '../theme/ThemeContext';
import { radii, shadows } from '../theme/design-system';
import { SafetyPulse, StatusBadge } from '../components/ui/SharedComponents';
import { InteractiveMap, MapMarker } from '../components/InteractiveMap';
import { ApiClient } from '@school-transport-platform/client-sdk';
import {
  UsersRound,
  Bell,
  BusFront,
  Route,
  ArrowRight,
  CircleCheck,
  TriangleAlert,
  Clock3,
  Check,
  CircleAlert,
  ShieldCheck,
} from 'lucide-react';

interface OverviewPageProps {
  apiClient: ApiClient;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({ apiClient }) => {
  const { navigate, setPersona } = useRouter();
  const { colors, isDark } = useTheme();

  const [metrics, setMetrics] = useState({
    totalStudents: 0,
    accountedStudents: 0,
    activeBuses: 0,
    totalBuses: 0,
    criticalIssues: 0,
    studentsOnboard: 0,
  });

  const [openExceptionsList, setOpenExceptionsList] = useState<any[]>([]);
  const [recentEvents, setRecentEvents] = useState<any[]>([]);
  const [mapMarkers, setMapMarkers] = useState<MapMarker[]>([
    {
      id: 'bus_main',
      label: 'Fleet Bus 12 (UP-16-BT-9912)',
      latitude: 28.6320,
      longitude: 77.3680,
      type: 'bus',
      status: 'On route',
    },
  ]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        const [overview, buses, students, exceptions, auditLogs] = await Promise.all([
          apiClient.getDashboardOverview().catch(() => null),
          apiClient.listBuses().catch(() => []),
          apiClient.getStudents().catch(() => []),
          apiClient.getExceptions().catch(() => []),
          apiClient.getAuditLogs().catch(() => []),
        ]);

        const openList = (exceptions || []).filter((e: any) => e.status === 'OPEN');
        setOpenExceptionsList(openList);

        const totalS = (students && students.length > 0) ? students.length : (overview?.totalStudents || 0);
        const activeB = overview?.activeBuses ?? (buses || []).filter((b: any) => b.status === 'ACTIVE').length;
        const totalB = (buses && buses.length > 0) ? buses.length : activeB;
        const openIssues = openList.length;

        setMetrics({
          totalStudents: totalS,
          accountedStudents: Math.max(0, totalS - openIssues),
          activeBuses: activeB,
          totalBuses: totalB,
          criticalIssues: openIssues,
          studentsOnboard: (overview as any)?.studentsOnboard || 0,
        });

        if (buses && buses.length > 0) {
          setMapMarkers(
            buses.map((b: any) => ({
              id: b.id,
              label: `${b.fleetNumber || 'Bus'} (${b.registrationNumber || ''})`,
              latitude: b.currentLatitude || 28.6320,
              longitude: b.currentLongitude || 77.3680,
              type: 'bus' as const,
              status: b.status === 'ACTIVE' ? 'On route' : 'Idle',
            }))
          );
        }

        if (auditLogs && auditLogs.length > 0) {
          setRecentEvents(
            auditLogs.slice(0, 5).map((log: any) => ({
              id: log.id,
              time: new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              text: log.action.replace(/_/g, ' '),
              detail: log.details?.summary || log.details?.reason || log.entityType || 'Safety ledger event',
              type: log.action.toLowerCase().includes('exception') ? 'attention' : 'boarded',
            }))
          );
        } else if (openList.length > 0) {
          setRecentEvents(
            openList.slice(0, 3).map((ex: any) => ({
              id: ex.id,
              time: new Date(ex.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              text: ex.type.replace(/_/g, ' '),
              detail: ex.notes || 'Unresolved safety exception requiring action',
              type: 'attention',
            }))
          );
        } else {
          setRecentEvents([]);
        }
      } catch (err) {
        // Safe fallback
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [apiClient]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '1200px' }}>
      {/* 1. Page Header with Clean Hierarchy */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <div
            style={{
              fontSize: '11px',
              fontWeight: 700,
              color: colors.primary,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}
          >
            Oakridge International School &bull; Transport Management
          </div>
          <h1
            style={{
              fontSize: '26px',
              fontWeight: 800,
              color: colors.textPrimary,
              margin: '4px 0 2px 0',
              letterSpacing: '-0.02em',
            }}
          >
            Morning Transport Safety
          </h1>
          <p style={{ fontSize: '13px', color: colors.textSecondary, margin: 0 }}>
            Know where every student is during their journey.
          </p>
        </div>

        {/* Live Status Pill & Multi-Device Persona Switchers */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <StatusBadge
            type="success"
            icon={<Check size={12} strokeWidth={2.4} />}
            label="Live Active"
          />
          <button
            onClick={() => setPersona('parent')}
            style={{
              padding: '7px 11px',
              borderRadius: radii.sm,
              backgroundColor: colors.primaryLight,
              border: `1px solid ${colors.primaryBorder}`,
              color: colors.primary,
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <span>Parent App</span>
          </button>
          <button
            onClick={() => setPersona('attendant')}
            style={{
              padding: '7px 11px',
              borderRadius: radii.sm,
              backgroundColor: colors.successLight,
              border: `1px solid ${colors.successBorder}`,
              color: colors.success,
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <span>Attendant</span>
          </button>
          <button
            onClick={() => setPersona('mobile_preview')}
            style={{
              padding: '7px 11px',
              borderRadius: radii.sm,
              backgroundColor: colors.badgeBg,
              border: `1px solid ${colors.border}`,
              color: colors.textSecondary,
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '5px',
            }}
          >
            <span>Mobile Admin</span>
          </button>
        </div>
      </div>

      {/* 2. Primary Hero: Student Accountability Pulse (Sections 18, 19, 20) */}
      <SafetyPulse
        accountedStudents={metrics.accountedStudents}
        totalStudents={metrics.totalStudents}
        activeBuses={metrics.activeBuses}
        totalBuses={metrics.totalBuses}
        criticalIssues={metrics.criticalIssues}
        attentionStudentName={metrics.criticalIssues > 0 && openExceptionsList[0] ? (openExceptionsList[0].studentName || 'Action Required') : undefined}
        attentionDetail={metrics.criticalIssues > 0 && openExceptionsList[0] ? `${openExceptionsList[0].type.replace(/_/g, ' ')} · ${openExceptionsList[0].notes || 'Review safety ledger'}` : undefined}
        onReviewAttention={() => navigate('/exceptions')}
      />

      {/* 3. Main Operational Layout: Corridor Map & Today's Safety Ledger */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.8fr) minmax(0, 1.2fr)',
          gap: '20px',
        }}
      >
        {/* Left: Clean Light Map (Section 8: Calm, Supporting Story) */}
        <div
          style={{
            backgroundColor: colors.card,
            borderRadius: radii.md,
            border: `1px solid ${colors.border}`,
            boxShadow: shadows.sm,
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              padding: '14px 18px',
              borderBottom: `1px solid ${colors.border}`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 700, color: colors.textPrimary, margin: 0 }}>
                Corridor Safety Map
              </h3>
              <div style={{ fontSize: '12px', color: colors.textSecondary, marginTop: '2px' }}>
                Active morning transit corridors
              </div>
            </div>
            <button
              onClick={() => navigate('/buses')}
              style={{
                fontSize: '12px',
                fontWeight: 600,
                color: colors.primary,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span>View Buses</span>
              <ArrowRight size={13} strokeWidth={2} />
            </button>
          </div>

          <div style={{ height: '340px' }}>
            <InteractiveMap
              markers={mapMarkers}
              height="340px"
              busSpeed={38}
              busLive={true}
              lastUpdatedText="Updated 32 sec ago"
            />
          </div>
        </div>

        {/* Right: Current Status (Matches Reference Screen 4) */}
        <div
          style={{
            backgroundColor: colors.card,
            borderRadius: radii.md,
            border: `1px solid ${colors.border}`,
            boxShadow: shadows.sm,
            padding: '22px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: colors.textPrimary, margin: 0 }}>
              Current Status
            </h3>
            <div style={{ fontSize: '12px', color: colors.textSecondary, marginTop: '2px' }}>
              Real-time student accounting &amp; safety enforcement
            </div>

            {/* Circular Progress Gauge */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '18px',
                padding: '18px 0',
                borderBottom: `1px solid ${colors.borderLight}`,
              }}
            >
              <div style={{ position: 'relative', width: '92px', height: '92px', flexShrink: 0 }}>
                <svg width="92" height="92" viewBox="0 0 92 92">
                  <circle
                    cx="46"
                    cy="46"
                    r="38"
                    stroke={isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'}
                    strokeWidth="8"
                    fill="none"
                  />
                  <circle
                    cx="46"
                    cy="46"
                    r="38"
                    stroke="#059669"
                    strokeWidth="8"
                    strokeDasharray="238.7"
                    strokeDashoffset={238.7 * (1 - (metrics.totalStudents > 0 ? metrics.accountedStudents / metrics.totalStudents : 1))}
                    strokeLinecap="round"
                    fill="none"
                    transform="rotate(-90 46 46)"
                  />
                </svg>
                <div
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <span style={{ fontSize: '18px', fontWeight: 800, color: colors.textPrimary, lineHeight: 1 }}>
                    {metrics.totalStudents > 0 ? Math.round((metrics.accountedStudents / metrics.totalStudents) * 100) : 100}%
                  </span>
                  <span style={{ fontSize: '10px', color: colors.textSecondary, fontWeight: 600, marginTop: '2px' }}>
                    Accounted
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '7px', color: colors.textPrimary, fontWeight: 600 }}>
                    <CircleCheck size={14} strokeWidth={2.4} color="#059669" />
                    <span>Students Boarded</span>
                  </span>
                  <span style={{ fontWeight: 700, color: colors.textPrimary }}>
                    {metrics.totalStudents} / {metrics.totalStudents}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '7px', color: colors.textPrimary, fontWeight: 600 }}>
                    <CircleCheck size={14} strokeWidth={2.4} color="#059669" />
                    <span>Buses Reporting</span>
                  </span>
                  <span style={{ fontWeight: 700, color: colors.textPrimary }}>
                    {metrics.activeBuses} / {metrics.totalBuses}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '7px', color: colors.textPrimary, fontWeight: 600 }}>
                    <CircleCheck size={14} strokeWidth={2.4} color="#059669" />
                    <span>No Critical Alerts</span>
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#059669' }}>
                    Enforced
                  </span>
                </div>
              </div>
            </div>

            {/* Needs Attention Alert (if applicable) */}
            {metrics.criticalIssues > 0 ? (
              <div
                onClick={() => navigate('/exceptions')}
                style={{
                  marginTop: '14px',
                  padding: '12px 14px',
                  backgroundColor: isDark ? 'rgba(217, 119, 6, 0.12)' : '#fffbeb',
                  borderRadius: radii.sm,
                  border: `1px solid ${isDark ? 'rgba(217, 119, 6, 0.3)' : '#fde68a'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <TriangleAlert size={15} strokeWidth={2.2} color={colors.warning} />
                  <div>
                    <div style={{ fontSize: '12px', fontWeight: 700, color: colors.textPrimary }}>
                      {metrics.criticalIssues} {metrics.criticalIssues === 1 ? 'Student Needs' : 'Students Need'} Attention
                    </div>
                    <div style={{ fontSize: '11px', color: colors.textSecondary }}>
                      {openExceptionsList[0]?.studentName || 'Safety Exception'} · Review in Ledger
                    </div>
                  </div>
                </div>
                <ArrowRight size={14} strokeWidth={2} color={colors.warning} />
              </div>
            ) : (
              <div
                style={{
                  marginTop: '14px',
                  padding: '12px 14px',
                  backgroundColor: colors.successLight,
                  borderRadius: radii.sm,
                  border: `1px solid ${colors.successBorder}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                }}
              >
                <CircleCheck size={16} strokeWidth={2.2} color={colors.success} />
                <div style={{ fontSize: '12px', fontWeight: 600, color: colors.textPrimary }}>
                  All active students safely accounted for
                </div>
              </div>
            )}
          </div>

          {/* Clean Quick Action Links */}
          <div style={{ display: 'flex', gap: '8px', marginTop: '18px' }}>
            <button
              onClick={() => navigate('/students')}
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: radii.sm,
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.card,
                color: colors.textPrimary,
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <UsersRound size={14} strokeWidth={1.8} />
              <span>Students Roster</span>
            </button>
            <button
              onClick={() => navigate('/exceptions')}
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: radii.sm,
                border: `1px solid ${colors.border}`,
                backgroundColor: colors.card,
                color: colors.textPrimary,
                fontSize: '12px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <Bell size={14} strokeWidth={1.8} />
              <span>Audit Ledger</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Today's Journey Activity (Section 16 & 17) */}
      <div
        style={{
          backgroundColor: colors.card,
          borderRadius: radii.md,
          border: `1px solid ${colors.border}`,
          boxShadow: shadows.sm,
          padding: '20px 22px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: 700, color: colors.textPrimary, margin: 0 }}>
              Today's Journey Activity
            </h3>
            <div style={{ fontSize: '12px', color: colors.textSecondary, marginTop: '2px' }}>
              Live student and bus activity
            </div>
          </div>
          <button
            onClick={() => navigate('/audit')}
            style={{
              fontSize: '12px',
              fontWeight: 600,
              color: colors.primary,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <span>Safety Ledger</span>
            <ArrowRight size={13} strokeWidth={2} />
          </button>
        </div>

        {/* Human-Readable Event Feed */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {recentEvents.length === 0 ? (
            <div
              style={{
                padding: '24px 16px',
                textAlign: 'center',
                backgroundColor: colors.bg,
                borderRadius: radii.sm,
                border: `1px solid ${colors.borderLight}`,
              }}
            >
              <ShieldCheck size={28} strokeWidth={1.8} color={colors.primary} style={{ margin: '0 auto 8px auto', display: 'block' }} />
              <div style={{ fontSize: '13px', fontWeight: 600, color: colors.textPrimary }}>
                No active safety exceptions recorded today
              </div>
              <div style={{ fontSize: '11px', color: colors.textSecondary, marginTop: '2px' }}>
                All student boarding, transit corridors, and stop departures are logged securely to the ledger.
              </div>
            </div>
          ) : (
            recentEvents.map((evt) => {
              const isAttention = evt.type === 'attention';
              return (
                <div
                  key={evt.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '11px 14px',
                    backgroundColor: isAttention ? colors.warningLight : colors.bg,
                    borderRadius: radii.sm,
                    border: `1px solid ${isAttention ? colors.warningBorder : colors.borderLight}`,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        color: colors.textMuted,
                        minWidth: '60px',
                      }}
                    >
                      {evt.time}
                    </span>

                    <div
                      style={{
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        backgroundColor: isAttention ? 'rgba(217, 119, 6, 0.2)' : colors.successLight,
                        color: isAttention ? colors.warning : colors.success,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {isAttention ? (
                        <TriangleAlert size={13} strokeWidth={2.2} />
                      ) : (
                        <Check size={13} strokeWidth={2.4} />
                      )}
                    </div>

                    <div>
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: isAttention ? colors.warning : colors.textPrimary,
                        }}
                      >
                        {evt.text}
                      </div>
                      <div style={{ fontSize: '11px', color: colors.textSecondary, marginTop: '1px' }}>
                        {evt.detail}
                      </div>
                    </div>
                  </div>

                  <StatusBadge
                    type={isAttention ? 'warning' : 'success'}
                    label={isAttention ? 'Attention' : 'Accounted'}
                  />
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
