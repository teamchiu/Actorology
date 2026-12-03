import type { MorningAnswers, MorningQuestionRule, MorningResponse } from './contracts';

export function isProtocolRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isOperationalDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function invalid(): never {
  throw Object.assign(new Error('INVALID_DAILY_CHECK_MORNING_INPUT'), { status: 422 });
}

function normalizeResponse(response: unknown, question: MorningQuestionRule): MorningResponse {
  if (!isProtocolRecord(response)) return invalid();
  const keys = Object.keys(response).sort().join(',');
  if (response.responseState === 'MISSING') {
    const code = response.missingCode;
    if (keys !== 'missingCode,responseState' || typeof code !== 'string' || !question.missingCodes.includes(code)) return invalid();
    return { responseState: 'MISSING', missingCode: code };
  }
  if (response.responseState !== 'ANSWERED' || keys !== 'responseState,value') return invalid();
  const value = response.value;
  if (question.responseType === 'MULTI_EVENT_CANDIDATE') return invalid();
  if (question.responseType === 'OPTIONAL_TEXT' || question.responseType.startsWith('ENUM')) {
    if (typeof value !== 'string') return invalid();
    if (question.responseType === 'OPTIONAL_TEXT' ? value.length > (question.max ?? 500)
      : !question.anchors?.some(anchor => anchor.value === value)) return invalid();
    return { responseState: 'ANSWERED', value };
  }
  if (typeof value !== 'number' || !Number.isInteger(value) || value < (question.min ?? 0) || value > (question.max ?? 10)) return invalid();
  return { responseState: 'ANSWERED', value };
}

export function validateMorningAnswers(raw: unknown, questions: readonly MorningQuestionRule[]): MorningAnswers {
  if (!isProtocolRecord(raw) || Object.keys(raw).length > questions.length) return invalid();
  const answers: MorningAnswers = {};
  for (const [field, response] of Object.entries(raw)) {
    const question = questions.find(item => item.fieldName === field);
    if (!question) return invalid();
    answers[field] = normalizeResponse(response, question);
  }
  for (const question of questions) {
    if (question.requiredForSubmission && !answers[question.fieldName]) return invalid();
  }
  const support = answers.support_request_status;
  if (support?.responseState !== 'ANSWERED' || support.value !== 'YES') {
    for (const field of ['body_region_events', 'preferred_support_timing', 'support_request_note']) {
      if (answers[field]?.responseState === 'ANSWERED') return invalid();
    }
  }
  return answers;
}
