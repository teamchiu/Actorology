import { decryptActorPayload, encryptActorPayload, type ActorCiphertext } from './encryptedQueueStorage';
import { captureActorStorageEpoch } from './actorStorageLifetime';

export interface ActorBootstrap {
  schemaVersion: 'ACTOR_OFFLINE_BOOTSTRAP_V1';
  actorUid: string;
  productionId: string;
  productionLabel?: string;
  membershipVerified: true;
  consentVersion: 'v1';
  lastVerifiedAt: number;
  serverSubmissionDay?: string;
}
interface StoredBootstrap extends ActorCiphertext { actorUid: string }
const DB = 'actorology-offline-bootstrap';
const writes = new Map<string, Promise<unknown>>();
const epochs = new Map<string, number>();
function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => { req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
}
function done(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onabort = tx.onerror = () => reject(tx.error); });
}
async function open() {
  if (!globalThis.indexedDB) throw new Error('BOOTSTRAP_STORAGE_UNAVAILABLE');
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => req.result.createObjectStore('bootstrap', { keyPath: 'actorUid' });
  return request(req);
}
export function validateActorBootstrap(value: unknown, uid: string): ActorBootstrap {
  if (!value || typeof value !== 'object') throw new Error('BOOTSTRAP_FORMAT_INVALID');
  const v = value as ActorBootstrap;
  const allowed = ['schemaVersion', 'actorUid', 'productionId', 'productionLabel', 'membershipVerified', 'consentVersion', 'lastVerifiedAt', 'serverSubmissionDay'];
  if (Object.keys(v).some(key => !allowed.includes(key)) || v.schemaVersion !== 'ACTOR_OFFLINE_BOOTSTRAP_V1' ||
      v.actorUid !== uid || !uid || typeof v.productionId !== 'string' || !v.productionId.trim() ||
      v.membershipVerified !== true || v.consentVersion !== 'v1' || !Number.isFinite(v.lastVerifiedAt) ||
      v.lastVerifiedAt <= 0 || v.lastVerifiedAt > Date.now() + 300000 ||
      (v.serverSubmissionDay !== undefined && (typeof v.serverSubmissionDay !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.serverSubmissionDay))) ||
      (v.productionLabel !== undefined && (typeof v.productionLabel !== 'string' || v.productionLabel.length > 120))) {
    throw new Error('BOOTSTRAP_FORMAT_INVALID');
  }
  return v;
}
async function read(uid: string): Promise<StoredBootstrap | undefined> {
  const db = await open();
  try {
    const tx = db.transaction('bootstrap'); const completed = done(tx);
    const stored = await request<StoredBootstrap | undefined>(tx.objectStore('bootstrap').get(uid));
    await completed; return stored;
  } finally { db.close(); }
}
function serial<T>(uid: string, operation: () => Promise<T>): Promise<T> {
  const next = (writes.get(uid) ?? Promise.resolve()).catch(() => undefined).then(operation);
  writes.set(uid, next);
  void next.finally(() => { if (writes.get(uid) === next) writes.delete(uid); }).catch(() => undefined);
  return next;
}
export async function loadActorBootstrap(uid: string): Promise<ActorBootstrap | null> {
  const assertCurrent = captureActorStorageEpoch(uid);
  await (writes.get(uid) ?? Promise.resolve()).catch(() => undefined);
  const stored = await read(uid);
  if (!stored) return null;
  if (stored.actorUid !== uid) throw new Error('BOOTSTRAP_IDENTITY_MISMATCH');
  const value = validateActorBootstrap(await decryptActorPayload(uid, stored), uid);
  assertCurrent();
  return value;
}
export async function saveActorBootstrap(value: ActorBootstrap, signal?: AbortSignal): Promise<void> {
  signal?.throwIfAborted();
  const assertCurrent = captureActorStorageEpoch(value.actorUid);
  const snapshot = structuredClone(validateActorBootstrap(value, value.actorUid));
  const epoch = epochs.get(value.actorUid) ?? 0;
  return serial(value.actorUid, async () => {
    signal?.throwIfAborted();
    const prior = await read(value.actorUid);
    // Preserve unreadable/unsupported envelopes for policy-approved recovery.
    if (prior) validateActorBootstrap(await decryptActorPayload(value.actorUid, prior), value.actorUid);
    const hasExistingCiphertext = Boolean(prior) || await import('./encryptedMorningDraft')
      .then(module => module.hasMorningCiphertextForActor(value.actorUid));
    assertCurrent();
    signal?.throwIfAborted();
    const sealed = await encryptActorPayload(value.actorUid, snapshot, hasExistingCiphertext);
    if ((epochs.get(value.actorUid) ?? 0) !== epoch) throw new Error('BOOTSTRAP_SESSION_CHANGED');
    const db = await open();
    try {
      const tx = db.transaction('bootstrap', 'readwrite'); const completed = done(tx);
      assertCurrent();
      signal?.throwIfAborted();
      tx.objectStore('bootstrap').put({ actorUid: value.actorUid, ...sealed }); await completed;
    } finally { db.close(); }
  });
}
// Only explicit logout/account switch or proven online revocation invalidates context.
// Never called for decryption or network failure; does not touch health ciphertext.
export async function clearActorBootstrap(uid: string): Promise<void> {
  epochs.set(uid, (epochs.get(uid) ?? 0) + 1);
  return serial(uid, async () => {
    const db = await open();
    try {
      const tx = db.transaction('bootstrap', 'readwrite'); const completed = done(tx);
      tx.objectStore('bootstrap').delete(uid); await completed;
    } finally { db.close(); }
  });
}
