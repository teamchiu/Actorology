import { describe, expect, it } from 'vitest';
import { dailyCheckStorageMode, decideDailyCheckStorage, hasScopedDailyCheckCapability,
  SCOPED_DAILY_CHECK_CAPABILITY } from '../../functions/src/dailyCheckStorageMode';

describe('Daily Check server-owned storage activation', () => {
  it.each([undefined, '', 'invalid', 'scoped_dc2', 'LEGACY_COMPAT'])('defaults %s to legacy-compatible storage', (value) => {
    expect(dailyCheckStorageMode(value)).toBe('LEGACY_COMPAT');
  });

  it('requires the exact server-side activation value', () => {
    expect(dailyCheckStorageMode('SCOPED_DC2')).toBe('SCOPED_DC2');
    expect(dailyCheckStorageMode('ROLLING_COMPAT')).toBe('ROLLING_COMPAT');
    expect(hasScopedDailyCheckCapability(SCOPED_DAILY_CHECK_CAPABILITY)).toBe(true);
    expect(hasScopedDailyCheckCapability('SCOPED_DC2')).toBe(false);
  });

  const record = (productionId: string) => ({ userId: 'actor', productionId,
    date: '2026-09-20', metrics: { date: '2026-09-20' } });
  const decide = (mode: 'LEGACY_COMPAT' | 'ROLLING_COMPAT' | 'SCOPED_DC2',
    capable: boolean, scoped?: ReturnType<typeof record>, legacy?: ReturnType<typeof record>, productionId = 'A') =>
    decideDailyCheckStorage(mode, capable, scoped, legacy, 'actor', productionId, '2026-09-20');

  it('uses exactly one authoritative identity across the rolling decision table', () => {
    expect(decide('ROLLING_COMPAT', false)).toEqual({ kind: 'create', target: 'legacy' });
    expect(decide('ROLLING_COMPAT', true)).toEqual({ kind: 'create', target: 'scoped' });
    expect(decide('ROLLING_COMPAT', true, undefined, record('A'))).toEqual({ kind: 'existing', record: record('A') });
    expect(decide('ROLLING_COMPAT', false, undefined, record('A'))).toEqual({ kind: 'existing', record: record('A') });
    expect(decide('ROLLING_COMPAT', true, undefined, record('A'), 'B')).toEqual({ kind: 'create', target: 'scoped' });
    expect(decide('ROLLING_COMPAT', false, undefined, record('A'), 'B')).toEqual({ kind: 'reject', code: 'CLIENT_UPGRADE_REQUIRED' });
    expect(decide('ROLLING_COMPAT', true, record('A'))).toEqual({ kind: 'existing', record: record('A') });
    expect(decide('ROLLING_COMPAT', false, record('A'))).toEqual({ kind: 'reject', code: 'CLIENT_UPGRADE_REQUIRED' });
  });

  it('keeps the safe default and rejects stale clients in final scoped mode', () => {
    expect(decide('LEGACY_COMPAT', true)).toEqual({ kind: 'create', target: 'legacy' });
    expect(decide('LEGACY_COMPAT', false, record('A'))).toEqual({ kind: 'reject', code: 'CLIENT_UPGRADE_REQUIRED' });
    expect(decide('LEGACY_COMPAT', true, undefined, record('A'), 'B')).toEqual({ kind: 'reject', code: 'DAILY_CHECK_LEGACY_IDENTITY_CONFLICT' });
    expect(decide('LEGACY_COMPAT', false, undefined, record('A'), 'B')).toEqual({ kind: 'reject', code: 'CLIENT_UPGRADE_REQUIRED' });
    expect(decide('SCOPED_DC2', false)).toEqual({ kind: 'reject', code: 'CLIENT_UPGRADE_REQUIRED' });
    expect(decide('SCOPED_DC2', true)).toEqual({ kind: 'create', target: 'scoped' });
  });

  it('rejects corrupted legacy identity and duplicate same-logical records', () => {
    expect(() => decide('ROLLING_COMPAT', true, undefined, { ...record('A'), userId: 'other' })).toThrow('DAILY_CHECK_EXISTING_RECORD_INVALID');
    expect(() => decide('ROLLING_COMPAT', true, record('A'), record('A'))).toThrow('DAILY_CHECK_DUPLICATE_AUTHORITATIVE');
  });
});
