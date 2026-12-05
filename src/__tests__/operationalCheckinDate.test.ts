import { expect, it, vi } from 'vitest';
import { apiClient } from '../api/apiClient';

vi.mock('../api/apiClient', () => ({ apiClient: vi.fn() }));

const { firebaseService } = await vi.importActual<typeof import('../services/firebaseService')>(
  '../services/firebaseService',
);

const record = { actor_id: 'synthetic-actor', last_checkin: '2026-12-02T15:01:00.000Z' };

it('keeps the server operational date when the audit timestamp is on the previous UTC day', async () => {
  vi.mocked(apiClient).mockResolvedValueOnce([{ ...record, date: '2026-12-03' }]);
  const [checkin] = await firebaseService.getProductionLatestCheckins('synthetic-production');
  expect(checkin).toMatchObject({ date: '2026-12-03', dateUnavailable: false });
  expect(checkin.metrics.date).toBe('2026-12-03');
});

it.each([undefined, null, '2026-02-30'])('keeps an old or invalid record date unknown: %s', async (date) => {
  vi.mocked(apiClient).mockResolvedValueOnce([{ ...record, date }]);
  const [checkin] = await firebaseService.getProductionLatestCheckins('synthetic-production');
  expect(checkin).toMatchObject({ date: 'MISSING', dateUnavailable: true });
});

it('distinguishes an undated check-in from no submission and excludes both from weekly dates', async () => {
  const rows = [record, { actor_id: 'not-submitted', status: 'MISSING', date: null, last_checkin: null }];
  vi.mocked(apiClient).mockResolvedValueOnce(rows).mockResolvedValueOnce(rows);
  const checkins = await firebaseService.getProductionLatestCheckins('synthetic-production');
  expect(checkins.map(item => item.dateUnavailable)).toEqual([true, false]);
  await expect(firebaseService.getWeeklyCheckins('synthetic-production')).resolves.toEqual([]);
});
