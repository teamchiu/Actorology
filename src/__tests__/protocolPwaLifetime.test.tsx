import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { User } from 'firebase/auth';
import AppUpdatePrompt from '../components/ui/AppUpdatePrompt';
import { apiClient } from '../api/apiClient';
import { auth } from '../firebase/config';
import { blockActorContext, startProfileWatchAfterPaint, useAuthStore } from '../stores/useAuthStore';
import { verifyActorContext } from '../services/actorBootstrap';
import { useMorningDraftStore } from '../stores/useMorningDraftStore';
import { useOfflineQueueStore } from '../stores/useOfflineQueueStore';
import { useAppUpdateState } from '../stores/useAppUpdateState';
import { useSettingsStore } from '../stores/useSettingsStore';
import { clearActorBootstrap } from '../utils/encryptedActorBootstrap';
import { clearEncryptedActorKey } from '../utils/encryptedQueueStorage';
import { captureActorStorageEpoch, onActorStorageRetired, retireActorStorage, startActorStorageSession } from '../utils/actorStorageLifetime';
import { buildActorCheckinCacheKey } from '../utils/storage';

const mocks = vi.hoisted(() => ({
  install: vi.fn(),
  register: vi.fn(),
  watchProfile: vi.fn(),
  authChanged: (_user: User | null) => Promise.resolve(),
}));
vi.mock('firebase/firestore', async original => ({
  ...await original<typeof import('firebase/firestore')>(),
  doc: (_db: unknown, collection: string, uid: string) => ({ collection, uid }),
  onSnapshot: mocks.watchProfile,
}));
vi.unmock('../services/checkinSubmission');
vi.mock('firebase/auth', async original => ({
  ...await original<typeof import('firebase/auth')>(),
  onAuthStateChanged: (_auth: unknown, callback: typeof mocks.authChanged) => { mocks.authChanged = callback; },
  reauthenticateWithCredential: vi.fn().mockResolvedValue(undefined),
  signOut: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => {
    mocks.register();
    return { needRefresh: [true, vi.fn()], updateServiceWorker: mocks.install };
  },
}));
vi.mock('../utils/encryptedActorBootstrap', () => ({
  clearActorBootstrap: vi.fn().mockResolvedValue(undefined),
  loadActorBootstrap: vi.fn().mockResolvedValue(null),
}));
vi.mock('../utils/encryptedQueueStorage', async original => ({
  ...await original<typeof import('../utils/encryptedQueueStorage')>(),
  clearEncryptedActorKey: vi.fn().mockResolvedValue(undefined),
}));

const user = (uid: string) => ({ uid, email: 'synthetic@actorology.invalid', getIdToken: async () => 'synthetic' }) as User;
const profile = (uid: string) => ({ id: uid, role: 'actor' as const, status: 'approved' as const,
  activeProductionId: 'prod', productionIds: ['prod'], consentVersion: 'v1' });
let cleanup: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  useAppUpdateState.setState({ required: false, activating: false });
  useSettingsStore.getState().setLang('ko');
  useAuthStore.setState({ user: null, profile: null, isLocked: true, loading: true, cleanupFailed: false });
  cleanup = vi.spyOn(useOfflineQueueStore.getState(), 'clearQueueForUser').mockResolvedValue(undefined);
  vi.mocked(verifyActorContext).mockImplementation(async actor => ({
    profile: profile(actor.uid),
    context: { schemaVersion: 'ACTOR_OFFLINE_BOOTSTRAP_V1', actorUid: actor.uid, productionId: 'prod',
      membershipVerified: true, consentVersion: 'v1', lastVerifiedAt: Date.now() },
  }));
});
afterEach(async () => {
  try {
    // Leave idle mocks in place until auth has synchronously cancelled its pending handles.
    Object.assign(auth, { currentUser: null });
    const reset = mocks.authChanged(null);
    vi.useRealTimers();
    await reset;
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    cleanup.mockRestore();
  }
});
async function authenticate(uid: string) {
  const actor = user(uid);
  Object.assign(auth, { currentUser: actor });
  await mocks.authChanged(actor);
  return actor;
}

function stubWorkers({ controlled = false, registered = false } = {}) {
  const original = Object.getOwnPropertyDescriptor(navigator, 'serviceWorker');
  const workers = Object.assign(new EventTarget(), {
    controller: controlled ? {} : null,
    getRegistration: vi.fn().mockResolvedValue(registered ? {} : undefined),
  });
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: workers });
  return () => {
    if (original) Object.defineProperty(navigator, 'serviceWorker', original);
    else Reflect.deleteProperty(navigator, 'serviceWorker');
  };
}

