import { create } from 'zustand';
import {
  type User,
  browserLocalPersistence,
  onAuthStateChanged,
  signOut,
  setPersistence,
  updateProfile,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from 'firebase/auth';
import { auth } from '../firebase/config';
import type { UserProfileSummary } from '../types';
import { useHealthDraftStore } from './useHealthDraftStore';
import { useCheckinDraftStore } from './useCheckinDraftStore';
import { useOfflineQueueStore } from './useOfflineQueueStore';
import { resetMorningDraftSession } from './morningDraftSession';
import { clearActorSessionCaches } from '../utils/storage';
import { onActorStorageRetired, retireActorStorage, startActorStorageSession } from '../utils/actorStorageLifetime';
import { clearEncryptedActorKey } from '../utils/encryptedQueueStorage';
import { useSettingsStore } from './useSettingsStore';
import { clearActorBootstrap, loadActorBootstrap, type ActorBootstrap } from '../utils/encryptedActorBootstrap';
import { bootstrapProfile, verifyActorContext } from '../services/actorBootstrap';

interface AuthStore {
  user: User | null;
  profile: UserProfileSummary | null;
  isLocked: boolean;
  loading: boolean;
  contextSource: 'UNKNOWN' | 'OFFLINE_VERIFIED_CONTEXT' | 'ONLINE_SERVER_VERIFIED_NOW' | 'BLOCKED';
  offlineContext: ActorBootstrap | null;
  lock: () => void;
  signIn: (email: string, pass: string) => Promise<void>;
  signUp: (email: string, pass: string, name: string, productionName: string, requestedRole: 'actor' | 'staff') => Promise<void>;
  updateName: (name: string) => Promise<void>;
  logout: () => Promise<void>;
  reauthenticate: (password: string) => Promise<void>;
  cleanupFailed: boolean;
  _unlock: () => void;
  _forceUnlock: () => void;
}

async function resolveUserProfile(user: User, isCurrent: () => boolean): Promise<UserProfileSummary> {
  try {
    const { firebaseService } = await import('../services/firebaseService');
    if (!isCurrent()) throw new Error('PROFILE_SCOPE_CHANGED');
    const profile = await firebaseService.getUserProfile(user.uid);
    if (!isCurrent()) throw new Error('PROFILE_SCOPE_CHANGED');

    // Auto-promote target email to admin
    if (profile?.role === 'admin' && profile.status === 'approved') {
      const adminProfile: UserProfileSummary = {
        id: user.uid,
        displayName: profile?.displayName || user.displayName || '대표 관리자',
        email: user.email || undefined,
        role: 'admin',
        status: 'approved',
        activeProductionId: profile?.activeProductionId || 'DEFAULT_PROD',
        productionIds: profile?.productionIds || ['DEFAULT_PROD'],
        privacySettings: profile?.privacySettings || {
          shareDetailedPain: false,
          shareCoachingMessage: false,
        },
      };

      if (profile?.role !== 'admin' || profile?.status !== 'approved') {
        firebaseService.syncUserProfile(user.uid, adminProfile)
          .catch(() => console.warn('[Auth] Admin profile sync skipped.'));
      }
      return adminProfile;
    }

    if (profile) {
      const p = profile as UserProfileSummary;
      if (!p.privacySettings) {
        return {
          ...p,
          privacySettings: {
            shareDetailedPain: false,
            shareCoachingMessage: false,
          },
        };
      }
      return p;
    }

    const fallbackProfile: UserProfileSummary = {
      id: user.uid,
      displayName: user.displayName || user.email || '사용자',
      email: user.email || undefined,
      role: 'actor',
      status: 'pending',
      activeProductionId: '',
      productionIds: [],
      privacySettings: {
        shareDetailedPain: false,
        shareCoachingMessage: false,
      },
    };

    firebaseService.syncUserProfile(user.uid, fallbackProfile)
      .catch(() => console.warn('[Auth] Initial profile sync skipped.'));
    return fallbackProfile;
  } catch {
    console.error('[Auth] Failed to resolve user profile.');
    return {
      id: user.uid,
      displayName: user.displayName || user.email || '사용자',
      email: user.email || undefined,
      role: 'actor',
      status: 'pending',
      activeProductionId: '',
      productionIds: [],
      privacySettings: {
        shareDetailedPain: false,
        shareCoachingMessage: false,
      },
    };
  }
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: null,
  profile: null,
  isLocked: true,
  loading: true,
  contextSource: 'UNKNOWN',
  offlineContext: null,
  cleanupFailed: false,
  lock: () => set({ isLocked: true }),
  _unlock: () => set({ isLocked: false }),
  _forceUnlock: () => set({ isLocked: false }),
  reauthenticate: async (password) => {
    const user = get().user;
    if (!user?.email || auth.currentUser?.uid !== user.uid) throw new Error('SESSION_REAUTH_REQUIRED');
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
    if (get().user !== user || auth.currentUser?.uid !== user.uid) throw new Error('SESSION_CHANGED');
    set({ isLocked: false });
  },

  signIn: async (email, pass) => {
    await setPersistence(auth, browserLocalPersistence);
    try {
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (err: unknown) {
      const e = err as Error & { code?: string; message?: string };
      const code = e?.code || e?.message || '';
      if (code.includes('auth/invalid-credential') || code.includes('auth/wrong-password') || code.includes('auth/user-not-found')) {
        const wrapped = new Error('Invalid email or password') as Error & { code?: string };
        wrapped.code = 'auth/invalid-login';
        throw wrapped;
      }
      throw err;
    }
  },

  signUp: async (email, pass, name, productionName, requestedRole) => {
    const { firebaseService, normalizeProductionName } = await import('../services/firebaseService');
    await setPersistence(auth, browserLocalPersistence);
    const result = await createUserWithEmailAndPassword(auth, email, pass);
    await updateProfile(result.user, { displayName: name });
    const normalizedProductionName = normalizeProductionName(productionName);

    const newProfile: UserProfileSummary = {
      id: result.user.uid,
      displayName: name,
      role: 'actor',
      requestedRole,
      status: 'pending',
      email,
      activeProductionId: normalizedProductionName,
      productionIds: [normalizedProductionName],
      privacySettings: {
        shareDetailedPain: false,
        shareCoachingMessage: false,
      }
    };

    await firebaseService.syncUserProfile(result.user.uid, newProfile);
    // onAuthStateChanged가 user/profile/loading을 처리함
  },

  updateName: async (name: string) => {
    const { user } = get();
    if (!user) return;
    try {
      const { firebaseService } = await import('../services/firebaseService');
      await updateProfile(user, { displayName: name });
      await firebaseService.syncUserProfile(user.uid, { displayName: name, role: 'actor' });
      const updatedProfile = await firebaseService.getUserProfile(user.uid);
      set({ profile: updatedProfile as UserProfileSummary | null });
    } catch {
      console.error('[Auth] Name update failed.');
    }
  },

  logout: async () => {
    const currentUid = get().user?.uid ?? auth.currentUser?.uid;
    if (currentUid) await discardActorSession(currentUid);
    try {
      if (auth.currentUser?.uid === currentUid || !auth.currentUser) await signOut(auth);
    }
    catch { set({ cleanupFailed: true, loading: false }); }
    // onAuthStateChanged가 user: null 상태를 처리함
  }
}));

