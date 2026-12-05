import { questions } from '../../../shared/measurement-registry/master-registry.json';
import { localization, morningQuestionnaire } from '../../../shared/questionnaire-definition/questionnaire-definition.v0.1.json';

export const morningQuestions = questions.filter(question => question.questionnaireVersion === 'ASDC-Q-0.1');
export const morningDefinitions = { localization, morningQuestionnaire };
