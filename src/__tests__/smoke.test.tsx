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

import { render, screen, fireEvent, within } from '@testing-library/react';
import App from '../App';
import { useAuthStore } from '../stores/useAuthStore';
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

  it('opens account verification without creating an actor session', async () => {
    window.history.replaceState({}, '', '/');
    useAuthStore.setState({ user: null, profile: null, contextSource: 'UNKNOWN' });
    render(<App />);

    expect(screen.queryByRole('button', { name: /바로 입장|Enter Actor Vitality Dashboard/i })).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: /본인 확인|Sign In/i }));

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
