import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EncryptedQueueStorageError } from '../utils/encryptedQueueStorage';

describe('encrypted queue key and failure safety contract', () => {
  it.each(['KEY_UNAVAILABLE', 'DECRYPTION_FAILED'] as const)('returns sterile typed %s without payload/key material', (code) => {
    const error = new EncryptedQueueStorageError(code);
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe(code);
    expect(error.message).toBe(code);
    expect(Object.keys(error).sort()).toEqual(['code', 'name']);
  });

  it('retains first-writer key establishment and non-destructive loader guards', () => {
    const source = readFileSync('src/utils/encryptedQueueStorage.ts', 'utf8');
    const initialization = source.slice(source.indexOf('async function getOrCreateKey'), source.indexOf('export async function persistEncryptedQueueItem'));
    expect(initialization).toContain("database.transaction([KEY_STORE, QUEUE_STORE], 'readwrite')");
    expect(initialization).toContain('if (winner?.key)');
    expect(initialization).toContain('.add({ userId, key })');
    expect(initialization).not.toContain('.put(');
    const inspection = source.slice(source.indexOf('export async function inspectEncryptedQueue'), source.indexOf('export async function deleteEncryptedQueueItem'));
    expect(inspection).not.toContain('deleteEncryptedQueueItem(');
    expect(inspection).toContain("throw new EncryptedQueueStorageError('DECRYPTION_FAILED')");
  });
});