let unsubscribeProfile: (() => void) | null = null;
let pendingProfileWatch: (() => void) | undefined;
let cancelProfileWatchStart: (() => void) | undefined;
let previousAuthUid: string | null = null;
let authReads: AbortController | undefined;
let authEvent = 0;
const cleanups = new Map<string, Promise<void>>();

export function startProfileWatchAfterPaint(deferForInput: boolean, checkin = false) {
  const watch = pendingProfileWatch;
  if (!watch) return;
  pendingProfileWatch = undefined;
  if (!deferForInput) {
    watch();
    return;
  }

  // Verified actors already have a server-checked scope. Give the first input burst
  // room to finish before loading Firestore, even when the page is already idle.
  const idleWithoutInput = checkin ? 4500 : 2500;
  const inputQuietPeriod = checkin ? 1200 : 350;
  const latestStart = performance.now() + idleWithoutInput;
  let timer: ReturnType<typeof setTimeout>;
  let idle: number | undefined;
  let lastPointerInput = -Infinity;
  const cancel = () => {
    clearTimeout(timer);
    if (idle !== undefined) window.cancelIdleCallback(idle);
    window.removeEventListener('pointerdown', onPointerDown, true);
    window.removeEventListener('click', onInteraction, true);
    window.removeEventListener('keydown', onInteraction, true);
    cancelProfileWatchStart = undefined;
  };
  const start = () => {
    if (cancelProfileWatchStart !== cancel) return;
    if (checkin && remainingPointerQuiet() > 0) {
      idle = undefined;
      waitForIdle();
      return;
    }
    cancel();
    watch();
  };
  const remainingPointerQuiet = () => Math.min(latestStart, lastPointerInput + inputQuietPeriod) - performance.now();
  const waitForIdle = () => {
    const delay = checkin ? remainingPointerQuiet() : 0;
    if (delay > 0) {
      timer = setTimeout(waitForIdle, delay);
    } else if (typeof window.requestIdleCallback === 'function') {
      idle = window.requestIdleCallback(start, { timeout: 250 });
    } else start();
  };
  const onInteraction = () => {
    const untilDeadline = latestStart - performance.now();
    if (untilDeadline <= 0) return;
    clearTimeout(timer);
    if (idle !== undefined) window.cancelIdleCallback(idle);
    idle = undefined;
    timer = setTimeout(waitForIdle, Math.min(inputQuietPeriod, untilDeadline));
  };
  const onPointerDown = () => {
    if (checkin) lastPointerInput = performance.now();
    else onInteraction();
  };
  cancelProfileWatchStart = cancel;
  window.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
  window.addEventListener('click', onInteraction, true);
  window.addEventListener('keydown', onInteraction, true);
  timer = setTimeout(waitForIdle, idleWithoutInput);
}

