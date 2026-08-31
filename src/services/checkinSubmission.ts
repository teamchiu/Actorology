import { apiClient } from '../api/apiClient';
import type { DailyAnswers, DayMetrics } from '../utils/scienceEngine';

export interface DailyCheckSubmission {
  userId: string;
  date: string;
  answers: Pick<DailyAnswers,
    'perceivedRecovery' | 'fatigue' | 'mentalTension' | 'energyLevel' | 'focusArea' | 'sceneDemand'
  > & Partial<Pick<DailyAnswers, 'customFocusArea' | 'demandingScene'>>;
  productionId: string;
}

export interface DailyCheckSubmissionResponse {
  success: boolean;
  existing?: boolean;
  date: string;
  productionId: string;
  metrics: DayMetrics;
}

export async function submitDailyCheck(payload: DailyCheckSubmission): Promise<DailyCheckSubmissionResponse> {
  return apiClient('/api/me/daily-check', {
    method: 'POST',
    appCheckTokenMode: 'pilot-limited-use-candidate',
    body: JSON.stringify({
      date: payload.date,
      productionId: payload.productionId,
      answers: payload.answers,
    }),
  });
}
