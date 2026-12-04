import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { User } from 'firebase/auth';
import { apiClient } from '../api/apiClient';
import { createScopedRecordQueries, useStaffProductions, useSubmissionStatus, useTodayStatus } from '../features/records/useScopedRecords';
import { kstDate, publishNewCheckinAck, trailingRange } from '../features/records/recordRules';
import { useAuthStore } from '../stores/useAuthStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useI18nStore } from '../i18n';
import RitualFlow from '../routes/me/flow';
import TrendsPage from '../routes/me/trends';

const fetchFixture = vi.fn<typeof fetch>();
const uid = 'synthetic-A';
const today = kstDate();
const profile = { id: uid, role: 'actor', status: 'approved', activeProductionId: 'A',
  productionIds: ['A', 'B'], consentVersion: 'v1' } as const;
const user = (id: string) => ({ uid: id, getIdToken: vi.fn().mockResolvedValue('synthetic-token') } as unknown as User);
const actorProfile = () => ({ ...profile, productionIds: [...profile.productionIds] });
const status = () => ({ operationalDate: today, state: 'submitted' });
const json = (value: object) => new Response(JSON.stringify(value), { headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
  fetchFixture.mockReset().mockImplementation(async input => String(input).includes('/checkins')
    ? json({ operationalDate: today, dates: [today], nextCursor: null }) : json(status()));
  vi.stubGlobal('fetch', fetchFixture);
  useAuthStore.setState({ user: null });
  useAuthStore.setState({ user: user(uid), profile: actorProfile(), contextSource: 'UNKNOWN', isLocked: false });
  useSettingsStore.setState({ activeProductionId: 'A' });
  useI18nStore.setState({ lang: 'ko' });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('keeps the staff catalog across production changes and refreshes it when authority changes', async () => {
  const staff = { ...actorProfile(), role: 'staff' as const };
  useAuthStore.setState({ profile: staff });
  const catalogUrl = '/api/staff/productions';
  fetchFixture.mockImplementation(async input => {
    const url = String(input);
    if (url === catalogUrl) return json({ productions: [{ id: 'A' }, { id: 'B' }] });
    const productionId = url.includes('/production/B/') ? 'B' : 'A';
    return json({ productionId, operationalDate: today, start: today, end: today, actors: [] });
  });
  const countCatalog = () => fetchFixture.mock.calls.filter(([url]) => url === catalogUrl).length;
  const view = renderHook(() => {
    const selected = useSettingsStore(state => state.activeProductionId);
    return { catalog: useStaffProductions(), status: useSubmissionStatus(selected, 1) };
  });
  await waitFor(() => expect(view.result.current.status).toMatchObject({ state: 'success', data: { productionId: 'A' } }));
  act(() => useSettingsStore.setState({ activeProductionId: 'B' }));
  await waitFor(() => expect(view.result.current.status).toMatchObject({ state: 'success', data: { productionId: 'B' } }));
  act(() => useAuthStore.setState({ profile: { ...staff, activeProductionId: 'B' } }));
  await waitFor(() => expect(view.result.current.status.state).toBe('success'));
  expect(view.result.current.catalog.state).toBe('success');
  expect(countCatalog()).toBe(1);
  act(() => useAuthStore.setState({ profile: { ...staff, activeProductionId: 'B', productionIds: ['B'] } }));
  await waitFor(() => expect(countCatalog()).toBe(2));
});

it('uses one home GET, and enters the 28-day query only through trends; changing language and period reuses it', async () => {
  render(<MemoryRouter initialEntries={['/me/today']}><Routes>
    <Route path="/me/today" element={<RitualFlow />} />
    <Route path="/me/trends" element={<TrendsPage />} />
  </Routes></MemoryRouter>);
  await screen.findByRole('heading', { name: '오늘 체크 완료' });
  expect(fetchFixture.mock.calls.map(([url]) => url)).toEqual(['/api/me/protocol/today?productionId=A']);
  fireEvent.click(screen.getByRole('link', { name: '최근 기록 보기' }));
  await screen.findByText(today);
  expect(fetchFixture.mock.calls.map(([url]) => url)).toEqual([
    '/api/me/protocol/today?productionId=A', '/api/me/protocol/checkins?productionId=A',
  ]);
  fireEvent.click(screen.getByRole('button', { name: '최근 14일' }));
  fireEvent.click(screen.getByRole('button', { name: '최근 7일' }));
  act(() => useI18nStore.setState({ lang: 'en' }));
  expect(fetchFixture).toHaveBeenCalledTimes(2);
});

it('passes the real fetch signal through a shared request and aborts only on the last unsubscribe', async () => {
  fetchFixture.mockImplementation((_input, init) => new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(init.signal?.reason), { once: true });
  }));
  const a = renderHook(() => useTodayStatus('A', true));
  const b = renderHook(() => useTodayStatus('A', true));
  await waitFor(() => expect(fetchFixture).toHaveBeenCalledTimes(1));
  const signal = fetchFixture.mock.calls[0][1]?.signal;
  expect(signal).toBeInstanceOf(AbortSignal);
  a.unmount();
  expect(signal?.aborted).toBe(false);
  b.unmount();
  expect(signal?.aborted).toBe(true);
});

