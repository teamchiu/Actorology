"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- Vitest supplies globals; Functions compiles this synthetic-only fixture.
// @ts-nocheck
const retentionPolicy_1 = require("../retentionPolicy");
const retentionJob_1 = require("../retentionJob");
const projectRefHash = 'a'.repeat(64);
const rawRecord = { recordRefHash: 'b'.repeat(64), recordClass: 'RAW_DAILY_CHECK' };
describe('Step 2L local-only retention planner', () => {
    it('computes endedAt plus 90 UTC calendar days', () => {
        expect((0, retentionPolicy_1.computeRetentionDeadline)('2026-01-31T12:30:00.000Z')).toBe('2026-05-01T12:30:00.000Z');
    });
    it('keeps not-yet eligible records out of deletion candidates', () => {
        expect((0, retentionPolicy_1.isRetentionEligible)('2026-01-01T00:00:00.000Z', '2026-03-31T23:59:59.999Z')).toBe(false);
        const plan = (0, retentionJob_1.pilotRetentionJob)({
            runId: 'synthetic-not-yet', projectRefHash, endedAt: '2026-01-01T00:00:00.000Z',
            asOf: '2026-03-31T23:59:59.999Z', records: [rawRecord],
        });
        expect(plan.receipt.deleteCandidate).toBe(0);
    });
    it('classifies an eligible raw record in dry-run without deleting it', () => {
        const plan = (0, retentionJob_1.pilotRetentionJob)({
            runId: 'synthetic-eligible', projectRefHash, endedAt: '2026-01-01T00:00:00.000Z',
            asOf: '2026-04-01T00:00:00.000Z', records: [rawRecord],
        });
        expect(plan).toMatchObject({ mode: 'DRY_RUN_LOCAL_ONLY', action: 'NO_DESTRUCTIVE_ACTION' });
        expect(plan.receipt).toMatchObject({ eligible: true, deleteCandidate: 1, executionEnabled: false });
    });
    it.each([
        'CONSENT_EVIDENCE',
        'SECURITY_AUDIT_EVIDENCE',
        'LEGAL_CONTRACT_EVIDENCE',
        'DEIDENTIFIED_AGGREGATE',
        'FINAL_REPORT_ARTIFACT',
    ])('preserves excluded class %s', (recordClass) => {
        expect((0, retentionPolicy_1.classifyRetentionRecord)(recordClass)).toBe('EXCLUDED_PRESERVE');
    });
    it('requires operator review for unknown classification', () => {
        expect((0, retentionPolicy_1.classifyRetentionRecord)('UNKNOWN')).toBe('OPERATOR_REVIEW_REQUIRED');
    });
    it('keeps execution OFF even when execution and approval are requested', () => {
        expect(retentionPolicy_1.RETENTION_EXECUTION_ENABLED).toBe(false);
        const plan = (0, retentionJob_1.pilotRetentionJob)({
            runId: 'synthetic-disabled', projectRefHash, endedAt: '2026-01-01T00:00:00.000Z',
            asOf: '2026-04-02T00:00:00.000Z', records: [rawRecord], executionRequested: true,
            operatorApprovalReference: 'synthetic-approval-reference',
        });
        expect(plan).toMatchObject({ action: 'EXECUTION_DISABLED' });
    });
    it('produces deterministic resumable receipts', () => {
        const input = {
            runId: 'synthetic-deterministic', projectRefHash, endedAt: '2026-01-01T00:00:00.000Z',
            asOf: '2026-04-02T00:00:00.000Z', records: [rawRecord], pageSize: 1,
        };
        expect((0, retentionJob_1.pilotRetentionJob)(input).receipt).toEqual((0, retentionJob_1.pilotRetentionJob)(input).receipt);
    });
});
//# sourceMappingURL=retention.emulator.test.js.map