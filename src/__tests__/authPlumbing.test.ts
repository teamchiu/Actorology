import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient } from '../api/apiClient';
import { useAuthStore } from '../stores/useAuthStore';

// 1. Mock Global fetch
const mockFetch = vi.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ success: true }),
  })
) as unknown;
globalThis.fetch = mockFetch;

describe('A-01 Auth Plumbing: apiClient headers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({ isLocked: false, user: null });
  });

  it('attaches Authorization without leaking legacy x-demo-uid when user is authenticated', async () => {
    // 2. Mock Firebase User
    const mockUser = {
      uid: 'actor_123',
      getIdToken: vi.fn().mockResolvedValue('fake_token_abc_123'),
    };

    useAuthStore.setState({ user: mockUser as unknown });

    await apiClient('/api/test');

    // 3. Verify Headers
    const lastCall = mockFetch.mock.calls[0];
    const headers = lastCall[1].headers;

    expect(headers['Authorization']).toBe('Bearer fake_token_abc_123');
    expect(headers['x-demo-uid']).toBeUndefined();
  });

  it('sends no auth headers when user is null', async () => {
    useAuthStore.setState({ user: null });

    await apiClient('/api/test');

    const lastCall = mockFetch.mock.calls[0];
    const headers = lastCall[1].headers;

    expect(headers['Authorization']).toBeUndefined();
    expect(headers['x-demo-uid']).toBeUndefined();
  });

  it('throws error when app is locked', async () => {
    useAuthStore.setState({ isLocked: true });

    await expect(apiClient('/api/test')).rejects.toThrow('NETWORK_SHUTDOWN_LOCKED');
  });

  describe('enumeration-safe sign in', () => {
    it('uses Firebase directly without probing whether the email exists', async () => {
      const { signInWithEmailAndPassword: mockFirebaseSignIn } = await import('firebase/auth');
      vi.mocked(mockFirebaseSignIn).mockResolvedValueOnce({} as unknown);

      await useAuthStore.getState().signIn('existing@example.com', 'password123');

      expect(mockFirebaseSignIn).toHaveBeenCalledWith(expect.any(Object), 'existing@example.com', 'password123');
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it.each(['auth/invalid-credential', 'auth/user-not-found'])('maps %s to the same generic login error', async (code) => {
      const { signInWithEmailAndPassword: mockFirebaseSignIn } = await import('firebase/auth');
      vi.mocked(mockFirebaseSignIn).mockRejectedValueOnce({ code });

      await expect(useAuthStore.getState().signIn('existing@example.com', 'bad-password'))
        .rejects
        .toMatchObject({ code: 'auth/invalid-login' });
    });
  });
});
