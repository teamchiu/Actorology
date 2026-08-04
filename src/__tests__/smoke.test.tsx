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

import { render, screen, waitFor, fireEvent, within } from '@testing-library/react';
import App from '../App';
import { useAuthStore } from '../stores/useAuthStore';

const startCheckPattern = /START CALLTIME CHECK|\uD604\uC7A5 \uB3C4\uCC29 \uCCB4\uD06C \uC2DC\uC791\uD558\uAE30|\uB370\uC77C\uB9AC \uCCB4\uD06C \uC2DC\uC791|\uC624\uB298 \uCCB4\uD06C\uC778 \uC2DC\uC791|\uB370\uC77C\uB9AC \uCCB4\uD06C \uAE30\uB85D\uD558\uAE30/i;
const proceedPattern = /\uD655\uC778 \uD6C4 \uB300\uC2DC\uBCF4\uB4DC\uB85C \uC774\uB3D9|\uC624\uB298 \uD654\uBA74\uC73C\uB85C \uC774\uB3D9|Proceed to Dashboard|Go to Today/i;

describe('E2E Ritual Smoke Test', () => {
  beforeEach(() => {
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

    await waitFor(() => {
      expect(screen.getByText(startCheckPattern)).toBeDefined();
    }, { timeout: 5000 });

    fireEvent.click(screen.getByText(startCheckPattern));

    const clickChoiceInQuestion = async (question: RegExp, choice: RegExp) => {
      const heading = await screen.findByRole('heading', { name: question });
      const section = heading.closest('section');
      expect(section).not.toBeNull();
      const option = within(section as HTMLElement).getByRole('button', { name: choice });
      fireEvent.click(option);
    };

    const numericQuestions = [
      /수면 후 몸이 얼마나 회복된 느낌인가요|How recovered/i,
      /지금 피로감은 어느 정도인가요|How fatigued/i,
      /지금 긴장 상태는 어느 정도인가요|mental/i,
      /지금 에너지 상태는 어떤가요|energy/i,
    ];

    for (let step = 0; step < numericQuestions.length; step++) {
      await clickChoiceInQuestion(numericQuestions[step], /3\s*보통|3\s*Average/i);
      await waitFor(() => {
        expect(screen.getByText(`${step + 2}/6`)).toBeInTheDocument();
      });
    }

    const areaHeading = await screen.findByRole('heading', { name: /오늘 부담이 느껴지는 부위가 있나요|specific area/i });
    const areaSection = areaHeading.closest('section');
    expect(areaSection).not.toBeNull();
    const customAreaInput = within(areaSection as HTMLElement).getByRole('textbox');
    fireEvent.change(customAreaInput, { target: { value: 'Left ankle' } });
    fireEvent.keyDown(customAreaInput, { key: 'Enter', code: 'Enter' });
    await waitFor(() => {
      expect(screen.getByText('6/6')).toBeInTheDocument();
    });

    await clickChoiceInQuestion(/오늘 예정된 촬영 부담은 어느 정도인가요|filming load/i, /3\s*보통|3\s*Average/i);

    const submitBtn = await screen.findByRole('button', { name: /체크 완료·저장|Complete & save/i });
    fireEvent.click(submitBtn);

    const proceedBtn = await screen.findByRole('button', { name: proceedPattern });
    fireEvent.click(proceedBtn);

    await waitFor(() => {
      expect(screen.getAllByText(/오늘 제출한 직접 응답|Today's direct responses|Today/i).length).toBeGreaterThan(0);
    }, { timeout: 8000 });

    expect(screen.getAllByText('Left ankle').length).toBeGreaterThan(0);
    expect(screen.queryByText(startCheckPattern)).toBeNull();
  }, 22000);
});
