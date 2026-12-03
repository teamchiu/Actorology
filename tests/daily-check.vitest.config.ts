import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { environment: 'node', globals: true,
  include: ['tests/daily-check-identity.integration.test.ts', 'tests/daily-check-rollout.integration.test.ts', 'tests/daily-check-rolling.integration.test.ts'],
  testTimeout: 60000, hookTimeout: 60000 } });
