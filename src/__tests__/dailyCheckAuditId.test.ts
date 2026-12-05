import { describe, expect, it } from 'vitest';
import { assessLocalAuditCheckinRecords, assessLocalAuditCheckinState, localAuditCheckinIds } from '../../scripts/daily-check-audit-identity.mjs';
import { dailyCheckId } from '../../functions/src/dailyCheckIdentity';

describe('local release-audit Daily Check reset identity', () => {
  it('covers the historical and current production-scoped document', () => {
    const ids = localAuditCheckinIds('actor-1', 'production-A', '2026-09-25');
    expect(ids).toEqual(['actor-1_2026-09-25', dailyCheckId('actor-1', 'production-A', '2026-09-25')]);
    expect(ids).not.toContain(dailyCheckId('actor-1', 'production-B', '2026-09-25'));
  });
  it('fails closed when the active phase has missing or duplicate authoritative records', () => {
    expect(assessLocalAuditCheckinState('LEGACY_COMPAT', true, false)).toBe('PASS');
    expect(assessLocalAuditCheckinState('SCOPED_DC2', false, true)).toBe('PASS');
    expect(assessLocalAuditCheckinState('ROLLING_COMPAT', false, true)).toBe('PASS');
    for (const mode of ['LEGACY_COMPAT', 'ROLLING_COMPAT', 'SCOPED_DC2']) {
      expect(assessLocalAuditCheckinState(mode, false, false)).toBe('FAIL');
      expect(assessLocalAuditCheckinState(mode, true, true)).toBe('FAIL');
    }
    expect(assessLocalAuditCheckinState('UNKNOWN', true, false)).toBe('FAIL');
  });
  it('checks logical record identity rather than document existence alone', () => {
    const record = { userId: 'actor-1', productionId: 'production-A', date: '2026-09-25', metrics: { date: '2026-09-25' } };
    expect(assessLocalAuditCheckinRecords('ROLLING_COMPAT', null, record, 'actor-1', 'production-A', '2026-09-25')).toBe('PASS');
    expect(assessLocalAuditCheckinRecords('ROLLING_COMPAT', record, null, 'actor-1', 'production-A', '2026-09-25')).toBe('PASS');
    expect(assessLocalAuditCheckinRecords('ROLLING_COMPAT', { ...record, productionId: 'production-B' }, record,
      'actor-1', 'production-A', '2026-09-25')).toBe('PASS');
    expect(assessLocalAuditCheckinRecords('ROLLING_COMPAT', { ...record, productionId: 'production-B' }, null,
      'actor-1', 'production-A', '2026-09-25')).toBe('FAIL');
    expect(assessLocalAuditCheckinRecords('ROLLING_COMPAT', record, record, 'actor-1', 'production-A', '2026-09-25')).toBe('FAIL');
    expect(assessLocalAuditCheckinRecords('ROLLING_COMPAT', null, { ...record, productionId: 'production-B' }, 'actor-1', 'production-A', '2026-09-25')).toBe('FAIL');
    expect(assessLocalAuditCheckinRecords('UNSAFE', null, record, 'actor-1', 'production-A', '2026-09-25')).toBe('FAIL');
  });
});
