// @vitest-environment jsdom
import { vi, describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';

vi.mock('../firebase/config', () => ({
  auth: { currentUser: null },
  db: {} as unknown,
  getAppCheckToken: vi.fn(() => Promise.resolve(null)),
}));

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn(() => () => {}),
  getAuth: vi.fn(() => ({})),
  connectAuthEmulator: vi.fn(),
}));

import { act, render, screen, fireEvent, within } from '@testing-library/react';
import App from '../App';
import { useAuthStore } from '../stores/useAuthStore';
import { useSettingsStore } from '../stores/useSettingsStore';
import { firebaseService } from '../services/firebaseService';
import { publishNewCheckinAck } from '../features/records/recordRules';

vi.mock('../features/records/recordsGateway', async original => ({
  ...await original<typeof import('../features/records/recordsGateway')>(),
  readCheckinSlot: async () => ({ legacy: false }),
  async readProtocolToday(productionId: string) {
    const operationalDate = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
    const current = await firebaseService.getTodayCheckin('smoke_actor', operationalDate, productionId);
    return { operationalDate, state: current ? 'submitted' : 'not_submitted' };
  },
}));

const startCheckPattern = /오늘 체크 시작|Start today’s check/i;
const proceedPattern = /\uD655\uC778 \uD6C4 \uB300\uC2DC\uBCF4\uB4DC\uB85C \uC774\uB3D9|\uC624\uB298 \uD654\uBA74\uC73C\uB85C \uC774\uB3D9|Proceed to Dashboard|Go to Today/i;

describe('E2E Ritual Smoke Test', () => {
  beforeEach(() => {
    window.history.replaceState({}, '', '/me/today');
    useSettingsStore.getState().setLang('ko');
    useAuthStore.setState({
      user: { uid: 'smoke_actor', getIdToken: async () => 'smoke_token' } as unknown,
      profile: {
        role: 'actor',
        status: 'approved',
        activeProductionId: 'DEFAULT_PROD',
        productionIds: ['DEFAULT_PROD'],
        consentVersion: 'v1',
      },
      isLocked: false,
      loading: false,
    });
  });

  it('opens the English Sleep step directly after actor verification', async () => {
    window.history.replaceState({}, '', '/me/checkin');
    useSettingsStore.getState().setLang('en');
    useAuthStore.setState({ loading: true });
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Morning check-in', exact: true })).toBeVisible();
    expect(screen.queryByRole('button', { name: '8 hr', exact: true })).not.toBeInTheDocument();
    act(() => useAuthStore.setState({ loading: false }));
    expect(await screen.findByRole('heading', { name: 'Sleep', exact: true, level: 1 })).toBeVisible();
    expect(document.documentElement).toHaveAttribute('data-checkin-route');
    const preset = await screen.findByRole('button', { name: '8 hr', exact: true });
    const scope = preset.closest('.app-container');
    expect(scope).not.toBeNull();
    const changed = vi.fn();
    const observer = new MutationObserver(changed);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-checkin-route'] });
    observer.observe(scope!, { attributes: true, attributeFilter: ['class', 'data-checkin'] });
    try {
      expect(screen.queryByRole('button', { name: 'Clear selection', exact: true })).not.toBeInTheDocument();
      await act(async () => { fireEvent.click(preset); });
      expect(preset).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('button', { name: 'Clear selection', exact: true })).toBeEnabled();
      expect(changed).not.toHaveBeenCalled();
    } finally {
      observer.disconnect();
    }
  });

  it('keeps the public Today title mounted when actor verification finishes', { timeout: 15000 }, async () => {
    useSettingsStore.getState().setLang('en');
    useAuthStore.setState({ loading: true });
    render(<App />);
    const heading = screen.getByRole('heading', { name: 'Today', exact: true, level: 1 });
    expect(screen.getByText('Your on-set check-in and mobility guide for today')).toBeVisible();
    expect(screen.queryByRole('button', { name: startCheckPattern })).not.toBeInTheDocument();
    act(() => useAuthStore.setState({ loading: false }));
    expect(await screen.findByRole('button', { name: startCheckPattern }, { timeout: 8000 })).toBeVisible();
    expect(document.documentElement).not.toHaveAttribute('data-checkin-route');
    expect(screen.getByRole('heading', { name: 'Today', exact: true, level: 1 })).toBe(heading);
  });

  it.each([
    ['/me/today', /^(Today|오늘)$/],
    ['/me/checkin', /^(Morning check-in|아침 체크인)$/],
  ])('paints a public heading during auth restoration at %s', (path, heading) => {
    window.history.replaceState({}, '', path);
    useAuthStore.setState({ user: null, profile: null, isLocked: true, loading: true, contextSource: 'UNKNOWN' });
    render(<App />);

    expect(screen.getByRole('heading', { name: heading })).toBeVisible();
    expect(screen.getByRole('main')).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('status')).toHaveTextContent(/Verifying access|접근 권한/);
    expect(screen.queryByRole('button', { name: startCheckPattern })).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('opens account verification without creating an actor session', { timeout: 20000 }, async () => {
    window.history.replaceState({}, '', '/');
    useAuthStore.setState({ user: null, profile: null, contextSource: 'UNKNOWN' });
    render(<App />);

    expect(screen.queryByRole('button', { name: /바로 입장|Enter Actor Vitality Dashboard/i })).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: /본인 확인|Sign In/i }, { timeout: 12000 }));

    expect(await screen.findByRole('textbox', { name: /이메일|email/i })).toBeInTheDocument();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().contextSource).toBe('UNKNOWN');
  });

  it('should complete the daily ritual: Entry -> Checkin -> Today Dashboard', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { name: /^(Today|오늘)$/i }, { timeout: 8000 })).toBeInTheDocument();
    const startButton = await screen.findByRole('button', { name: startCheckPattern });
    fireEvent.click(startButton);

    expect(await screen.findByRole('progressbar', { name: '1 / 4' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '8시간' }));
    fireEvent.click(screen.getByRole('button', { name: '4', exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '다음', exact: true }));
    await screen.findByRole('progressbar', { name: '2 / 4' });
    for (const group of screen.getAllByRole('group').filter(element => element.tagName === 'FIELDSET')) fireEvent.click(within(group).getByRole('button', { name: '3', exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '다음', exact: true }));
    await screen.findByRole('progressbar', { name: '3 / 4' });
    fireEvent.click(screen.getByRole('button', { name: '아니요', exact: true }));
    fireEvent.click(screen.getByRole('button', { name: '다음', exact: true }));
    const submitBtn = await screen.findByRole('button', { name: '오늘 체크 완료하기' });
    // Fast synthetic input can precede the asynchronous server-day read.
    // Unknown origin requires explicit review, exactly like retained input.
    const review = screen.queryByRole('checkbox');
    if (review) fireEvent.click(review);
    fireEvent.click(submitBtn);

    const proceedBtn = await screen.findByRole('button', { name: proceedPattern });
    publishNewCheckinAck({ userId: 'smoke_actor', productionId: 'DEFAULT_PROD',
      date: new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }) });
    fireEvent.click(proceedBtn);

    expect(await screen.findByRole('heading', {
      name: /오늘 제출한 직접 응답|Today's direct responses/i,
    }, { timeout: 8000 })).toBeInTheDocument();

    // The status-first home must not expose raw health answers by default.
    expect(screen.queryByText('Left ankle')).toBeNull();
    expect(screen.queryByText(startCheckPattern)).toBeNull();
  }, 22000);
});
