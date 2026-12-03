import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/e2e', testMatch: ['actor-cold-offline.spec.ts'], workers: 1, retries: 0,
  timeout: 90_000, expect: { timeout: 10_000 }, reporter: [['list'], ['json', { outputFile: 'artifacts/actor-cold-offline/browser-results.json' }]], outputDir: 'test-results/actor-cold-offline',
  use: { baseURL: 'http://127.0.0.1:5173', channel: 'msedge', locale: 'ko-KR',
    viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', trace: 'off' },
  webServer: { command: 'node scripts/actor-cold-offline-preview.mjs', url: 'http://127.0.0.1:5173',
    reuseExistingServer: false, timeout: 60_000 },
});
