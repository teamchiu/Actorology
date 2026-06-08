import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { firebaseService, type ActorHealthSummary, type ProductionCheckinSummary } from '../../services/firebaseService';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { apiClient } from '../../api/apiClient';
import { Activity, AlertTriangle, ClipboardList, LogOut, ShieldAlert, Target, Users } from 'lucide-react';
import { ACTION_LEVELS } from '../../product/actorologySystem';

function avg(values: number[]) {
  if (values.length === 0) return 0;
  return Math.round(values.reduce((sum, v) => sum + v, 0) / values.length);
}

function actorCode(userId: string) {
  if (userId.startsWith('ACT_')) return userId.toUpperCase();
  return `ACT_${userId.slice(0, 6).toUpperCase()}`;
}

function mapHealthSummary(raw: any): ActorHealthSummary | undefined {
  if (!raw) return undefined;
  return {
    injuryCount: Number(raw.injury_count ?? raw.injuryCount ?? 0),
    activeCarePlan: Boolean(raw.active_care_plan ?? raw.activeCarePlan ?? false),
    activeCarePlanCount: Number(raw.active_care_plan_count ?? raw.activeCarePlanCount ?? 0),
    baselineComplete: Boolean(raw.baseline_complete ?? raw.baselineComplete ?? false),
    healthEventCount: Number(raw.health_event_count ?? raw.healthEventCount ?? 0),
    rehabPhase: raw.rehab_phase ?? raw.rehabPhase,
    lastTreatmentAt: raw.last_treatment_at ?? raw.lastTreatmentAt,
    lastHealthEventAt: raw.last_health_event_at ?? raw.lastHealthEventAt,
    riskAreas: Array.isArray(raw.risk_areas) ? raw.risk_areas : Array.isArray(raw.riskAreas) ? raw.riskAreas : [],
    careStatus: raw.care_status ?? raw.careStatus ?? 'baseline',
  };
}


// ─── Skeleton Tile ─────────────────────────────────────────────────────────────
function SkeletonTile() {
  return (
    <div style={{ borderRadius: 18, overflow: 'hidden', minHeight: 84 }}>
      <div className="skeleton" style={{ height: '100%', minHeight: 84 }} />
    </div>
  );
}

// ─── Stat Tile with animated countup ──────────────────────────────────────────
function StatTile({ label, value, color, sub }: { label: string; value: string | number; color: string; sub?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: 'var(--bg-card)',
        padding: '18px 16px',
        borderRadius: 18,
        border: '1px solid var(--b-subtle)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{
        position: 'absolute', top: -16, right: -16,
        width: 60, height: 60, borderRadius: '50%',
        background: color, opacity: 0.06, filter: 'blur(16px)',
        pointerEvents: 'none',
      }} />
      <div style={{
        fontFamily: "'Outfit', sans-serif",
        fontSize: 30, fontWeight: 900, color,
        fontVariantNumeric: 'tabular-nums',
      }}>
        {value}
      </div>
      <div style={{
        fontFamily: "'Outfit', monospace",
        fontSize: 9, fontWeight: 800,
        color: 'var(--t-muted)',
        marginTop: 6, letterSpacing: 0,
      }}>
        {label}
      </div>
      {sub && <div style={{ fontSize: 10, color, marginTop: 3, fontWeight: 700 }}>{sub}</div>}
    </motion.div>
  );
}

// ─── Gradient Progress Bar ─────────────────────────────────────────────────────
function GroupAxisBar({ label, value, color, count }: { label: string; value: number; color: string; count: number }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 }}>
        <span style={{
          fontFamily: "'Outfit', monospace",
          fontSize: 10, fontWeight: 800,
          color: 'var(--t-muted)', letterSpacing: 0,
        }}>
          {label}
        </span>
        <span style={{ fontSize: 22, fontWeight: 900, color, fontVariantNumeric: 'tabular-nums' }}>
          {count ? value : '--'}
        </span>
      </div>
      <div className="metric-bar-track" style={{ height: 8 }}>
        <motion.div
          className="metric-bar-fill"
          initial={{ width: 0 }}
          animate={{ width: count ? `${value}%` : '0%' }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          style={{
            background: `linear-gradient(90deg, ${color}88 0%, ${color} 100%)`,
          }}
        />
      </div>
    </div>
  );
}