function stopProfileWatch() {
  pendingProfileWatch = undefined;
  cancelProfileWatchStart?.();
  unsubscribeProfile?.();
  unsubscribeProfile = null;
}
const revocations = typeof window !== 'undefined' && typeof window.BroadcastChannel === 'function'
  ? new window.BroadcastChannel('actorology-actor-access') : null;

export function blockActorContext(uid: string, notifyTabs = true) {
  const state = useAuthStore.getState();
  if (state.user?.uid !== uid || state.contextSource === 'BLOCKED' || (state.profile && state.profile.role !== 'actor')) return;
  useAuthStore.setState({ contextSource: 'BLOCKED', offlineContext: null });
  stopProfileWatch();
  resetProductionSelection();
  resetMorningDraftSession();
  void clearActorBootstrap(uid).catch(() => undefined);
  if (notifyTabs) revocations?.postMessage(uid);
}

revocations?.addEventListener('message', event => {
  if (typeof event.data === 'string') blockActorContext(event.data, false);
});

function resetProductionSelection() {
  try {
    useSettingsStore.getState().setActiveProductionId('');
    return true;
  } catch {
    return false;
  }
}

function invalidateLocalActor() {
  useAuthStore.setState({ user: null, profile: null, isLocked: true, offlineContext: null, contextSource: 'UNKNOWN', loading: true });
  authReads?.abort();
  stopProfileWatch();
  const selectionCleared = resetProductionSelection();
  useOfflineQueueStore.setState({ pendingCount: 0, hydratedUserId: null, syncingScope: null, retryScope: null, dateReviewScope: null });
  resetMorningDraftSession();
  useHealthDraftStore.getState().clearDraft();
  useCheckinDraftStore.getState().clearDraft();
  return selectionCleared;
}

function discardActorSession(uid: string) {
  const pending = cleanups.get(uid);
  if (pending) return pending;
  previousAuthUid = null;
  const selectionCleared = invalidateLocalActor();
  const cleanup = removeActorData(uid, selectionCleared).finally(() => cleanups.delete(uid));
  cleanups.set(uid, cleanup);
  return cleanup;
}