it('waits for the first-visit input to settle before requesting idle worker registration', async () => {
  vi.stubEnv('MODE', 'production');
  vi.useFakeTimers();
  const restore = stubWorkers();
  const readyState = vi.spyOn(document, 'readyState', 'get').mockReturnValue('complete');
  const requestIdle = vi.fn((_callback: IdleRequestCallback) => 7);
  const cancelIdle = vi.fn();
  vi.stubGlobal('requestIdleCallback', requestIdle);
  vi.stubGlobal('cancelIdleCallback', cancelIdle);
  const view = render(<MemoryRouter><AppUpdatePrompt /></MemoryRouter>);
  try {
    await act(() => vi.advanceTimersByTimeAsync(2400));
    window.dispatchEvent(new MouseEvent('pointerdown'));
    await act(() => vi.advanceTimersByTimeAsync(649));
    expect(requestIdle).not.toHaveBeenCalled();
    expect(mocks.register).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(requestIdle).toHaveBeenCalledWith(expect.any(Function), { timeout: 250 });
    expect(mocks.register).not.toHaveBeenCalled();

    const callback = requestIdle.mock.calls[0][0];
    act(() => callback({ didTimeout: false, timeRemaining: () => 10 }));
    expect(mocks.register).toHaveBeenCalledOnce();
  } finally {
    view.unmount();
    readyState.mockRestore();
    restore();
  }
});

it.each(['controlled', 'registered', 'required'] as const)('registers immediately when %s', async reason => {
  vi.stubEnv('MODE', 'production');
  vi.useFakeTimers();
  const restore = stubWorkers({ controlled: reason === 'controlled', registered: reason === 'registered' });
  useAppUpdateState.setState({ required: reason === 'required' });
  const requestIdle = vi.fn();
  vi.stubGlobal('requestIdleCallback', requestIdle);
  const view = render(<MemoryRouter><AppUpdatePrompt /></MemoryRouter>);
  try {
    await act(async () => {});
    expect(mocks.register).toHaveBeenCalledOnce();
    expect(requestIdle).not.toHaveBeenCalled();
  } finally {
    view.unmount();
    restore();
  }
});

it('bounds repeated input deferral and starts a required update without waiting for idle', async () => {
  vi.stubEnv('MODE', 'production');
  vi.useFakeTimers();
  const restore = stubWorkers();
  const readyState = vi.spyOn(document, 'readyState', 'get').mockReturnValue('complete');
  const requestIdle = vi.fn((_callback: IdleRequestCallback) => 7);
  const cancelIdle = vi.fn();
  vi.stubGlobal('requestIdleCallback', requestIdle);
  vi.stubGlobal('cancelIdleCallback', cancelIdle);
  const view = render(<MemoryRouter><AppUpdatePrompt /></MemoryRouter>);
  try {
    for (let i = 0; i < 6; i++) {
      await act(() => vi.advanceTimersByTimeAsync(500));
      window.dispatchEvent(new MouseEvent('pointerdown'));
    }
    await act(() => vi.advanceTimersByTimeAsync(499));
    expect(requestIdle).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(requestIdle).toHaveBeenCalledOnce();

    act(() => useAppUpdateState.setState({ required: true }));
    expect(cancelIdle).toHaveBeenCalledWith(7);
    expect(mocks.register).toHaveBeenCalledOnce();
  } finally {
    view.unmount();
    readyState.mockRestore();
    restore();
  }
});

