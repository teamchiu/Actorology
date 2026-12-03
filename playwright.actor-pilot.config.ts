import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e', testMatch: 'actor-pilot-ux.spec.ts',
  workers: 1, retries: 0, timeout: 30_000,
  reporter: [['list']], outputDir: 'test-results/actor-pilot-ux',
  use: { baseURL: 'http://127.0.0.1:5173', channel: 'msedge', locale: 'ko-KR',
    viewport: { width: 390, height: 844 }, reducedMotion: 'reduce',
    screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: { command: 'npm.cmd run dev -- --host 127.0.0.1 --port 5173',
    url: 'http://127.0.0.1:5173', reuseExistingServer: false,
    env: { VITE_FIREBASE_PROJECT_ID: 'demo-actorology-step2f', VITE_USE_EMULATOR: 'true',
      VITE_FIREBASE_API_KEY: 'synthetic-browser-only', VITE_USE_MSW: 'false',
      VITE_API_BASE_URL: 'http://127.0.0.1:15001/demo-actorology-step2f/asia-northeast3/api',
      VITE_AUTH_EMULATOR_PORT: '19099', VITE_FIRESTORE_EMULATOR_PORT: '18080',
      VITE_FIREBASE_AUTH_DOMAIN: 'demo-actorology-step2f.firebaseapp.com',
      VITE_FIREBASE_APP_ID: '1:000000000000:web:synthetic-actor-ux',
    } },
});
