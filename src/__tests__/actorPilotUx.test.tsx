import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, act, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TodayDashboard from '../components/dashboard/TodayDashboard';
import ActorSubmissionState from '../components/actor/ActorSubmissionState';
import RitualFlow from '../routes/me/flow';
import { useAuthStore } from '../stores/useAuthStore';
import { useOfflineQueueStore } from '../stores/useOfflineQueueStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { firebaseService } from '../services/firebaseService';
import { readProtocolToday } from '../features/records/recordsGateway';
import type { ProtocolToday } from '../../shared/protocol/contracts';
import type { DayMetrics } from '../utils/scienceEngine';

const metric = (date: string) => ({ date, readiness: 99, answers: { focusArea: 'SYNTHETIC_PRIVATE' } } as unknown as DayMetrics);
vi.mock('../features/records/recordsGateway', async original => ({
  ...await original<typeof import('../features/records/recordsGateway')>(), readProtocolToday: vi.fn(),
}));
const today = { operationalDate: '2026-09-30', state: 'not_submitted' } as const;
const mount = (element: React.ReactNode) => render(<MemoryRouter>{element}</MemoryRouter>);
beforeEach(() => {
  cleanup(); sessionStorage.clear();
  useAuthStore.setState({ user: null });
  useSettingsStore.setState({ lang: 'ko' });
  useSettingsStore.setState({ activeProductionId: 'synthetic-A' });
  useAuthStore.setState({ user: { uid: 'synthetic-actor' } as never,
    profile: { role: 'actor', status: 'approved', productionIds: ['synthetic-A'], activeProductionId: 'synthetic-A', consentVersion: 'v1' } as never,
    isLocked: false, loading: false });
  vi.clearAllMocks();
  vi.mocked(readProtocolToday).mockReset().mockResolvedValue(today);
});

describe('actor status presentation', () => {
  it('updates the inline mobility guide while the submission state is still loading', () => {
    useSettingsStore.setState({ lang: 'en' });
    mount(<TodayDashboard today={null} loading />);
    const guide = within(screen.getByRole('region', { name: 'Mobility guide' }));
    const neck = guide.getByRole('button', { name: 'Neck' });
    const shoulders = guide.getByRole('button', { name: 'Shoulders' });

    expect(guide.queryByRole('img')).not.toBeInTheDocument();
    fireEvent.click(shoulders);
    expect(shoulders).toHaveAttribute('aria-pressed', 'true');
    expect(neck).toHaveAttribute('aria-pressed', 'false');
    expect(guide.getByText(/Shoulders.*5 min/)).toBeInTheDocument();
    fireEvent.click(neck);
    expect(neck).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('heading', { name: /Checking today/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Start today/ })).not.toBeInTheDocument();
  });

  it('has one clear start action and no derived scores or raw answers', () => {
    mount(<TodayDashboard today={null} />);
    expect(screen.getByRole('button', { name: '오늘 체크 시작' })).toBeInTheDocument();
    expect(screen.queryByText('99')).toBeNull();
  });
  it('replaces start with unmistakable verified completion', () => {
    mount(<TodayDashboard today={metric('2026-09-30')} />);
    expect(screen.getByRole('heading', { name: '오늘 체크 완료' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '오늘 체크 시작' })).toBeNull();
    expect(screen.queryByText('SYNTHETIC_PRIVATE')).toBeNull();
  });
  it('keeps legacy subscores and load labels out of the completed screen', () => {
    const legacy = { ...metric('2026-09-30'), subscores: { sleepRecovery: 91 }, labels: { load: 8 } } as DayMetrics;
    mount(<TodayDashboard today={legacy} />);
    expect(screen.getByRole('heading', { name: '오늘 체크 완료' })).toBeInTheDocument();
    expect(screen.queryByText('91%')).toBeNull();
    expect(screen.queryByText('8 / 10')).toBeNull();
  });
  it('pending wins over cached metrics and never claims completion', () => {
    mount(<TodayDashboard today={metric('2026-09-30')} pending />);
    expect(screen.getByRole('heading', { name: '기기에 안전하게 저장됨' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '오늘 체크 완료' })).toBeNull();
  });
  it('failed reads offer retry instead of falsely presenting an absent record', () => {
    const refresh = vi.fn(); mount(<TodayDashboard today={null} failed onRefresh={refresh} />);
    fireEvent.click(screen.getByRole('button', { name: '다시 확인' }));
    expect(refresh).toHaveBeenCalledOnce();
    expect(screen.queryByRole('button', { name: '오늘 체크 시작' })).toBeNull();
  });
  it('provides loading and in-memory continue states', () => {
    const view = mount(<TodayDashboard today={null} loading />);
    expect(screen.getByRole('heading', { name: '오늘 기록을 확인하고 있어요' })).toBeInTheDocument();
    view.rerender(<MemoryRouter><TodayDashboard today={null} hasDraft /></MemoryRouter>);
    expect(screen.getByRole('button', { name: '이어하기' })).toBeInTheDocument();
  });
  it('shows only recent dates/status without raw metrics', () => {
    mount(<TodayDashboard today={null} history={[metric('2026-09-29'), metric('2026-09-29')]} />);
    fireEvent.click(screen.getByText('최근 기록 보기'));
    expect(screen.getAllByText('2026-09-29')).toHaveLength(1);
    expect(screen.getByText('제출됨')).toBeInTheDocument();
    expect(screen.queryByText('SYNTHETIC_PRIVATE')).toBeNull();
  });
  it('pending completion hides the unverified device date', () => {
    mount(<ActorSubmissionState pending date="2026-09-30" lang="ko" onDone={() => undefined} />);
    expect(screen.queryByText('2026-09-30')).toBeNull();
    expect(screen.queryByRole('heading', { name: '오늘 체크 완료' })).toBeNull();
    expect(screen.getByText(/검토가 필요하면 자동 전송하지/)).toBeInTheDocument();
  });
  it('supports English without changing the flow', () => {
    useSettingsStore.setState({ lang: 'en' }); mount(<TodayDashboard today={null} />);
    expect(screen.getByRole('button', { name: 'Start today’s check' })).toBeInTheDocument();
  });
});

