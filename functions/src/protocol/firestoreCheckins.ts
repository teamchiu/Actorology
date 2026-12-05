import { FieldPath, FieldValue } from 'firebase-admin/firestore';
import { reconcileDailyCheckContention } from '../dailyCheckContention';
import { createScopedDailyCheckOnce } from '../dailyCheckCreateOnce';
import { dailyCheckId } from '../dailyCheckIdentity';
import { decideDailyCheckStorage, type DailyCheckStorageMode } from '../dailyCheckStorageMode';
import { db } from '../helpers';
import type { DailyCheckScope, ProtocolCheckinDates, ProtocolSubmissionStatus, ProtocolToday } from './_shared/contracts';
import { isOperationalDate } from './_shared/validation';

export function startOfRecordRange(end: string, days: number) {
  const start = new Date(`${end}T00:00:00.000Z`);
  start.setUTCDate(start.getUTCDate() - days + 1);
  return start.toISOString().slice(0, 10);
}

export async function readProtocolToday(scope: DailyCheckScope): Promise<ProtocolToday> {
  const decision = await openCheckinSlots(scope, 'ROLLING_COMPAT', true).readDecision();
  if (decision.kind === 'reject') throw new Error(decision.code);
  return { operationalDate: scope.date, state: decision.kind === 'existing' ? 'submitted' : 'not_submitted' };
}

export async function readProtocolCheckinDates(scope: DailyCheckScope, cursor?: NonNullable<ProtocolCheckinDates['nextCursor']>): Promise<ProtocolCheckinDates> {
  const { userId, productionId, date } = scope;
  let query = db().collection('checkins').where('userId', '==', userId).where('productionId', '==', productionId)
    .where('date', '>=', startOfRecordRange(date, 28)).where('date', '<=', date)
    .orderBy('date', 'desc').orderBy(FieldPath.documentId(), 'desc').select('date');
  if (cursor) query = query.startAfter(cursor.date, cursor.id);
  const page = await query.limit(29).get();
  const entries = page.docs.slice(0, 28);
  const dates = entries.map(entry => {
    const value = entry.get('date');
    if (!isOperationalDate(value)) throw new Error('INVALID_STORED_OPERATIONAL_DATE');
    return value;
  });
  const last = entries.at(-1);
  const lastDate = last?.get('date');
  return { operationalDate: date, dates: Array.from(new Set(dates)),
    nextCursor: page.size > 28 && last && isOperationalDate(lastDate) ? { date: lastDate, id: last.id } : null };
}

export async function readProtocolSubmissionStatus(productionId: string, operationalDate: string, days: number): Promise<ProtocolSubmissionStatus> {
  const start = startOfRecordRange(operationalDate, days);
  const [roster, records] = await Promise.all([
    db().collection('users').where('role', '==', 'actor').where('status', '==', 'approved')
      .where('productionIds', 'array-contains', productionId).select('displayName').get(),
    db().collection('checkins').where('productionId', '==', productionId)
      .where('date', '>=', start).where('date', '<=', operationalDate)
      .orderBy('date', 'desc').select('userId', 'date').get(),
  ]);
  const datesByActor = new Map<string, Set<string>>();
  for (const record of records.docs) {
    const userId = record.get('userId');
    const date = record.get('date');
    if (typeof userId !== 'string' || !isOperationalDate(date)) continue;
    const dates = datesByActor.get(userId) ?? new Set<string>();
    dates.add(date);
    datesByActor.set(userId, dates);
  }
  return { productionId, operationalDate, start, end: operationalDate, actors: roster.docs.map(actor => {
    const name = actor.get('displayName');
    return { actorId: actor.id, label: typeof name === 'string' && name.trim() ? name.trim().slice(0, 120) : actor.id,
      submittedDates: Array.from(datesByActor.get(actor.id) ?? []) };
  }) };
}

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
