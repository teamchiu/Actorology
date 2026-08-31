import { expect, test } from '@playwright/test';
import {
  HOSTED_APP_CHECK_CASES,
  HOSTED_APP_CHECK_RESULT,
  evaluateHostedHarnessPreconditions,
} from './support/pilotSyntheticFixture';

if (process.env.VITEST) {
  const vitestTest = (globalThis as unknown as { test: (name: string, run: () => void) => void }).test;
  vitestTest('declares the six hosted cases without external execution', () => {
    expect(HOSTED_APP_CHECK_CASES).toHaveLength(6);
    expect(HOSTED_APP_CHECK_RESULT).toBe('NOT_RUN_EXTERNAL_AUTHORIZATION_REQUIRED');
  });
}

if (!process.env.VITEST) {
  const preconditions = evaluateHostedHarnessPreconditions(process.env);
  test.describe('Step 2L hosted App Check future harness', () => {
    for (const scenario of HOSTED_APP_CHECK_CASES) {
      test(`${scenario.id} ${scenario.name}`, async ({ request }) => {
        test.skip(!preconditions.runnable, HOSTED_APP_CHECK_RESULT);
        expect(request).toBeTruthy();
        throw new Error('HOSTED_CASE_IMPLEMENTATION_REQUIRES_SEPARATE_EXTERNAL_AUTHORIZATION');
      });
    }
  });
}
