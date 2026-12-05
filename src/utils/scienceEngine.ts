/**
 * CHIU Science Engine V7.0 - subjective readiness model for actors.
 *
 * This model deliberately avoids pretending to measure HRV, temperature, or
 * respiratory rate. Instead it produces wearable-like reports from validated
 * daily monitoring domains captured once at call time: sleep, wake readiness,
 * fatigue, soreness/pain, psychological strain, cognitive clarity, illness
 * flags, and upcoming scene demand. Scores are decision-support signals, not
 * diagnosis.
 */

export type ReadinessStatus = 'OK' | 'Watch' | 'Focus';
export type ActionLevel = 'Green' | 'Yellow' | 'Orange' | 'Red';

export interface DailyAnswers {
  sleepDuration: number;
  sleepQuality: number;
  sleepContinuity: number;
  wakeReadiness: number;
  energyLevel: number;
  perceivedRecovery: number;
  fatigue: number;
  muscleSoreness: number;
  jointStiffness: number;
  discomfortIntensity: number;
  mentalTension: number;
  moodStability: number;
  focusClarity: number;
  mentalFatigue: number;
  hydrationStatus: number;
  fuelingStatus: number;
  hydrationFuel: number;
  sceneDemand: number;
  sceneComplexity: number;
  illnessSignals: number;
  painNovelty: number;
  movementLimit: number;
  historyRelatedPain: number;
  focusArea: string;
  customFocusArea?: string;
  demandingScene: string;
  painType?: string; // 'soreness' | 'sharp' | 'numb' | 'none'
}

export interface ReportMetric {
  id: string;
  labelKo: string;
  labelEn: string;
  value: number;
  direction: 'higher-better' | 'lower-better';
  status: ReadinessStatus;
  detailKo: string;
  detailEn: string;
}

export interface RiskFlag {
  id: string;
  severity: 'low' | 'medium' | 'high';
  titleKo: string;
  titleEn: string;
  detailKo: string;
  detailEn: string;
}

export type AdaptiveBranch =
  | 'sleep-depth'
  | 'body-depth'
  | 'pain-screen'
  | 'mind-depth'
  | 'illness-screen'
  | 'scene-depth';

export interface CheckinProtocol {
  mode: 'triage' | 'adaptive-readiness' | 'injury-screen';
  directFields: Array<keyof DailyAnswers>;
  inferredFields: string[];
  adaptiveBranches: AdaptiveBranch[];
  evidenceModel: 'subjective-readiness-v7';
  researchUse: {
    suitableForImmediateTriage: boolean;
    suitableForTrendDisplay: boolean;
    minimumDailyProfileComplete: boolean;
  };
}

export interface DayMetrics {
  date: string;
  readiness: number;
  sceneRisk: number;
  sceneStrain: number;
  acwr?: number; // Exploratory acute:chronic scene-load ratio. Not an injury predictor.
  confidence: number;
  actionLevel: ActionLevel;
  status: ReadinessStatus;
  color: string;
  labels: {
    sleep: number;
    load: number;
    scene: number;
  };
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
  reportMetrics: ReportMetric[];
  riskFlags: RiskFlag[];
  inferredFields: string[];
  protocol: CheckinProtocol;
  coachingMessage: string | { ko: string; en: string };
  insight: string | { ko: string; en: string };
  answers: DailyAnswers;
}

export interface MovingAverages {
  readiness7: number | null;
  readiness14: number | null;
  readiness28: number | null;
  sleep7: number | null;
  body7: number | null;
  mental7: number | null;
  fatigue7: number | null;
  pain7: number | null;
}

export interface BaselineDeviation {
  value: number;
  baseline: number | null;
  delta: number | null;
  zScore: number | null;
  label: 'baseline-building' | 'above-baseline' | 'normal' | 'below-baseline' | 'well-below-baseline';
}

export interface ReadinessAnalytics {
  sampleSize: number;
  movingAverages: MovingAverages;
  readinessDeviation: BaselineDeviation;
  sleepDeviation: BaselineDeviation;
  bodyDeviation: BaselineDeviation;
  mentalDeviation: BaselineDeviation;
  acuteRisk: {
    focusDays7: number;
    watchOrFocusDays7: number;
    highPainDays7: number;
    highMentalDays7: number;
    highIllnessDays7: number;
  };
  trend: {
    readiness7Delta: number | null;
    readiness14Delta: number | null;
    direction: 'improving' | 'stable' | 'declining' | 'insufficient-data';
    acwr?: number;
    acwrDanger?: boolean;
  };
}

export const DAILY_CHECK_REQUIRED_FIELDS: Array<keyof DailyAnswers> = [
  'perceivedRecovery',
  'fatigue',
  'mentalTension',
  'energyLevel',
  'focusArea',
  'sceneDemand',
];

const MIN_PERSONAL_TREND_RESPONSES = 7;

const clamp = (value: number, min = 0, max = 100) => Math.max(min, Math.min(max, value));
const asScore = (value: number | undefined, fallback = 3) => clamp(((value ?? fallback) - 1) * 25);
const inverseScore = (value: number | undefined, fallback = 3) => clamp((5 - (value ?? fallback)) * 25);
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const inverseLikert = (value: number) => Math.max(1, Math.min(5, 6 - value));

function localDateStr(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function isLikert5(value: unknown) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}

