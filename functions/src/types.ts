export type TrustedRole = 'actor' | 'staff' | 'trainer' | 'admin';

export interface RequesterProfile {
  uid: string;
  role: TrustedRole | null;
  status: string | null;
  productionIds: string[];
  activeProductionId?: string;
  displayName?: string;
}

export interface ActorHealthSummary {
  injury_count: number;
  active_care_plan: boolean;
  active_care_plan_count: number;
  baseline_complete: boolean;
  health_event_count: number;
  rehab_phase?: string;
  last_treatment_at?: string;
  last_health_event_at?: string;
  risk_areas: string[];
  care_status: 'baseline' | 'active-care' | 'rehab' | 'history-watch';
}

export interface DirectDailyAnswers {
  perceivedRecovery: number;
  fatigue: number;
  mentalTension: number;
  energyLevel: number;
  focusArea: string;
  sceneDemand: number;
  demandingScene?: string;
}

export type WeeklyGrowthGoal = 'weekly_rhythm' | 'pre_scene_reset' | 'recovery_choice';
export type GrowthMissionId = 'breathing' | 'hydrate' | 'warmup' | 'downshift';

export interface GrowthMissionCompletion {
  date: string;
  missionId: GrowthMissionId;
}

export interface GrowthMissionEvent extends GrowthMissionCompletion {
  goal: WeeklyGrowthGoal | null;
}

export type ActionLevel = 'Green' | 'Yellow' | 'Orange' | 'Red';
export type ReadinessStatus = 'OK' | 'Watch' | 'Focus';

export interface ServerDayMetrics {
  date: string;
  readiness: number;
  sceneRisk: number;
  sceneStrain: number;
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
  reportMetrics: unknown[];
  riskFlags: unknown[];
  personalContext?: {
    sampleSize: number;
    baselineApplied: boolean;
    recoveryDelta: number | null;
    fatigueDelta: number | null;
    historyAreaMatched: boolean;
  };
  inferredFields: string[];
  protocol: {
    mode: 'triage';
    directFields: string[];
    inferredFields: string[];
    adaptiveBranches: string[];
    evidenceModel: 'subjective-readiness-v7';
    researchUse: {
      suitableForImmediateTriage: boolean;
      suitableForTrendDisplay: boolean;
      minimumDailyProfileComplete: boolean;
    };
  };
  coachingMessage: { ko: string; en: string };
  insight: { ko: string; en: string };
  answers: DirectDailyAnswers;
}

export interface RateLimitPolicy {
  windowMs: number;
  maxRequests: number;
  lockoutMs: number;
}
