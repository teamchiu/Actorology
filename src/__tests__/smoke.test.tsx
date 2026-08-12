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

import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import App from '../App';
import { useAuthStore } from '../stores/useAuthStore';

const startCheckPattern = /START CALLTIME CHECK|\uD604\uC7A5 \uB3C4\uCC29 \uCCB4\uD06C \uC2DC\uC791\uD558\uAE30|\uB370\uC77C\uB9AC \uCCB4\uD06C \uC2DC\uC791|\uC624\uB298 \uCCB4\uD06C\uC778 \uC2DC\uC791|\uB370\uC77C\uB9AC \uCCB4\uD06C \uAE30\uB85D\uD558\uAE30/i;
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

  it('should complete the daily ritual: Entry -> Checkin -> Today Dashboard', async () => {
    render(<App />);

    expect(await screen.findByRole('heading', { name: /^(Today|오늘)$/i })).toBeInTheDocument();
    const startButton = await screen.findByRole('button', { name: startCheckPattern });
    fireEvent.click(startButton);

    let previousQuestion = '';
    const clickChoiceAtStep = async (step: number, choice: RegExp) => {
      expect(await screen.findByRole('progressbar', { name: `${step} / 6` })).toBeInTheDocument();
      let currentQuestion = '';
      await waitFor(() => {
        const headings = screen.getAllByRole('heading', { level: 2 });
        expect(headings).toHaveLength(1);
        currentQuestion = headings[0].textContent ?? '';
        expect(currentQuestion).not.toBe(previousQuestion);
      });
      previousQuestion = currentQuestion;
      fireEvent.click(screen.getByRole('button', { name: choice }));
    };

    for (let step = 1; step <= 4; step++) {
      await clickChoiceAtStep(step, /3\s*보통|3\s*Average/i);
    }

    expect(await screen.findByRole('progressbar', { name: '5 / 6' })).toBeInTheDocument();
    const customAreaInput = await screen.findByRole('textbox', { name: /예시에 없는 부위|Not listed above/i });
    previousQuestion = screen.getByRole('heading', { level: 2 }).textContent ?? '';
    fireEvent.change(customAreaInput, { target: { value: 'Left ankle' } });
    fireEvent.keyDown(customAreaInput, { key: 'Enter', code: 'Enter' });

    await clickChoiceAtStep(6, /3\s*보통|3\s*Average/i);

    const submitBtn = await screen.findByRole('button', { name: /체크 완료·저장|Complete & save/i });
    fireEvent.click(submitBtn);

    const proceedBtn = await screen.findByRole('button', { name: proceedPattern });
    fireEvent.click(proceedBtn);

    expect(await screen.findByRole('heading', {
      name: /오늘 제출한 직접 응답|Today's direct responses/i,
    }, { timeout: 8000 })).toBeInTheDocument();

    expect(screen.getAllByText('Left ankle').length).toBeGreaterThan(0);
    expect(screen.queryByText(startCheckPattern)).toBeNull();
  }, 22000);
});
