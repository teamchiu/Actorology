import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const tokenMocks = vi.hoisted(() => ({
  auth: { currentUser: null },
  getAppCheckToken: vi.fn(async () => 'synthetic-standard-token'),
  getLimitedUseAppCheckToken: vi.fn(async () => 'synthetic-limited-token'),
}));

vi.mock('../firebase/config', () => tokenMocks);

import { apiClient } from '../api/apiClient';
import { useAuthStore } from '../stores/useAuthStore';

function successfulResponse() {
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Gate C0 API client App Check regression', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', vi.fn(async () => successfulResponse()));
    useAuthStore.setState({ user: null, isLocked: false });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('C0-IMP-08 preserves normal SDK-owned X-Firebase-AppCheck header behavior', async () => {
    await apiClient('/synthetic', {
      headers: { 'X-Firebase-AppCheck': 'caller-spoofed-token' },
    });

    expect(tokenMocks.getAppCheckToken).toHaveBeenCalledTimes(1);
    expect(tokenMocks.getLimitedUseAppCheckToken).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledWith('/api/synthetic', expect.objectContaining({
      headers: expect.objectContaining({ 'X-Firebase-AppCheck': 'synthetic-standard-token' }),
    }));
  });

  it('C0-IMP-09 preserves the explicit local replay limited-use candidate path', async () => {
    vi.stubEnv('MODE', 'test');
    vi.stubEnv('VITE_USE_EMULATOR', 'true');
    vi.stubEnv('VITE_ACTOROLOGY_PILOT_REPLAY_LOCAL_TEST_ENABLED', 'true');

    await apiClient('/me/daily-check', {
      method: 'POST',
      appCheckTokenMode: 'pilot-limited-use-candidate',
    });

    expect(tokenMocks.getLimitedUseAppCheckToken).toHaveBeenCalledTimes(1);
    expect(tokenMocks.getAppCheckToken).not.toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledWith('/api/me/daily-check', expect.objectContaining({
      headers: expect.objectContaining({ 'X-Firebase-AppCheck': 'synthetic-limited-token' }),
    }));
  });
});
