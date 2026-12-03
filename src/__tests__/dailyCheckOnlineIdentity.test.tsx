import { beforeEach, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
vi.unmock('../services/checkinSubmission');
import { LegacyCheckinPage as CheckinPage } from '../routes/me/checkin';
import { useAuthStore } from '../stores/useAuthStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { useCheckinDraftStore } from '../stores/useCheckinDraftStore';
import { useOfflineQueueStore } from '../stores/useOfflineQueueStore';
import { firebaseService } from '../services/firebaseService';

beforeEach(() => {
  sessionStorage.clear();
  useCheckinDraftStore.getState().clearDraft();
  vi.mocked(firebaseService.getTodayCheckin).mockResolvedValue(null);
  useAuthStore.setState({ user: { uid: 'actor', getIdToken: async () => 'synthetic' } as never,
    profile: { role: 'actor', status: 'approved', productionIds: ['B'], activeProductionId: 'B', consentVersion: 'v1' } as never,
    isLocked: false, loading: false });
  useSettingsStore.setState({ activeProductionId: 'B' });
});

it('E: completeCheckin displays identity failure without caching, enqueueing or completing', async () => {
  const enqueue = vi.spyOn(useOfflineQueueStore.getState(), 'enqueue');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({
    success: true, userId: 'actor', productionId: 'A', date: '2026-09-20', metrics: { date: '2026-09-20' },
  }) }));
  try {
    render(<MemoryRouter><CheckinPage /></MemoryRouter>);
    let previousQuestion = '';
    for (let step = 1; step <= 4; step++) {
      await screen.findByRole('progressbar', { name: `${step} / 6` });
      await waitFor(() => {
        const headings = screen.getAllByRole('heading', { level: 2 });
        expect(headings).toHaveLength(1);
        expect(headings[0].textContent).not.toBe(previousQuestion);
      });
      previousQuestion = screen.getByRole('heading', { level: 2 }).textContent ?? '';
      fireEvent.click(await screen.findByRole('button', { name: /3\s*보통|3\s*Average/i }));
    }
    await screen.findByRole('progressbar', { name: '5 / 6' });
    const input = await screen.findByRole('textbox', { name: /예시에 없는 부위|Not listed above/i });
    fireEvent.change(input, { target: { value: 'Synthetic area' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
    await screen.findByRole('progressbar', { name: '6 / 6' });
    fireEvent.click(await screen.findByRole('button', { name: /3\s*보통|3\s*Average/i }));
    fireEvent.click(await screen.findByRole('button', { name: /체크 완료·저장|Complete & save/i }));
    await waitFor(() => expect(screen.getByText(/서버 응답의 배우|The response actor/)).toBeInTheDocument());
    expect(enqueue).not.toHaveBeenCalled();
    expect(sessionStorage.length).toBe(0);
    expect(screen.queryByRole('button', { name: /오늘 화면으로 이동|Go to Today/i })).toBeNull();
  } finally { vi.unstubAllGlobals(); enqueue.mockRestore(); }
}, 20000);

it.each([
  { status: 429, code: 'RATE_LIMITED', message: /짧은 시간에 요청이 많았습니다|too many requests/i },
  { status: 503, code: 'CLIENT_UPGRADE_REQUIRED', message: /앱 업데이트가 필요합니다|Update the app/i },
])('$code keeps the online draft available without caching, enqueueing or completing', async ({ status, code, message }) => {
  const enqueue = vi.spyOn(useOfflineQueueStore.getState(), 'enqueue');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status,
    json: async () => ({ error_code: code, message: code }) }));
  try {
    render(<MemoryRouter><CheckinPage /></MemoryRouter>);
    let previousQuestion = '';
    for (let step = 1; step <= 4; step++) {
      await screen.findByRole('progressbar', { name: `${step} / 6` });
      await waitFor(() => {
        const headings = screen.getAllByRole('heading', { level: 2 });
        expect(headings).toHaveLength(1);
        expect(headings[0].textContent).not.toBe(previousQuestion);
      });
      previousQuestion = screen.getByRole('heading', { level: 2 }).textContent ?? '';
      fireEvent.click(await screen.findByRole('button', { name: /3\s*보통|3\s*Average/i }));
    }
    await screen.findByRole('progressbar', { name: '5 / 6' });
    const input = await screen.findByRole('textbox', { name: /예시에 없는 부위|Not listed above/i });
    fireEvent.change(input, { target: { value: 'Synthetic area' } });
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });
    await screen.findByRole('progressbar', { name: '6 / 6' });
    fireEvent.click(await screen.findByRole('button', { name: /3\s*보통|3\s*Average/i }));
    fireEvent.click(await screen.findByRole('button', { name: /체크 완료·저장|Complete & save/i }));
    await waitFor(() => expect(screen.getByText(message)).toBeInTheDocument());
    expect(enqueue).not.toHaveBeenCalled();
    expect(sessionStorage.length).toBe(0);
    expect(screen.queryByRole('button', { name: /오늘 화면으로 이동|Go to Today/i })).toBeNull();
    expect(screen.getByRole('button', { name: /다시 저장|Retry/i })).toBeInTheDocument();
  } finally { vi.unstubAllGlobals(); enqueue.mockRestore(); }
}, 20000);