it('keeps completed ranges on zero subscribers and period round trips', async () => {
  const read = vi.fn(async (_id: string, _signal: AbortSignal) => status());
  const useQuery = createScopedRecordQueries('range-test', read);
  const query = (days: number) => ({ uid, productionId: 'A', ...trailingRange(days, today) });
  const mount = renderHook(({ days }) => useQuery(query(days)), { initialProps: { days: 7 } });
  await waitFor(() => expect(mount.result.current.state).toBe('success'));
  mount.rerender({ days: 28 });
  await waitFor(() => expect(mount.result.current.state).toBe('success'));
  mount.rerender({ days: 7 });
  expect(mount.result.current.state).toBe('success');
  mount.unmount();
  const remount = renderHook(() => useQuery(query(7)));
  expect(remount.result.current.state).toBe('success');
  expect(read).toHaveBeenCalledTimes(2);
});

it('evicts after UID, production, authority, logout and a scoped new ACK', async () => {
  const view = renderHook(({ productionId }) => useTodayStatus(productionId, true), { initialProps: { productionId: 'A' } });
  await waitFor(() => expect(view.result.current.state).toBe('success'));
  const change = async (run: () => void, count: number) => {
    act(run);
    await waitFor(() => expect(fetchFixture).toHaveBeenCalledTimes(count));
    await waitFor(() => expect(view.result.current.state).toBe('success'));
  };
  await change(() => useAuthStore.setState({ user: user('synthetic-B') }), 2);
  act(() => useSettingsStore.setState({ activeProductionId: 'B' }));
  view.rerender({ productionId: 'B' });
  await waitFor(() => expect(view.result.current.state).toBe('success'));
  expect(fetchFixture.mock.calls.at(-1)?.[0]).toBe('/api/me/protocol/today?productionId=B');
  let expected = fetchFixture.mock.calls.length;
  await change(() => useAuthStore.setState({ profile: { ...actorProfile(), consentVersion: 'v2' } }), ++expected);
  act(() => useAuthStore.setState({ user: null, profile: null, isLocked: true }));
  expect(view.result.current.state).toBe('idle');
  await change(() => useAuthStore.setState({ user: user('synthetic-B'), profile: actorProfile(), isLocked: false }), ++expected);
  act(() => publishNewCheckinAck({ userId: 'synthetic-other', productionId: 'B', date: today }));
  expect(fetchFixture).toHaveBeenCalledTimes(expected);
  await change(() => publishNewCheckinAck({ userId: 'synthetic-B', productionId: 'B', date: today }), ++expected);
});

it('discards a late response that ignored abort after authority generation changes', async () => {
  let resolve!: (response: Response) => void;
  fetchFixture.mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  const view = renderHook(() => useTodayStatus('A', true));
  await waitFor(() => expect(fetchFixture).toHaveBeenCalledTimes(1));
  const retired = fetchFixture.mock.calls[0][1]?.signal;
  act(() => useAuthStore.setState({ profile: { ...actorProfile(), productionIds: ['A'] } }));
  await waitFor(() => expect(fetchFixture).toHaveBeenCalledTimes(2));
  expect(retired?.aborted).toBe(true);
  await act(async () => resolve(json({ operationalDate: today, state: 'not_submitted' })));
  await waitFor(() => expect(view.result.current).toMatchObject({ state: 'success', data: status() }));
});

it('does not fetch if cancelled during token preparation and leaves POST alive', async () => {
  let resolve!: (token: string) => void;
  const actor = user(uid);
  vi.mocked(actor.getIdToken).mockImplementationOnce(() => new Promise(done => { resolve = done; }));
  useAuthStore.setState({ user: actor });
  const read = new AbortController();
  const pending = apiClient('/me/protocol/today?productionId=A', { signal: read.signal });
  read.abort();
  resolve('synthetic-token');
  await expect(pending).rejects.toHaveProperty('name', 'AbortError');
  expect(fetchFixture).not.toHaveBeenCalled();
  await apiClient('/me/daily-check', { method: 'POST', signal: read.signal });
  expect(fetchFixture.mock.calls[0][1]?.signal).toBeUndefined();
});
