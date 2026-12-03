import registry from '../../shared/measurement-registry/master-registry.json';
import definitions from '../../shared/questionnaire-definition/questionnaire-definition.v0.1.json';
import { apiClient } from '../api/apiClient';
import type { MorningCheckSubmission } from './checkinSubmission';
import type { MorningDraft } from '../utils/encryptedMorningDraft';

export const MORNING_VERSION = 'ASDC_MORNING_V1' as const;
export type MorningResponse = { responseState: 'ANSWERED'; value: number | string } |
  { responseState: 'MISSING'; missingCode: string };
export type MorningAnswers = Record<string, MorningResponse>;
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
    const date = window?.serverDate;
    if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        Number.isFinite(Date.parse(`${date}T00:00:00Z`)) && new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) === date) {
      return date;
    }
  } catch {
    return null;
  }
  return null;
}
