import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiClient } from '../api/apiClient';
import { useAuthStore } from '../stores/useAuthStore';

// 1. Mock Global fetch
const mockFetch = vi.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({ success: true }),
  })
) as any;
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

    useAuthStore.setState({ user: mockUser as any });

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

  describe('signIn pre-flight email check', () => {
    it('throws auth/user-not-found error if check-email returns exists: false', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ exists: false }),
      });

      try {
        await useAuthStore.getState().signIn('nonexistent@example.com', 'password123');
        expect.fail('Should have thrown user-not-found error');
      } catch (err: any) {
        expect(err.message).toBe('User not found');
        expect(err.code).toBe('auth/user-not-found');
      }

      // Verify fetch was called with correct parameters
      const checkEmailCall = mockFetch.mock.calls.find(c => c[0].includes('/auth/check-email'));
      expect(checkEmailCall).toBeDefined();
      expect(JSON.parse(checkEmailCall[1].body)).toEqual({ email: 'nonexistent@example.com' });
    });

    it('proceeds to firebase signInWithEmailAndPassword if check-email returns exists: true', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ exists: true }),
      });

      const { signInWithEmailAndPassword: mockFirebaseSignIn } = await import('firebase/auth');
      vi.mocked(mockFirebaseSignIn).mockResolvedValueOnce({} as any);

      await useAuthStore.getState().signIn('existing@example.com', 'password123');

      // Verify firebase sign in was called
      expect(mockFirebaseSignIn).toHaveBeenCalledWith(expect.any(Object), 'existing@example.com', 'password123');
    });

    it('continues with Firebase sign-in if check-email is unavailable', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: () => Promise.resolve({ error: 'functions unavailable' }),
      });

      const { signInWithEmailAndPassword: mockFirebaseSignIn } = await import('firebase/auth');
      vi.mocked(mockFirebaseSignIn).mockResolvedValueOnce({} as any);

      await useAuthStore.getState().signIn('existing@example.com', 'password123');

      expect(mockFirebaseSignIn).toHaveBeenCalledWith(expect.any(Object), 'existing@example.com', 'password123');
    });

    it('maps Firebase invalid credentials to a combined login error when check-email is unavailable', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        json: () => Promise.resolve({ error: 'functions unavailable' }),
      });

      const { signInWithEmailAndPassword: mockFirebaseSignIn } = await import('firebase/auth');
      vi.mocked(mockFirebaseSignIn).mockRejectedValueOnce({ code: 'auth/invalid-credential' });

      await expect(useAuthStore.getState().signIn('existing@example.com', 'bad-password'))
        .rejects
        .toMatchObject({ code: 'auth/invalid-login' });
    });
  });
});
