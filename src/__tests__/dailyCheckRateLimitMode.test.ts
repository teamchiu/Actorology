import { afterEach, describe, expect, it, vi } from 'vitest';
import { dailyCheckRateLimitMode } from '../../functions/src/dailyCheckRateLimitMode';

describe('server-only Daily Check Pilot limiter mode', () => {
  afterEach(() => vi.unstubAllEnvs());
  it.each([undefined, '', 'invalid', 'pilot_idempotent_only', ' PILOT_IDEMPOTENT_ONLY',
    'PILOT_IDEMPOTENT_ONLY ', 'LEGACY_TRANSACTIONAL'])('defaults safely for %s', value => {
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE', value);
    expect(dailyCheckRateLimitMode()).toBe('LEGACY_TRANSACTIONAL');
  });
  it('requires the exact server environment value', () => {
    vi.stubEnv('ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE', 'PILOT_IDEMPOTENT_ONLY');
    expect(dailyCheckRateLimitMode()).toBe('PILOT_IDEMPOTENT_ONLY');
  });
});
