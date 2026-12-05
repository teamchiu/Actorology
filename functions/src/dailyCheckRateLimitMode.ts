export type DailyCheckRateLimitMode = 'LEGACY_TRANSACTIONAL' | 'PILOT_IDEMPOTENT_ONLY';

// Server configuration only. Unknown/absent values keep the legacy protection.
export function dailyCheckRateLimitMode(
  value = process.env.ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE,
): DailyCheckRateLimitMode {
  return value === 'PILOT_IDEMPOTENT_ONLY' ? value : 'LEGACY_TRANSACTIONAL';
}
