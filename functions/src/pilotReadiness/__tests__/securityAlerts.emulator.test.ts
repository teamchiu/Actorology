// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- Vitest supplies globals; Functions compiles this synthetic-only fixture.
// @ts-nocheck
import { SECURITY_CRITICAL_EVENT_TYPES, emitSecurityCriticalEvent } from '../securityEvent';

const base = {
  requestId: 'synthetic-request-001',
  route: '/me/daily-check',
  projectRefHash: 'c'.repeat(64),
  principalClass: 'SYNTHETIC_TEST' as const,
  control: 'LOCAL_SYNTHETIC_CONTROL',
  outcome: 'BLOCKED',
  occurredAt: '2026-08-31T00:00:00.000Z',
};

describe('Step 2L local security alert contract', () => {
  it('contains exactly eight closed critical event types', () => {
    expect(SECURITY_CRITICAL_EVENT_TYPES).toEqual([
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

  it.each(SECURITY_CRITICAL_EVENT_TYPES)('builds privacy-safe local event %s', (eventType) => {
    const result = emitSecurityCriticalEvent({ ...base, eventType });
    expect(result.event).toMatchObject({ eventType, severity: 'CRITICAL' });
    expect(JSON.stringify(result)).not.toMatch(/uid|email|phone|raw.?token|questionnaire|support.?note|body.?region/i);
  });

  it('classifies gate-off, operator review and Product Owner escalation without destructive action', () => {
    const result = emitSecurityCriticalEvent({ ...base, eventType: 'APP_CHECK_BYPASS' });
    expect(result).toMatchObject({
      action: 'CANONICAL_GATE_OFF_REQUIRED',
      operatorReviewRequired: true,
      productOwnerEscalationRequired: true,
      automaticDestructiveAction: false,
      externalDelivery: 'NONE_LOCAL_ONLY',
    });
  });

  it('rejects privacy-unsafe metadata', () => {
    expect(() => emitSecurityCriticalEvent({
      ...base, eventType: 'PRIVACY_BOUNDARY_VIOLATION', outcome: 'raw token leaked',
    })).toThrow('PRIVACY_UNSAFE_SECURITY_METADATA');
  });
});
