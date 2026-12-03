import { MORNING_INTAKE_VERSION, type MorningAnswers, type MorningCheckSubmission, type MorningResponse } from '../../../shared/protocol/contracts';
import type { MorningDraft } from '../../utils/encryptedMorningDraft';

const supportDetails = ['body_region_events', 'preferred_support_timing', 'support_request_note'];

export function requestsSupport(answers: MorningAnswers) {
  const response = answers.support_request_status;
  return response?.responseState === 'ANSWERED' && response.value === 'YES';
}

function removeUnrequestedSupport(answers: MorningAnswers) {
  if (!requestsSupport(answers)) {
    for (const field of supportDetails) delete answers[field];
  }
  return answers;
}

export function changeAnswer(answers: MorningAnswers, field: string, response?: MorningResponse) {
  const next = { ...answers };
  if (response) next[field] = response;
  else delete next[field];
  return field === 'support_request_status' ? removeUnrequestedSupport(next) : next;
}

export function serializeMorning(draft: MorningDraft): MorningCheckSubmission {
  return {
    userId: draft.actorId,
    productionId: draft.productionId,
    date: draft.localUxDate,
    questionnaireVersion: MORNING_INTAKE_VERSION,
    answers: removeUnrequestedSupport({ ...draft.answers }),
  };
}

export function resolveCheckinProduction(active: string | undefined, assigned: readonly string[] | undefined, preferred: string) {
  return [active, preferred].find(id => id !== undefined && assigned?.includes(id)) ?? assigned?.[0] ?? '';
}

export function requiresDateReview(draft: MorningDraft, currentDate: string | null) {
  return currentDate === null || draft.serverSubmissionDay !== currentDate || draft.localUxDate !== currentDate;
}
