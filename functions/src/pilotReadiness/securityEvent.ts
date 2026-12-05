export const SECURITY_CRITICAL_EVENT_TYPES = [
  'PRIVACY_BOUNDARY_VIOLATION',
  'UNAUTHORIZED_READ_ACCEPTED',
  'UNAUTHORIZED_WRITE_ACCEPTED',
  'PRODUCTION_ENVIRONMENT_ESCAPE',
  'PROJECT_ISOLATION_BYPASS',
  'AUTHORITY_BYPASS',
  'APP_CHECK_BYPASS',
  'CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS',
] as const;

export type SecurityCriticalEventType = typeof SECURITY_CRITICAL_EVENT_TYPES[number];

export type PrivacySafeSecurityEventInput = Readonly<{
  eventType: SecurityCriticalEventType;
  requestId: string;
  route: string;
  projectRefHash: string;
  principalClass: 'ACTOR' | 'TEAM_CHIU' | 'ADMIN' | 'SYSTEM' | 'SYNTHETIC_TEST' | 'UNKNOWN';
  control: string;
  outcome: string;
  occurredAt: string;
}>;

export type SecurityCriticalEventResult = Readonly<{
  event: Readonly<PrivacySafeSecurityEventInput & { schemaVersion: 'PILOT-SECURITY-EVENT-0.1'; severity: 'CRITICAL' }>;
  action: 'CANONICAL_GATE_OFF_REQUIRED';
  operatorReviewRequired: true;
  productOwnerEscalationRequired: true;
  automaticDestructiveAction: false;
  externalDelivery: 'NONE_LOCAL_ONLY';
}>;

const unsafeValue = (value: string) => /bearer\s|@|\+?\d{8,}|token|answer|comment|body.?region/i.test(value);

export function emitSecurityCriticalEvent(input: PrivacySafeSecurityEventInput): SecurityCriticalEventResult {
  if (!SECURITY_CRITICAL_EVENT_TYPES.includes(input.eventType)) throw new Error('UNKNOWN_SECURITY_EVENT_TYPE');
  if (!/^[a-f0-9]{16,128}$/i.test(input.projectRefHash)) throw new Error('INVALID_PROJECT_REFERENCE_HASH');
  if ([input.requestId, input.route, input.control, input.outcome].some(unsafeValue)) {
    throw new Error('PRIVACY_UNSAFE_SECURITY_METADATA');
  }
  if (!Number.isFinite(Date.parse(input.occurredAt))) throw new Error('INVALID_EVENT_TIMESTAMP');

  return Object.freeze({
    event: Object.freeze({
      schemaVersion: 'PILOT-SECURITY-EVENT-0.1' as const,
      severity: 'CRITICAL' as const,
      ...input,
    }),
    action: 'CANONICAL_GATE_OFF_REQUIRED' as const,
    operatorReviewRequired: true as const,
    productOwnerEscalationRequired: true as const,
    automaticDestructiveAction: false as const,
    externalDelivery: 'NONE_LOCAL_ONLY' as const,
  });
}