it.each([['home', false, 350], ['check-in', true, 1200]] as const)(
  'cancels the %s owner listener immediately on logout, before storage cleanup finishes', async (_path, checkin, quietMs) => {
    vi.stubEnv('PROD', true);
    vi.useFakeTimers();
    let idleCallback!: IdleRequestCallback;
    const requestIdle = vi.fn((callback: IdleRequestCallback) => { idleCallback = callback; return 7; });
    const cancelIdle = vi.fn();
    vi.stubGlobal('requestIdleCallback', requestIdle);
    vi.stubGlobal('cancelIdleCallback', cancelIdle);
    await authenticate('idle-logout-actor');
    startProfileWatchAfterPaint(true, checkin);
    await vi.advanceTimersByTimeAsync(100);
    window.dispatchEvent(new MouseEvent('pointerdown'));
    await vi.advanceTimersByTimeAsync(200);
    window.dispatchEvent(new MouseEvent('click'));
    await vi.advanceTimersByTimeAsync(quietMs - 1);
    expect(requestIdle).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(requestIdle).toHaveBeenCalledOnce();

    let finishCleanup!: () => void;
    cleanup.mockImplementationOnce(() => new Promise<void>(resolve => { finishCleanup = resolve; }));
    const logout = useAuthStore.getState().logout();
    try {
      expect(cancelIdle).toHaveBeenCalledWith(7);
      idleCallback({ didTimeout: true, timeRemaining: () => 0 });
      window.dispatchEvent(new MouseEvent('click'));
      await vi.advanceTimersByTimeAsync(3000);
      expect(requestIdle).toHaveBeenCalledOnce();
      expect(mocks.watchProfile).not.toHaveBeenCalled();
    } finally {
      finishCleanup();
      await logout;
    }
  },
);

it.each([['home', false, 2500], ['check-in', true, 4500]] as const)(
  'starts the %s owner listener during idle without input and unsubscribes on logout', async (_path, checkin, idleMs) => {
    vi.stubEnv('PROD', true);
    vi.useFakeTimers();
    const requestIdle = vi.fn((_callback: IdleRequestCallback) => 7);
    const stop = vi.fn();
    mocks.watchProfile.mockReturnValueOnce(stop);
    vi.stubGlobal('requestIdleCallback', requestIdle);
    vi.stubGlobal('cancelIdleCallback', vi.fn());
    const actor = await authenticate('idle-owner-actor');
    startProfileWatchAfterPaint(true, checkin);
    vi.advanceTimersByTime(idleMs - 1);
    expect(requestIdle).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(requestIdle).toHaveBeenCalledOnce();
    expect(mocks.watchProfile).not.toHaveBeenCalled();

    vi.useRealTimers();
    requestIdle.mock.calls[0][0]({ didTimeout: false, timeRemaining: () => 10 });
    await waitFor(() => expect(mocks.watchProfile).toHaveBeenCalledExactlyOnceWith(
      { collection: 'users', uid: actor.uid }, expect.any(Function), expect.any(Function),
    ));
    await useAuthStore.getState().logout();
    expect(stop).toHaveBeenCalledOnce();
  },
);

it('waits for the active draft flush before activating the waiting worker', async () => {
  let finish!: () => void;
  const flush = vi.fn(() => new Promise<void>(resolve => { finish = resolve; }));
  const unbind = useMorningDraftStore.getState().bindFlush(flush);
  try {
    render(<MemoryRouter initialEntries={['/me/checkin']}><AppUpdatePrompt /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: '지금 업데이트' }));
    expect(flush).toHaveBeenCalledOnce();
    expect(mocks.install).not.toHaveBeenCalled();
    await act(async () => { finish(); });
    expect(mocks.install).toHaveBeenCalledWith(true);
  } finally { unbind(); }
});

