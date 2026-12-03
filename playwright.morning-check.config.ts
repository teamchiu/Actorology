import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e', testMatch: ['morning-check.spec.ts', 'morning-check-isolated.spec.ts'], workers: 1, retries: 0,
  timeout: 90_000, expect: { timeout: 10_000 }, reporter: [['list']],
  outputDir: 'test-results/morning-check',
  use: { baseURL: 'http://127.0.0.1:5173', channel: 'msedge', locale: 'ko-KR',
    viewport: { width: 390, height: 844 }, reducedMotion: 'reduce',
    trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: { command: 'npm.cmd run dev -- --host 127.0.0.1 --port 5173',
    url: 'http://127.0.0.1:5173', reuseExistingServer: false, timeout: 60_000,
    env: { VITE_FIREBASE_PROJECT_ID: 'demo-actorology-step2f', VITE_USE_EMULATOR: 'true',
      VITE_USE_MSW: 'false', VITE_FIREBASE_API_KEY: 'synthetic-emulator-only',
      VITE_FIREBASE_AUTH_DOMAIN: 'demo-actorology-step2f.firebaseapp.com',
      VITE_FIREBASE_APP_ID: '1:000000000000:web:synthetic-morning',
      VITE_AUTH_EMULATOR_PORT: '19099', VITE_FIRESTORE_EMULATOR_PORT: '18080',
      VITE_API_BASE_URL: 'http://127.0.0.1:15001/demo-actorology-step2f/asia-northeast3/api' } },
});
