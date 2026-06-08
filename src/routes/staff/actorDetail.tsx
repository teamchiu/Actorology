import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ClipboardList,
  HeartPulse,
  Moon,
  ShieldAlert,
  Stethoscope,
  Target,
  User,
  Zap,
} from 'lucide-react';
import { apiClient, ApiError } from '../../api/apiClient';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import type { ActorHealthRecord, ActorHealthSummary } from '../../services/firebaseService';

type TabKey = 'today' | 'signals' | 'care' | 'history' | 'profile';

interface ActorSnapshot {
  actorId: string;
  actorCode: string;
  actorName: string;
  actorEmail: string;
  photoURL: string;
  status: 'OK' | 'Watch' | 'Focus' | 'MISSING';
  lastCheckin: string | null;
  context: string;
  answers: {
    focusArea: string;
    demandingScene: string;
    painType: string;
  };
  metrics: {
    readiness: number;
    sceneRisk: number;
    confidence: number;
    actionLevel: 'Green' | 'Yellow' | 'Orange' | 'Red';
    subscores: {
      sleepRecovery: number;
      bodyReadiness: number;
      mentalReadiness: number;
      strainReserve: number;
      sceneTolerance: number;
    };
    burden: {
      fatigue: number;
      pain: number;
      mental: number;
      illness: number;
      scene: number;
    };
    riskFlags: Array<{ id: string; severity: string; title: string }>;
  };
  healthSummary?: ActorHealthSummary;
}

function numberFrom(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function actorCode(actorId: string) {
  if (actorId.startsWith('ACT_')) return actorId.toUpperCase();
  return `ACT_${actorId.slice(0, 6).toUpperCase()}`;
}

function statusTone(status?: string) {
  if (status === 'Focus') return { label: 'Focus', color: 'var(--c-reset)', bg: 'rgba(255,116,137,0.08)' };
  if (status === 'Watch') return { label: 'Watch', color: 'var(--c-moderate)', bg: 'rgba(255,179,64,0.08)' };
  return { label: 'Ready', color: 'var(--c-peak)', bg: 'rgba(126,241,196,0.07)' };
}

function actionColor(level?: string) {
  if (level === 'Red') return 'var(--c-reset)';
  if (level === 'Orange') return '#FF8C00';
  if (level === 'Yellow') return 'var(--c-moderate)';
  return 'var(--c-peak)';
}

function mapHealthSummary(raw: any): ActorHealthSummary | undefined {
  if (!raw) return undefined;
  return {
    injuryCount: numberFrom(raw.injury_count ?? raw.injuryCount),
    activeCarePlan: Boolean(raw.active_care_plan ?? raw.activeCarePlan),
    activeCarePlanCount: numberFrom(raw.active_care_plan_count ?? raw.activeCarePlanCount),
    baselineComplete: Boolean(raw.baseline_complete ?? raw.baselineComplete),
    healthEventCount: numberFrom(raw.health_event_count ?? raw.healthEventCount),
    rehabPhase: raw.rehab_phase ?? raw.rehabPhase,
    lastTreatmentAt: raw.last_treatment_at ?? raw.lastTreatmentAt,
    lastHealthEventAt: raw.last_health_event_at ?? raw.lastHealthEventAt,
    riskAreas: Array.isArray(raw.risk_areas) ? raw.risk_areas : Array.isArray(raw.riskAreas) ? raw.riskAreas : [],
    careStatus: raw.care_status ?? raw.careStatus ?? 'baseline',
  };
}

function mapActor(apiItem: any, productionId: string): ActorSnapshot {
  const apiMetrics = apiItem.metrics ?? {};
  const apiBurden = apiMetrics.burden ?? {};
  const apiSubscores = apiMetrics.subscores ?? {};
  const apiAnswers = apiItem.answers ?? {};
  const readiness = numberFrom(apiMetrics.readiness, numberFrom(apiItem.scores?.recovery, 0));

  return {
    actorId: apiItem.actor_id ?? apiItem.actor_code,
    actorCode: apiItem.actor_code ?? actorCode(apiItem.actor_id ?? ''),
    actorName: apiItem.actor_name || apiItem.actor_code || actorCode(apiItem.actor_id ?? ''),
    actorEmail: apiItem.actor_email || '',
    photoURL: apiItem.photo_url || '',
    status: apiItem.status || 'MISSING',
    lastCheckin: apiItem.last_checkin || null,
    context: apiItem.context_sentence || '',
    answers: {
      focusArea: apiAnswers.focus_area || 'General',
      demandingScene: apiAnswers.demanding_scene || productionId,
      painType: apiAnswers.pain_type || 'none',
    },
    metrics: {
      readiness,
      sceneRisk: numberFrom(apiMetrics.scene_risk, Math.max(0, 100 - readiness)),
      confidence: numberFrom(apiMetrics.confidence, 70),
      actionLevel: apiMetrics.action_level || 'Green',
      subscores: {
        sleepRecovery: numberFrom(apiSubscores.sleep_recovery, numberFrom(apiItem.scores?.sleep, 0)),
        bodyReadiness: numberFrom(apiSubscores.body_readiness, readiness),
        mentalReadiness: numberFrom(apiSubscores.mental_readiness, readiness),
        strainReserve: numberFrom(apiSubscores.strain_reserve, readiness),
        sceneTolerance: numberFrom(apiSubscores.scene_tolerance, readiness),
      },
      burden: {
        fatigue: numberFrom(apiBurden.fatigue),
        pain: numberFrom(apiBurden.pain),
        mental: numberFrom(apiBurden.mental),
        illness: numberFrom(apiBurden.illness),
        scene: numberFrom(apiBurden.scene),
      },
      riskFlags: Array.isArray(apiMetrics.risk_flags) ? apiMetrics.risk_flags : [],
    },
    healthSummary: mapHealthSummary(apiItem.health_summary),
  };
}

function Avatar({ src, name, size = 76 }: { src?: string; name: string; size?: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.24),
        overflow: 'hidden',
        display: 'grid',
        placeItems: 'center',
        flexShrink: 0,
        background: 'linear-gradient(180deg, rgba(255,255,255,0.14), rgba(255,255,255,0.04))',
        border: '1px solid rgba(255,255,255,0.14)',
      }}
    >
      {src ? (
        <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <span style={{ fontSize: Math.round(size * 0.34), fontWeight: 900, color: 'var(--t-primary)' }}>
          {(name || 'A').slice(0, 1).toUpperCase()}
        </span>
      )}
    </div>
  );
}

