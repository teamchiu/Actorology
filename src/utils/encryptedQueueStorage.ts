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
}

const DB_NAME = 'actorology-secure-queue';
const DB_VERSION = 1;
const QUEUE_STORE = 'queue';
const KEY_STORE = 'keys';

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

async function getOrCreateKey(database: IDBDatabase, userId: string): Promise<CryptoKey> {
  const readTransaction = database.transaction(KEY_STORE, 'readonly');
  const existing = await requestResult<{ userId: string; key: CryptoKey } | undefined>(
    readTransaction.objectStore(KEY_STORE).get(userId),
  );
  await transactionDone(readTransaction);
  if (existing?.key) return existing.key;

  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
  const writeTransaction = database.transaction(KEY_STORE, 'readwrite');
  writeTransaction.objectStore(KEY_STORE).put({ userId, key });
  await transactionDone(writeTransaction);
  return key;
}

export async function persistEncryptedQueueItem(item: Omit<DecryptedQueueItem, 'id'>): Promise<void> {
  const database = await openDatabase();
  try {
    const key = await getOrCreateKey(database, item.userId);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const plaintext = new TextEncoder().encode(JSON.stringify(item.payload));
    const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
    const id = `${item.userId}:${item.productionId}:${item.date}`;
    const transaction = database.transaction(QUEUE_STORE, 'readwrite');
    transaction.objectStore(QUEUE_STORE).put({
      id,
      userId: item.userId,
      productionId: item.productionId,
      date: item.date,
      enqueuedAt: item.enqueuedAt,
      iv: iv.buffer,
      ciphertext,
    } satisfies StoredQueueItem);
    await transactionDone(transaction);
  } finally {
    database.close();
  }
}

export async function loadEncryptedQueue(userId: string): Promise<DecryptedQueueItem[]> {
  const database = await openDatabase();
  try {
    const key = await getOrCreateKey(database, userId);
    const transaction = database.transaction(QUEUE_STORE, 'readonly');
    const stored = await requestResult<StoredQueueItem[]>(
      transaction.objectStore(QUEUE_STORE).index('userId').getAll(userId),
    );
    await transactionDone(transaction);

    const items: DecryptedQueueItem[] = [];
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
          payload: JSON.parse(new TextDecoder().decode(plaintext)) as Record<string, unknown>,
        });
      } catch {
        await deleteEncryptedQueueItem(item.id);
      }
    }
    return items.sort((a, b) => a.enqueuedAt - b.enqueuedAt);
  } finally {
    database.close();
  }
}

export async function deleteEncryptedQueueItem(id: string): Promise<void> {
  const database = await openDatabase();
  try {
    const transaction = database.transaction(QUEUE_STORE, 'readwrite');
    transaction.objectStore(QUEUE_STORE).delete(id);
    await transactionDone(transaction);
  } finally {
    database.close();
  }
}

export async function clearEncryptedQueue(userId?: string): Promise<void> {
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
      transaction.objectStore(KEY_STORE).delete(userId);
    }
    await transactionDone(transaction);
  } finally {
    database.close();
  }
}