function actionGuidance(level: string) {
  if (level === 'Red') return ACTION_LEVELS.Red;
  if (level === 'Orange') return ACTION_LEVELS.Orange;
  if (level === 'Yellow') return ACTION_LEVELS.Yellow;
  return ACTION_LEVELS.Green;
}

const ACTION_LEVEL_LABELS = {
  Green: '정상',
  Yellow: '관리',
  Orange: '주의',
  Red: '우선확인',
} as const;

const CARE_STATUS_LABELS: Record<string, string> = {
  baseline: '기준',
  'active-care': '관리중',
  rehab: '재활',
  'history-watch': '이력관찰',
};

function numberFrom(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function actionLevelFrom(value: unknown, fallback: 'Green' | 'Yellow' | 'Orange' | 'Red'): 'Green' | 'Yellow' | 'Orange' | 'Red' {
  return value === 'Green' || value === 'Yellow' || value === 'Orange' || value === 'Red'
    ? value
    : fallback;
}

function PriorityBrief({ priority, total }: { priority: ProductionCheckinSummary[]; total: number }) {
  const top = priority.slice(0, 3);

  return (
    <section style={{
      background: 'linear-gradient(180deg, rgba(255,255,255,0.055), rgba(255,255,255,0.02))',
      border: '1px solid var(--b-subtle)',
      borderRadius: 22,
      padding: 20,
      marginBottom: 18,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <ShieldAlert size={16} color={top.length ? 'var(--c-moderate)' : 'var(--c-peak)'} />
          <h2 style={{ fontFamily: "'Outfit', monospace", fontSize: 11, fontWeight: 900, letterSpacing: '0.16em', margin: 0 }}>
            오늘 관리 우선순위
          </h2>
        </div>
        <span style={{
          fontFamily: "'Outfit', monospace",
          fontSize: 9,
          fontWeight: 900,
          color: 'var(--t-muted)',
          letterSpacing: '0.12em',
        }}>
          확인 필요 {top.length}/{total}
        </span>
      </div>

      {top.length === 0 ? (
        <div style={{
          minHeight: 74,
          borderRadius: 16,
          border: '1px solid rgba(0,242,96,0.13)',
          background: 'rgba(0,242,96,0.045)',
          padding: 16,
          display: 'flex',
          alignItems: 'center',
          color: 'var(--t-secondary)',
          fontSize: 13,
          lineHeight: 1.55,
        }}>
          지금 즉시 우선 확인이 필요한 배우는 없습니다. 체크인을 유지하고, 고부하 장면 전 늦게 올라오는 컨디션 변화를 계속 확인하세요.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {top.map((item) => {
            const level = item.metrics.actionLevel ?? 'Yellow';
            const guide = actionGuidance(level);
            const levelColor = level === 'Red' ? 'var(--c-reset)' : level === 'Orange' ? '#FF8C00' : 'var(--c-moderate)';
            const area = item.answers.focusArea && item.answers.focusArea !== 'General'
              ? item.answers.focusArea
              : item.healthSummary?.riskAreas?.[0] ?? 'General';

            return (
              <div key={item.id} style={{
                borderRadius: 16,
                border: `1px solid ${levelColor}24`,
                borderLeft: `3px solid ${levelColor}`,
                background: `${levelColor}0d`,
                padding: '14px 15px',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--t-primary)', marginBottom: 4 }}>
                      {actorCode(item.userId)}
                    </div>
                    <div style={{ fontSize: 10.5, color: 'var(--t-muted)', lineHeight: 1.5 }}>
                      {area} · 컨디션 {Math.round(item.metrics.readiness)} · 위험 {Math.round(item.metrics.sceneRisk ?? 0)}
                    </div>
                  </div>
                  <div style={{
                    color: levelColor,
                    fontSize: 10,
                    fontWeight: 900,
                    fontFamily: "'Outfit', monospace",
                    letterSpacing: '0.12em',
                    flexShrink: 0,
                  }}>
                    {ACTION_LEVEL_LABELS[level]}
                  </div>
                </div>
                <div style={{ marginTop: 9, color: 'var(--t-secondary)', fontSize: 12, lineHeight: 1.55 }}>
                  {guide.staffActionKo}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function StaffDashboard() {
  const navigate = useNavigate();
  const { user, profile, logout } = useAuthStore();
  const { activeProductionId, setActiveProductionId } = useSettingsStore();
  const [checkins, setCheckins] = useState<ProductionCheckinSummary[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      setError('');
      try {
        const apiResponse = await apiClient(`/api/staff/production/${activeProductionId}/checkins`);
        const mappedData: ProductionCheckinSummary[] = apiResponse.map((apiItem: any) => {
          const apiMetrics = apiItem.metrics ?? {};
          const apiBurden = apiMetrics.burden ?? {};
          const apiSubscores = apiMetrics.subscores ?? {};
          const apiAnswers = apiItem.answers ?? {};
          const readiness = numberFrom(apiMetrics.readiness, numberFrom(apiItem.scores?.recovery, 0));
          const sceneRisk = numberFrom(apiMetrics.scene_risk, Math.max(0, 100 - readiness));
          const strain = numberFrom(apiItem.scores?.strain, numberFrom(apiBurden.fatigue, 0));
          let actionLevel: 'Green' | 'Yellow' | 'Orange' | 'Red' = 'Green';
          if (apiItem.status === 'Focus' || readiness < 55) {
            actionLevel = 'Red';
          } else if (apiItem.status === 'Watch' || readiness < 75) {
            actionLevel = 'Orange';
          } else if (readiness < 85) {
            actionLevel = 'Yellow';
          }
          actionLevel = actionLevelFrom(apiMetrics.action_level, actionLevel);

          return {
            id: apiItem.actor_id ?? apiItem.actor_code,
            userId: apiItem.actor_id ?? apiItem.actor_code,
            actorName: apiItem.actor_name || apiItem.actor_code,
            actorEmail: apiItem.actor_email || '',
            photoURL: apiItem.photo_url || '',
            date: apiItem.last_checkin ? apiItem.last_checkin.slice(0, 10) : 'MISSING',
            productionId: activeProductionId,
            answers: {
              sleepDuration: 3,
              sleepQuality: 3,
              sleepContinuity: 3,
              wakeReadiness: 3,
              energyLevel: 3,
              perceivedRecovery: 3,
              fatigue: 3,
              muscleSoreness: 3,
              jointStiffness: 3,
              discomfortIntensity: 1,
              mentalTension: 3,
              moodStability: 3,
              focusClarity: 3,
              mentalFatigue: 3,
              hydrationStatus: 3,
              fuelingStatus: 3,
              hydrationFuel: 3,
              sceneDemand: 3,
              sceneComplexity: 3,
              illnessSignals: 1,
              painNovelty: 1,
              movementLimit: 1,
              focusArea: apiAnswers.focus_area || 'General',
              demandingScene: apiAnswers.demanding_scene || apiItem.context_sentence || 'Standard',
              painType: apiAnswers.pain_type || 'none',
              historyRelatedPain: numberFrom(apiAnswers.history_related_pain, 1),
            },
            metrics: {
              date: apiItem.last_checkin ? apiItem.last_checkin.slice(0, 10) : 'MISSING',
              readiness,
              sceneRisk,
              sceneStrain: numberFrom(apiMetrics.scene_strain, Number((sceneRisk * 0.21).toFixed(1))),
              confidence: numberFrom(apiMetrics.confidence, 70),
              actionLevel,
              status: apiItem.status === 'MISSING' ? 'OK' : apiItem.status,
              color: '',
              labels: {
                sleep: numberFrom(apiItem.scores?.sleep, numberFrom(apiSubscores.sleep_recovery, 0)),
                load: strain,
                scene: readiness,
              },
              subscores: {
                sleepRecovery: numberFrom(apiSubscores.sleep_recovery, numberFrom(apiItem.scores?.sleep, 0)),
                bodyReadiness: numberFrom(apiSubscores.body_readiness, readiness),
                mentalReadiness: numberFrom(apiSubscores.mental_readiness, readiness),
                strainReserve: numberFrom(apiSubscores.strain_reserve, Math.max(0, 100 - strain)),
                sceneTolerance: numberFrom(apiSubscores.scene_tolerance, readiness),
              },
              burden: {
                fatigue: numberFrom(apiBurden.fatigue, strain),
                pain: numberFrom(apiBurden.pain, 0),
                mental: numberFrom(apiBurden.mental, 0),
                illness: numberFrom(apiBurden.illness, 0),
                scene: numberFrom(apiBurden.scene, sceneRisk),
              },
              reportMetrics: [],
              riskFlags: [],
              inferredFields: [],
              coachingMessage: '',
              insight: '',
              answers: {} as any,
            },
            createdAt: null,
            healthSummary: mapHealthSummary(apiItem.health_summary),
          };
        });
        setCheckins(mappedData);
      } catch (err) {
        console.error('[StaffDashboard] Failed:', err);
        setError('배우 건강 신호를 불러오지 못했습니다. 스태프 권한과 Firestore 인덱스 배포 상태를 확인하세요.');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [activeProductionId]);

  const metrics      = checkins.map(item => item.metrics);
  const highPain     = checkins.filter(item => (item.metrics.burden?.pain ?? 0) >= 55);
  const highMental   = checkins.filter(item => (item.metrics.burden?.mental ?? 0) >= 55);
  const highIllness  = checkins.filter(item => (item.metrics.burden?.illness ?? 0) >= 55);
  const healthSummaries = checkins.map(item => item.healthSummary).filter((summary): summary is ActorHealthSummary => Boolean(summary));
  const activeCareCount = healthSummaries.filter(summary => summary.activeCarePlan).length;
  const rehabCount = healthSummaries.filter(summary => summary.careStatus === 'rehab').length;
  const historyWatchCount = healthSummaries.filter(summary => summary.careStatus === 'history-watch').length;
  const redAction    = checkins.filter(item => item.metrics.actionLevel === 'Red');
  const orangeAction = checkins.filter(item => item.metrics.actionLevel === 'Orange');
  const readinessAvg = avg(metrics.map(m => m.readiness));
  const sleepAvg     = avg(metrics.map(m => m.subscores?.sleepRecovery ?? m.labels.sleep));
  const bodyAvg      = avg(metrics.map(m => m.subscores?.bodyReadiness ?? 100 - m.labels.load));
  const mentalAvg    = avg(metrics.map(m => m.subscores?.mentalReadiness ?? m.readiness));
  const priority     = checkins
    .filter(item => item.metrics.actionLevel === 'Red' || item.metrics.actionLevel === 'Orange' || item.metrics.status !== 'OK')
    .sort((a, b) => (b.metrics.sceneRisk ?? 0) - (a.metrics.sceneRisk ?? 0))
    .slice(0, 8);
  const areaCounts = checkins.reduce<Record<string, number>>((acc, item) => {
    const area = item.answers.focusArea && item.answers.focusArea !== 'General' ? item.answers.focusArea : '';
    if (!area) return acc;
    acc[area] = (acc[area] ?? 0) + 1;
    return acc;
  }, {});
  const topAreas = Object.entries(areaCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const careAreaCounts = healthSummaries.reduce<Record<string, number>>((acc, summary) => {
    summary.riskAreas.forEach((area) => {
      acc[area] = (acc[area] ?? 0) + 1;
    });
    return acc;
  }, {});
  const topCareAreas = Object.entries(careAreaCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const productionIds = profile?.productionIds ?? (profile?.activeProductionId ? [profile.activeProductionId] : []);

  const handleProductionChange = async (pid: string) => {
    setActiveProductionId(pid);
    if (user) await firebaseService.updateActiveProduction(user.uid, pid);
  };

  // ── Loading skeleton ──
  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-core)', color: '#fff', padding: '40px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
          <div>
            <div className="skeleton" style={{ width: 180, height: 20, borderRadius: 8, marginBottom: 10 }} />
            <div className="skeleton" style={{ width: 120, height: 12, borderRadius: 6 }} />
          </div>
          <div className="skeleton" style={{ width: 80, height: 36, borderRadius: 10 }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
          <SkeletonTile /><SkeletonTile /><SkeletonTile /><SkeletonTile />
        </div>
        <div className="skeleton" style={{ height: 180, borderRadius: 20, marginBottom: 20 }} />
        <div className="skeleton" style={{ height: 280, borderRadius: 20 }} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-core)', color: '#fff', padding: '40px 20px 100px' }}>

      {/* ── Header ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
        <div>
          <h1 style={{
            fontFamily: "'Outfit', sans-serif",
            fontSize: 22, fontWeight: 900,
            letterSpacing: '-0.02em', margin: '0 0 6px',
          }}>
            배우 건강 모니터
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="badge badge-live">
              <motion.span
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--c-peak)', display: 'inline-block' }}
              />
              실시간
            </span>
            <span style={{ fontSize: 10, color: 'var(--t-muted)', fontWeight: 600 }}>{activeProductionId}</span>
          </div>
        </div>
        <motion.button
          whileTap={{ scale: 0.93 }}
          onClick={() => logout()}
          style={{
            background: 'rgba(255, 94, 94, 0.07)',
            border: '1px solid rgba(255, 94, 94, 0.18)',
            color: '#FF6B6B',
            borderRadius: 12, padding: '9px 14px',
            fontFamily: "'Outfit', monospace",
            fontSize: 10, fontWeight: 900,
            display: 'flex', alignItems: 'center', gap: 6,
            cursor: 'pointer',
          }}
        >
          <LogOut size={12} /> 로그아웃
        </motion.button>
      </div>

      {/* ── Error Banner ── */}
      {error && (
        <div style={{
          background: 'rgba(255,51,102,0.06)',
          border: '1px solid rgba(255,51,102,0.2)',
          borderLeft: '3px solid var(--c-reset)',
          borderRadius: 14, padding: 14, marginBottom: 20,
          color: '#FF6B8A', fontSize: 12, lineHeight: 1.55,
        }}>
          {error}
        </div>
      )}

      {/* ── Production Tabs ── */}
      {productionIds.length > 1 && (
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', marginBottom: 20, paddingBottom: 2 }}>
          {productionIds.map(pid => {
            const selected = pid === activeProductionId;
            return (
              <button
                key={pid}
                onClick={() => handleProductionChange(pid)}
                style={{
                  flex: '0 0 auto', padding: '9px 14px', borderRadius: 12,
                  border: `1px solid ${selected ? 'rgba(0,242,96,0.3)' : 'var(--b-mid)'}`,
                  background: selected ? 'rgba(0,242,96,0.07)' : 'var(--bg-card)',
                  color: selected ? 'var(--c-peak)' : 'var(--t-muted)',
                  fontFamily: "'Outfit', monospace",
                  fontSize: 10, fontWeight: 900, letterSpacing: '0.1em',
                  cursor: 'pointer',
                }}
              >
                {pid}
              </button>
            );
          })}
        </div>
      )}

      {/* ── KPI Grid ── */}
      <PriorityBrief priority={priority} total={checkins.length} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
        <StatTile label="평균 컨디션" value={checkins.length ? readinessAvg : '--'} color="var(--c-peak)" />
        <StatTile label="체크인 수" value={checkins.length} color="var(--c-info)" />
        <StatTile label="우선 확인" value={redAction.length} color="var(--c-reset)" sub={redAction.length > 0 ? '관리 검토 필요' : undefined} />
        <StatTile label="관찰 필요" value={orangeAction.length} color="#FF8C00" />
      </div>

      {/* ── Group Axes ── */}
      <section style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--b-subtle)',
        borderRadius: 22, padding: 20, marginBottom: 20,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20 }}>
          <Activity size={16} color="var(--c-peak)" />
          <h2 style={{ fontFamily: "'Outfit', monospace", fontSize: 11, fontWeight: 900, letterSpacing: '0.12em', margin: 0 }}>건강 축</h2>
        </div>
        <GroupAxisBar label="종합 컨디션" value={readinessAvg} color="var(--c-peak)" count={checkins.length} />
        <GroupAxisBar label="수면/회복" value={sleepAvg} color="var(--c-info)" count={checkins.length} />
        <GroupAxisBar label="신체 여력" value={bodyAvg} color="var(--c-moderate)" count={checkins.length} />
        <GroupAxisBar label="정서/집중 여력" value={mentalAvg} color="var(--c-purple)" count={checkins.length} />
      </section>

      {/* ── Action Monitor ── */}
      <section style={{
        background: 'var(--bg-card)',
        border: '1px solid var(--b-subtle)',
        borderRadius: 22, padding: 20, marginBottom: 20,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
          <ClipboardList size={16} color="var(--c-info)" />
          <h2 style={{ fontFamily: "'Outfit', monospace", fontSize: 11, fontWeight: 900, letterSpacing: '0.12em', margin: 0 }}>장기 관리</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 14 }}>
          {[
            ['관리중', activeCareCount, 'var(--c-info)'],
            ['재활', rehabCount, 'var(--c-peak)'],
            ['이력관찰', historyWatchCount, 'var(--c-moderate)'],
          ].map(([label, value, color]) => (
            <div key={label as string} style={{
              minHeight: 62,
              borderRadius: 14,
              border: '1px solid var(--b-subtle)',
              background: 'rgba(255,255,255,0.02)',
              padding: '12px 10px',
            }}>
              <div style={{ fontSize: 20, fontWeight: 900, color: color as string, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
              <div style={{ marginTop: 5, fontFamily: "'Outfit', monospace", fontSize: 8.5, fontWeight: 900, color: 'var(--t-muted)', letterSpacing: 0 }}>
                {label}
              </div>
            </div>
          ))}
        </div>
        {topCareAreas.length > 0 ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {topCareAreas.map(([area, count]) => (
              <span key={area} style={{
                border: '1px solid rgba(255,255,255,0.08)',
                background: 'rgba(255,255,255,0.025)',
                borderRadius: 999,
                padding: '7px 10px',
                color: 'var(--t-secondary)',
                fontSize: 10,
                fontWeight: 800,
              }}>
                {area} <span style={{ color: 'var(--t-muted)' }}>{count}</span>
              </span>
            ))}
          </div>
        ) : (
          <div style={{ color: 'var(--t-muted)', fontSize: 12, lineHeight: 1.55 }}>
            이 프로덕션에 연결된 부상 이력이나 관리 계획 기록이 아직 없습니다.
          </div>
        )}
      </section>

      <section style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
          <ShieldAlert size={16} color="var(--c-reset)" />
          <h2 style={{ fontFamily: "'Outfit', monospace", fontSize: 11, fontWeight: 900, letterSpacing: '0.12em', margin: 0 }}>위험 신호</h2>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {priority.length > 0 ? priority.map((item) => {
            const level = item.metrics.actionLevel ?? (item.metrics.status === 'Focus' ? 'Orange' : 'Yellow');
            const isRed = level === 'Red';
            const levelColor = isRed ? 'var(--c-reset)' : level === 'Orange' ? '#FF8C00' : 'var(--c-moderate)';
            const care = item.healthSummary;

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                style={{
                  background: isRed ? 'rgba(255,51,102,0.05)' : 'rgba(255,140,0,0.05)',
                  border: `1px solid ${isRed ? 'rgba(255,51,102,0.15)' : 'rgba(255,140,0,0.15)'}`,
                  borderLeft: `3px solid ${levelColor}`,
                  padding: '16px 18px',
                  borderRadius: 16,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                  <div>
                    <div style={{ fontFamily: "'Outfit', sans-serif", fontSize: 13, fontWeight: 800, marginBottom: 4 }}>
                      {actorCode(item.userId)}
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--t-muted)', lineHeight: 1.5 }}>
                      {item.date} · {item.answers.focusArea && item.answers.focusArea !== 'General' ? item.answers.focusArea : '부위 미지정'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{
                      fontFamily: "'Outfit', sans-serif",
                      fontSize: 26, fontWeight: 900, color: levelColor,
                      fontVariantNumeric: 'tabular-nums',
                    }}>
                      {Math.round(item.metrics.sceneRisk ?? (100 - item.metrics.readiness))}
                    </div>
                    <div style={{ fontFamily: "'Outfit', monospace", fontSize: 9, fontWeight: 800, color: levelColor, letterSpacing: '0.12em' }}>
                      {ACTION_LEVEL_LABELS[level]}
                    </div>
                  </div>
                </div>
                <div style={{ marginTop: 10, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                  {[
                    ['컨디션', Math.round(item.metrics.readiness)],
                    ['통증', Math.round(item.metrics.burden?.pain ?? 0)],
                    ['정서', Math.round(item.metrics.burden?.mental ?? 0)],
                    ['신뢰도', Math.round(item.metrics.confidence ?? 70)],
                  ].map(([lbl, val]) => (
                    <div key={lbl as string} style={{ fontSize: 10, color: 'var(--t-muted)' }}>
                      <span style={{ fontWeight: 700 }}>{lbl}</span>{' '}
                      <span style={{ color: 'var(--t-secondary)', fontVariantNumeric: 'tabular-nums' }}>{val}</span>
                    </div>
                  ))}
                </div>
                {care && care.careStatus !== 'baseline' && (
                  <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{
                      border: '1px solid rgba(255,255,255,0.08)',
                      background: 'rgba(255,255,255,0.025)',
                      borderRadius: 999,
                      padding: '5px 8px',
                      color: 'var(--t-secondary)',
                      fontSize: 9,
                      fontWeight: 900,
                      letterSpacing: '0.08em',
                    }}>
                      {CARE_STATUS_LABELS[care.careStatus] ?? care.careStatus}
                    </span>
                    {care.riskAreas.slice(0, 3).map(area => (
                      <span key={area} style={{
                        border: '1px solid rgba(255,255,255,0.08)',
                        background: 'rgba(255,255,255,0.02)',
                        borderRadius: 999,
                        padding: '5px 8px',
                        color: 'var(--t-muted)',
                        fontSize: 9,
                        fontWeight: 800,
                      }}>
                        {area}
                      </span>
                    ))}
                  </div>
                )}
                {profile?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => navigate(`/staff/actor/${encodeURIComponent(item.userId)}/health`)}
                    style={{
                      marginTop: 12,
                      height: 34,
                      borderRadius: 10,
                      border: '1px solid rgba(255,255,255,0.08)',
                      background: 'rgba(255,255,255,0.025)',
                      color: 'var(--t-secondary)',
                      fontFamily: "'Outfit', monospace",
                      fontSize: 9,
                      fontWeight: 900,
                      letterSpacing: '0.12em',
                      cursor: 'pointer',
                      padding: '0 12px',
                    }}
                  >
                    건강 프로필
                  </button>
                )}
              </motion.div>
            );
          }) : (
            <div style={{
              padding: '24px 20px',
              borderRadius: 16,
              background: 'var(--bg-card)',
              border: '1px solid var(--b-subtle)',
              color: 'var(--t-muted)', fontSize: 12,
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <ShieldAlert size={14} />
              최신 리포트에서 우선 확인 또는 관찰 필요 배우가 없습니다.
            </div>
          )}
        </div>
      </section>

      {/* ── Load Flags ── */}
      <section style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <AlertTriangle size={16} color="var(--c-moderate)" />
          <h2 style={{ fontFamily: "'Outfit', monospace", fontSize: 11, fontWeight: 900, letterSpacing: '0.12em', margin: 0 }}>부담 신호</h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <StatTile label="통증" value={highPain.length} color="var(--c-reset)" />
          <StatTile label="마음" value={highMental.length} color="var(--c-purple)" />
          <StatTile label="이상신호" value={highIllness.length} color="var(--c-moderate)" />
        </div>
      </section>

      {/* ── Attention Zones ── */}
      <section style={{ marginBottom: 30 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <Target size={16} color="var(--c-purple)" />
          <h2 style={{ fontFamily: "'Outfit', monospace", fontSize: 11, fontWeight: 900, letterSpacing: '0.12em', margin: 0 }}>주의 부위</h2>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {topAreas.length > 0 ? topAreas.map(([area, count]) => (
            <span key={area} style={{
              padding: '6px 12px',
              background: 'rgba(167,139,250,0.08)',
              border: '1px solid rgba(167,139,250,0.2)',
              borderRadius: 20,
              fontFamily: "'Outfit', monospace",
              fontSize: 10, fontWeight: 800, color: 'var(--c-purple)',
              letterSpacing: '0.06em',
            }}>
              {area} · {count}
            </span>
          )) : (
            <span style={{ fontSize: 12, color: 'var(--t-muted)' }}>기록된 통증 부위가 아직 없습니다.</span>
          )}
        </div>
      </section>

      {/* ── Set Summary ── */}
      <div style={{
        background: 'var(--bg-card)',
        padding: '20px', borderRadius: 20,
        border: '1px solid var(--b-subtle)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <ClipboardList size={15} color="var(--t-muted)" />
          <h3 style={{ fontFamily: "'Outfit', monospace", fontSize: 11, fontWeight: 900, letterSpacing: '0.12em', margin: 0 }}>현장 요약</h3>
        </div>
        <p style={{ fontSize: 13, color: 'var(--t-secondary)', lineHeight: 1.65, margin: 0 }}>
          {checkins.length > 0
            ? `고부하 장면 전 우선 확인 ${redAction.length}명, 관찰 필요 ${orangeAction.length}명입니다. 프로덕션 평균 컨디션은 ${readinessAvg}점입니다.`
            : '오늘 세션에 보고된 데이터가 아직 없습니다.'}
        </p>
      </div>

      {/* ── Footer ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 48, opacity: 0.12 }}>
        <Users size={12} />
        <div style={{ fontFamily: "'Outfit', monospace", fontSize: 9, fontWeight: 900, letterSpacing: '0.18em' }}>CHIU 운영 센터</div>
      </div>
    </div>
  );
}
