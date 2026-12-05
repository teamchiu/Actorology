export type ReadAdapterLocale = 'ko' | 'en'
export type ReadAdapterQuestionnaireVersion = 'ASDC-Q-0.1' | 'APEX-Q-0.1'
export type LocalCompletionState = 'NOT_STARTED' | 'IN_PROGRESS' | 'READY_FOR_SUBMISSION' | 'BLOCKED_BY_REQUIRED_RESPONSE' | 'COMPLETED_LOCALLY_NOT_SUBMITTED'
export type LocalResponse = Readonly<
  | { questionId: string; fieldName: string; responseState: 'ANSWERED'; value: number | string }
  | { questionId: string; fieldName: string; responseState: 'MISSING'; missingCode: string }
>
export type QuestionnaireReadInput = Readonly<{ questionnaireVersion: ReadAdapterQuestionnaireVersion; locale: ReadAdapterLocale; localResponses?: readonly LocalResponse[] }>
export type AdapterError = Readonly<{ errorCode: string; rule: string; message: string; path: string }>
