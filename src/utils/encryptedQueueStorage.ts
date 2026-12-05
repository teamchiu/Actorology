import { captureActorStorageEpoch } from './actorStorageLifetime';

interface StoredQueueItem {
  id: string;
  userId: string;
  productionId: string;
  date: string;
  enqueuedAt: number;
  iv: ArrayBuffer;
  ciphertext: ArrayBuffer;
}

export interface DecryptedQueueItem {
  id: string;
  userId: string;
  productionId: string;
  date: string;
  enqueuedAt: number;
  payload: Record<string, unknown>;
  revision?: string;
}

const DB_NAME = 'actorology-secure-queue';
const DB_VERSION = 1;
const QUEUE_STORE = 'queue';
const KEY_STORE = 'keys';

export class EncryptedQueueStorageError extends Error {
  readonly code: 'KEY_UNAVAILABLE' | 'DECRYPTION_FAILED';

  constructor(code: 'KEY_UNAVAILABLE' | 'DECRYPTION_FAILED') {
    super(code);
    this.code = code;
    this.name = 'EncryptedQueueStorageError';
  }
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('INDEXED_DB_REQUEST_FAILED'));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('INDEXED_DB_TRANSACTION_ABORTED'));
    transaction.onerror = () => reject(transaction.error ?? new Error('INDEXED_DB_TRANSACTION_FAILED'));
  });
}

function openDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined' || !globalThis.crypto?.subtle) {
    return Promise.reject(new Error('SECURE_OFFLINE_STORAGE_UNAVAILABLE'));
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(QUEUE_STORE)) {
        const queue = database.createObjectStore(QUEUE_STORE, { keyPath: 'id' });
        queue.createIndex('userId', 'userId', { unique: false });
      }
      if (!database.objectStoreNames.contains(KEY_STORE)) {
        database.createObjectStore(KEY_STORE, { keyPath: 'userId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('INDEXED_DB_OPEN_FAILED'));
  });
}

async function getOrCreateKey(database: IDBDatabase, userId: string, assertCurrent: () => void): Promise<CryptoKey> {
  const readTransaction = database.transaction([KEY_STORE, QUEUE_STORE], 'readonly');
  const readDone = transactionDone(readTransaction);
  const [existing, draftCount] = await Promise.all([
    requestResult<{ userId: string; key: CryptoKey } | undefined>(readTransaction.objectStore(KEY_STORE).get(userId)),
    requestResult<number>(readTransaction.objectStore(QUEUE_STORE).index('userId').count(userId)),
  ]);
  await readDone;
  if (existing?.key) return existing.key;
  if (draftCount) throw new EncryptedQueueStorageError('KEY_UNAVAILABLE');

  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  // Generate outside the live transaction. IndexedDB serializes overlapping
  // readwrite scopes across connections/tabs; re-read the winner before add.
  const writeTransaction = database.transaction([KEY_STORE, QUEUE_STORE], 'readwrite');
  const writeDone = transactionDone(writeTransaction);
  const [winner, currentDraftCount] = await Promise.all([
    requestResult<{ userId: string; key: CryptoKey } | undefined>(writeTransaction.objectStore(KEY_STORE).get(userId)),
    requestResult<number>(writeTransaction.objectStore(QUEUE_STORE).index('userId').count(userId)),
  ]);
  if (winner?.key) {
    await writeDone;
    return winner.key;
  }
  if (currentDraftCount || winner) {
    await writeDone;
    throw new EncryptedQueueStorageError('KEY_UNAVAILABLE');
  }
  assertCurrent();
  writeTransaction.objectStore(KEY_STORE).add({ userId, key });
  await writeDone;
  return key;
}

export async function persistEncryptedQueueItem(item: Omit<DecryptedQueueItem, 'id'>, canWrite = () => true): Promise<void> {
  const assertCurrent = captureActorStorageEpoch(item.userId);
  const database = await openDatabase();
  try {
    const assertWritable = () => {
      assertCurrent();
      if (!canWrite()) throw new Error('OFFLINE_QUEUE_SCOPE_CHANGED');
    };
    const key = await getOrCreateKey(database, item.userId, assertWritable);
    const { iv, ciphertext } = await encryptPayload(key, item.payload);
    const id = `${item.userId}:${item.productionId}:${item.date}`;
    const transaction = database.transaction(QUEUE_STORE, 'readwrite');
    assertWritable();
    transaction.objectStore(QUEUE_STORE).put({
      id,
      userId: item.userId,
      productionId: item.productionId,
      date: item.date,
      enqueuedAt: item.enqueuedAt,
      iv,
      ciphertext,
    } satisfies StoredQueueItem);
    await transactionDone(transaction);
  } finally {
    database.close();
  }
}

export interface ActorCiphertext { iv: ArrayBuffer; ciphertext: ArrayBuffer }

async function encryptPayload(key: CryptoKey, payload: unknown): Promise<ActorCiphertext> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(payload));
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
  return { iv: iv.buffer, ciphertext };
}