function hasDirectDailyCheckFields(day: DayMetrics) {
  const direct = day.protocol?.directFields ?? [];
  if (!direct.length) return true;
  return DAILY_CHECK_REQUIRED_FIELDS.every((field) => direct.includes(field));
}

function metricStatus(value: number, lowerIsBetter = false): ReadinessStatus {
  const normalized = lowerIsBetter ? 100 - value : value;
  if (normalized < 55) return 'Focus';
  if (normalized < 75) return 'Watch';
  return 'OK';
}

function weightedScore(items: Array<[number, number]>) {
  const totalWeight = items.reduce((sum, [, weight]) => sum + weight, 0);
  return clamp(items.reduce((sum, [value, weight]) => sum + value * weight, 0) / totalWeight);
}

function normalizeAnswers(answers: Partial<DailyAnswers>): DailyAnswers {
  const energy = answers.energyLevel ?? 3;
  const fatigue = answers.fatigue ?? 3;
  const soreness = answers.muscleSoreness ?? 3;
  const discomfort = answers.discomfortIntensity ?? 1;
  const mentalTension = answers.mentalTension ?? 3;
  const focusClarity = answers.focusClarity ?? Math.round((energy + inverseLikert(mentalTension)) / 2);
  const sleepQuality = answers.sleepQuality ?? 3;
  const wakeReadiness = answers.wakeReadiness ?? energy;
  const jointStiffness = answers.jointStiffness ?? Math.round((soreness + discomfort) / 2);
  const hydrationStatus = answers.hydrationStatus ?? answers.hydrationFuel ?? Math.round((energy + wakeReadiness) / 2);
  const fuelingStatus = answers.fuelingStatus ?? answers.hydrationFuel ?? Math.round((energy + wakeReadiness) / 2);
  const mentalFatigue = answers.mentalFatigue ?? Math.round((mentalTension + inverseLikert(focusClarity)) / 2);
  const movementLimit = answers.movementLimit ?? Math.round((discomfort + jointStiffness) / 2);
  const sceneDemand = answers.sceneDemand ?? 3;
  const historyRelatedPain = answers.historyRelatedPain ?? 1;

  return {
    sleepDuration: answers.sleepDuration ?? 3,
    sleepQuality,
    sleepContinuity: answers.sleepContinuity ?? Math.round((sleepQuality + wakeReadiness) / 2),
    wakeReadiness,
    energyLevel: energy,
    perceivedRecovery: answers.perceivedRecovery ?? Math.round((energy + wakeReadiness + inverseLikert(fatigue)) / 3),
    fatigue,
    muscleSoreness: soreness,
    jointStiffness,
    discomfortIntensity: discomfort,
    mentalTension,
    moodStability: answers.moodStability ?? inverseLikert(mentalTension),
    focusClarity,
    mentalFatigue,
    hydrationStatus,
    fuelingStatus,
    hydrationFuel: answers.hydrationFuel ?? Math.round((hydrationStatus + fuelingStatus) / 2),
    sceneDemand,
    sceneComplexity: answers.sceneComplexity ?? sceneDemand,
    illnessSignals: answers.illnessSignals ?? 1,
    painNovelty: answers.painNovelty ?? 1,
    movementLimit,
    historyRelatedPain,
    focusArea: answers.focusArea || 'General',
    customFocusArea: answers.customFocusArea?.trim() || undefined,
    demandingScene: answers.demandingScene || 'Standard',
    painType: answers.painType || 'none',
  };
}

function getInferredFields(answers: Partial<DailyAnswers>) {
  const inferred: string[] = [];
  const fields: Array<keyof DailyAnswers> = [
    'sleepContinuity',
    'perceivedRecovery',
    'jointStiffness',
    'moodStability',
    'hydrationStatus',
    'fuelingStatus',
  ];
  fields.forEach((field) => {
    if (answers[field] === undefined) inferred.push(field);
  });
  return inferred;
}

function getDirectFields(answers: Partial<DailyAnswers>) {
  return (Object.keys(answers) as Array<keyof DailyAnswers>)
    .filter((field) => answers[field] !== undefined && answers[field] !== '');
}

export function getAdaptiveBranches(answers: Partial<DailyAnswers>): AdaptiveBranch[] {
  const branches = new Set<AdaptiveBranch>();

  if ((answers.sleepDuration ?? 5) <= 2 || (answers.sleepQuality ?? 5) <= 2 || (answers.wakeReadiness ?? 5) <= 2) {
    branches.add('sleep-depth');
  }

  if (
    (answers.energyLevel ?? 5) <= 2 ||
    (answers.perceivedRecovery ?? 5) <= 2 ||
    (answers.fatigue ?? 0) >= 4 ||
    (answers.muscleSoreness ?? 0) >= 4
  ) {
    branches.add('body-depth');
  }

  if (
    (answers.muscleSoreness ?? 0) >= 4 ||
    (answers.jointStiffness ?? 0) >= 4 ||
    (answers.discomfortIntensity ?? 0) >= 3 ||
    (answers.painNovelty ?? 0) >= 4 ||
    (answers.movementLimit ?? 0) >= 4 ||
    (answers.historyRelatedPain ?? 0) >= 4 ||
    answers.painType === 'sharp' ||
    answers.painType === 'numb'
  ) {
    branches.add('pain-screen');
  }

  if ((answers.mentalTension ?? 0) >= 4 || (answers.focusClarity ?? 5) <= 2 || (answers.mentalFatigue ?? 0) >= 4) {
    branches.add('mind-depth');
  }

  if (
    (answers.illnessSignals ?? 0) >= 3 ||
    (answers.hydrationStatus ?? answers.hydrationFuel ?? 5) <= 2 ||
    (answers.fuelingStatus ?? answers.hydrationFuel ?? 5) <= 2 ||
    ((answers.sleepQuality ?? 5) <= 2 && (answers.energyLevel ?? 5) <= 2)
  ) {
    branches.add('illness-screen');
  }

  if ((answers.sceneDemand ?? 0) >= 4 || (answers.sceneComplexity ?? 0) >= 4) {
    branches.add('scene-depth');
  }

  return Array.from(branches);
}

