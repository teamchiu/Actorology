import { expect, it, vi } from 'vitest';
import { apiClient } from '../api/apiClient';

vi.mock('../api/apiClient', () => ({ apiClient: vi.fn() }));

const { getMorningServerDate } = await vi.importActual<typeof import('../services/morningCheck')>(
  '../services/morningCheck',
);

it.each([undefined, '2026-02-30', '2026-12-03T00:00:00Z'])('rejects a missing or invalid server day: %s', async (serverDate) => {
  vi.mocked(apiClient).mockResolvedValueOnce({ serverDate });
  await expect(getMorningServerDate(new AbortController().signal)).resolves.toBeNull();
});

it('returns only a verified server day and leaves an unavailable day unknown', async () => {
  vi.mocked(apiClient).mockResolvedValueOnce({ serverDate: '2026-12-03' })
    .mockRejectedValueOnce(new Error('Unavailable'));
  await expect(getMorningServerDate(new AbortController().signal)).resolves.toBe('2026-12-03');
  await expect(getMorningServerDate(new AbortController().signal)).resolves.toBeNull();
});
