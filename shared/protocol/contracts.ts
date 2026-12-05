export const MORNING_INTAKE_VERSION = 'ASDC_MORNING_V1';
export const SCOPED_DAILY_CHECK_CAPABILITY = 'daily_check_scoped_identity_v1';

export type MorningResponse =
  | { responseState: 'ANSWERED'; value: string | number }
  | { responseState: 'MISSING'; missingCode: string };

export type MorningAnswers = Record<string, MorningResponse>;

export interface MorningQuestionRule {
  fieldName: string;
  responseType: string;
  requiredForSubmission: boolean;
  missingCodes: readonly string[];
  min?: number;
  max?: number;
  anchors?: ReadonlyArray<{ value: string | number }>;
}

export interface DailyCheckScope {
  userId: string;
  productionId: string;
  date: string;
}

export interface MorningCheckSubmission extends DailyCheckScope {
  questionnaireVersion: typeof MORNING_INTAKE_VERSION;
  answers: MorningAnswers;
}

export interface MorningCheckMetrics {
  date: string;
  questionnaireVersion: typeof MORNING_INTAKE_VERSION;
}

export interface DailyCheckAcknowledgement<Metrics> extends DailyCheckScope {
  success: true;
  existing: boolean;
  metrics: Metrics;
  questionnaireVersion: string | null;
}
export interface ProtocolToday {
  operationalDate: string;
  state: 'submitted' | 'not_submitted';
}

export interface ProtocolCheckinDates {
  operationalDate: string;
  dates: string[];
  nextCursor: { date: string; id: string } | null;
}

export interface ProtocolSubmissionStatus {
  productionId: string;
  operationalDate: string;
  start: string;
  end: string;
  actors: Array<{ actorId: string; label: string; submittedDates: string[] }>;
}
