import { apiClient, ApiError } from '../api/apiClient';
import type { DailyAnswers, DayMetrics } from '../utils/scienceEngine';
import { useAuthStore } from '../stores/useAuthStore';
import type { MorningAnswers, MORNING_VERSION } from './morningCheck';

// Capability, not authority: only the server chooses storage identity.
export const SCOPED_DAILY_CHECK_CAPABILITY = 'daily_check_scoped_identity_v1';

interface DailyCheckScope {
  userId: string;
  date: string;
  productionId: string;
}

interface LegacyDailyCheckSubmission extends DailyCheckScope {
  answers: Pick<DailyAnswers,
    'perceivedRecovery' | 'fatigue' | 'mentalTension' | 'energyLevel' | 'focusArea' | 'sceneDemand'
  > & Partial<Pick<DailyAnswers, 'customFocusArea' | 'demandingScene'>>;
  questionnaireVersion?: never;
}

export interface MorningCheckSubmission extends DailyCheckScope {
  answers: MorningAnswers;
  questionnaireVersion: typeof MORNING_VERSION;
}

export type DailyCheckSubmission = LegacyDailyCheckSubmission | MorningCheckSubmission;

export interface DailyCheckSubmissionResponse {
  success: boolean;
  userId: string;
  existing?: boolean;
  date: string;
  productionId: string;
  metrics: DayMetrics;
  questionnaireVersion?: string | null;
}

export async function submitDailyCheck(payload: DailyCheckSubmission, expectedServerDate?: string): Promise<DailyCheckSubmissionResponse> {
  const response = await apiClient('/api/me/daily-check', {
    method: 'POST',
    appCheckTokenMode: 'pilot-limited-use-candidate',
    body: JSON.stringify({
      date: payload.date,
      productionId: payload.productionId,
      answers: payload.answers,
      ...(payload.questionnaireVersion ? { questionnaireVersion: payload.questionnaireVersion } : {}),
      clientCapability: SCOPED_DAILY_CHECK_CAPABILITY,
    }),
  });
  // Server date is authoritative, including delayed sync and incorrect device clocks.
  const validDate = typeof response?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(response.date) &&
    Number.isFinite(Date.parse(`${response.date}T00:00:00Z`)) &&
    new Date(`${response.date}T00:00:00Z`).toISOString().slice(0, 10) === response.date;
  if (response?.success !== true || response.userId !== payload.userId ||
    response.productionId !== payload.productionId ||
    !validDate ||
    (expectedServerDate !== undefined && response.date !== expectedServerDate) ||
    response.metrics?.date !== response.date) {
    throw new ApiError(422, 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH', 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH');
  }
  if (useAuthStore.getState().user?.uid !== payload.userId || useAuthStore.getState().isLocked) {
    throw new ApiError(422, 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH', 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH');
  }
  if (payload.questionnaireVersion && response.questionnaireVersion !== payload.questionnaireVersion) {
    throw new ApiError(422, 'MORNING_EXISTING_LEGACY_RECORD', 'MORNING_EXISTING_LEGACY_RECORD');
  }
  return response;
}
