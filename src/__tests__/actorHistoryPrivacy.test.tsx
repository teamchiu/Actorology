import { beforeEach, expect, it, vi } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TrendsPage from '../routes/me/trends';
import { useAuthStore } from '../stores/useAuthStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { apiClient } from '../api/apiClient';
import { useI18nStore } from '../i18n';

vi.mock('../api/apiClient', async original => ({
  ...await original<typeof import('../api/apiClient')>(),
  apiClient: vi.fn(),
}));
const read = vi.mocked(apiClient);
const day = '2026-10-01';
let counter = 0;
beforeEach(() => {
  read.mockReset();
  useAuthStore.setState({ user: { uid: 'synthetic-' + ++counter } as never, isLocked: false, contextSource: 'UNKNOWN',
    profile: { role: 'actor', status: 'approved', consentVersion: 'v1', productionIds: ['production-A'], activeProductionId: 'production-A' } as never });
  useSettingsStore.setState({ activeProductionId: 'unauthorized-production' });
  useI18nStore.setState({ lang: 'ko' });
});
it('uses the metadata-only projection and never renders health or support payload', async () => {
  read.mockResolvedValue({ operationalDate: day, dates: [day], nextCursor: null, answers: { fatigue: 987 }, support_request_note: 'PRIVATE_NOTE' });
  const view = render(<MemoryRouter><TrendsPage /></MemoryRouter>);
  await screen.findByText(day);
  expect(read).toHaveBeenCalledExactlyOnceWith('/me/protocol/checkins?productionId=production-A', { signal: expect.any(AbortSignal) });
  expect(view.container.querySelectorAll('dt,dd')).toHaveLength(0);
  expect(view.container.innerHTML).not.toMatch(/PRIVATE_|987|fatigue|support_request_note|readiness/);
});
it('hides an old actor response immediately on scope switch and rejects its late result', async () => {
  let resolve!: (value: { operationalDate: string; dates: string[] }) => void;
  read.mockImplementationOnce(() => new Promise(done => { resolve = done; })).mockResolvedValue({ operationalDate: day, dates: [], nextCursor: null });
  render(<MemoryRouter><TrendsPage /></MemoryRouter>);
  await waitFor(() => expect(resolve).toBeDefined());
  act(() => useAuthStore.setState({ user: { uid: 'synthetic-B' } as never,
    profile: { role: 'actor', status: 'approved', consentVersion: 'v1', productionIds: ['production-B'], activeProductionId: 'production-B' } as never }));
  await act(async () => resolve({ operationalDate: day, dates: [day] }));
  await screen.findByText('표시할 제출 기록이 없습니다.');
  expect(screen.queryByText(day)).toBeNull();
  expect(read).toHaveBeenLastCalledWith('/me/protocol/checkins?productionId=production-B', { signal: expect.any(AbortSignal) });
});
it('does not read records without an authorized production', async () => {
  useAuthStore.setState({ profile: { role: 'actor', status: 'approved', consentVersion: 'v1', productionIds: [] } as never });
  render(<MemoryRouter><TrendsPage /></MemoryRouter>);
  await screen.findByText('표시할 제출 기록이 없습니다.');
  expect(read).not.toHaveBeenCalled();
});
it('renders an existing history error in the new language without fetching again', async () => {
  read.mockRejectedValueOnce(new Error('Unavailable'));
  render(<MemoryRouter><TrendsPage /></MemoryRouter>);
  await screen.findByText('기록을 불러오지 못했습니다.');
  act(() => useI18nStore.setState({ lang: 'en' }));
  await screen.findByText('Could not load records.');
  expect(read).toHaveBeenCalledTimes(1);
});