function buildCheckinProtocol(rawAnswers: Partial<DailyAnswers>, inferredFields: string[]): CheckinProtocol {
  const directFields = getDirectFields(rawAnswers);
  const adaptiveBranches = getAdaptiveBranches(rawAnswers);
  const minimumDailyFields: Array<keyof DailyAnswers> = [
    'sleepDuration',
    'sleepQuality',
    'perceivedRecovery',
    'fatigue',
    'muscleSoreness',
    'mentalTension',
    'illnessSignals',
    'sceneDemand',
  ];
  const minimumDailyProfileComplete = minimumDailyFields.every((field) => rawAnswers[field] !== undefined);
  const hasInjuryScreen = adaptiveBranches.includes('pain-screen') && rawAnswers.painType !== undefined;
  const mode: CheckinProtocol['mode'] = hasInjuryScreen
    ? 'injury-screen'
    : adaptiveBranches.length > 0
      ? 'adaptive-readiness'
      : 'triage';

  return {
    mode,
    directFields,
    inferredFields,
    adaptiveBranches,
    evidenceModel: 'subjective-readiness-v7',
    researchUse: {
      suitableForImmediateTriage: minimumDailyFields.filter((field) => rawAnswers[field] !== undefined).length >= 8,
      suitableForTrendDisplay: minimumDailyProfileComplete || adaptiveBranches.length >= 2,
      minimumDailyProfileComplete,
    },
  };
}

function buildRiskFlags(answers: DailyAnswers, subscores: DayMetrics['subscores']): RiskFlag[] {
  const flags: RiskFlag[] = [];
  const area = answers.focusArea && answers.focusArea !== 'General' ? answers.focusArea : '전신';

  if (answers.illnessSignals >= 4) {
    flags.push({
      id: 'illness',
      severity: 'high',
      titleKo: '컨디션 이상 신호',
      titleEn: 'Illness signal',
      detailKo: '몸살, 목 통증, 두통, 열감 등 회복을 방해할 수 있는 신호가 강합니다. 촬영 강도 조절과 TEAM CHIU 공유가 필요합니다.',
      detailEn: 'Strong illness-like symptoms are reported. Reduce scene load and notify the set trainer or staff.',
    });
  }

  if (
    answers.discomfortIntensity >= 4 ||
    answers.jointStiffness >= 4 ||
    answers.movementLimit >= 4 ||
    answers.painNovelty >= 4 ||
    answers.historyRelatedPain >= 4 ||
    answers.painType === 'sharp' ||
    answers.painType === 'numb'
  ) {
    const isSharp = answers.painType === 'sharp';
    flags.push({
      id: 'pain',
      severity: (answers.discomfortIntensity >= 5 || answers.movementLimit >= 5 || answers.painNovelty >= 5 || isSharp || answers.painType === 'numb') ? 'high' : 'medium',
      titleKo: isSharp ? '급성/날카로운 관절통 주의' : '통증/가동성 주의',
      titleEn: isSharp ? 'Acute sharp joint pain watch' : 'Pain and mobility watch',
      detailKo: isSharp
        ? `${area} 부위에 날카로운 통증이 있습니다. 강도 저하 및 동작 전면 대체를 강력 권장합니다.`
        : `${area} 부위의 통증 또는 뻣뻣함이 높습니다. 액션, 와이어, 반복 동작 전 워밍업과 동작 수정이 필요합니다.`,
      detailEn: isSharp
        ? `Sharp pain reported in ${area}. Pause high-risk action and review alternatives with stunt, care, or production staff.`
        : `Pain or stiffness is elevated around ${area}. Warm-up and adjust action or repeated movement demands.`,
    });
  }

  if (answers.historyRelatedPain >= 4) {
    flags.push({
      id: 'history-linked-pain',
      severity: answers.historyRelatedPain >= 5 ? 'high' : 'medium',
      titleKo: '기존 관리 부위 재확인 필요',
      titleEn: 'Review managed body history',
      detailKo: `${area} 부위의 불편감이 기존 부상 또는 관리 부위와 연결될 수 있습니다. Health Profile과 케어 플랜을 확인해 주세요.`,
      detailEn: `Discomfort around ${area} may be connected to a previous injury or managed area. Review the Health Profile and current care plan.`,
    });
  }

  if (answers.hydrationStatus <= 2 || answers.fuelingStatus <= 2) {
    flags.push({
      id: 'reserve-fuel',
      severity: answers.hydrationStatus <= 1 || answers.fuelingStatus <= 1 ? 'high' : 'medium',
      titleKo: '수분/에너지 예비력 저하',
      titleEn: 'Hydration or fueling reserve is low',
      detailKo: '수분 또는 에너지 보충이 부족합니다. 반복 촬영, 액션, 장시간 대기 전 보충 계획이 필요합니다.',
      detailEn: 'Hydration or fueling is low. Plan fluids and energy intake before repeated takes, action work, or long waits.',
    });
  }

  if ((answers.mentalTension >= 4 && answers.focusClarity <= 2) || answers.mentalFatigue >= 4) {
    flags.push({
      id: 'cognitive',
      severity: answers.mentalFatigue >= 5 ? 'high' : 'medium',
      titleKo: '심리 긴장 + 집중 저하',
      titleEn: 'Stress with reduced clarity',
      detailKo: '긴장도는 높고 집중 선명도는 낮습니다. 감정 신이나 안전 동선 전 짧은 호흡 루틴과 큐 리허설이 권장됩니다.',
      detailEn: 'High tension with low cognitive clarity. Use a brief breathing routine and cue rehearsal before demanding takes.',
    });
  }

  if (subscores.sleepRecovery < 45 && answers.sceneDemand >= 4) {
    flags.push({
      id: 'sleep-scene',
      severity: 'medium',
      titleKo: '수면 회복 부족 + 고강도 장면',
      titleEn: 'Low sleep recovery with high scene demand',
      detailKo: '수면 기반 회복이 낮은 상태에서 부담 장면이 예정되어 있습니다. 대기 중 회복 블록과 테이크 간 휴식이 중요합니다.',
      detailEn: 'A demanding scene is scheduled while sleep recovery is low. Build recovery blocks into waiting and between takes.',
    });
  }

  return flags;
}

