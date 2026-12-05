import { apiClient, ApiError } from '../api/apiClient';
import type { DailyAnswers, DayMetrics } from '../utils/scienceEngine';
import { useAuthStore } from '../stores/useAuthStore';
import { SCOPED_DAILY_CHECK_CAPABILITY, type DailyCheckAcknowledgement,
  type DailyCheckScope, type MorningCheckSubmission } from '../../shared/protocol/contracts';
import { isOperationalDate } from '../../shared/protocol/validation';
import { publishNewCheckinAck } from '../features/records/recordRules';
import { useAppUpdateState } from '../stores/useAppUpdateState';

// Capability, not authority: only the server chooses storage identity.
export { SCOPED_DAILY_CHECK_CAPABILITY };
export type { MorningCheckSubmission };

interface LegacyDailyCheckSubmission extends DailyCheckScope {
  answers: Pick<DailyAnswers,
    'perceivedRecovery' | 'fatigue' | 'mentalTension' | 'energyLevel' | 'focusArea' | 'sceneDemand'
  > & Partial<Pick<DailyAnswers, 'customFocusArea' | 'demandingScene'>>;
  questionnaireVersion?: never;
}

export type DailyCheckSubmission = LegacyDailyCheckSubmission | MorningCheckSubmission;

export interface DailyCheckSubmissionResponse extends DailyCheckScope {
  success: boolean;
  existing?: boolean;
  metrics: DailyCheckAcknowledgement<DayMetrics>['metrics'];
  questionnaireVersion?: string | null;
}

export async function submitDailyCheck(payload: DailyCheckSubmission, expectedServerDate?: string): Promise<DailyCheckSubmissionResponse> {
  const submit = () => sendDailyCheck(payload, expectedServerDate);
  if (typeof navigator === 'undefined' || !navigator.locks) return submit();
  // Serialize submissions by account and production even when the device dates disagree.
  return navigator.locks.request(JSON.stringify(['actorology-checkin', payload.userId, payload.productionId]),
    { ifAvailable: true }, lock => {
      if (!lock) throw new ApiError(409, 'DAILY_CHECK_SUBMISSION_IN_PROGRESS', 'DAILY_CHECK_SUBMISSION_IN_PROGRESS');
      return submit();
    });
}

async function sendDailyCheck(payload: DailyCheckSubmission, expectedServerDate?: string): Promise<DailyCheckSubmissionResponse> {
  const update = useAppUpdateState.getState();
  const session = useAuthStore.getState();
  if (update.required || update.activating) throw new ApiError(426, 'CLIENT_UPGRADE_REQUIRED', 'CLIENT_UPGRADE_REQUIRED');
  if (session.user?.uid !== payload.userId || session.isLocked || session.contextSource === 'BLOCKED') {
    throw new ApiError(422, 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH', 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH');
  }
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
  if (response?.success !== true || response.userId !== payload.userId ||
    response.productionId !== payload.productionId ||
    !isOperationalDate(response.date) ||
    (expectedServerDate !== undefined && response.date !== expectedServerDate) ||
    response.metrics?.date !== response.date) {
    throw new ApiError(422, 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH', 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH');
  }
  const current = useAuthStore.getState();
  if (current.user !== session.user || current.isLocked || current.contextSource === 'BLOCKED') {
    throw new ApiError(422, 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH', 'DAILY_CHECK_RESPONSE_IDENTITY_MISMATCH');
  }
  if (payload.questionnaireVersion && response.questionnaireVersion !== payload.questionnaireVersion) {
    throw new ApiError(422, 'MORNING_EXISTING_LEGACY_RECORD', 'MORNING_EXISTING_LEGACY_RECORD');
  }
  if (!response.existing) publishNewCheckinAck(response);
  return response;
}
