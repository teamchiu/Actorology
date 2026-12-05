import { expect, it, vi } from 'vitest';
vi.unmock('../services/firebaseService');
vi.mock('firebase/firestore', async (original) => ({
  ...await original<typeof import('firebase/firestore')>(),
  collection: vi.fn(() => 'checkins'), where: vi.fn((...args) => args),
  query: vi.fn((...args) => args), getDocs: vi.fn(),
}));
import { getDocs, query } from 'firebase/firestore';
import { firebaseService } from '../services/firebaseService';
const record = { userId: 'actor', productionId: 'B', date: '2026-09-20' };
it('today lookup constrains actor, production and date, preferring scoped identity', async () => {
  vi.mocked(getDocs).mockResolvedValue({ docs: [
    { id: 'actor_2026-09-20', data: () => ({ ...record, marker: 'legacy' }) },
    { id: 'dc2:actor:B:2026-09-20', data: () => ({ ...record, marker: 'scoped' }) },
  ] } as never);
  expect(await firebaseService.getTodayCheckin('actor', '2026-09-20', 'B')).toMatchObject({ marker: 'scoped' });
  expect(query).toHaveBeenCalledWith('checkins', ['userId', '==', 'actor'], ['productionId', '==', 'B'], ['date', '==', '2026-09-20']);
});
it('today lookup reuses matching legacy when no scoped document exists', async () => {
  vi.mocked(getDocs).mockResolvedValue({ docs: [{ id: 'actor_2026-09-20', data: () => record }] } as never);
  expect(await firebaseService.getTodayCheckin('actor', '2026-09-20', 'B')).toEqual(record);
});
it('today lookup does not reuse a different production or absent record', async () => {
  vi.mocked(getDocs).mockResolvedValue({ docs: [{ id: 'actor_2026-09-20', data: () => ({ ...record, productionId: 'A' }) }] } as never);
  expect(await firebaseService.getTodayCheckin('actor', '2026-09-20', 'B')).toBeNull();
  vi.mocked(getDocs).mockResolvedValue({ docs: [] } as never);
  expect(await firebaseService.getTodayCheckin('actor', '2026-09-20', 'B')).toBeNull();
});
