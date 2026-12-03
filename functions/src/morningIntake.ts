import { masterRegistry } from './measurement/masterRegistry.generated';

export const MORNING_INTAKE_VERSION = 'ASDC_MORNING_V1';
export type MorningResponse = { responseState: 'ANSWERED'; value: number | string } |
  { responseState: 'MISSING'; missingCode: string };
export type MorningAnswers = Record<string, MorningResponse>;

function invalid(): never {
  const error = new Error('INVALID_DAILY_CHECK_MORNING_INPUT');
  (error as Error & { status: number }).status = 422;
  throw error;
}

// Intake only: no score, diagnosis, body alias or independent notification event.
export function normalizeMorningAnswers(raw: unknown): MorningAnswers {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return invalid();
  const questions: ReadonlyArray<{ fieldName: string; responseType: string; requiredForSubmission: boolean;
    missingCodes: readonly string[]; min?: number; max?: number;
    anchors?: ReadonlyArray<{ value: string | number }> }> =
    masterRegistry.questions.filter(q => q.questionnaireVersion === 'ASDC-Q-0.1');
  const source = raw as Record<string, unknown>;
  const result: MorningAnswers = {};
  if (Object.keys(source).length > questions.length) return invalid();
  for (const [field, response] of Object.entries(source)) {
    const question = questions.find(q => q.fieldName === field);
    if (!question || !response || typeof response !== 'object' || Array.isArray(response)) return invalid();
    const answer = response as Record<string, unknown>;
    if (answer.responseState === 'MISSING') {
      if (Object.keys(answer).sort().join(',') !== 'missingCode,responseState' ||
          typeof answer.missingCode !== 'string' || !question.missingCodes.includes(answer.missingCode)) return invalid();
      result[field] = { responseState: 'MISSING', missingCode: answer.missingCode };
    } else if (answer.responseState === 'ANSWERED') {
      if (Object.keys(answer).sort().join(',') !== 'responseState,value') return invalid();
      const value = answer.value;
      if (question.responseType === 'MULTI_EVENT_CANDIDATE') return invalid(); // Approved dictionary is empty.
      if (question.responseType === 'OPTIONAL_TEXT') {
        if (typeof value !== 'string' || value.length > (question.max ?? 500)) return invalid();
      } else if (question.responseType.startsWith('ENUM')) {
        if (typeof value !== 'string' || !question.anchors?.some(anchor => anchor.value === value)) return invalid();
      } else if (typeof value !== 'number' || !Number.isFinite(value) || !Number.isInteger(value) ||
          value < (question.min ?? 0) || value > (question.max ?? 10)) return invalid();
      result[field] = { responseState: 'ANSWERED', value: value as number | string };
    } else return invalid();
  }
  for (const question of questions) {
    if (question.requiredForSubmission && !result[question.fieldName]) return invalid();
  }
  const support = result.support_request_status;
  if (support?.responseState !== 'ANSWERED' || support.value !== 'YES') {
    for (const field of ['body_region_events', 'preferred_support_timing', 'support_request_note']) {
      if (result[field]?.responseState === 'ANSWERED') return invalid();
    }
  }
  return result;
}