function buildReportMetrics(
  subscores: DayMetrics['subscores'],
  burden: DayMetrics['burden'],
  sceneRisk: number,
  confidence: number
): ReportMetric[] {
  return [
    {
      id: 'sleepRecovery',
      labelKo: '수면 회복',
      labelEn: 'Sleep & Restoration',
      value: Math.round(subscores.sleepRecovery),
      direction: 'higher-better',
      status: metricStatus(subscores.sleepRecovery),
      detailKo: '수면 시간, 질, 중간 각성, 기상 직후 상태를 합산한 회복 기반 점수입니다.',
      detailEn: 'Estimates the recovery base from sleep duration, quality, continuity, and wake state.',
    },
    {
      id: 'bodyReadiness',
      labelKo: '신체 준비도',
      labelEn: 'Body Capacity',
      value: Math.round(subscores.bodyReadiness),
      direction: 'higher-better',
      status: metricStatus(subscores.bodyReadiness),
      detailKo: '에너지, 주관적 회복감, 통증/근육통/관절 뻣뻣함을 반영합니다.',
      detailEn: 'Reflects energy, perceived recovery, soreness, pain, and joint stiffness.',
    },
    {
      id: 'mentalReadiness',
      labelKo: '심리/집중 상태',
      labelEn: 'Emotional Capacity',
      value: Math.round(subscores.mentalReadiness),
      direction: 'higher-better',
      status: metricStatus(subscores.mentalReadiness),
      detailKo: '긴장도, 감정 안정감, 집중 선명도를 종합한 촬영 몰입 준비도입니다.',
      detailEn: 'Combines tension, mood stability, and focus clarity.',
    },
    {
      id: 'strainReserve',
      labelKo: '부하 여유도',
      labelEn: 'Load Reserve',
      value: Math.round(subscores.strainReserve),
      direction: 'higher-better',
      status: metricStatus(subscores.strainReserve),
      detailKo: '피로, 수분/영양, 컨디션 이상 신호를 기준으로 오늘 버틸 여유를 추정합니다.',
      detailEn: 'Estimates daily reserve from fatigue, fueling, hydration, and illness flags.',
    },
    {
      id: 'fatigue',
      labelKo: '피로 부담',
      labelEn: 'Fatigue Load',
      value: Math.round(burden.fatigue),
      direction: 'lower-better',
      status: metricStatus(burden.fatigue, true),
      detailKo: '높을수록 피로가 누적되어 테이크 반복, 대기 시간, 액션 수행에 영향을 줄 수 있습니다.',
      detailEn: 'Higher values suggest accumulated fatigue that may affect repeated takes and action work.',
    },
    {
      id: 'pain',
      labelKo: '통증/불편 부담',
      labelEn: 'Pain Signal',
      value: Math.round(burden.pain),
      direction: 'lower-better',
      status: metricStatus(burden.pain, true),
      detailKo: '근육통, 관절 뻣뻣함, 부위별 불편 강도를 통합한 신체 리스크 지표입니다.',
      detailEn: 'Integrates soreness, stiffness, and focal discomfort intensity.',
    },
    {
      id: 'sceneRisk',
      labelKo: '장면 리스크',
      labelEn: 'Scene Load Mismatch',
      value: Math.round(sceneRisk),
      direction: 'lower-better',
      status: metricStatus(sceneRisk, true),
      detailKo: '오늘 예정 장면 부담과 현재 컨디션의 충돌 정도입니다. 높을수록 촬영 전 조정이 필요합니다.',
      detailEn: 'Reflects the mismatch between today\'s scene demand and self-reported readiness signals. Higher means care adjustment is more important.',
    },
    {
      id: 'confidence',
      labelKo: '분석 신뢰도',
      labelEn: 'Data Confidence',
      value: Math.round(confidence),
      direction: 'higher-better',
      status: metricStatus(confidence),
      detailKo: '오늘 직접 답변한 항목 수와 핵심 위험 항목의 완성도를 기준으로 산출합니다.',
      detailEn: 'Based on direct answers and completeness of key risk fields.',
    },
  ];
}

