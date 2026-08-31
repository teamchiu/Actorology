import { defineConfig } from '@playwright/test';
import { evaluateHostedHarnessPreconditions } from './tests/e2e/support/pilotSyntheticFixture';

const preconditions = evaluateHostedHarnessPreconditions(process.env);

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'pilot-app-check-hosted.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  reporter: [['list']],
  use: {
    baseURL: preconditions.runnable ? process.env.PILOT_BASE_URL : 'http://127.0.0.1:9',
    channel: 'msedge',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
});
