import { dailyCheckRateLimitMode } from './dailyCheckRateLimitMode';
import { decideDailyCheckStorage, type DailyCheckStorageMode } from './dailyCheckStorageMode';
import { MORNING_INTAKE_VERSION, normalizeMorningAnswers } from './morningIntake';
import { LEGACY_DAILY_CHECK_CONTRACT } from './scienceEngine';

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// No client capability or request hint participates in activation.
export function pilotScopedCreateOnceEligible(mode: DailyCheckStorageMode): boolean {
  return dailyCheckRateLimitMode() === 'PILOT_IDEMPOTENT_ONLY' && mode === 'SCOPED_DC2';
}

export function assertExactDailyCheckAuthority(
  record: FirebaseFirestore.DocumentData, actorId: string, productionId: string, date: string,
): void {
  if (record.userId !== actorId || record.productionId !== productionId || record.date !== date ||
    !isObject(record.answers) || !isObject(record.metrics) || record.metrics.date !== date ||
    record.computedBy !== 'server' || !record.createdAt || !record.updatedAt) {
    throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
  }
  if (record.questionnaireVersion === MORNING_INTAKE_VERSION) {
    if (record.registryVersion !== 'AMR-1.0-DRAFT' || record.metrics.questionnaireVersion !== MORNING_INTAKE_VERSION) {
      throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
    }
    normalizeMorningAnswers(record.answers);
  } else if (record.questionnaireVersion !== undefined ||
    Object.entries(LEGACY_DAILY_CHECK_CONTRACT).some(([key, value]) => record[key] !== value)) {
    throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
  }
}

// One create-precondition write, never a write retry or transaction. Only a
// collision or structured uncertain result may reconcile against exact authority.
export async function createScopedDailyCheckOnce(
  create: () => Promise<unknown>,
  readAuthority: () => Promise<[FirebaseFirestore.DocumentData | undefined, FirebaseFirestore.DocumentData | undefined]>,
  capable: boolean, actorId: string, productionId: string, date: string,
): Promise<{ existing?: FirebaseFirestore.DocumentData }> {
  try {
    await create();
    return {};
  } catch (originalError) {
    const code = isObject(originalError) ? originalError.code : undefined;
    if (![6, '6', 'ALREADY_EXISTS', 14, '14', 'UNAVAILABLE', 4, '4', 'DEADLINE_EXCEEDED'].includes(code as string | number)) {
      throw originalError;
    }
    try {
      const [scoped, legacy] = await readAuthority();
      // A legacy record alone cannot prove the outcome of this scoped CREATE.
      if (!scoped) throw originalError;
      const decision = decideDailyCheckStorage('SCOPED_DC2', capable, scoped, legacy, actorId, productionId, date);
      if (decision.kind !== 'existing' || decision.record !== scoped) throw originalError;
      assertExactDailyCheckAuthority(scoped, actorId, productionId, date);
      return { existing: scoped };
    } catch {
      // Absence, read failure, corrupt/ambiguous authority: preserve failure.
      throw originalError;
    }
  }
}