function computeSceneRisk(readiness: number, burden: DayMetrics['burden'], subscores: DayMetrics['subscores']) {
  const mismatch = Math.max(0, burden.scene - subscores.sceneTolerance);
  return clamp(
    burden.scene * 0.32 +
    burden.pain * 0.20 +
    burden.fatigue * 0.18 +
    burden.mental * 0.14 +
    burden.illness * 0.10 +
    (100 - readiness) * 0.16 +
    mismatch * 0.12
  );
}

function computeSceneStrain(sceneRisk: number) {
  // Actorology 0-21 scene-load index derived from self-reported demand/readiness.
  return Number((21 * Math.pow(sceneRisk / 100, 1.35)).toFixed(1));
}

function computeConfidence(rawAnswers: Partial<DailyAnswers>, inferredFields: string[]) {
  const required: Array<keyof DailyAnswers> = [
    'sleepDuration',
    'sleepQuality',
    'perceivedRecovery',
    'fatigue',
    'muscleSoreness',
    'mentalTension',
    'illnessSignals',
    'sceneDemand',
  ];
  const completedRequired = required.filter((field) => rawAnswers[field] !== undefined).length;
  const optionalBoost = [
    'wakeReadiness',
    'energyLevel',
    'focusClarity',
    'hydrationStatus',
    'fuelingStatus',
    'historyRelatedPain',
    'discomfortIntensity',
    'focusArea',
    'moodStability',
    'mentalFatigue',
    'painNovelty',
    'movementLimit',
    'sceneComplexity',
  ]
    .filter((field) => rawAnswers[field as keyof DailyAnswers] !== undefined).length;
  return clamp(46 + completedRequired * 5 + optionalBoost * 2.4 - inferredFields.length * 0.9);
}

function computeActionLevel(
  readiness: number,
  sceneRisk: number,
  burden: DayMetrics['burden'],
  riskFlags: RiskFlag[]
): ActionLevel {
  if (sceneRisk >= 78 || burden.illness >= 75 || (burden.pain >= 88 && burden.scene >= 75)) return 'Red';
  if (sceneRisk >= 62 || readiness < 50 || riskFlags.some((flag) => flag.severity === 'high')) return 'Orange';
  if (sceneRisk >= 42 || readiness < 72 || riskFlags.length > 0) return 'Yellow';
  return 'Green';
}

function generateCoaching(
  answers: DailyAnswers,
  readiness: number,
  subscores: DayMetrics['subscores'],
  riskFlags: RiskFlag[]
): {
  coachingMessage: { ko: string; en: string };
  insight: { ko: string; en: string };
} {
  const focusArea = answers.focusArea && answers.focusArea !== 'General' ? answers.focusArea : '전신';
  const demandingScene = answers.demandingScene && answers.demandingScene !== 'Standard'
    ? answers.demandingScene
    : '오늘 주요 장면';

  let coachingKo = '';
  let coachingEn = '';

  if (readiness >= 75) {
    coachingKo = '오늘은 촬영 투입 준비도가 높습니다. 고난도 동작은 가능하지만, 현재 좋은 상태를 유지하기 위해 테이크 사이 수분 섭취와 가벼운 움직임을 유지하세요.';
    coachingEn = 'Readiness is high today. Demanding work is acceptable, while hydration and light movement between takes should preserve the state.';
  } else if (readiness >= 55) {
    coachingKo = '오늘은 관리형 투입 상태입니다. 강도 높은 장면 전 워밍업 시간을 확보하고, 대기 시간에는 회복 루틴을 넣는 것이 좋습니다.';
    coachingEn = 'Today is a managed-readiness day. Secure warm-up time before high-demand scenes and add recovery blocks during waiting periods.';
  } else {
    coachingKo = '오늘은 신체 또는 심리 부하가 높은 상태입니다. 무리한 반복 동작을 줄이고, TEAM CHIU와 강도 조절을 먼저 논의하세요.';
    coachingEn = 'Today shows elevated body or mental load. Reduce repeated high-intensity actions and align load adjustments with staff.';
  }

  if (answers.discomfortIntensity >= 3 && focusArea !== '전신') {
    coachingKo += ` 특히 ${focusArea} 부위는 사전 가동성 체크와 통증 범위 확인이 필요합니다.`;
    coachingEn += ` The ${focusArea} area needs mobility screening and pain-range checks before action work.`;
  }

  const lowest = Object.entries(subscores).sort((a, b) => a[1] - b[1])[0];
  const lowestLabelKo: Record<string, string> = {
    sleepRecovery: '수면 회복',
    bodyReadiness: '신체 준비도',
    mentalReadiness: '심리/집중 상태',
    strainReserve: '부하 여유도',
    sceneTolerance: '장면 대응력',
  };
  const lowestLabelEn: Record<string, string> = {
    sleepRecovery: 'sleep recovery',
    bodyReadiness: 'body readiness',
    mentalReadiness: 'mental readiness',
    strainReserve: 'strain reserve',
    sceneTolerance: 'scene tolerance',
  };

  const flagTextKo = riskFlags.length > 0
    ? ` 감지된 주요 플래그는 ${riskFlags.map((flag) => flag.titleKo).join(', ')}입니다.`
    : ' 고위험 플래그는 감지되지 않았습니다.';
  const flagTextEn = riskFlags.length > 0
    ? ` Key flags: ${riskFlags.map((flag) => flag.titleEn).join(', ')}.`
    : ' No high-risk flags detected.';

  return {
    coachingMessage: { ko: coachingKo, en: coachingEn },
    insight: {
      ko: `${demandingScene} 기준으로 가장 약한 축은 ${lowestLabelKo[lowest[0]]}입니다.${flagTextKo}`,
      en: `For ${demandingScene}, the weakest axis is ${lowestLabelEn[lowest[0]]}.${flagTextEn}`,
    },
  };
}