// Partial drafts share the proven non-extractable actor key, not queue records.
// If ciphertext already exists, loss of its key must never trigger rotation.
export async function encryptActorPayload(userId: string, payload: unknown, requireExistingKey: boolean): Promise<ActorCiphertext> {
  const assertCurrent = captureActorStorageEpoch(userId);
  const database = await openDatabase();
  try {
    let key: CryptoKey;
    if (requireExistingKey) {
      const tx = database.transaction(KEY_STORE, 'readonly');
      const done = transactionDone(tx);
      const stored = await requestResult<{ key: CryptoKey } | undefined>(tx.objectStore(KEY_STORE).get(userId));
      await done;
      if (!stored?.key) throw new EncryptedQueueStorageError('KEY_UNAVAILABLE');
      key = stored.key;
    } else key = await getOrCreateKey(database, userId, assertCurrent);
    return await encryptPayload(key, payload);
  } finally { database.close(); }
}

export async function decryptActorPayload(userId: string, sealed: ActorCiphertext): Promise<unknown> {
  const database = await openDatabase();
  try {
    const tx = database.transaction(KEY_STORE, 'readonly');
    const done = transactionDone(tx);
    const stored = await requestResult<{ key: CryptoKey } | undefined>(tx.objectStore(KEY_STORE).get(userId));
    await done;
    if (!stored?.key) throw new EncryptedQueueStorageError('KEY_UNAVAILABLE');
    try {
      const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(sealed.iv) }, stored.key, sealed.ciphertext);
      return JSON.parse(new TextDecoder().decode(plaintext));
    } catch { throw new EncryptedQueueStorageError('DECRYPTION_FAILED'); }
  } finally { database.close(); }
}

export async function inspectEncryptedQueue(userId: string): Promise<{
  items: DecryptedQueueItem[];
  failures: Array<{ id: string; code: 'DECRYPTION_FAILED' }>;
}> {
  const assertCurrent = captureActorStorageEpoch(userId);
  const database = await openDatabase();
  try {
    const key = await getOrCreateKey(database, userId, assertCurrent);
    const transaction = database.transaction(QUEUE_STORE, 'readonly');
    const stored = await requestResult<StoredQueueItem[]>(
      transaction.objectStore(QUEUE_STORE).index('userId').getAll(userId),
    );
    await transactionDone(transaction);

    const items: DecryptedQueueItem[] = [];
    const failures: Array<{ id: string; code: 'DECRYPTION_FAILED' }> = [];
    for (const item of stored) {
      try {
        const plaintext = await crypto.subtle.decrypt(
          { name: 'AES-GCM', iv: new Uint8Array(item.iv) },
          key,
          item.ciphertext,
        );
        items.push({
          id: item.id,
          userId: item.userId,
          productionId: item.productionId,
          date: item.date,
          enqueuedAt: item.enqueuedAt,
          revision: Array.from(new Uint8Array(item.iv)).join(','),
          payload: JSON.parse(new TextDecoder().decode(plaintext)) as Record<string, unknown>,
        });
      } catch {
        // Never destroy ciphertext merely because its key/data is unavailable.
        failures.push({ id: item.id, code: 'DECRYPTION_FAILED' });
      }
    }
    assertCurrent();
    return { items: items.sort((a, b) => a.enqueuedAt - b.enqueuedAt), failures };
  } finally {
    database.close();
  }
}

export async function loadEncryptedQueue(userId: string): Promise<DecryptedQueueItem[]> {
  const result = await inspectEncryptedQueue(userId);
  // Existing queue callers fail closed: failed ciphertext is not an empty or
  // successfully acknowledged queue. Inspection can still read healthy drafts.
  if (result.failures.length) throw new EncryptedQueueStorageError('DECRYPTION_FAILED');
  return result.items;
}

export async function deleteEncryptedQueueItem(id: string, expectedRevision?: string): Promise<boolean> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(QUEUE_STORE, 'readwrite');
    const done = transactionDone(transaction);
    if (expectedRevision !== undefined) {
      const current = await requestResult<StoredQueueItem | undefined>(transaction.objectStore(QUEUE_STORE).get(id));
      if (!current || Array.from(new Uint8Array(current.iv)).join(',') !== expectedRevision) {
        await done;
        return false;
      }
    }
    transaction.objectStore(QUEUE_STORE).delete(id);
    await done;
    return true;
  } finally {
    database.close();
  }
}

export async function clearEncryptedQueue(userId?: string, retainKey = false): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction([QUEUE_STORE, KEY_STORE], 'readwrite');
    const queueStore = transaction.objectStore(QUEUE_STORE);
    if (!userId) {
      queueStore.clear();
      transaction.objectStore(KEY_STORE).clear();
    } else {
      const keys = await requestResult<IDBValidKey[]>(queueStore.index('userId').getAllKeys(userId));
      keys.forEach((key) => queueStore.delete(key));
      if (!retainKey) transaction.objectStore(KEY_STORE).delete(userId);
    }
    await transactionDone(transaction);
  } finally {
    database.close();
  }
}

export async function clearEncryptedActorKey(uid: string): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(KEY_STORE, 'readwrite');
    transaction.objectStore(KEY_STORE).delete(uid);
    await transactionDone(transaction);
  } finally { database.close(); }
}
