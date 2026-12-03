import { selectDailyCheck } from './dailyCheckIdentity';
import { SCOPED_DAILY_CHECK_CAPABILITY } from './protocol/_shared/contracts';

export type DailyCheckStorageMode = 'LEGACY_COMPAT' | 'ROLLING_COMPAT' | 'SCOPED_DC2';
export { SCOPED_DAILY_CHECK_CAPABILITY } from './protocol/_shared/contracts';

export type DailyCheckStorageDecision =
  | { kind: 'existing'; record: FirebaseFirestore.DocumentData }
  | { kind: 'create'; target: 'legacy' | 'scoped' }
  | { kind: 'reject'; code: 'CLIENT_UPGRADE_REQUIRED' | 'DAILY_CHECK_LEGACY_IDENTITY_CONFLICT' };

// This is server-owned. An absent or unknown value never activates dc2 writes.
export function dailyCheckStorageMode(value = process.env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE): DailyCheckStorageMode {
  return value === 'SCOPED_DC2' || value === 'ROLLING_COMPAT' ? value : 'LEGACY_COMPAT';
}

export function hasScopedDailyCheckCapability(value: unknown): boolean {
  return value === SCOPED_DAILY_CHECK_CAPABILITY;
}

export function decideDailyCheckStorage(
  mode: DailyCheckStorageMode,
  capable: boolean,
  scoped: FirebaseFirestore.DocumentData | undefined,
  legacy: FirebaseFirestore.DocumentData | undefined,
  actorId: string,
  productionId: string,
  date: string,
): DailyCheckStorageDecision {
  // A damaged legacy slot is never mistaken for another production or migrated.
  if (legacy && (legacy.userId !== actorId || legacy.date !== date ||
    typeof legacy.productionId !== 'string' || !legacy.productionId ||
    !legacy.metrics || legacy.metrics.date !== date)) {
    throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
  }
  const selected = selectDailyCheck(scoped, legacy, actorId, productionId, date);
  if (scoped && legacy?.productionId === productionId) {
    throw new Error('DAILY_CHECK_DUPLICATE_AUTHORITATIVE');
  }
  if (mode === 'SCOPED_DC2' && !capable) return { kind: 'reject', code: 'CLIENT_UPGRADE_REQUIRED' };
  if (scoped && !capable) return { kind: 'reject', code: 'CLIENT_UPGRADE_REQUIRED' };
  if (selected) return { kind: 'existing', record: selected };
  if (legacy) {
    if (mode === 'LEGACY_COMPAT') return { kind: 'reject', code: capable
      ? 'DAILY_CHECK_LEGACY_IDENTITY_CONFLICT' : 'CLIENT_UPGRADE_REQUIRED' };
    return capable ? { kind: 'create', target: 'scoped' } : { kind: 'reject', code: 'CLIENT_UPGRADE_REQUIRED' };
  }
  if (mode === 'LEGACY_COMPAT' || (mode === 'ROLLING_COMPAT' && !capable)) {
    return { kind: 'create', target: 'legacy' };
  }
  return { kind: 'create', target: 'scoped' };
}