async function removeActorData(uid: string, selectionCleared: boolean) {
  try {
    const finish = retireActorStorage(uid);
    const removals = await Promise.allSettled([
      clearActorBootstrap(uid),
      useOfflineQueueStore.getState().clearQueueForUser(uid),
      Promise.resolve().then(() => clearActorSessionCaches(uid)),
    ]);
    const failure = removals.find(result => result.status === 'rejected');
    if (failure) throw failure.reason;
    await clearEncryptedActorKey(uid);
    finish();
    useAuthStore.setState({ cleanupFailed: !selectionCleared });
  } catch {
    useAuthStore.setState({ cleanupFailed: true });
  }
}

onActorStorageRetired(uid => {
  if (useAuthStore.getState().user?.uid !== uid && auth.currentUser?.uid !== uid) return;
  previousAuthUid = null;
  if (!invalidateLocalActor()) useAuthStore.setState({ cleanupFailed: true });
  try { clearActorSessionCaches(uid); }
  catch { useAuthStore.setState({ cleanupFailed: true }); }
  if (auth.currentUser?.uid === uid) void signOut(auth).catch(() => useAuthStore.setState({ cleanupFailed: true, loading: false }));
});
async function startupRead<T>(operation: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([operation, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('BOOTSTRAP_CONNECTION_UNAVAILABLE')), 5000);
    })]);
  } finally { clearTimeout(timer); }
}