export function calculateReadiness(rawAnswers: Partial<DailyAnswers>): DayMetrics {
  const answers = normalizeAnswers(rawAnswers);
  const inferredFields = getInferredFields(rawAnswers);
  const protocol = buildCheckinProtocol(rawAnswers, inferredFields);

  const sleepRecovery = weightedScore([
    [asScore(answers.sleepDuration), 0.28],
    [asScore(answers.sleepQuality), 0.30],
    [asScore(answers.sleepContinuity), 0.22],
    [asScore(answers.wakeReadiness), 0.20],
  ]);

  const bodyReadiness = weightedScore([
    [asScore(answers.energyLevel), 0.20],
    [asScore(answers.perceivedRecovery), 0.22],
    [inverseScore(answers.fatigue), 0.20],
    [inverseScore(answers.muscleSoreness), 0.14],
    [inverseScore(answers.jointStiffness), 0.10],
    [inverseScore(answers.discomfortIntensity), 0.08],
    [inverseScore(answers.movementLimit), 0.06],
  ]);

  const mentalReadiness = weightedScore([
    [inverseScore(answers.mentalTension), 0.30],
    [asScore(answers.moodStability), 0.22],
    [asScore(answers.focusClarity), 0.28],
    [inverseScore(answers.mentalFatigue), 0.20],
  ]);

  const strainReserve = weightedScore([
    [inverseScore(answers.fatigue), 0.24],
    [asScore(answers.perceivedRecovery), 0.18],
    [asScore(answers.hydrationStatus), 0.16],
    [asScore(answers.fuelingStatus), 0.18],
    [inverseScore(answers.illnessSignals), 0.16],
    [sleepRecovery, 0.08],
  ]);

  const sceneTolerance = weightedScore([
    [bodyReadiness, 0.34],
    [mentalReadiness, 0.26],
    [strainReserve, 0.20],
    [inverseScore(answers.sceneDemand), 0.12],
    [inverseScore(answers.sceneComplexity), 0.08],
  ]);

  const burden = {
    fatigue: asScore(answers.fatigue),
    pain: mean([
      asScore(answers.muscleSoreness),
      asScore(answers.jointStiffness),
      asScore(answers.discomfortIntensity),
      asScore(answers.movementLimit),
      asScore(answers.painNovelty),
    ]),
    mental: mean([asScore(answers.mentalTension), asScore(answers.mentalFatigue)]),
    illness: asScore(answers.illnessSignals),
    scene: weightedScore([
      [asScore(answers.sceneDemand), 0.70],
      [asScore(answers.sceneComplexity), 0.30],
    ]),
  };

  const penalty =
    (answers.illnessSignals >= 4 ? 8 : 0) +
    (answers.discomfortIntensity >= 5 ? 7 : 0) +
    (answers.movementLimit >= 5 ? 6 : 0) +
    (answers.painNovelty >= 5 ? 5 : 0) +
    (answers.historyRelatedPain >= 5 ? 5 : answers.historyRelatedPain >= 4 ? 3 : 0) +
    (answers.hydrationStatus <= 1 || answers.fuelingStatus <= 1 ? 5 : 0) +
    (answers.mentalFatigue >= 5 ? 5 : 0) +
    (answers.painType === 'sharp' ? 12 : 0) + // Veto penalty for sharp pain
    (answers.painType === 'numb' ? 10 : 0) +
    ((answers.sceneDemand >= 5 || answers.sceneComplexity >= 5) && strainReserve < 55 ? 5 : 0);

  const readiness = clamp(weightedScore([
    [sleepRecovery, 0.24],
    [bodyReadiness, 0.28],
    [mentalReadiness, 0.20],
    [strainReserve, 0.18],
    [sceneTolerance, 0.10],
  ]) - penalty);

  let status: ReadinessStatus = 'OK';
  let color = 'rgba(0, 255, 157, 0.4)';
  if (readiness < 55) {
    status = 'Focus';
    color = 'rgba(255, 94, 94, 0.4)';
  } else if (readiness < 75) {
    status = 'Watch';
    color = 'rgba(255, 179, 64, 0.4)';
  }

  const subscores = {
    sleepRecovery,
    bodyReadiness,
    mentalReadiness,
    strainReserve,
    sceneTolerance,
  };
  const riskFlags = buildRiskFlags(answers, subscores);
  const sceneRisk = computeSceneRisk(readiness, burden, subscores);
  const sceneStrain = computeSceneStrain(sceneRisk);
  const confidence = computeConfidence(rawAnswers, inferredFields);
  const actionLevel = computeActionLevel(readiness, sceneRisk, burden, riskFlags);
  const reportMetrics = buildReportMetrics(subscores, burden, sceneRisk, confidence);
  const { coachingMessage, insight } = generateCoaching(answers, readiness, subscores, riskFlags);

  return {
    date: localDateStr(),
    readiness,
    sceneRisk,
    sceneStrain,
    confidence,
    actionLevel,
    status,
    color,
    labels: {
      sleep: Math.round(sleepRecovery),
      load: Math.round(100 - bodyReadiness),
      scene: Math.round(sceneTolerance),
    },
    subscores,
    burden,
    reportMetrics,
    riskFlags,
    inferredFields,
    protocol,
    coachingMessage,
    insight,
    answers,
  };
}

