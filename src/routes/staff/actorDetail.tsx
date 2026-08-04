/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Activity, CalendarDays, ChevronDown, ShieldAlert, Stethoscope, User } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiClient, ApiError } from '../../api/apiClient';
import { firebaseService } from '../../services/firebaseService';
import {
  EmptyPanel,
  MetricCard,
  SceneBadge,
  SectionHeader,
  toneFromAction,
  toneFromStatus,
} from '../../components/chiu/SceneReadyKit';
import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import type { ActorHealthRecord, ActorHealthSummary } from '../../types';

type ActionLevel = 'Green' | 'Yellow' | 'Orange' | 'Red';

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
    actionLevel: ActionLevel;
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
  };
  healthSummary?: ActorHealthSummary;
}

interface ActorTrendPoint {
  date: string;
  label: string;
  recovery: number;
  fatigue: number;
  mental: number;
  body: number;
  scene: number;
}

const actionLabelKo: Record<ActionLevel, string> = {
  Green: '일반 관리',
  Yellow: '회복 확인',
  Orange: '부담 검토',
  Red: '즉시 확인',
};

function numberFrom(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function average(values: number[]) {
  return values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;
}

function actorCode(actorId: string) {
  if (actorId.startsWith('ACT_')) return actorId.toUpperCase();
  return `ACT_${actorId.slice(0, 6).toUpperCase()}`;
}

function normalizeActionLevel(value: unknown, readiness: number): ActionLevel {
  if (value === 'Green' || value === 'Yellow' || value === 'Orange' || value === 'Red') return value;
  if (readiness < 55) return 'Red';
  if (readiness < 75) return 'Orange';
  if (readiness < 85) return 'Yellow';
  return 'Green';
}

interface ApiHealthSummary {
  injury_count?: number; injuryCount?: number;
  active_care_plan?: boolean; activeCarePlan?: boolean;
  active_care_plan_count?: number; activeCarePlanCount?: number;
  baseline_complete?: boolean; baselineComplete?: boolean;
  health_event_count?: number; healthEventCount?: number;
  rehab_phase?: any; rehabPhase?: any;
  last_treatment_at?: string; lastTreatmentAt?: string;
  last_health_event_at?: string; lastHealthEventAt?: string;
  risk_areas?: string[]; riskAreas?: string[];
  care_status?: any; careStatus?: any;
}

function mapHealthSummary(raw: ApiHealthSummary | undefined | null): ActorHealthSummary | undefined {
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

interface ApiActorItem {
  actor_id?: string; actor_code?: string; actor_name?: string; actor_email?: string; photo_url?: string;
  status?: 'OK' | 'Watch' | 'Focus' | 'MISSING'; last_checkin?: string; context_sentence?: string;
  answers?: any; metrics?: any; scores?: any;
  health_summary?: ApiHealthSummary;
  [key: string]: any;
}

function mapActor(apiItem: ApiActorItem, productionId: string): ActorSnapshot {
  const apiMetrics = apiItem.metrics ?? {};
  const apiBurden = apiMetrics.burden ?? {};
  const apiSubscores = apiMetrics.subscores ?? {};
  const apiAnswers = apiItem.answers ?? {};
  const readiness = numberFrom(apiMetrics.readiness, numberFrom(apiItem.scores?.recovery, 0));
  const focusArea = apiAnswers.focus_area || apiAnswers.focusArea || '전신';

  return {
    actorId: apiItem.actor_id ?? apiItem.actor_code ?? 'UNKNOWN',
    actorCode: apiItem.actor_code ?? actorCode(apiItem.actor_id ?? ''),
    actorName: apiItem.actor_name || apiItem.actor_code || actorCode(apiItem.actor_id ?? ''),
    actorEmail: apiItem.actor_email || '',
    photoURL: apiItem.photo_url || '',
    status: apiItem.status || 'MISSING',
    lastCheckin: apiItem.last_checkin || null,
    context: apiItem.context_sentence || '',
    answers: {
      focusArea: focusArea === 'General' ? '전신' : focusArea,
      demandingScene: apiAnswers.demanding_scene || apiAnswers.demandingScene || productionId,
      painType: apiAnswers.pain_type || apiAnswers.painType || 'none',
    },
    metrics: {
      readiness,
      sceneRisk: numberFrom(apiMetrics.scene_risk, Math.max(0, 100 - readiness)),
      actionLevel: normalizeActionLevel(apiMetrics.action_level || apiMetrics.actionLevel, readiness),
      subscores: {
        sleepRecovery: numberFrom(apiSubscores.sleep_recovery ?? apiSubscores.sleepRecovery, numberFrom(apiItem.scores?.sleep, 0)),
        bodyReadiness: numberFrom(apiSubscores.body_readiness ?? apiSubscores.bodyReadiness, readiness),
        mentalReadiness: numberFrom(apiSubscores.mental_readiness ?? apiSubscores.mentalReadiness, readiness),
        strainReserve: numberFrom(apiSubscores.strain_reserve ?? apiSubscores.strainReserve, readiness),
        sceneTolerance: numberFrom(apiSubscores.scene_tolerance ?? apiSubscores.sceneTolerance, readiness),
      },
      burden: {
        fatigue: numberFrom(apiBurden.fatigue),
        pain: numberFrom(apiBurden.pain),
        mental: numberFrom(apiBurden.mental),
        illness: numberFrom(apiBurden.illness),
        scene: numberFrom(apiBurden.scene),
      },
    },
    healthSummary: mapHealthSummary(apiItem.health_summary ?? apiItem.healthSummary as ApiHealthSummary),
  };
}

function trendPointFrom(item: ApiActorItem): ActorTrendPoint | null {
  const metrics = item.metrics ?? {};
  const answers = item.answers ?? metrics.answers ?? {};
  const date = String(item.date || metrics.date || '');
  if (!date) return null;
  const sleepRecovery = numberFrom(metrics.subscores?.sleepRecovery ?? metrics.subscores?.sleep_recovery ?? metrics.labels?.sleep);
  const bodyReadiness = numberFrom(metrics.subscores?.bodyReadiness ?? metrics.subscores?.body_readiness ?? metrics.readiness);
  const mentalReadiness = numberFrom(metrics.subscores?.mentalReadiness ?? metrics.subscores?.mental_readiness ?? metrics.readiness);
  return {
    date,
    label: date.slice(5),
    recovery: Math.round(sleepRecovery),
    fatigue: Math.round(numberFrom(metrics.burden?.fatigue, numberFrom(answers.fatigue) * 20)),
    mental: Math.round(Math.max(numberFrom(metrics.burden?.mental), 100 - mentalReadiness)),
    body: Math.round(Math.max(numberFrom(metrics.burden?.pain), 100 - bodyReadiness)),
    scene: Math.round(numberFrom(metrics.burden?.scene, numberFrom(answers.sceneDemand ?? answers.scene_demand) * 20)),
  };
}

function displayArea(actor: ActorSnapshot) {
  if (actor.answers.focusArea && actor.answers.focusArea !== 'General') return actor.answers.focusArea;
  return actor.healthSummary?.riskAreas?.[0] || '전신';
}

function resetPlan(actor: ActorSnapshot) {
  const level = actor.metrics.actionLevel;
  const area = displayArea(actor);
  if (level === 'Red' || level === 'Orange') {
    return [
      { title: '촬영 전 확인', detail: '강한 장면 전에 현재 상태와 장면 부담을 직접 확인합니다.' },
      { title: `${area} 체크`, detail: '불편감 범위, 움직임 제한, 반복 동작 부담을 확인합니다.' },
      { title: '부담 조정', detail: '반복 횟수, 대체 동선, 장면 사이 회복 시간을 조율합니다.' },
    ];
  }
  if (level === 'Yellow') {
    return [
      { title: '3분 Reset', detail: '호흡, 수분, 가벼운 순환 루틴을 장면 전에 넣습니다.' },
      { title: `${area} 확인`, detail: '부담 부위를 짧게 확인하고 피드백을 맞춥니다.' },
      { title: '장면 사이 회복', detail: '긴 대기 후 바로 강한 장면에 들어가지 않도록 합니다.' },
    ];
  }
  return [
    { title: '상태 유지', detail: '현재 준비 루틴을 유지합니다.' },
    { title: '가벼운 순환', detail: '대기 중 짧은 움직임과 수분 보충을 유지합니다.' },
  ];
}

function signalReasons(actor: ActorSnapshot) {
  const reasons = [
    { label: '피로 부담', value: actor.metrics.burden.fatigue, lowerIsBetter: true },
    { label: '심리 부담', value: actor.metrics.burden.mental, lowerIsBetter: true },
    { label: '촬영 부담', value: actor.metrics.burden.scene, lowerIsBetter: true },
    { label: '수면 후 회복', value: actor.metrics.subscores.sleepRecovery, lowerIsBetter: false },
    { label: '신체 부담', value: actor.metrics.burden.pain, lowerIsBetter: true },
  ];
  return reasons.sort((a, b) => {
    const av = a.lowerIsBetter ? a.value : 100 - a.value;
    const bv = b.lowerIsBetter ? b.value : 100 - b.value;
    return bv - av;
  });
}

function statusText(actor: ActorSnapshot) {
  const level = actor.metrics.actionLevel;
  if (actor.status === 'MISSING') return '오늘 데일리 체크가 아직 없습니다';
  if (level === 'Red') return '즉시 확인이 필요합니다';
  if (level === 'Orange') return '촬영 전 부담 검토가 필요합니다';
  if (level === 'Yellow') return '회복 루틴과 부담 확인이 필요합니다';
  return '일반 관리로 진행 가능합니다';
}

function burdenTone(value: number) {
  return value >= 70 ? 'focus' : value >= 45 ? 'watch' : 'ready';
}

function recoveryTone(value: number) {
  return value >= 75 ? 'ready' : value >= 55 ? 'watch' : 'focus';
}

function careStatusLabel(value?: string) {
  if (value === 'active-care') return '케어 진행';
  if (value === 'rehab') return '복귀 관리';
  if (value === 'history-watch') return '이력 관찰';
  return '기본 관리';
}

const healthEventTypeLabels: Record<string, string> = {
  'annual-checkup': '건강검진',
  'clinic-visit': '병원 방문',
  illness: '질환',
  injury: '부상',
  'medication-change': '약 변경',
  other: '기타',
};

function healthBaselineHighlights(record: ActorHealthRecord | null) {
  const baseline = record?.baseline;
  if (!baseline) return [];
  const notes = baseline.itemNotes ?? {};
  return [
    baseline.currentStatus === 'concern' && { label: '현재 상태', value: [baseline.currentSymptoms, notes.currentStatus].filter(Boolean).join(' · ') || '확인 필요' },
    baseline.exertionalWarningSigns?.some((item) => item !== '해당 없음') && { label: '활동 안전', value: [...(baseline.exertionalWarningSigns ?? []).filter((item) => item !== '해당 없음'), notes.exertionalSafety].filter(Boolean).join(' · ') },
    baseline.recurringPainStatus === 'present' && { label: '반복 불편', value: [...(baseline.recurringPainAreas ?? []), notes.recurringPain].filter(Boolean).join(' · ') || '있음' },
    baseline.significantHistoryStatus === 'present' && { label: '주요 이력', value: [baseline.medicalHistory, notes.significantHistory].filter(Boolean).join(' · ') || '있음' },
    baseline.medicalStatus === 'present' && { label: '질환·약·알레르기', value: [baseline.chronicConditions, baseline.medications, baseline.allergies, notes.medical].filter(Boolean).join(' · ') || '있음' },
    baseline.workStatus === 'present' && { label: '촬영·훈련 주의', value: [baseline.recentLoadChanges, baseline.workLimitations, notes.workLoad].filter(Boolean).join(' · ') || '있음' },
    baseline.recoveryFactors?.some((item) => item !== '해당 없음') && { label: '회복 요인', value: [...(baseline.recoveryFactors ?? []).filter((item) => item !== '해당 없음'), notes.recovery].filter(Boolean).join(' · ') },
  ].filter((item): item is { label: string; value: string } => Boolean(item && item.value));
}

function Avatar({ src, name }: { src?: string; name: string }) {
  return (
    <div className="chiu-avatar" style={{ width: 64, height: 64, fontSize: 22 }}>
      {src ? <img src={src} alt="" /> : (name || 'A').slice(0, 1).toUpperCase()}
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
  const [trend, setTrend] = useState<ActorTrendPoint[]>([]);
  const [healthRecord, setHealthRecord] = useState<ActorHealthRecord | null>(null);
  const [healthRestricted, setHealthRestricted] = useState(false);
  const [healthExpanded, setHealthExpanded] = useState(false);
  const [trendExpanded, setTrendExpanded] = useState(false);
  const [trendPeriod, setTrendPeriod] = useState<7 | 28>(7);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function loadActor() {
      setLoading(true);
      setError('');
      setHealthRestricted(false);
      try {
        const profileProductionIds = profile?.productionIds ?? [];
        const isTeamChiu = profile?.role === 'admin' || profile?.role === 'staff' || profile?.role === 'trainer';
        const productionId = activeProductionId && activeProductionId !== 'DEFAULT_PROD' && isTeamChiu
          ? activeProductionId
          : profile?.activeProductionId || profileProductionIds[0] || '';
        if (!productionId) throw new Error('NO_PRODUCTION');

        const apiResponse = await apiClient(`/api/staff/production/${encodeURIComponent(productionId)}/checkins`);
        if (cancelled) return;
        const mapped = apiResponse.map((item: ApiActorItem) => mapActor(item, productionId));
        const found = mapped.find((item: ActorSnapshot) => item.actorId === decodedActorId || item.actorCode === decodedActorId);
        if (!found) {
          setActor(null);
          setError('오늘 체크 데이터에서 해당 배우를 찾지 못했습니다.');
          return;
        }
        setActor(found);
        setTrend([]);

        try {
          const trendResponse = await apiClient(`/api/staff/actor/${encodeURIComponent(found.actorId)}/checkins?productionId=${encodeURIComponent(productionId)}&days=28`);
          if (!cancelled) {
            const points = Array.isArray(trendResponse.items)
              ? trendResponse.items.map(trendPointFrom).filter((point: ActorTrendPoint | null): point is ActorTrendPoint => Boolean(point))
              : [];
            setTrend(points);
          }
        } catch {
          if (!cancelled) setTrend([]);
        }

        try {
          const healthResponse = await apiClient(`/api/staff/actor/${encodeURIComponent(found.actorId)}/health-record?productionId=${encodeURIComponent(productionId)}`);
          if (!cancelled) {
            const record = healthResponse.record as ActorHealthRecord | null;
            setHealthRecord(record ? {
              ...record,
              healthEvents: (record.healthEvents ?? []).filter((event) => event.visibility !== 'private'),
            } : null);
          }
        } catch (err) {
          if (!cancelled) {
            if (err instanceof ApiError && err.status === 403) {
              try {
                const sharedRecord = await firebaseService.getActorSharedHealthRecord(found.actorId);
                if (!cancelled) {
                  setHealthRecord(sharedRecord);
                  setHealthRestricted(!sharedRecord);
                }
              } catch {
                if (!cancelled) {
                  setHealthRecord(null);
                  setHealthRestricted(true);
                }
              }
            } else {
              setHealthRecord(null);
            }
          }
        }
      } catch (err: unknown) {
        const e = err as Error;
        if (!cancelled) setError(e?.message || '배우 정보를 불러오지 못했습니다.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadActor();
    return () => { cancelled = true; };
  }, [activeProductionId, decodedActorId, profile?.activeProductionId, profile?.productionIds, profile?.role]);

  const resetItems = useMemo(() => actor ? resetPlan(actor) : [], [actor]);
  const reasons = useMemo(() => actor ? signalReasons(actor) : [], [actor]);
  const canEditHealth = profile?.role === 'admin';
  const baselineHighlights = useMemo(() => healthBaselineHighlights(healthRecord), [healthRecord]);
  const visibleHealthEvents = useMemo(() => [...(healthRecord?.healthEvents ?? [])].sort((a, b) => b.date.localeCompare(a.date)), [healthRecord]);
  const visibleTrend = useMemo(() => trend.slice(-trendPeriod).map((point) => ({
    ...point,
    burden: average([point.fatigue, point.mental, point.body, point.scene]),
  })), [trend, trendPeriod]);
  const trendSummary = useMemo(() => {
    const recent = visibleTrend.slice(-3);
    return {
      recovery: average(recent.map((point) => point.recovery)),
      burden: average(recent.map((point) => point.burden)),
    };
  }, [visibleTrend]);
  const trendHeadline = useMemo(() => {
    if (visibleTrend.length < 2) return '기록이 쌓이면 변화가 표시됩니다';
    const previous = visibleTrend[visibleTrend.length - 2];
    const latest = visibleTrend[visibleTrend.length - 1];
    const recoveryDelta = latest.recovery - previous.recovery;
    const burdenDelta = latest.burden - previous.burden;
    if (recoveryDelta <= -5) return '최근 회복이 낮아지는 흐름입니다';
    if (burdenDelta >= 5) return '최근 부담이 높아지는 흐름입니다';
    if (recoveryDelta >= 5 || burdenDelta <= -5) return '최근 상태가 회복되는 흐름입니다';
    return '최근 상태가 큰 변화 없이 유지되고 있습니다';
  }, [visibleTrend]);

  if (loading) {
    return (
      <main className="chiu-screen with-top-nav" lang="ko">
        <div className="chiu-page">
          <div className="skeleton" style={{ height: 156, borderRadius: 8, marginBottom: 14 }} />
          <div className="skeleton" style={{ height: 280, borderRadius: 8 }} />
        </div>
      </main>
    );
  }

  if (!actor) {
    return (
      <main className="chiu-screen with-top-nav" lang="ko">
        <div className="chiu-page">
          <button type="button" className="chiu-icon-btn" onClick={() => navigate(-1)} aria-label="뒤로">
            <ArrowLeft size={16} />
          </button>
          <div style={{ marginTop: 18 }}>
            <EmptyPanel title="배우 정보를 찾지 못했습니다" body={error || '오늘 체크 데이터가 없거나 접근 권한이 없습니다.'} />
          </div>
        </div>
      </main>
    );
  }

  const actionTone = toneFromAction(actor.metrics.actionLevel);
  const statusTone = toneFromStatus(actor.status);
  const area = displayArea(actor);
  const lastCheck = actor.lastCheckin
    ? new Date(actor.lastCheckin).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
    : '기록 없음';

  return (
    <main className="chiu-screen with-top-nav" lang="ko">
      <div className="chiu-page">
        <SectionHeader
          eyebrow="배우 운영 상세"
          title={actor.actorName}
          action={
            <button type="button" className="chiu-icon-btn" onClick={() => navigate(-1)} aria-label="뒤로">
              <ArrowLeft size={16} />
            </button>
          }
        />

        <section className="staff-actor-hero staff-actor-overview">
          <article className="staff-actor-profile-tile">
            <Avatar src={actor.photoURL} name={actor.actorName} />
            <div>
              <div className="staff-badge-row">
                <SceneBadge tone={actionTone}>{actionLabelKo[actor.metrics.actionLevel]}</SceneBadge>
                <SceneBadge tone={statusTone}>{actor.status === 'MISSING' ? '미체크' : '체크 완료'}</SceneBadge>
              </div>
              <strong>{actor.actorName}</strong>
              <p>체크 {lastCheck}</p>
            </div>
          </article>

          <article className={`staff-actor-status-tile is-${actionTone}`}>
            <span>오늘 판단</span>
            <h2>{statusText(actor)}</h2>
            <p>불편 부위 <strong>{area}</strong></p>
          </article>

          <div className="staff-actor-metric-tiles">
            <article className={`is-${recoveryTone(actor.metrics.subscores.sleepRecovery)}`}>
              <span>회복</span>
              <strong>{Math.round(actor.metrics.subscores.sleepRecovery)}</strong>
            </article>
            <article className={`is-${burdenTone(actor.metrics.burden.fatigue)}`}>
              <span>피로</span>
              <strong>{Math.round(actor.metrics.burden.fatigue)}</strong>
            </article>
            <article className={`is-${burdenTone(actor.metrics.burden.scene)}`}>
              <span>촬영 부담</span>
              <strong>{Math.round(actor.metrics.burden.scene)}</strong>
            </article>
          </div>
        </section>

        <section className="chiu-card pad staff-detail-today">
          <SectionHeader eyebrow="오늘 핵심" title="먼저 확인할 것" />
          <div className="staff-detail-bento">
            <section className="staff-detail-subpanel">
              <h3>핵심 신호</h3>
              <div className="staff-key-points">
                {reasons.slice(0, 2).map((reason) => (
                  <article key={reason.label}>
                    <span>{reason.label}</span>
                    <strong>{Math.round(reason.value)}</strong>
                  </article>
                ))}
                <article>
                  <span>불편 부위</span>
                  <strong>{area}</strong>
                </article>
              </div>
            </section>
            <section className="staff-detail-subpanel">
              <h3>지금 할 일</h3>
              <div className="staff-compact-actions">
                {resetItems.slice(0, 2).map((item, index) => (
                  <article key={`${item.title}-${index}`}>
                    <span>{index + 1}</span>
                    <div>
                      <strong>{item.title}</strong>
                      <p>{item.detail}</p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </section>

        <section className="chiu-card pad staff-detail-trend">
          <SectionHeader
            eyebrow="최근 변화"
            title={trendHeadline}
            action={
              <button
                type="button"
                className="staff-health-toggle"
                aria-expanded={trendExpanded}
                onClick={() => setTrendExpanded((current) => !current)}
              >
                {trendExpanded ? '접기' : '추세 보기'}
                <ChevronDown size={15} aria-hidden="true" />
              </button>
            }
          />
          <div className="staff-trend-summary">
            <span><i className="is-recovery" />최근 회복 <strong>{trendSummary.recovery}</strong></span>
            <span><i className="is-burden" />최근 부담 <strong>{trendSummary.burden}</strong></span>
          </div>
          {trendExpanded && (
            <div className="staff-trend-expanded">
              <div className="staff-period-toggle" aria-label="추세 기간">
                <button type="button" className={trendPeriod === 7 ? 'is-active' : ''} onClick={() => setTrendPeriod(7)}>7일</button>
                <button type="button" className={trendPeriod === 28 ? 'is-active' : ''} onClick={() => setTrendPeriod(28)}>28일</button>
              </div>
              {visibleTrend.length >= 2 ? (
                <>
                  <div style={{ height: 210 }}>
                    <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={210} initialDimension={{ width: 760, height: 210 }}>
                      <LineChart data={visibleTrend} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis dataKey="label" tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 10 }} axisLine={false} tickLine={false} />
                        <YAxis domain={[0, 100]} tick={{ fill: 'rgba(255,255,255,0.45)', fontSize: 10 }} axisLine={false} tickLine={false} />
                        <ReferenceLine y={50} stroke="rgba(255,255,255,0.18)" strokeDasharray="4 4" />
                        <Tooltip
                          contentStyle={{ background: '#111417', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8, color: '#fff', fontSize: 11 }}
                          formatter={(value, name) => [`${Math.round(Number(value))}`, name]}
                        />
                        <Line type="monotone" dataKey="recovery" name="회복" stroke="#22c55e" strokeWidth={2.6} dot={{ r: 2 }} />
                        <Line type="monotone" dataKey="burden" name="부담" stroke="#fb7185" strokeWidth={2.4} dot={{ r: 2 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="staff-footnote">배우 개인의 변화만 표시하며 배우 간 비교에 사용하지 않습니다.</p>
                </>
              ) : (
                <EmptyPanel title="누적 기록이 아직 부족합니다" body="데일리 체크가 2회 이상 쌓이면 회복과 부담의 변화를 표시합니다." />
              )}
            </div>
          )}
        </section>

        <section className="chiu-card pad staff-detail-health">
          <SectionHeader
            eyebrow="공유 건강 히스토리"
            title={visibleHealthEvents.length ? `최근 기록 ${visibleHealthEvents[0]?.date}` : '공유된 기록 요약'}
            action={
              <div className="staff-health-actions">
                {canEditHealth && (
                  <button type="button" className="chiu-secondary-btn" onClick={() => navigate(`/staff/actor/${encodeURIComponent(actor.actorId)}/health`)}>
                    기록 편집
                  </button>
                )}
                <button
                  type="button"
                  className="staff-health-toggle"
                  aria-expanded={healthExpanded}
                  onClick={() => setHealthExpanded((current) => !current)}
                >
                  {healthExpanded ? '접기' : '상세 보기'}
                  <ChevronDown size={15} aria-hidden="true" />
                </button>
              </div>
            }
          />
          <div className="staff-health-summary-row">
            <article>
              <span>관리 상태</span>
              <strong>{careStatusLabel(actor.healthSummary?.careStatus)}</strong>
            </article>
            <article>
              <span>관리 부위</span>
              <strong>{(actor.healthSummary?.riskAreas ?? []).join(', ') || area}</strong>
            </article>
            <article>
              <span>공유 기록</span>
              <strong>{actor.healthSummary?.healthEventCount ?? visibleHealthEvents.length}건</strong>
            </article>
          </div>
          {healthExpanded && (healthRestricted ? (
            <EmptyPanel title="상세 건강 메모 제한" body="공유된 현장 요약만 표시합니다. 상세 기록은 관리자 권한에서만 확인합니다." />
          ) : healthRecord || actor.healthSummary ? (
            <div className="staff-health-history staff-health-history-expanded">
              <div className="chiu-metric-grid">
                <MetricCard icon={Stethoscope} label="관리 상태" value={careStatusLabel(actor.healthSummary?.careStatus)} tone={actor.healthSummary?.careStatus && actor.healthSummary.careStatus !== 'baseline' ? 'watch' : 'ready'} />
                <MetricCard icon={ShieldAlert} label="관리 부위" value={(actor.healthSummary?.riskAreas ?? []).join(', ') || area} tone="watch" />
                <MetricCard icon={User} label="활성 케어" value={actor.healthSummary?.activeCarePlanCount ?? 0} tone={actor.healthSummary?.activeCarePlan ? 'watch' : 'ready'} />
                <MetricCard icon={Activity} label="이벤트" value={actor.healthSummary?.healthEventCount ?? visibleHealthEvents.length} tone={(actor.healthSummary?.healthEventCount ?? visibleHealthEvents.length) > 0 ? 'watch' : 'ready'} />
              </div>
              {baselineHighlights.length > 0 && (
                <div className="staff-health-facts" aria-label="초기 건강 상태 요약">
                  {baselineHighlights.map((item) => (
                    <article key={item.label}>
                      <span>{item.label}</span>
                      <strong>{item.value}</strong>
                    </article>
                  ))}
                </div>
              )}
              <div className="staff-health-timeline">
                <div className="staff-health-timeline__heading">
                  <CalendarDays size={15} />
                  <strong>건강 히스토리</strong>
                  <span>{visibleHealthEvents.length}건</span>
                </div>
                {visibleHealthEvents.length ? visibleHealthEvents.map((event) => (
                  <article key={event.id}>
                    <time>{event.date}</time>
                    <div>
                      <span>{healthEventTypeLabels[event.type] ?? '기타'}</span>
                      <strong>{event.title || '제목 없음'}</strong>
                      {event.summary && <p>{event.summary}</p>}
                      {event.workImpact && <small>현장 참고 · {event.workImpact}</small>}
                      {event.followUp && <small>후속 조치 · {event.followUp}</small>}
                    </div>
                  </article>
                )) : <p className="staff-footnote">공유된 건강 이벤트가 아직 없습니다.</p>}
              </div>
            </div>
          ) : (
            <EmptyPanel title="공유된 건강 요약 없음" body="배우가 공유에 동의한 건강 메모가 없으면 운영 화면에는 표시하지 않습니다." />
          ))}
        </section>

        <p className="staff-detail-disclaimer">
          TEAM CHIU 내부 운영 참고용이며 의료 진단, 부상 예측 또는 촬영 가능 여부 판단에 사용하지 않습니다.
        </p>
      </div>
    </main>
  );
}
