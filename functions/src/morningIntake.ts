import { masterRegistry } from './measurement/masterRegistry.generated';
import { validateMorningAnswers } from './protocol/_shared/validation';
import type { MorningAnswers } from './protocol/_shared/contracts';

export { MORNING_INTAKE_VERSION } from './protocol/_shared/contracts';
export type { MorningAnswers, MorningResponse } from './protocol/_shared/contracts';

const questions = masterRegistry.questions.filter(question => question.questionnaireVersion === 'ASDC-Q-0.1');

export function normalizeMorningAnswers(raw: unknown): MorningAnswers {
  return validateMorningAnswers(raw, questions);
}