export function sanitizeDailyCheckMetrics(metrics: DayMetrics): DayMetrics {
  return {
    ...metrics,
    burden: {
      ...metrics.burden,
      pain: 0,
      illness: 0,
    },
    reportMetrics: metrics.reportMetrics.filter((metric) => (
      metric.id === 'sleepRecovery' ||
      metric.id === 'fatigue' ||
      metric.id === 'sceneRisk' ||
      metric.id === 'confidence'
    )),
    riskFlags: [],
    protocol: {
      ...metrics.protocol,
      mode: 'triage',
      adaptiveBranches: [],
      researchUse: {
        suitableForImmediateTriage: true,
        suitableForTrendDisplay: true,
        minimumDailyProfileComplete: false,
      },
    },
    coachingMessage: {
      ko: '오늘 입력한 6개 항목만 기반으로 TEAM CHIU가 확인할 신호를 정리했습니다.',
      en: 'TEAM CHIU signals were prepared from only the six Daily Check answers submitted today.',
    },
    insight: {
      ko: '개인 기준선 추세는 유효 응답이 7회 이상 쌓인 뒤 표시됩니다.',
      en: 'Personal baseline trends are shown only after at least seven valid Daily Check responses.',
    },
  };
}

function metricValue(day: DayMetrics, key: 'readiness' | 'sleep' | 'body' | 'mental' | 'fatigue' | 'pain') {
  if (key === 'readiness') return day.readiness;
  if (key === 'sleep') return day.subscores?.sleepRecovery ?? day.labels.sleep;
  if (key === 'body') return day.subscores?.bodyReadiness ?? 100 - day.labels.load;
  if (key === 'mental') return day.subscores?.mentalReadiness ?? day.readiness;
  if (key === 'fatigue') return day.burden?.fatigue ?? asScore(day.answers?.fatigue);
  return day.burden?.pain ?? mean([
    asScore(day.answers?.muscleSoreness),
    asScore(day.answers?.jointStiffness),
    asScore(day.answers?.discomfortIntensity),
    asScore(day.answers?.movementLimit),
    asScore(day.answers?.painNovelty),
  ]);
}