function ScoreRing({ value, color }: { value: number; color: string }) {
  const size = 144;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (Math.max(0, Math.min(100, value)) / 100) * circumference;

  return (
    <div style={{ position: 'relative', width: size, height: size, margin: '0 auto' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ strokeDasharray: `0 ${circumference}` }}
          animate={{ strokeDasharray: `${dash} ${circumference - dash}` }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <div>
          <div style={{ fontSize: 38, fontWeight: 900, color: 'var(--t-primary)', lineHeight: 1 }}>
            {Math.round(value)}
          </div>
          <div className="instrument-label" style={{ marginTop: 5 }}>/100</div>
        </div>
      </div>
    </div>
  );
}

function Panel({ title, icon: Icon, children, action }: { title: string; icon: typeof HeartPulse; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="tactile-panel" style={{ padding: 18, marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Icon size={16} color="var(--c-info)" />
          <h2 style={{ margin: 0, fontSize: 13, fontWeight: 900, color: 'var(--t-primary)' }}>{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function SignalBar({ label, value, tone, icon: Icon, lowerIsBetter = false }: {
  label: string;
  value: number;
  tone: string;
  icon: typeof HeartPulse;
  lowerIsBetter?: boolean;
}) {
  const displayValue = Math.round(value);
  const status = lowerIsBetter
    ? displayValue >= 70 ? '높음' : displayValue >= 45 ? '주의' : '낮음'
    : displayValue >= 75 ? '좋음' : displayValue >= 55 ? '주의' : '낮음';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '22px 1fr 42px', gap: 10, alignItems: 'center' }}>
      <Icon size={16} color="var(--t-muted)" />
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 7 }}>
          <span style={{ fontSize: 12, fontWeight: 850, color: 'var(--t-secondary)' }}>{label}</span>
          <span style={{ fontSize: 11, fontWeight: 900, color: tone }}>{displayValue}</span>
        </div>
        <div className="metric-bar-track" style={{ height: 7 }}>
          <motion.div
            className="metric-bar-fill"
            initial={{ width: 0 }}
            animate={{ width: `${Math.max(0, Math.min(100, displayValue))}%` }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            style={{ background: tone }}
          />
        </div>
      </div>
      <div style={{ fontSize: 10, fontWeight: 900, color: tone, textAlign: 'right' }}>{status}</div>
    </div>
  );
}

function SummaryTile({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div style={{
      minHeight: 76,
      borderRadius: 14,
      border: '1px solid var(--b-subtle)',
      background: 'rgba(255,255,255,0.02)',
      padding: '13px 11px',
    }}>
      <div style={{ fontSize: 24, fontWeight: 900, color, fontVariantNumeric: 'tabular-nums' }}>{value}</div>
      <div className="instrument-label" style={{ marginTop: 6 }}>{label}</div>
    </div>
  );
}

export default function StaffActorDetailPage() {
  const { actorId = '' } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuthStore();
  const { activeProductionId } = useSettingsStore();
  const decodedActorId = decodeURIComponent(actorId);
  const [actor, setActor] = useState<ActorSnapshot | null>(null);
  const [healthRecord, setHealthRecord] = useState<ActorHealthRecord | null>(null);
  const [healthRestricted, setHealthRestricted] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('today');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadActor() {
      setLoading(true);
      setError('');
      setHealthRestricted(false);
      try {
        const productionId = activeProductionId || profile?.activeProductionId || profile?.productionIds?.[0] || '';
        if (!productionId) throw new Error('NO_PRODUCTION');

        const apiResponse = await apiClient(`/api/staff/production/${encodeURIComponent(productionId)}/checkins`);
        if (cancelled) return;

        const mapped = apiResponse.map((item: any) => mapActor(item, productionId));
        const found = mapped.find((item: ActorSnapshot) => item.actorId === decodedActorId || item.actorCode === decodedActorId);
        if (!found) {
          setActor(null);
          setError('선택한 배우의 오늘 체크인 데이터를 찾지 못했습니다.');
          return;
        }

        setActor(found);

        try {
          const healthResponse = await apiClient(`/api/staff/actor/${encodeURIComponent(found.actorId)}/health-record`);
          if (!cancelled) setHealthRecord(healthResponse.record ?? null);
        } catch (err) {
          if (!cancelled) {
            setHealthRecord(null);
            setHealthRestricted(err instanceof ApiError && err.status === 403);
          }
        }
      } catch (err: any) {
        if (!cancelled) setError(err?.message || '배우 정보를 불러오지 못했습니다.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadActor();
    return () => { cancelled = true; };
  }, [activeProductionId, decodedActorId, profile?.activeProductionId, profile?.productionIds]);

  const tone = statusTone(actor?.status);
  const riskFlags = actor?.metrics.riskFlags ?? [];
  const healthSummary = actor?.healthSummary;
  const canEditHealth = profile?.role === 'admin';

  const careItems = useMemo(() => {
    const recordPlans = healthRecord?.carePlans?.filter(plan => plan.status === 'active') ?? [];
    if (recordPlans.length > 0) {
      return recordPlans.slice(0, 3).map(plan => ({
        title: plan.title || '관리 플랜',
        detail: [...(plan.focusAreas ?? []), ...(plan.dailyActions ?? []).slice(0, 1)].filter(Boolean).join(' · ') || '세부 액션 확인',
      }));
    }

    if (!actor) return [];
    const level = actor.metrics.actionLevel;
    if (level === 'Red' || level === 'Orange') {
      return [
        { title: '촬영 강도 조정', detail: '반복 액션과 고강도 장면 전 스태프 확인' },
        { title: '부위 체크', detail: actor.answers.focusArea !== 'General' ? `${actor.answers.focusArea} 가동성/통증 범위 확인` : '불편 부위 사전 확인' },
        { title: '회복 블록', detail: '대기 시간 중 수분, 호흡, 가벼운 리셋' },
      ];
    }
    return [
      { title: '일반 케어 유지', detail: '워밍업과 수분 보충 유지' },
      { title: '체크인 지속', detail: '상태 변화가 있으면 즉시 기록' },
    ];
  }, [actor, healthRecord]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-core)', color: 'var(--t-muted)', padding: '84px 18px 110px' }}>
        <div className="skeleton" style={{ height: 132, borderRadius: 20, marginBottom: 14 }} />
        <div className="skeleton" style={{ height: 250, borderRadius: 20, marginBottom: 14 }} />
        <div className="skeleton" style={{ height: 190, borderRadius: 20 }} />
      </div>
    );
  }

  if (!actor) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-core)', color: 'var(--t-primary)', padding: '84px 18px 110px' }}>
        <button type="button" onClick={() => navigate(-1)} style={iconButtonStyle} aria-label="뒤로">
          <ArrowLeft size={16} />
        </button>
        <div className="tactile-panel" style={{ marginTop: 18, padding: 24, color: 'var(--t-secondary)', lineHeight: 1.6 }}>
          {error || '배우 정보를 찾지 못했습니다.'}
        </div>
      </div>
    );
  }

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'today', label: '오늘' },
    { key: 'signals', label: '신호' },
    { key: 'care', label: '케어' },
    { key: 'history', label: '히스토리' },
    { key: 'profile', label: '프로필' },
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-core)', color: 'var(--t-primary)', padding: '84px 18px 112px' }}>
      <header style={{ marginBottom: 18 }}>
        <button type="button" onClick={() => navigate(-1)} style={iconButtonStyle} aria-label="뒤로">
          <ArrowLeft size={16} />
        </button>
        <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginTop: 18 }}>
          <Avatar src={actor.photoURL} name={actor.actorName} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: 27, fontWeight: 900, color: 'var(--t-primary)' }}>
                {actor.actorName}
              </h1>
              <span style={{
                borderRadius: 8,
                padding: '5px 8px',
                background: tone.bg,
                color: tone.color,
                fontSize: 10,
                fontWeight: 900,
              }}>
                {tone.label}
              </span>
            </div>
            <div style={{ marginTop: 6, color: 'var(--t-muted)', fontSize: 12, lineHeight: 1.5 }}>
              {actor.actorCode}{actor.actorEmail ? ` · ${actor.actorEmail}` : ''}
            </div>
            <div style={{ marginTop: 4, color: 'rgba(248,247,243,0.38)', fontSize: 11 }}>
              체크인 {actor.lastCheckin ? new Date(actor.lastCheckin).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }) : '없음'}
            </div>
          </div>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, marginBottom: 16 }}>
        {tabs.map(tab => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`tactile-control ${active ? 'is-active' : ''}`}
              style={{ minHeight: 38, cursor: 'pointer', fontSize: 10, fontWeight: 900, color: active ? 'var(--t-primary)' : 'var(--t-muted)' }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'today' && (
        <>
          <Panel title="Scene-Ready Score" icon={HeartPulse}>
            <ScoreRing value={actor.metrics.readiness} color={tone.color} />
            <div style={{ textAlign: 'center', marginTop: 10 }}>
              <span style={{ color: tone.color, fontSize: 13, fontWeight: 900 }}>{tone.label}</span>
              <span style={{ color: 'var(--t-muted)', fontSize: 12, marginLeft: 10 }}>신뢰도 {Math.round(actor.metrics.confidence)}%</span>
            </div>
          </Panel>

          <Panel title="오늘 주요 신호" icon={ActivityIcon}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <SignalBar label="수면 회복" value={actor.metrics.subscores.sleepRecovery} tone="var(--c-info)" icon={Moon} />
              <SignalBar label="피로 부담" value={actor.metrics.burden.fatigue} tone="var(--c-moderate)" icon={Zap} lowerIsBetter />
              <SignalBar label="통증/불편" value={actor.metrics.burden.pain} tone="var(--c-reset)" icon={ShieldAlert} lowerIsBetter />
              <SignalBar label="장면 부담" value={actor.metrics.burden.scene} tone="#FF8C00" icon={Target} lowerIsBetter />
            </div>
          </Panel>
        </>
      )}

      {activeTab === 'signals' && (
        <Panel title="신호 분석" icon={ShieldAlert}>
          {riskFlags.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {riskFlags.map(flag => (
                <div key={`${flag.id}-${flag.title}`} style={{
                  borderRadius: 14,
                  border: `1px solid ${flag.severity === 'high' ? 'rgba(255,116,137,0.22)' : 'rgba(255,179,64,0.2)'}`,
                  background: flag.severity === 'high' ? 'rgba(255,116,137,0.055)' : 'rgba(255,179,64,0.055)',
                  padding: '13px 14px',
                }}>
                  <div style={{ color: flag.severity === 'high' ? 'var(--c-reset)' : 'var(--c-moderate)', fontSize: 12, fontWeight: 900 }}>
                    {flag.title}
                  </div>
                  <div style={{ marginTop: 6, color: 'var(--t-muted)', fontSize: 11, lineHeight: 1.55 }}>
                    {flag.severity === 'high' ? '즉시 확인이 필요한 신호입니다.' : '촬영 전 확인하면 좋은 신호입니다.'}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, color: 'var(--t-muted)', fontSize: 12, lineHeight: 1.6 }}>
              현재 리포트 기준으로 즉시 확인할 위험 신호는 없습니다.
            </p>
          )}
        </Panel>
      )}

      {activeTab === 'care' && (
        <Panel
          title="권장 케어"
          icon={Stethoscope}
          action={canEditHealth && (
            <button type="button" onClick={() => navigate(`/staff/actor/${encodeURIComponent(actor.actorId)}/health`)} style={smallButtonStyle}>
              기록 편집
            </button>
          )}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {careItems.map((item, index) => (
              <div key={`${item.title}-${index}`} style={{
                display: 'grid',
                gridTemplateColumns: '24px 1fr',
                gap: 10,
                borderRadius: 14,
                background: 'rgba(255,255,255,0.025)',
                border: '1px solid var(--b-subtle)',
                padding: 13,
              }}>
                <div style={{ width: 22, height: 22, borderRadius: 8, display: 'grid', placeItems: 'center', background: `${actionColor(actor.metrics.actionLevel)}18`, color: actionColor(actor.metrics.actionLevel), fontSize: 11, fontWeight: 900 }}>
                  {index + 1}
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 900, color: 'var(--t-primary)' }}>{item.title}</div>
                  <div style={{ marginTop: 5, fontSize: 11, color: 'var(--t-muted)', lineHeight: 1.5 }}>{item.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {activeTab === 'history' && (
        <Panel title="히스토리" icon={ClipboardList}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 9, marginBottom: 14 }}>
            <SummaryTile label="부상 이력" value={healthSummary?.injuryCount ?? '--'} color="var(--c-moderate)" />
            <SummaryTile label="케어 플랜" value={healthSummary?.activeCarePlanCount ?? '--'} color="var(--c-info)" />
            <SummaryTile label="건강 이벤트" value={healthSummary?.healthEventCount ?? '--'} color="var(--c-purple)" />
            <SummaryTile label="관리 상태" value={healthSummary?.careStatus ?? '--'} color="var(--c-peak)" />
          </div>
          {healthRestricted && (
            <p style={{ margin: 0, color: 'var(--t-muted)', fontSize: 12, lineHeight: 1.6 }}>
              상세 건강 기록은 관리자 권한에서만 확인할 수 있습니다. 스태프 화면에는 작업에 필요한 요약 신호만 표시됩니다.
            </p>
          )}
        </Panel>
      )}

      {activeTab === 'profile' && (
        <Panel title="프로필" icon={User}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <ProfileRow label="배우 코드" value={actor.actorCode} />
            <ProfileRow label="이름" value={actor.actorName} />
            <ProfileRow label="이메일" value={actor.actorEmail || '미등록'} />
            <ProfileRow label="주요 부위" value={(healthSummary?.riskAreas ?? []).join(', ') || actor.answers.focusArea || '없음'} />
            <ProfileRow label="오늘 장면" value={actor.answers.demandingScene || 'Standard'} />
          </div>
        </Panel>
      )}
    </div>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 14, paddingBottom: 11, borderBottom: '1px solid var(--b-subtle)' }}>
      <span className="instrument-label">{label}</span>
      <span style={{ color: 'var(--t-secondary)', fontSize: 12, fontWeight: 800, textAlign: 'right', lineHeight: 1.4 }}>{value}</span>
    </div>
  );
}

const ActivityIcon = HeartPulse;

const iconButtonStyle: CSSProperties = {
  width: 38,
  height: 38,
  borderRadius: 10,
  border: '1px solid var(--b-subtle)',
  background: 'rgba(255,255,255,0.025)',
  color: 'var(--t-secondary)',
  display: 'grid',
  placeItems: 'center',
  cursor: 'pointer',
};

const smallButtonStyle: CSSProperties = {
  height: 30,
  borderRadius: 9,
  border: '1px solid rgba(255,255,255,0.1)',
  background: 'rgba(255,255,255,0.035)',
  color: 'var(--t-secondary)',
  fontSize: 10,
  fontWeight: 900,
  padding: '0 10px',
  cursor: 'pointer',
};
