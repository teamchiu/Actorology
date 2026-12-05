"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- Vitest supplies globals; Functions compiles this synthetic-only fixture.
// @ts-nocheck
const securityEvent_1 = require("../securityEvent");
const base = {
    requestId: 'synthetic-request-001',
    route: '/me/daily-check',
    projectRefHash: 'c'.repeat(64),
    principalClass: 'SYNTHETIC_TEST',
    control: 'LOCAL_SYNTHETIC_CONTROL',
    outcome: 'BLOCKED',
    occurredAt: '2026-08-31T00:00:00.000Z',
};
describe('Step 2L local security alert contract', () => {
    it('contains exactly eight closed critical event types', () => {
        expect(securityEvent_1.SECURITY_CRITICAL_EVENT_TYPES).toEqual([
            'PRIVACY_BOUNDARY_VIOLATION',
            'UNAUTHORIZED_READ_ACCEPTED',
            'UNAUTHORIZED_WRITE_ACCEPTED',
            'PRODUCTION_ENVIRONMENT_ESCAPE',
            'PROJECT_ISOLATION_BYPASS',
            'AUTHORITY_BYPASS',
            'APP_CHECK_BYPASS',
            'CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS',
        ]);
    });
    it.each(securityEvent_1.SECURITY_CRITICAL_EVENT_TYPES)('builds privacy-safe local event %s', (eventType) => {
        const result = (0, securityEvent_1.emitSecurityCriticalEvent)(Object.assign(Object.assign({}, base), { eventType }));
        expect(result.event).toMatchObject({ eventType, severity: 'CRITICAL' });
        expect(JSON.stringify(result)).not.toMatch(/uid|email|phone|raw.?token|questionnaire|support.?note|body.?region/i);
    });
    it('classifies gate-off, operator review and Product Owner escalation without destructive action', () => {
        const result = (0, securityEvent_1.emitSecurityCriticalEvent)(Object.assign(Object.assign({}, base), { eventType: 'APP_CHECK_BYPASS' }));
        expect(result).toMatchObject({
            action: 'CANONICAL_GATE_OFF_REQUIRED',
            operatorReviewRequired: true,
            productOwnerEscalationRequired: true,
            automaticDestructiveAction: false,
            externalDelivery: 'NONE_LOCAL_ONLY',
        });
    });
    it('rejects privacy-unsafe metadata', () => {
        expect(() => (0, securityEvent_1.emitSecurityCriticalEvent)(Object.assign(Object.assign({}, base), { eventType: 'PRIVACY_BOUNDARY_VIOLATION', outcome: 'raw token leaked' }))).toThrow('PRIVACY_UNSAFE_SECURITY_METADATA');
    });
});
//# sourceMappingURL=securityAlerts.emulator.test.js.map