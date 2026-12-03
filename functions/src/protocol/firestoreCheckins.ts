import { FieldValue } from 'firebase-admin/firestore';
import { reconcileDailyCheckContention } from '../dailyCheckContention';
import { createScopedDailyCheckOnce } from '../dailyCheckCreateOnce';
import { dailyCheckId } from '../dailyCheckIdentity';
import { decideDailyCheckStorage, type DailyCheckStorageMode } from '../dailyCheckStorageMode';
import { db } from '../helpers';
import type { DailyCheckScope } from './_shared/contracts';

export async function readDailyCheckConsent(userId: string, version: string) {
  const snapshot = await db().doc(`users/${userId}/consents/${version}`).get();
  return snapshot.exists ? snapshot.data() : null;
}

export async function readLegacyCheckinContext({ userId, productionId }: DailyCheckScope) {
  return Promise.all([
    db().collection('checkins').where('userId', '==', userId).where('productionId', '==', productionId)
      .orderBy('date', 'desc').limit(28).get(),
    db().doc(`actor_health_records/${userId}`).get(),
  ]);
}

export function openCheckinSlots(scope: DailyCheckScope, mode: DailyCheckStorageMode, capable: boolean) {
  const { userId, productionId, date } = scope;
  const scopedRef = db().doc(`checkins/${dailyCheckId(userId, productionId, date)}`);
  const legacyRef = db().doc(`checkins/${userId}_${date}`);

  async function readAuthority(): Promise<[FirebaseFirestore.DocumentData | undefined, FirebaseFirestore.DocumentData | undefined]> {
    const [scoped, legacy] = await Promise.all([scopedRef.get(), legacyRef.get()]);
    return [scoped.data(), legacy.data()];
  }

  function decide(scoped: FirebaseFirestore.DocumentData | undefined, legacy: FirebaseFirestore.DocumentData | undefined) {
    return decideDailyCheckStorage(mode, capable, scoped, legacy, userId, productionId, date);
  }

  return {
    async readDecision() {
      return decide(...await readAuthority());
    },
    create(record: FirebaseFirestore.DocumentData, createOnceEligible: boolean) {
      const writeFields = () => ({ ...record, createdAt: FieldValue.serverTimestamp(),
        computedBy: 'server', updatedAt: FieldValue.serverTimestamp() });

      if (createOnceEligible) {
        return createScopedDailyCheckOnce(() => scopedRef.create(writeFields()), readAuthority, capable, userId, productionId, date);
      }

      return reconcileDailyCheckContention(() => db().runTransaction(async (tx) => {
        const [scoped, legacy] = await Promise.all([tx.get(scopedRef), tx.get(legacyRef)]);
        const decision = decide(scoped.data(), legacy.data());
        if (decision.kind === 'reject') throw new Error(decision.code);
        if (decision.kind === 'existing') return { existing: decision.record };
        tx.create(decision.target === 'scoped' ? scopedRef : legacyRef, writeFields());
        return {};
      }), readAuthority, mode, capable, userId, productionId, date);
    },
  };
}
