import registry from '../../shared/measurement-registry/master-registry.json';
import definitions from '../../shared/questionnaire-definition/questionnaire-definition.v0.1.json';
import { apiClient } from '../api/apiClient';
import { MORNING_INTAKE_VERSION as MORNING_VERSION, type MorningCheckSubmission } from '../../shared/protocol/contracts';
import { isOperationalDate, isProtocolRecord } from '../../shared/protocol/validation';
import type { MorningDraft } from '../utils/encryptedMorningDraft';

export { MORNING_VERSION };
export type { MorningAnswers, MorningResponse } from '../../shared/protocol/contracts';
export const morningQuestions = registry.questions.filter(q => q.questionnaireVersion === 'ASDC-Q-0.1');
export const morningDefinitions = definitions;

export function serializeMorningCheck(draft: MorningDraft): MorningCheckSubmission {
  const answers = { ...draft.answers };
  const support = answers.support_request_status;
  if (support?.responseState !== 'ANSWERED' || support.value !== 'YES') {
    delete answers.body_region_events;
    delete answers.preferred_support_timing;
    delete answers.support_request_note;
  }
  return {
    userId: draft.actorId,
    productionId: draft.productionId,
    date: draft.localUxDate,
    questionnaireVersion: MORNING_VERSION,
    answers,
  };
}

export async function getMorningServerDate(): Promise<string | null> {
  try {
    const window = await apiClient('/api/me/window');
    return isProtocolRecord(window) && isOperationalDate(window.serverDate) ? window.serverDate : null;
  } catch {
    return null;
  }
}
