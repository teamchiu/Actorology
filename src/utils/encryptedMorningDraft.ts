import { decryptActorPayload, encryptActorPayload, type ActorCiphertext } from './encryptedQueueStorage';
import { MORNING_VERSION, type MorningAnswers } from '../services/morningCheck';
import type { BodyConditionData } from '../types';
import { captureActorStorageEpoch } from './actorStorageLifetime';

export interface MorningDraft {
  format: 'ACTOR_DAILY_CHECK_PARTIAL_V1'; questionnaireVersion: typeof MORNING_VERSION;
  actorId: string; productionId: string; instanceId: string; revision: string;
  answers: MorningAnswers; step: number; draftCreatedAt: number; lastEditedAt: number;
  localUxDate: string;
  serverSubmissionDay?: string;
  bodyCondition?: BodyConditionData;
}
interface StoredDraft extends ActorCiphertext { id: string; actorId: string; productionId: string; revision: string }
const DB = 'actorology-morning-partials';
const id = (actorId: string, productionId: string) => JSON.stringify(['ACTOR_DAILY_CHECK_PARTIAL_V1', actorId, productionId]);
const writes = new Map<string, Promise<unknown>>();
const epochs = new Map<string, number>();
function request<T>(value: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => { value.onsuccess = () => resolve(value.result); value.onerror = () => reject(value.error); });
}
function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onabort = tx.onerror = () => reject(tx.error ?? new Error('DRAFT_STORAGE_FAILED')); });
}
async function open(): Promise<IDBDatabase> {
  if (!globalThis.indexedDB) throw new Error('DRAFT_STORAGE_UNAVAILABLE');
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => { const store = req.result.createObjectStore('drafts', { keyPath: 'id' }); store.createIndex('actorId', 'actorId'); };
  return request(req);
}
function serial<T>(key: string, operation: () => Promise<T>): Promise<T> {
  const pending = (writes.get(key) ?? Promise.resolve()).catch(() => undefined).then(operation);
  writes.set(key, pending);
  void pending.finally(() => { if (writes.get(key) === pending) writes.delete(key); }).catch(() => undefined);
  return pending;
}
export async function hasMorningCiphertextForActor(actorId: string): Promise<boolean> {
  const db = await open();
  try {
    const tx = db.transaction('drafts'); const completed = done(tx);
    const count = await request(tx.objectStore('drafts').index('actorId').count(actorId));
    await completed; return count > 0;
  } finally { db.close(); }
}
export async function saveMorningDraft(draft: MorningDraft, isCurrent = () => true): Promise<void> {
  const assertCurrent = captureActorStorageEpoch(draft.actorId);
  const snapshot = structuredClone(draft);
  const epoch = epochs.get(draft.actorId) ?? 0;
  return serial(id(draft.actorId, draft.productionId), async () => {
    const canWrite = () => isCurrent() && (epochs.get(draft.actorId) ?? 0) === epoch;
    if (!canWrite()) throw new Error('DRAFT_SCOPE_CHANGED');
    const db = await open();
    try {
      const read = db.transaction('drafts', 'readonly'); const readDone = done(read);
      const [count, prior] = await Promise.all([
        request(read.objectStore('drafts').index('actorId').count(draft.actorId)),
        request<StoredDraft | undefined>(read.objectStore('drafts').get(id(draft.actorId, draft.productionId))),
      ]);
      await readDone;
      // Never silently replace unreadable ciphertext with a new partial draft.
      if (prior) await decryptActorPayload(draft.actorId, prior);
      const sealed = await encryptActorPayload(draft.actorId, snapshot, count > 0);
      if (!canWrite()) throw new Error('DRAFT_SCOPE_CHANGED');
      const tx = db.transaction('drafts', 'readwrite'); const complete = done(tx);
      assertCurrent();
      tx.objectStore('drafts').put({ id: id(draft.actorId, draft.productionId), actorId: draft.actorId,
        productionId: draft.productionId, revision: draft.revision, ...sealed } satisfies StoredDraft);
      await complete;
    } finally { db.close(); }
  });
}
export async function loadMorningDraft(actorId: string, productionId: string): Promise<MorningDraft | null> {
  const assertCurrent = captureActorStorageEpoch(actorId);
  await (writes.get(id(actorId, productionId)) ?? Promise.resolve()).catch(() => undefined);
  const db = await open();
  try {
    const tx = db.transaction('drafts', 'readonly'); const complete = done(tx);
    const stored = await request<StoredDraft | undefined>(tx.objectStore('drafts').get(id(actorId, productionId)));
    await complete;
    if (!stored) return null;
    if (stored.actorId !== actorId || stored.productionId !== productionId) throw new Error('DRAFT_SCOPE_MISMATCH');
    const draft = await decryptActorPayload(actorId, stored) as MorningDraft;
    assertCurrent();
    if (!draft || draft.actorId !== actorId || draft.productionId !== productionId ||
        draft.format !== 'ACTOR_DAILY_CHECK_PARTIAL_V1' || draft.questionnaireVersion !== MORNING_VERSION ||
        !Number.isInteger(draft.step) || draft.step < 0 || draft.step > 3 ||
        !draft.answers || typeof draft.answers !== 'object' || Array.isArray(draft.answers) ||
        draft.revision !== stored.revision) throw new Error('DRAFT_FORMAT_INVALID');
    return draft;
  } finally { db.close(); }
}
export async function clearMorningDraft(actorId: string, productionId: string, revision: string): Promise<boolean> {
  return serial(id(actorId, productionId), async () => {
    const db = await open();
    try {
      const tx = db.transaction('drafts', 'readwrite'); const complete = done(tx);
      const store = tx.objectStore('drafts'); const stored = await request<StoredDraft | undefined>(store.get(id(actorId, productionId)));
      if (stored?.revision === revision) store.delete(stored.id);
      await complete; return stored?.revision === revision;
    } finally { db.close(); }
  });
}
// Explicit logout/account-switch cleanup only; decryption failure never calls this.
export async function clearMorningDraftsForActor(actorId: string): Promise<void> {
  epochs.set(actorId, (epochs.get(actorId) ?? 0) + 1);
  await Promise.allSettled([...writes.entries()].filter(([key]) => JSON.parse(key)[1] === actorId).map(([, value]) => value));
  const db = await open();
  try {
    const tx = db.transaction('drafts', 'readwrite'); const complete = done(tx);
    const store = tx.objectStore('drafts'); const keys = await request(store.index('actorId').getAllKeys(actorId));
    keys.forEach(key => store.delete(key)); await complete;
  } finally { db.close(); }
}
