export const HOSTED_APP_CHECK_RESULT = 'NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED' as const;

export const HOSTED_APP_CHECK_CASES = [
  { id: 'HOSTED-01', name: 'valid token', expected: 'REGISTERED_APP_ONLY' },
  { id: 'HOSTED-02', name: 'missing token', expected: 'APP_CHECK_TOKEN_MISSING_ZERO_WRITE' },
  { id: 'HOSTED-03', name: 'invalid token', expected: 'APP_CHECK_TOKEN_INVALID_ZERO_WRITE' },
  { id: 'HOSTED-04', name: 'limited-use valid', expected: 'FIRST_CONSUMPTION_CONTINUES_TO_BUSINESS_GATES' },
  { id: 'HOSTED-05', name: 'consumed replay', expected: 'APP_CHECK_REPLAY_REJECT_ZERO_SECOND_WRITE' },
  { id: 'HOSTED-06', name: 'fresh-token idempotent retry', expected: 'EXISTING_LOGICAL_RETRY_SEMANTICS' },
] as const;

export function evaluateHostedHarnessPreconditions(env: Readonly<Record<string, string | undefined>>) {
  const authorized = env.ACTOROLOGY_HOSTED_APP_CHECK_E2E_AUTHORIZED === 'true';
  const baseUrl = env.PILOT_BASE_URL || '';
  const syntheticIdentity = env.SYNTHETIC_TEST_IDENTITY_PROVISIONED === 'true';
  return Object.freeze({
    authorized,
    baseUrlPresent: /^https:\/\//.test(baseUrl),
    syntheticIdentity,
    runnable: authorized && /^https:\/\//.test(baseUrl) && syntheticIdentity,
    result: HOSTED_APP_CHECK_RESULT,
  });
}