it('keeps the waiting worker paused when the draft cannot be flushed', async () => {
  const unbind = useMorningDraftStore.getState().bindFlush(async () => { throw new Error('synthetic device error'); });
  try {
    render(<MemoryRouter initialEntries={['/me/checkin']}><AppUpdatePrompt /></MemoryRouter>);
    fireEvent.click(screen.getByRole('button', { name: '지금 업데이트' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('초안 저장');
    expect(mocks.install).not.toHaveBeenCalled();
  } finally { unbind(); }
});

it('pauses queue replay after CLIENT_UPGRADE_REQUIRED without removing the queued answer', async () => {
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  const actor = await authenticate('upgrade-actor');
  expect(useAuthStore.getState()).toMatchObject({ profile: { role: 'actor' }, isLocked: false });
  await useOfflineQueueStore.getState().enqueue({ userId: actor.uid, productionId: 'prod', date: '2026-12-05', answers: {} });
  const fetch = vi.fn().mockResolvedValue({ ok: false, status: 426, json: async () => ({ error_code: 'CLIENT_UPGRADE_REQUIRED' }) });
  vi.stubGlobal('fetch', fetch);
  await useOfflineQueueStore.getState().flushQueue();
  await useOfflineQueueStore.getState().flushQueue();
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(useAppUpdateState.getState().required).toBe(true);
  expect(await useOfflineQueueStore.getState().hasPendingCheckin(actor.uid, 'prod', '2026-12-05')).toBe(true);
  online.mockRestore();
});

it('aborts actor reads, retires the UID and deletes its key after record cleanup on account switch', async () => {
  const actor = await authenticate('switch-away');
  useSettingsStore.getState().setActiveProductionId('prod');
  const old = captureActorStorageEpoch(actor.uid);
  const otherCache = buildActorCheckinCacheKey({ uid: 'other-user', productionId: actor.uid, dateKey: '2026-12-05' }, 'metrics');
  const ownCache = buildActorCheckinCacheKey({ uid: actor.uid, productionId: 'prod', dateKey: '2026-12-05' }, 'metrics');
  sessionStorage.setItem(ownCache, 'synthetic-own');
  sessionStorage.setItem(otherCache, 'synthetic-other');
  let signal!: AbortSignal;
  vi.stubGlobal('fetch', vi.fn((_url, options: RequestInit) => new Promise((_resolve, reject) => {
    signal = options.signal!;
    signal.addEventListener('abort', () => reject(signal.reason), { once: true });
  })));
  const read = apiClient('/me/protocol/today').catch(error => error);
  await waitFor(() => expect(signal).toBeDefined());
  let finish!: () => void;
  cleanup.mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
  const switchAccount = authenticate('switch-to');
  await waitFor(() => expect(finish).toBeDefined());
  expect(signal.aborted).toBe(true);
  expect((await read).name).toBe('AbortError');
  expect(() => old()).toThrow('ACTOR_STORAGE_SCOPE_CHANGED');
  expect(useSettingsStore.getState().activeProductionId).toBe('');
  expect(clearEncryptedActorKey).not.toHaveBeenCalled();
  finish();
  await switchAccount;
  expect(sessionStorage.getItem(ownCache)).toBeNull();
  expect(sessionStorage.getItem(otherCache)).toBe('synthetic-other');
  expect(clearActorBootstrap).toHaveBeenCalledWith(actor.uid);
  expect(clearEncryptedActorKey).toHaveBeenCalledExactlyOnceWith(actor.uid);
  expect(useAuthStore.getState().user?.uid).toBe('switch-to');
});

it('reports logout cleanup failure and rejects subsequent commits for the retired UID', async () => {
  const actor = await authenticate('failed-cleanup');
  cleanup.mockRejectedValueOnce(new Error('synthetic storage failure'));
  await useAuthStore.getState().logout();
  expect(useAuthStore.getState().cleanupFailed).toBe(true);
  expect(useAuthStore.getState().user).toBeNull();
  expect(clearEncryptedActorKey).not.toHaveBeenCalled();
  expect(() => captureActorStorageEpoch(actor.uid)).toThrow('ACTOR_STORAGE_SCOPE_CHANGED');
});

it('keeps encrypted drafts and queue on lock, offline transition and consent revocation', async () => {
  const actor = await authenticate('revocable-actor');
  const epoch = captureActorStorageEpoch(actor.uid);
  useAuthStore.getState().lock();
  window.dispatchEvent(new Event('offline'));
  expect(epoch).not.toThrow();
  expect(clearActorBootstrap).not.toHaveBeenCalled();
  await useAuthStore.getState().reauthenticate('synthetic-password');
  expect(useAuthStore.getState()).toMatchObject({ user: actor, isLocked: false });
  blockActorContext(actor.uid);
  expect(useAuthStore.getState()).toMatchObject({ contextSource: 'BLOCKED', offlineContext: null });
  expect(clearActorBootstrap).toHaveBeenCalledExactlyOnceWith(actor.uid);
  expect(cleanup).not.toHaveBeenCalled();
  expect(clearEncryptedActorKey).not.toHaveBeenCalled();
  expect(epoch).not.toThrow();
});

it('propagates a retirement event and rejects a late commit from the previous epoch', () => {
  startActorStorageSession('retired-tab');
  const stale = captureActorStorageEpoch('retired-tab');
  const finish = retireActorStorage('retired-tab');
  const key = 'actorology:storage-epoch:retired-tab';
  const observe = vi.fn();
  const stop = onActorStorageRetired(observe);
  try {
    window.dispatchEvent(new StorageEvent('storage', { key, newValue: localStorage.getItem(key) }));
    expect(observe).toHaveBeenCalledExactlyOnceWith('retired-tab');
    finish();
    expect(() => stale()).toThrow('ACTOR_STORAGE_SCOPE_CHANGED');
  } finally { stop(); }
});
