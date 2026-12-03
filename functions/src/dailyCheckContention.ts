import { decideDailyCheckStorage, type DailyCheckStorageMode } from './dailyCheckStorageMode';
import { MORNING_INTAKE_VERSION, normalizeMorningAnswers } from './morningIntake';

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// Only structured SDK ABORTED errors qualify; never classify by message text.
export async function reconcileDailyCheckContention(
  transaction: () => Promise<{ existing?: FirebaseFirestore.DocumentData }>,
  readAuthority: () => Promise<[FirebaseFirestore.DocumentData | undefined, FirebaseFirestore.DocumentData | undefined]>,
  mode: DailyCheckStorageMode, capable: boolean, actorId: string, productionId: string, date: string,
): Promise<{ existing?: FirebaseFirestore.DocumentData }> {
  try {
    return await transaction();
  } catch (originalError) {
    const code = isObject(originalError) ? originalError.code : undefined;
    if (code !== 10 && code !== '10' && code !== 'ABORTED') throw originalError;
    try {
      // No retry transaction or write: the unchanged storage decision must
      // prove that one committed authority belongs to this exact identity.
      const [scoped, legacy] = await readAuthority();
      const decision = decideDailyCheckStorage(mode, capable, scoped, legacy, actorId, productionId, date);
      if (decision.kind !== 'existing') throw originalError;
      const record = decision.record;
      if (!isObject(record.answers) || !isObject(record.metrics)) throw originalError;
      if (record.questionnaireVersion === MORNING_INTAKE_VERSION) normalizeMorningAnswers(record.answers);
      return { existing: record };
    } catch {
      // Missing, corrupt, ambiguous, disallowed or unreadable authority is
      // not success. Preserve the original sanitized server failure.
      throw originalError;
    }
  }
}
