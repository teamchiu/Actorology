import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { encryptString, decryptString } from '../utils/secureStorage';
import { apiClient } from '../api/apiClient';
import { useAuthStore } from '../stores/useAuthStore';
import { useOfflineQueueStore } from '../stores/useOfflineQueueStore';
import { firebaseService } from '../services/firebaseService';

// WebCrypto polyfill for vitest
// @ts-ignore
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto) {
  // @ts-ignore
  globalThis.crypto = webcrypto as Crypto;
}

describe('Security Layer (SSOT P1 & P3)', () => {
  beforeEach(() => {
    useAuthStore.getState()._unlock(); // Ensure unlocked state
  });

  afterEach(() => {
    useAuthStore.getState()._unlock();
  });

  it('secureStorage: roundtrip encrypt and decrypt string (AES-GCM)', async () => {
    const original = 'secret_offline_payload';
    const encrypted = await encryptString(original);
    
    expect(encrypted).not.toEqual(original);
    // Base64 regex check
    expect(/^[A-Za-z0-9+/]+={0,2}$/.test(encrypted)).toBe(true);

    const decrypted = await decryptString(encrypted);
    expect(decrypted).toEqual(original);
  });

  it('secureStorage: decrypt throws on invalid base64 / invalid ciphertext', async () => {
    await expect(decryptString('invalid-btoa-string')).rejects.toThrow();
  });

  it('apiClient: throws NETWORK_SHUTDOWN_LOCKED immediately when isLocked is true', async () => {
    useAuthStore.getState().lock();
    await expect(apiClient('/api/test')).rejects.toThrow('NETWORK_SHUTDOWN_LOCKED');
  });

  it('Offline Queue: does not decrypt or flush when locked', async () => {
    useAuthStore.getState().lock();
    expect(useAuthStore.getState().isLocked).toBe(true);

    const saveCheckinMock = vi.mocked(firebaseService.saveCheckin);
    saveCheckinMock.mockClear();

    await useOfflineQueueStore.getState().flushQueue();
    expect(saveCheckinMock).not.toHaveBeenCalled();
  });

  it('Offline Queue: enqueues and flushes check-ins successfully when unlocked', async () => {
    const saveCheckinMock = vi.mocked(firebaseService.saveCheckin);
    saveCheckinMock.mockClear();
    saveCheckinMock.mockResolvedValue(undefined);

    localStorage.clear();

    const payload = {
      userId: 'test-actor-id',
      date: '2026-05-27',
      answers: { sleepDuration: 5 } as any,
      metrics: { sleep: 100, load: 10, readiness: 95 } as any,
      productionId: 'test-prod-id',
    };

    await useOfflineQueueStore.getState().enqueue(payload);

    // Verify it is saved in local storage (encrypted)
    const stored = JSON.parse(localStorage.getItem('offlineQueue') || '[]');
    expect(stored.length).toBe(1);
    expect(stored[0]).not.toEqual(JSON.stringify(payload)); // should be encrypted string

    // Ensure we are unlocked and run flushQueue
    useAuthStore.getState()._unlock();
    await useOfflineQueueStore.getState().flushQueue();

    // Verify the mock was called with our parameters
    expect(saveCheckinMock).toHaveBeenCalledWith(
      'test-actor-id',
      '2026-05-27',
      payload.answers,
      payload.metrics,
      'test-prod-id'
    );

    // Verify queue is empty after successful flush
    const storedAfter = JSON.parse(localStorage.getItem('offlineQueue') || '[]');
    expect(storedAfter.length).toBe(0);
  });

  it('Offline Queue: retains items in queue if flush fails', async () => {
    const saveCheckinMock = vi.mocked(firebaseService.saveCheckin);
    saveCheckinMock.mockClear();
    saveCheckinMock.mockRejectedValue(new Error('Firebase write failure'));

    localStorage.clear();

    const payload = {
      userId: 'test-actor-id',
      date: '2026-05-27',
      answers: { sleepDuration: 5 } as any,
      metrics: { sleep: 100, load: 10, readiness: 95 } as any,
      productionId: 'test-prod-id',
    };

    await useOfflineQueueStore.getState().enqueue(payload);

    useAuthStore.getState()._unlock();
    await useOfflineQueueStore.getState().flushQueue();

    // Verify queue still holds the item due to failure
    const storedAfter = JSON.parse(localStorage.getItem('offlineQueue') || '[]');
    expect(storedAfter.length).toBe(1);
  });
});