describe('connected home state', () => {
  it('does not look up or report a submission when the server day is unavailable', async () => {
    vi.mocked(firebaseService.getTodayCheckin).mockClear();
    vi.mocked(readProtocolToday).mockRejectedValueOnce(new Error('INVALID_PROTOCOL_TODAY'));
    mount(<RitualFlow />);
    expect(await screen.findByRole('button', { name: '다시 확인' })).toBeInTheDocument();
    expect(firebaseService.getTodayCheckin).not.toHaveBeenCalled();
    expect(screen.queryByRole('heading', { name: '오늘 체크 완료' })).toBeNull();
  });
  it('failed service reads remain unknown', async () => {
    vi.mocked(readProtocolToday).mockRejectedValue(new Error('synthetic-unavailable'));
    mount(<RitualFlow />);
    expect(await screen.findByRole('button', { name: '다시 확인' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '오늘 체크 완료' })).toBeNull();
  });
  it('ignores a stale response after actor/project change', async () => {
    let resolve!: (value: ProtocolToday) => void;
    vi.mocked(readProtocolToday).mockImplementationOnce(() => new Promise((done) => { resolve = done; }));
    mount(<RitualFlow />);
    await waitFor(() => expect(resolve).toBeDefined());
    act(() => useAuthStore.setState({ user: { uid: 'synthetic-other' } as never,
      profile: { productionIds: ['synthetic-B'], activeProductionId: 'synthetic-B', role: 'actor', status: 'approved', consentVersion: 'v1' } as never }));
    await waitFor(() => expect(readProtocolToday).toHaveBeenCalledWith('synthetic-B', expect.any(AbortSignal)));
    await act(async () => resolve({ ...today, state: 'submitted' }));
    expect(await screen.findByRole('button', { name: '오늘 체크 시작' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '오늘 체크 완료' })).toBeNull();
  });
  it('reads production-specific pending state without global count guesses', async () => {
    const pending = vi.spyOn(useOfflineQueueStore.getState(), 'hasPendingCheckin').mockResolvedValue(true);
    try {
      mount(<RitualFlow />);
      expect(await screen.findByRole('heading', { name: '기기에 안전하게 저장됨' })).toBeInTheDocument();
      expect(pending).toHaveBeenCalledWith('synthetic-actor', 'synthetic-A', expect.any(String));
    } finally { pending.mockRestore(); }
  });
});
