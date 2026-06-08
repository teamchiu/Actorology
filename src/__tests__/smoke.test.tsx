// @vitest-environment jsdom
import { vi, describe, it, expect, beforeEach } from 'vitest';
import '@testing-library/jest-dom/vitest';

// Phase 3 A-01: Mock Firebase Config to prevent side-effect onAuthStateChanged listeners
vi.mock('../firebase/config', () => ({
  auth: { currentUser: null },
  db: {} as any
}));

// Also mock Auth SDK functions used by other components
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn(() => () => {}),
  signInAnonymously: vi.fn(),
  getAuth: vi.fn(() => ({})),
  connectAuthEmulator: vi.fn(),
}));

import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import React from 'react';
import App from '../App';
import { useAuthStore } from '../stores/useAuthStore';

// Note: RituaFlow uses useQuery and useMutation. 
// MSW handlers in src/mocks/handlers.ts provide the responses.

describe('E2E Ritual Smoke Test', () => {
  beforeEach(() => {
    // Phase 3 A-01: Bypass real auth for regression smoke test
    // We provide a dummy user and profile to satisfy App routing/guards
    useAuthStore.setState({ 
      user: { uid: 'smoke_actor', getIdToken: async () => 'smoke_token' } as any,
      profile: {
        role: 'actor',
        status: 'approved',
        activeProductionId: 'DEFAULT_PROD',
        productionIds: ['DEFAULT_PROD']
      },
      isLocked: false,
      loading: false
    });
  });

  it('should complete the daily ritual: Entry -> Checkin -> Today Dashboard', async () => {
    console.log('Smoke Test: Rendering App...');
    const { container } = render(<App />);

    console.log('Smoke Test: Waiting for START CALLTIME CHECK...');
    // 1. Initial Load: Should show the EmptyState with START CALLTIME CHECK
    await waitFor(() => {
      expect(screen.getByText(/START CALLTIME CHECK/i)).toBeDefined();
    }, { timeout: 5000 });

    console.log('Smoke Test: Found START CALLTIME CHECK. Clicking...');
    // 2. Transition to Check-in page
    const startBtn = screen.getByText(/START CALLTIME CHECK/i);
    fireEvent.click(startBtn);

    console.log('Smoke Test: Starting step loop...');
    // 3. Robust step machine to complete all checkin questions
    for (let step = 0; step < 15; step++) {
      console.log(`Smoke Test: Loop step ${step}`);
      // Wait a bit for transitions to render (AnimatePresence duration is 350ms)
      await new Promise(resolve => setTimeout(resolve, 400));

      const questionText = screen.queryByRole('heading', { level: 2 });
      console.log(`Smoke Test: Current Question: "${questionText ? questionText.textContent : 'none'}"`);

      // If we see the syncing state or dashboard, break loop
      if (screen.queryByText(/SYNCING_BIOMETRICS/i) || screen.queryByText(/CALLTIME READINESS REPORT/i)) {
        console.log('Smoke Test: Transition back detected. Breaking loop.');
        break;
      }

      // 3.1. Try clicking option '3' (mid intensity) by targeting CSS selector
      const options = container.querySelectorAll('.checkin-option');
      if (options.length > 0) {
        console.log(`Smoke Test: Found ${options.length} options. Clicking option index 2 (score 3)...`);
        fireEvent.click(options[2] || options[0]);
        continue;
      }

      // 3.2. Try clicking body map next button if active
      const bodyNextBtn = screen.queryByText(/선택 완료 및 다음 단계로/i);
      if (bodyNextBtn) {
        console.log('Smoke Test: Found body map next button. Clicking...');
        fireEvent.click(bodyNextBtn);
        continue;
      }

      // 3.3. Try clicking skip on scene input if active
      const sceneSkipBtn = screen.queryByText(/없음 \/ 건너뛰기/i);
      if (sceneSkipBtn) {
        console.log('Smoke Test: Found scene skip button. Clicking...');
        fireEvent.click(sceneSkipBtn);
        continue;
      }

      // 3.4. Try clicking proceed button on completion screen if active
      const proceedBtn = screen.queryByText(/확인 및 대시보드로 이동|Proceed to Dashboard/i);
      if (proceedBtn) {
        console.log('Smoke Test: Found proceed button. Clicking...');
        fireEvent.click(proceedBtn);
        continue;
      }
      
      console.log('Smoke Test: No matching element found in this loop step.');
    }

    console.log('Smoke Test: Waiting for final health signal panel...');
    // 4. Verify we are back on TodayDashboard and report is visible
    await waitFor(() => {
      expect(screen.getByText(/\uC624\uB298\uC758 \uAC74\uAC15 \uC2E0\uD638|Today Health Signal/i)).toBeDefined();
    }, { timeout: 8000 });

    console.log('Smoke Test: Completed!');
    expect(screen.queryByText(/START CALLTIME CHECK/i)).toBeNull();
  }, 22000);
});
