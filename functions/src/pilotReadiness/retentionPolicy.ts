export const RETENTION_POLICY_VERSION = 'PROJECT-ACTIVE-PLUS-90-UTC-0.1' as const;
export const RETENTION_EXECUTION_ENABLED = false as const;

export const RETENTION_EXCLUDED_CLASSES = [
  'CONSENT_EVIDENCE',
  'SECURITY_AUDIT_EVIDENCE',
  'LEGAL_CONTRACT_EVIDENCE',
  'DEIDENTIFIED_AGGREGATE',
  'FINAL_REPORT_ARTIFACT',
] as const;

export type RetentionRecordClass = 'RAW_DAILY_CHECK' | typeof RETENTION_EXCLUDED_CLASSES[number] | 'UNKNOWN';
export type RetentionClassification = 'DELETE_CANDIDATE' | 'EXCLUDED_PRESERVE' | 'OPERATOR_REVIEW_REQUIRED';

function validDate(value: string | Date) {
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  if (!Number.isFinite(date.getTime())) throw new Error('INVALID_RETENTION_DATE');
  return date;
}

export function computeRetentionDeadline(endedAt: string | Date): string {
  const deadline = validDate(endedAt);
  deadline.setUTCDate(deadline.getUTCDate() + 90);
  return deadline.toISOString();
}

export function classifyRetentionRecord(recordClass: RetentionRecordClass): RetentionClassification {
  if (recordClass === 'RAW_DAILY_CHECK') return 'DELETE_CANDIDATE';
  if ((RETENTION_EXCLUDED_CLASSES as readonly string[]).includes(recordClass)) return 'EXCLUDED_PRESERVE';
  return 'OPERATOR_REVIEW_REQUIRED';
}

export function isRetentionEligible(endedAt: string | Date, asOf: string | Date): boolean {
  return validDate(asOf).getTime() >= validDate(computeRetentionDeadline(endedAt)).getTime();
}
