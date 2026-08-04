import { db, toStringList, toRecordList, localDateStr } from './helpers';
import type {
  DirectDailyAnswers,
  ServerDayMetrics,
  ActionLevel,
  ReadinessStatus,
  ActorHealthSummary,
  GrowthMissionCompletion,
  GrowthMissionEvent,
  GrowthMissionId,
  WeeklyGrowthGoal,
} from './types';

export const LEGACY_DAILY_CHECK_CONTRACT = {
  questionnaire_version: 'questionnaire_v1',
  scale_version: 'legacy_likert5_v1',
  body_registry_version: 'legacy_text_area_v1',
  body_registry_hash: 'legacy-not-versioned',
  runtime_bundle_version: 'subjective-readiness-v7',
  runtime_mode: 'runtime_legacy',
  report_version: 'report_legacy',
  actor_visibility_policy: 'raw_answers_only_v1_2',
} as const;

function clamp(value: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function asScore(value: number) {
  return clamp((value - 1) * 25);
}

function inverseScore(value: number) {
  return clamp((5 - value) * 25);
}

function mean(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function weightedScore(items: Array<[number, number]>) {
  const totalWeight = items.reduce((sum, [, weight]) => sum + weight, 0);
  return clamp(items.reduce((sum, [value, weight]) => sum + value * weight, 0) / totalWeight);
}

function isLikert5(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}

function num(value: unknown, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function avg(values: number[]) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

export function normalizeDailyAnswers(raw: FirebaseFirestore.DocumentData): DirectDailyAnswers {
  const required = ['perceivedRecovery', 'fatigue', 'mentalTension', 'energyLevel', 'sceneDemand'];
  required.forEach((field) => {
    if (!isLikert5(raw[field])) {
      throw new Error(`INVALID_DAILY_CHECK_${field}`);
    }
  });
  if (typeof raw.focusArea !== 'string' || raw.focusArea.trim().length === 0) {
    throw new Error('INVALID_DAILY_CHECK_focusArea');
  }

  const demandingScene = typeof raw.demandingScene === 'string' && raw.demandingScene.trim()
    ? raw.demandingScene.trim().slice(0, 120)
    : '';

  return {
    perceivedRecovery: raw.perceivedRecovery,
    fatigue: raw.fatigue,
    mentalTension: raw.mentalTension,
    energyLevel: raw.energyLevel,
    sceneDemand: raw.sceneDemand,
    focusArea: raw.focusArea.trim().slice(0, 120),
    ...(demandingScene ? { demandingScene } : {}),
  };
}

export function buildServerDailyMetrics(answers: DirectDailyAnswers, date: string): ServerDayMetrics {
  const sleepRecovery = asScore(answers.perceivedRecovery);
  const bodyReadiness = weightedScore([
    [asScore(answers.energyLevel), 0.30],
    [asScore(answers.perceivedRecovery), 0.35],
    [inverseScore(answers.fatigue), 0.35],
  ]);
  const mentalReadiness = weightedScore([
    [inverseScore(answers.mentalTension), 0.70],
    [asScore(answers.energyLevel), 0.30],
  ]);
  const strainReserve = weightedScore([
    [inverseScore(answers.fatigue), 0.40],
    [asScore(answers.perceivedRecovery), 0.35],
    [asScore(answers.energyLevel), 0.25],
  ]);
  const sceneTolerance = weightedScore([
    [bodyReadiness, 0.34],
    [mentalReadiness, 0.26],
    [strainReserve, 0.20],
    [inverseScore(answers.sceneDemand), 0.12],
    [inverseScore(answers.sceneDemand), 0.08],
  ]);
  const fatigueBurden = asScore(answers.fatigue);
  const painBurden = 0;
  const mentalBurden = asScore(answers.mentalTension);
  const illnessBurden = 0;
  const sceneBurden = asScore(answers.sceneDemand);
  const penalty =
    (answers.fatigue >= 5 ? 5 : 0) +
    (answers.mentalTension >= 5 ? 5 : 0) +
    (answers.sceneDemand >= 5 && strainReserve < 55 ? 5 : 0);
  const readiness = Math.round(clamp(weightedScore([
    [sleepRecovery, 0.24],
    [bodyReadiness, 0.28],
    [mentalReadiness, 0.20],
    [strainReserve, 0.18],
    [sceneTolerance, 0.10],
  ]) - penalty));
  const mismatch = Math.max(0, sceneBurden - sceneTolerance);
  const sceneRisk = Math.round(clamp(
    sceneBurden * 0.32 +
    painBurden * 0.20 +
    fatigueBurden * 0.18 +
    mentalBurden * 0.14 +
    illnessBurden * 0.10 +
    (100 - readiness) * 0.16 +
    mismatch * 0.12
  ));
  const sceneStrain = Number((21 * Math.pow(sceneRisk / 100, 1.35)).toFixed(1));
  const actionLevel: ActionLevel = sceneRisk >= 78
    ? 'Red'
    : sceneRisk >= 62 || readiness < 50
      ? 'Orange'
      : sceneRisk >= 42 || readiness < 72
        ? 'Yellow'
        : 'Green';
  const status: ReadinessStatus = readiness < 55 ? 'Focus' : readiness < 75 ? 'Watch' : 'OK';

  return {
    date,
    readiness,
    sceneRisk,
    sceneStrain,
    confidence: 60,
    actionLevel,
    status,
    color: status === 'Focus' ? 'rgba(255, 94, 94, 0.4)' : status === 'Watch' ? 'rgba(255, 179, 64, 0.4)' : 'rgba(0, 255, 157, 0.4)',
    labels: {
      sleep: Math.round(sleepRecovery),
      load: Math.round(100 - bodyReadiness),
      scene: Math.round(sceneTolerance),
    },
    subscores: {
      sleepRecovery: Math.round(sleepRecovery),
      bodyReadiness: Math.round(bodyReadiness),
      mentalReadiness: Math.round(mentalReadiness),
      strainReserve: Math.round(strainReserve),
      sceneTolerance: Math.round(sceneTolerance),
    },
    burden: {
      fatigue: Math.round(fatigueBurden),
      pain: Math.round(painBurden),
      mental: Math.round(mentalBurden),
      illness: Math.round(illnessBurden),
      scene: Math.round(sceneBurden),
    },
    reportMetrics: [],
    riskFlags: [],
    inferredFields: [],
    protocol: {
      mode: 'triage',
      directFields: ['perceivedRecovery', 'fatigue', 'mentalTension', 'energyLevel', 'focusArea', 'sceneDemand'],
      inferredFields: [],
      adaptiveBranches: [],
      evidenceModel: 'subjective-readiness-v7',
      researchUse: {
        suitableForImmediateTriage: true,
        suitableForTrendDisplay: true,
        minimumDailyProfileComplete: false,
      },
    },
    coachingMessage: {
      ko: '서버에서 Daily Check 답변만 기반으로 내부 운영 신호를 계산했습니다.',
      en: 'Internal operational signals were computed server-side from Daily Check answers only.',
    },
    insight: {
      ko: '배우 화면에는 자기 기록과 개인 기준선 변화만 표시합니다.',
      en: 'Actor screens show self-records only.',
    },
    answers,
  };
}

export function applyPersonalHistory(
  metrics: ServerDayMetrics,
  priorCheckins: FirebaseFirestore.DocumentData[],
  healthSummary: ActorHealthSummary,
) {
  const valid = priorCheckins
    .filter((item) => item?.answers && item?.metrics)
    .slice(0, 28);
  const baselineApplied = valid.length >= 7;
  const recoveryValues = valid.map((item) => Number(item.answers.perceivedRecovery)).filter(isLikert5);
  const fatigueValues = valid.map((item) => Number(item.answers.fatigue)).filter(isLikert5);
  const recoveryBaseline = baselineApplied && recoveryValues.length >= 7 ? mean(recoveryValues) : null;
  const fatigueBaseline = baselineApplied && fatigueValues.length >= 7 ? mean(fatigueValues) : null;
  const recoveryDelta = recoveryBaseline === null ? null : Number((metrics.answers.perceivedRecovery - recoveryBaseline).toFixed(1));
  const fatigueDelta = fatigueBaseline === null ? null : Number((metrics.answers.fatigue - fatigueBaseline).toFixed(1));
  const normalizedArea = metrics.answers.focusArea.trim().toLowerCase();
  const historyAreaMatched = normalizedArea !== 'general' && healthSummary.risk_areas
    .some((area) => area.trim().toLowerCase() === normalizedArea);

  if (historyAreaMatched) {
    metrics.readiness = Math.max(0, metrics.readiness - 3);
    metrics.sceneRisk = Math.round(clamp(metrics.sceneRisk + 3));
    metrics.sceneStrain = Number((21 * Math.pow(metrics.sceneRisk / 100, 1.35)).toFixed(1));
    metrics.riskFlags.push({
      id: 'history-linked-area',
      severity: 'medium',
      titleKo: '관리 이력 부위 확인',
      titleEn: 'Managed history area check',
      detailKo: '오늘 선택한 부위가 기존 관리 이력과 겹칩니다. 담당 선생님과 짧게 확인하세요.',
      detailEn: 'Today\'s selected area overlaps with the actor\'s managed history. Check briefly with staff.',
    });
  }

  if ((recoveryDelta !== null && recoveryDelta <= -1) || (fatigueDelta !== null && fatigueDelta >= 1)) {
    metrics.riskFlags.push({
      id: 'personal-baseline-change',
      severity: 'medium',
      titleKo: '평소 대비 변화',
      titleEn: 'Change from personal baseline',
      detailKo: '최근 본인 기록보다 회복감이 낮거나 피로감이 높습니다. 촬영 부담과 함께 확인하세요.',
      detailEn: 'Recovery is lower or fatigue is higher than this actor\'s recent baseline. Review with scene demand.',
    });
  }

  metrics.status = metrics.readiness < 55 ? 'Focus' : metrics.readiness < 75 ? 'Watch' : 'OK';
  metrics.actionLevel = metrics.sceneRisk >= 78
    ? 'Red'
    : metrics.sceneRisk >= 62 || metrics.readiness < 50
      ? 'Orange'
      : metrics.sceneRisk >= 42 || metrics.readiness < 72 || metrics.riskFlags.length > 0
        ? 'Yellow'
        : 'Green';
  metrics.color = metrics.status === 'Focus'
    ? 'rgba(255, 94, 94, 0.4)'
    : metrics.status === 'Watch'
      ? 'rgba(255, 179, 64, 0.4)'
      : 'rgba(0, 255, 157, 0.4)';

  metrics.personalContext = {
    sampleSize: valid.length,
    baselineApplied,
    recoveryDelta,
    fatigueDelta,
    historyAreaMatched,
  };
  metrics.coachingMessage = baselineApplied
    ? {
        ko: '오늘 답변을 최근 본인 기록과 비교해 현장 확인 신호를 정리했습니다.',
        en: 'Today\'s answers were interpreted against this actor\'s recent records.',
      }
    : {
        ko: `개인 기준선을 만드는 중입니다. 유효 기록 ${valid.length}/7`,
        en: `Building a personal baseline: ${valid.length}/7 valid records.`,
      };
  return metrics;
}

export function summarizeHealthRecord(data?: FirebaseFirestore.DocumentData | null): ActorHealthSummary {
  const baseline = data?.baseline && typeof data.baseline === 'object'
    ? data.baseline as FirebaseFirestore.DocumentData
    : {};
  const injuryHistory = toRecordList(data?.injuryHistory);
  const carePlans = toRecordList(data?.carePlans);
  const treatmentLog = toRecordList(data?.treatmentLog);
  const rehabProgress = toRecordList(data?.rehabProgress);
  const healthEvents = toRecordList(data?.healthEvents);
  const activeCarePlans = carePlans.filter((plan) => plan.status === 'active');
  const activeInjuries = injuryHistory.filter((injury) => injury.status !== 'resolved');
  const baselineRiskAreas = toStringList(baseline.recurringPainAreas);
  const riskAreas = Array.from(new Set([
    ...baselineRiskAreas,
    ...activeInjuries.map((injury) => typeof injury.area === 'string' ? injury.area : ''),
    ...activeCarePlans.flatMap((plan) => toStringList(plan.focusAreas)),
  ].filter(Boolean))).slice(0, 4);
  const latestRehab = rehabProgress
    .filter((entry) => typeof entry.updatedAt === 'string')
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0];
  const latestTreatment = treatmentLog
    .filter((entry) => typeof entry.performedAt === 'string')
    .sort((a, b) => String(b.performedAt).localeCompare(String(a.performedAt)))[0];
  const latestHealthEvent = healthEvents
    .filter((entry) => typeof entry.date === 'string')
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
  const structuredBaselineComplete = Boolean(
    baseline.currentStatus &&
    toStringList(baseline.exertionalWarningSigns).length &&
    baseline.recurringPainStatus &&
    baseline.significantHistoryStatus &&
    baseline.medicalStatus &&
    baseline.workStatus &&
    toStringList(baseline.recoveryFactors).length
  );
  const baselineComplete = Boolean(
    structuredBaselineComplete ||
    baseline.chronicConditions ||
    baseline.medicalHistory ||
    baseline.medications ||
    baseline.allergies ||
    baseline.workLimitations ||
    baselineRiskAreas.length
  );
  const careStatus: ActorHealthSummary['care_status'] = latestRehab
    ? 'rehab'
    : activeCarePlans.length > 0
      ? 'active-care'
      : activeInjuries.length > 0
        ? 'history-watch'
        : 'baseline';

  return {
    injury_count: injuryHistory.length,
    active_care_plan: activeCarePlans.length > 0,
    active_care_plan_count: activeCarePlans.length,
    baseline_complete: baselineComplete,
    health_event_count: healthEvents.length,
    rehab_phase: typeof latestRehab?.phase === 'string' ? latestRehab.phase : undefined,
    last_treatment_at: typeof latestTreatment?.performedAt === 'string' ? latestTreatment.performedAt : undefined,
    last_health_event_at: typeof latestHealthEvent?.date === 'string' ? latestHealthEvent.date : undefined,
    risk_areas: riskAreas,
    care_status: careStatus,
  };
}

export function buildTrendSummary(checkins: FirebaseFirestore.DocumentData[]) {
  const valid = checkins
    .filter((item) => item?.metrics && item?.date)
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const recent = valid.slice(-3);
  const previous = valid.slice(-6, -3);
  const recoveryRecent = avg(recent.map((item) => num(item.metrics?.subscores?.sleepRecovery ?? item.metrics?.labels?.sleep)));
  const recoveryPrevious = avg(previous.map((item) => num(item.metrics?.subscores?.sleepRecovery ?? item.metrics?.labels?.sleep)));
  const fatigueRecent = avg(recent.map((item) => num(item.metrics?.burden?.fatigue)));
  const fatiguePrevious = avg(previous.map((item) => num(item.metrics?.burden?.fatigue)));
  const mentalRecent = avg(recent.map((item) => num(item.metrics?.burden?.mental)));
  const mentalPrevious = avg(previous.map((item) => num(item.metrics?.burden?.mental)));
  const sceneRecent = avg(recent.map((item) => num(item.metrics?.burden?.scene)));
  const scenePrevious = avg(previous.map((item) => num(item.metrics?.burden?.scene)));

  const recoveryDelta = Math.round(recoveryRecent - recoveryPrevious);
  const fatigueDelta = Math.round(fatigueRecent - fatiguePrevious);
  const mentalDelta = Math.round(mentalRecent - mentalPrevious);
  const sceneDelta = Math.round(sceneRecent - scenePrevious);
  const loadDelta = Math.round((fatigueDelta + mentalDelta + sceneDelta) / 3);

  let direction: 'insufficient' | 'stable' | 'recovery-down' | 'load-up' | 'improving' = 'insufficient';
  let label = '기록 부족';
  if (valid.length >= 6) {
    if (recoveryDelta <= -12) {
      direction = 'recovery-down';
      label = '회복 하락';
    } else if (loadDelta >= 12) {
      direction = 'load-up';
      label = '부담 상승';
    } else if (recoveryDelta >= 10 && loadDelta <= 4) {
      direction = 'improving';
      label = '회복 개선';
    } else {
      direction = 'stable';
      label = '안정';
    }
  }

  return {
    count: valid.length,
    direction,
    label,
    recovery_delta: recoveryDelta,
    fatigue_delta: fatigueDelta,
    mental_delta: mentalDelta,
    scene_delta: sceneDelta,
    load_delta: loadDelta,
  };
}

export function isWeeklyGrowthGoal(value: unknown): value is WeeklyGrowthGoal {
  return value === 'weekly_rhythm' || value === 'pre_scene_reset' || value === 'recovery_choice';
}

export function isGrowthMissionId(value: unknown): value is GrowthMissionId {
  return value === 'breathing' || value === 'hydrate' || value === 'warmup' || value === 'downshift';
}

export function normalizeMissionCompletions(value: unknown): GrowthMissionCompletion[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is GrowthMissionCompletion => !!item && typeof item === 'object' &&
      typeof item.date === 'string' && isGrowthMissionId(item.missionId))
    .map((item) => ({ date: item.date.slice(0, 10), missionId: item.missionId }))
    .slice(-14);
}

export async function loadGrowthMissionHistory(actorId: string): Promise<GrowthMissionEvent[]> {
  const snap = await db().collection(`actor_growth/${actorId}/events`)
    .orderBy('date', 'desc')
    .limit(90)
    .get();
  return snap.docs
    .map((doc) => doc.data())
    .filter((item): item is GrowthMissionEvent =>
      typeof item.date === 'string' &&
      isGrowthMissionId(item.missionId) &&
      (item.goal === null || isWeeklyGrowthGoal(item.goal)))
    .map((item) => ({
      date: item.date.slice(0, 10),
      missionId: item.missionId,
      goal: item.goal,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function pruneGrowthMissionHistory(actorId: string) {
  const cutoff = localDateStr(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000));
  const expired = await db().collection(`actor_growth/${actorId}/events`)
    .where('date', '<', cutoff)
    .limit(20)
    .get();
  if (expired.empty) return;
  const batch = db().batch();
  expired.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
}
