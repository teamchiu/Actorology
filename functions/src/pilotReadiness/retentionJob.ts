import { createHash } from 'crypto';
import {
  RETENTION_EXECUTION_ENABLED,
  RETENTION_POLICY_VERSION,
  classifyRetentionRecord,
  computeRetentionDeadline,
  isRetentionEligible,
  type RetentionRecordClass,
} from './retentionPolicy';

export type RetentionPlanRecord = Readonly<{
  recordRefHash: string;
  recordClass: RetentionRecordClass;
}>;

export type RetentionDryRunInput = Readonly<{
  runId: string;
  projectRefHash: string;
  endedAt: string;
  asOf: string;
  records: readonly RetentionPlanRecord[];
  cursor?: number;
  pageSize?: number;
  executionRequested?: boolean;
  operatorApprovalReference?: string;
}>;

const hash = (value: string) => createHash('sha256').update(value).digest('hex');

export function pilotRetentionJob(input: RetentionDryRunInput) {
  if (!/^[a-f0-9]{16,128}$/i.test(input.projectRefHash)) throw new Error('INVALID_PROJECT_REFERENCE_HASH');
  if (input.records.some((record) => !/^[a-f0-9]{16,128}$/i.test(record.recordRefHash))) {
    throw new Error('INVALID_RECORD_REFERENCE_HASH');
  }
  const deadline = computeRetentionDeadline(input.endedAt);
  const eligible = isRetentionEligible(input.endedAt, input.asOf);
  const cursor = Math.max(0, Math.trunc(input.cursor ?? 0));
  const pageSize = Math.min(100, Math.max(1, Math.trunc(input.pageSize ?? 50)));
  const page = input.records.slice(cursor, cursor + pageSize).map((record) => ({
    ...record,
    classification: classifyRetentionRecord(record.recordClass),
  }));
  const counts = {
    deleteCandidate: eligible ? page.filter((record) => record.classification === 'DELETE_CANDIDATE').length : 0,
    excluded: page.filter((record) => record.classification === 'EXCLUDED_PRESERVE').length,
    operatorReview: page.filter((record) => record.classification === 'OPERATOR_REVIEW_REQUIRED').length,
  };
  const nextCursor = cursor + page.length < input.records.length ? cursor + page.length : null;
  const receiptCore = {
    policyVersion: RETENTION_POLICY_VERSION,
    runId: input.runId,
    projectRefHash: input.projectRefHash,
    deadline,
    asOf: new Date(input.asOf).toISOString(),
    eligible,
    executionEnabled: RETENTION_EXECUTION_ENABLED,
    executionRequested: input.executionRequested === true,
    operatorApprovalPresent: Boolean(input.operatorApprovalReference),
    cursor,
    nextCursor,
    candidateCount: page.length,
    ...counts,
  };
  return Object.freeze({
    mode: 'DRY_RUN_LOCAL_ONLY' as const,
    action: input.executionRequested ? 'EXECUTION_DISABLED' as const : 'NO_DESTRUCTIVE_ACTION' as const,
    records: Object.freeze(page),
    receipt: Object.freeze({ ...receiptCore, receiptHash: hash(JSON.stringify(receiptCore)) }),
  });
}