onAuthStateChanged(auth, async (user) => {
  const event = ++authEvent;
  authReads?.abort();
  stopProfileWatch();
  if (previousAuthUid && previousAuthUid !== user?.uid) await discardActorSession(previousAuthUid);
  if (cleanups.size) await Promise.all(cleanups.values());
  if (event !== authEvent || (auth.currentUser?.uid ?? null) !== (user?.uid ?? null)) return;
  const reads = new AbortController();
  authReads = reads;
  const sessionCurrent = () => !reads.signal.aborted && event === authEvent && auth.currentUser?.uid === user?.uid;
  const verify = (productionId?: string) => {
    if (!user) throw new Error('BOOTSTRAP_SESSION_CHANGED');
    return verifyActorContext(user, productionId, AbortSignal.any([reads.signal, AbortSignal.timeout(5000)]));
  };
  // 프로필 조회 중 loading: true 유지 → AppShell이 중간에 로그인 화면을 보여주는 것 방지
  useAuthStore.setState({ loading: true });
  try {
    if (user) {
      if (auth.currentUser?.uid !== user.uid) return;
      startActorStorageSession(user.uid);
      previousAuthUid = user.uid;
      // Persisted Firebase UID identifies the envelope, but is not server verification.
      if (!navigator.onLine) {
        const context = await loadActorBootstrap(user.uid);
        if (!sessionCurrent()) return;
        useAuthStore.setState({ user, profile: context ? bootstrapProfile(context) : null, isLocked: false, loading: false,
          offlineContext: context, contextSource: context ? 'OFFLINE_VERIFIED_CONTEXT' : 'BLOCKED' });
        previousAuthUid = user.uid;
        return;
      }
      const cached = await loadActorBootstrap(user.uid).catch(() => null);
      let verifiedContext: Awaited<ReturnType<typeof verifyActorContext>> | undefined;
      let bootstrapFailure: unknown;
      try { verifiedContext = await verify(cached?.productionId); }
      catch (failure) {
        if (!sessionCurrent()) return;
        bootstrapFailure = failure;
        if (cached) {
          const code = (failure as { code?: string; status?: number }).code;
          const denied = (failure as { status?: number }).status === 403 || code === 'permission-denied' ||
            code === 'auth/user-disabled' || code === 'auth/user-token-expired';
          if (denied) {
            void clearActorBootstrap(user.uid).catch(() => undefined);
            revocations?.postMessage(user.uid);
          }
          useAuthStore.setState({ user, profile: denied ? null : bootstrapProfile(cached), isLocked: false, loading: false,
            offlineContext: denied ? null : cached, contextSource: denied ? 'BLOCKED' : 'OFFLINE_VERIFIED_CONTEXT' });
          return;
        }
      }
      const profile = verifiedContext?.profile ?? await startupRead(resolveUserProfile(user, sessionCurrent));
      if (!sessionCurrent()) return;
      const needsInitialConsent = (bootstrapFailure as { code?: string } | undefined)?.code === 'CONSENT_REQUIRED' &&
        profile.consentVersion !== 'v1';
      const blocked = profile.role === 'actor' && (profile.status === 'rejected' ||
        (profile.status === 'approved' && !verifiedContext && !needsInitialConsent));
      useAuthStore.setState({ user, profile, isLocked: false, loading: false,
        contextSource: verifiedContext ? 'ONLINE_SERVER_VERIFIED_NOW' : blocked ? 'BLOCKED' : 'UNKNOWN',
        offlineContext: verifiedContext?.context ?? null });

      if (import.meta.env.PROD) {
        const canWatch = () => sessionCurrent() && useAuthStore.getState().contextSource !== 'BLOCKED';
        const watch = async () => {
          if (!canWatch()) return;
          const [{ db }, { doc, onSnapshot }] = await Promise.all([
            import('../firebase/database'), import('firebase/firestore'),
          ]);
          if (!canWatch()) return;
          unsubscribeProfile = onSnapshot(doc(db, 'users', user.uid), (snapshot) => {
            if (snapshot.metadata.fromCache || !navigator.onLine || !canWatch()) return;
            if (snapshot.exists()) {
              const updatedProfile = snapshot.data();
              const currentProfile = useAuthStore.getState().profile;
              if (currentProfile?.consentVersion !== 'v1' && updatedProfile.consentVersion === 'v1' &&
                  updatedProfile.role === 'actor' && updatedProfile.status === 'approved') {
                void verify().then(verified => {
                  if (canWatch() && !useAuthStore.getState().isLocked) {
                    useAuthStore.setState({ offlineContext: verified.context, contextSource: 'ONLINE_SERVER_VERIFIED_NOW' });
                  }
                }).catch(() => undefined);
              }
              const cachedScope = useAuthStore.getState().offlineContext?.productionId;
              if (cachedScope && (updatedProfile.role !== 'actor' || updatedProfile.status !== 'approved' ||
                  !updatedProfile.productionIds?.includes(cachedScope))) {
                blockActorContext(user.uid);
              }

              if (currentProfile?.consentVersion === 'v1' && updatedProfile.consentVersion !== 'v1') {
                blockActorContext(user.uid);
              }

              // Only update state if profile fields have changed to avoid endless renders
              if (
                !currentProfile ||
                currentProfile.status !== updatedProfile.status ||
                currentProfile.role !== updatedProfile.role ||
                currentProfile.activeProductionId !== updatedProfile.activeProductionId ||
                JSON.stringify(currentProfile.productionIds) !== JSON.stringify(updatedProfile.productionIds) ||
                currentProfile.displayName !== updatedProfile.displayName ||
                currentProfile.photoURL !== updatedProfile.photoURL ||
                currentProfile.consentVersion !== updatedProfile.consentVersion
              ) {
                console.info('[AuthStore] Profile refreshed', {
                  hasProfile: true,
                  role: updatedProfile.role,
                  status: updatedProfile.status,
                });
                useAuthStore.setState({ profile: updatedProfile as UserProfileSummary });
              }
            } else blockActorContext(user.uid);
          }, () => {
            console.error('[AuthStore] Profile real-time sync failed.');
          });
        };
        // The HTTP bootstrap establishes the actor view. The mounted route starts live monitoring after paint.
        const startWatch = () => { void watch().catch(() => console.warn('[AuthStore] Profile monitor unavailable.')); };
        if (verifiedContext) pendingProfileWatch = startWatch;
        else startWatch();
      }
    } else {
      useAuthStore.setState({ user: null, profile: null, isLocked: true, loading: false, contextSource: 'UNKNOWN', offlineContext: null });
    }
    previousAuthUid = user?.uid ?? null;
  } catch {
    if (!sessionCurrent()) return;
    console.error('[Auth] Error syncing user profile.');
    // 에러 시에도 user는 유지하고 fallback profile 사용 (로그인 화면으로 튕기지 않도록)
    useAuthStore.setState({ user: user ?? null, profile: null, isLocked: !user, loading: false, contextSource: 'BLOCKED', offlineContext: null });
  }
});
