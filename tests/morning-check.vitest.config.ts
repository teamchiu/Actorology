import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { environment: 'node', globals: true,
  include: ['tests/morning-check.integration.test.ts'], testTimeout: 60000, hookTimeout: 60000 } });