function average(values: number[]) {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function stdDev(values: number[]) {
  if (values.length < 3) return null;
  const avg = average(values);
  if (avg === null) return null;
  const variance = values.reduce((sum, value) => sum + (value - avg) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

function averageFor(days: DayMetrics[], key: Parameters<typeof metricValue>[1], count: number) {
  return average(days.slice(-count).map((day) => metricValue(day, key)));
}

function deviationFor(today: DayMetrics, baselineDays: DayMetrics[], key: Parameters<typeof metricValue>[1]): BaselineDeviation {
  const value = metricValue(today, key);
  const baselineValues = baselineDays.map((day) => metricValue(day, key));
  const baseline = average(baselineValues);
  const sd = stdDev(baselineValues);

  if (baseline === null || baselineValues.length < 7 || !sd || sd < 4) {
    return {
      value: Math.round(value),
      baseline: baseline === null ? null : Math.round(baseline),
      delta: baseline === null ? null : Math.round(value - baseline),
      zScore: null,
      label: 'baseline-building',
    };
  }

  const zScore = (value - baseline) / sd;
  let label: BaselineDeviation['label'] = 'normal';
  if (zScore >= 0.75) label = 'above-baseline';
  if (zScore <= -0.75) label = 'below-baseline';
  if (zScore <= -1.25) label = 'well-below-baseline';

  return {
    value: Math.round(value),
    baseline: Math.round(baseline),
    delta: Math.round(value - baseline),
    zScore: Number(zScore.toFixed(2)),
    label,
  };
}

export function analyzeReadinessHistory(history: DayMetrics[], todayOverride?: DayMetrics): ReadinessAnalytics {
  const sorted = [...history]
    .filter((day) => Number.isFinite(day.readiness))
    .sort((a, b) => a.date.localeCompare(b.date));
  const today = todayOverride ?? sorted[sorted.length - 1];
  const withoutToday = today ? sorted.filter((day) => day.date !== today.date) : sorted.slice(0, -1);
  const baselineDays = withoutToday.slice(-28);
  const last7 = sorted.slice(-7);

  const readiness7 = averageFor(sorted, 'readiness', 7);
  const readiness14 = averageFor(sorted, 'readiness', 14);
  const readiness28 = averageFor(sorted, 'readiness', 28);
  const prior7 = sorted.slice(-14, -7);
  const prior14 = sorted.slice(-28, -14);
  const prior7Avg = average(prior7.map((day) => metricValue(day, 'readiness')));
  const prior14Avg = average(prior14.map((day) => metricValue(day, 'readiness')));
  const readiness7Delta = readiness7 !== null && prior7Avg !== null ? Math.round(readiness7 - prior7Avg) : null;
  const readiness14Delta = readiness14 !== null && prior14Avg !== null ? Math.round(readiness14 - prior14Avg) : null;

  // Exploratory acute:chronic scene-load ratio.
  // This is only shown when enough subjective scene-load records exist; it is not an injury prediction model.
  const acuteStrains = last7.map(day => day.sceneStrain ?? 0);
  const chronicStrains = sorted.slice(-28).map(day => day.sceneStrain ?? 0);
  
  const acuteAvg = acuteStrains.length > 0 ? mean(acuteStrains) : 0;
  const chronicAvg = chronicStrains.length > 0 ? mean(chronicStrains) : 0;
  
  const hasEnoughLoadHistory = sorted.length >= 14 && chronicAvg > 0;
  const acwrVal = hasEnoughLoadHistory ? acuteAvg / chronicAvg : undefined;
  const acwr = acwrVal === undefined ? undefined : Number(acwrVal.toFixed(2));
  const acwrDanger = acwr !== undefined && acwr >= 1.5;

  let direction: ReadinessAnalytics['trend']['direction'] = 'insufficient-data';
  if (readiness7Delta !== null) {
    direction = readiness7Delta <= -5 ? 'declining' : readiness7Delta >= 5 ? 'improving' : 'stable';
  }

  const fallbackDay = today ?? calculateReadiness({});
  
  // Attach exploratory ratio only when the sample is large enough to avoid false precision.
  if (today && acwr !== undefined) {
    today.acwr = acwr;
  }
  if (acwr !== undefined) {
    fallbackDay.acwr = acwr;
  }

  return {
    sampleSize: sorted.length,
    movingAverages: {
      readiness7: readiness7 === null ? null : Math.round(readiness7),
      readiness14: readiness14 === null ? null : Math.round(readiness14),
      readiness28: readiness28 === null ? null : Math.round(readiness28),
      sleep7: Math.round(averageFor(sorted, 'sleep', 7) ?? metricValue(fallbackDay, 'sleep')),
      body7: Math.round(averageFor(sorted, 'body', 7) ?? metricValue(fallbackDay, 'body')),
      mental7: Math.round(averageFor(sorted, 'mental', 7) ?? metricValue(fallbackDay, 'mental')),
      fatigue7: Math.round(averageFor(sorted, 'fatigue', 7) ?? metricValue(fallbackDay, 'fatigue')),
      pain7: Math.round(averageFor(sorted, 'pain', 7) ?? metricValue(fallbackDay, 'pain')),
    },
    readinessDeviation: deviationFor(fallbackDay, baselineDays, 'readiness'),
    sleepDeviation: deviationFor(fallbackDay, baselineDays, 'sleep'),
    bodyDeviation: deviationFor(fallbackDay, baselineDays, 'body'),
    mentalDeviation: deviationFor(fallbackDay, baselineDays, 'mental'),
    acuteRisk: {
      focusDays7: last7.filter((day) => day.status === 'Focus').length,
      watchOrFocusDays7: last7.filter((day) => day.status !== 'OK').length,
      highPainDays7: last7.filter((day) => metricValue(day, 'pain') >= 75).length,
      highMentalDays7: last7.filter((day) => (day.burden?.mental ?? 0) >= 75 || metricValue(day, 'mental') <= 35).length,
      highIllnessDays7: last7.filter((day) => day.burden?.illness >= 75).length,
    },
    trend: {
      readiness7Delta,
      readiness14Delta,
      direction,
      acwr,
      acwrDanger,
    },
  };
}

export function isValidDailyCheckMetric(day: DayMetrics | null | undefined): day is DayMetrics {
  if (!day || !Number.isFinite(day.readiness) || !day.answers) return false;
  if (!hasDirectDailyCheckFields(day)) return false;
  return DAILY_CHECK_REQUIRED_FIELDS.every((field) => {
    const value = day.answers[field];
    if (field === 'focusArea') return typeof value === 'string' && value.trim().length > 0;
    return isLikert5(value);
  });
}

export function buildPersonalBaselineTrend(history: DayMetrics[], windowSize = 28) {
  const today = localDateStr();
  const start = new Date(`${today}T00:00:00`);
  start.setDate(start.getDate() - (windowSize - 1));
  const startStr = localDateStr(start);
  const valid = history
    .filter(isValidDailyCheckMetric)
    .filter((day) => day.date >= startStr && day.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-windowSize);
  const hasEnoughData = valid.length >= MIN_PERSONAL_TREND_RESPONSES;
  const baseline = hasEnoughData
    ? valid.reduce((sum, day) => sum + day.readiness, 0) / valid.length
    : null;

  return {
    valid,
    baseline,
    hasEnoughData,
    minimumResponses: MIN_PERSONAL_TREND_RESPONSES,
    points: hasEnoughData ? valid.map((day) => ({
      date: day.date,
      label: day.date.slice(5),
      change: baseline === null ? 0 : Math.round(day.readiness - baseline),
    })) : [],
  };
}
