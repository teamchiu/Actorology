import type { DailyAnswers } from './scienceEngine';

export function createInitialCheckinAnswers(): Partial<DailyAnswers> {
  return {
    // These fields are not shown in the six-step check. Keep only the
    // compatibility defaults needed by the readiness calculator.
    sleepDuration: 3,
    sleepQuality: 3,
    painType: 'none',
  };
}
