import { create } from 'zustand';
import {
  type User,
  browserLocalPersistence,
  onAuthStateChanged,
  signOut,
  setPersistence,
  updateProfile,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { firebaseService, normalizeProductionName } from '../services/firebaseService';
import type { UserProfileSummary } from '../types';
import { useHealthDraftStore } from './useHealthDraftStore';
import { useCheckinDraftStore } from './useCheckinDraftStore';
import { useOfflineQueueStore } from './useOfflineQueueStore';
import { clearActorSessionCaches, purgeForeignActorSessionCaches } from '../utils/storage';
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
  _unlock: () => void;
  _forceUnlock: () => void;
}

async function resolveUserProfile(user: User): Promise<UserProfileSummary> {
  try {
    const profile = await firebaseService.getUserProfile(user.uid);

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
  lock: () => set({ isLocked: true }),
  _unlock: () => set({ isLocked: false }),
  _forceUnlock: () => set({ isLocked: false }),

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
      await updateProfile(user, { displayName: name });
      await firebaseService.syncUserProfile(user.uid, { displayName: name, role: 'actor' });
      const updatedProfile = await firebaseService.getUserProfile(user.uid);
      set({ profile: updatedProfile as UserProfileSummary | null });
    } catch {
      console.error('[Auth] Name update failed.');
    }
  },

  logout: async () => {
    const currentUid = get().user?.uid;
    localStorage.removeItem('offlineQueue');
    if (currentUid) {
      await clearActorBootstrap(currentUid).catch(() => undefined);
      clearActorSessionCaches(currentUid);
      await useOfflineQueueStore.getState().clearQueueForUser(currentUid);
    }
    useOfflineQueueStore.setState({ pendingCount: 0, hydratedUserId: null });
    useHealthDraftStore.getState().clearDraft();
    useCheckinDraftStore.getState().clearDraft();
    await signOut(auth);
    // onAuthStateChanged가 user: null 상태를 처리함
  }
}));

let unsubscribeProfile: (() => void) | null = null;
let previousAuthUid: string | null = null;
let authReads: AbortController | undefined;
async function startupRead<T>(operation: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([operation, new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('BOOTSTRAP_CONNECTION_UNAVAILABLE')), 5000);
    })]);
  } finally { clearTimeout(timer); }
}

onAuthStateChanged(auth, async (user) => {
  authReads?.abort();
  const reads = new AbortController();
  authReads = reads;
  const verify = (productionId?: string) => {
    if (!user) throw new Error('BOOTSTRAP_SESSION_CHANGED');
    return verifyActorContext(user, productionId, AbortSignal.any([reads.signal, AbortSignal.timeout(5000)]));
  };
  // Clean up any existing profile subscription
  if (unsubscribeProfile) {
    unsubscribeProfile();
    unsubscribeProfile = null;
  }

  // 프로필 조회 중 loading: true 유지 → AppShell이 중간에 로그인 화면을 보여주는 것 방지
  useAuthStore.setState({ loading: true });
  try {
    if (previousAuthUid && previousAuthUid !== user?.uid) {
      await clearActorBootstrap(previousAuthUid).catch(() => undefined);
      clearActorSessionCaches(previousAuthUid);
      await useOfflineQueueStore.getState().clearQueueForUser(previousAuthUid);
    }
    if (user) {
      purgeForeignActorSessionCaches(user.uid);
      // Persisted Firebase UID identifies the envelope, but is not server verification.
      if (!navigator.onLine) {
        const context = await loadActorBootstrap(user.uid);
        if (auth.currentUser?.uid !== user.uid) return;
        useAuthStore.setState({ user, profile: context ? bootstrapProfile(context) : null, isLocked: false, loading: false,
          offlineContext: context, contextSource: context ? 'OFFLINE_VERIFIED_CONTEXT' : 'BLOCKED' });
        previousAuthUid = user.uid;
        return;
      }
      const cached = await loadActorBootstrap(user.uid).catch(() => null);
      let verifiedContext: Awaited<ReturnType<typeof verifyActorContext>> | undefined;
      if (cached) {
        try { verifiedContext = await verify(cached.productionId); }
        catch (failure) {
          if (auth.currentUser?.uid !== user.uid) return;
          const code = (failure as { code?: string; status?: number }).code;
          const denied = (failure as { status?: number }).status === 403 || code === 'permission-denied' ||
            code === 'auth/user-disabled' || code === 'auth/user-token-expired';
          if (denied) await clearActorBootstrap(user.uid).catch(() => undefined);
          useAuthStore.setState({ user, profile: denied ? null : bootstrapProfile(cached), isLocked: false, loading: false,
            offlineContext: denied ? null : cached, contextSource: denied ? 'BLOCKED' : 'OFFLINE_VERIFIED_CONTEXT' });
          previousAuthUid = user.uid;
          return;
        }
      }
      const profile = verifiedContext?.profile ?? await startupRead(resolveUserProfile(user));
      if (auth.currentUser?.uid !== user.uid) return;
      useAuthStore.setState({ user, profile, isLocked: false, loading: false,
        contextSource: verifiedContext ? 'ONLINE_SERVER_VERIFIED_NOW' : 'UNKNOWN', offlineContext: verifiedContext?.context ?? null });
      if (!verifiedContext && profile.role === 'actor' && profile.status === 'approved') {
        try {
          const verified = await verify();
          if (auth.currentUser?.uid !== user.uid) return;
          useAuthStore.setState({ profile: verified.profile, offlineContext: verified.context, contextSource: 'ONLINE_SERVER_VERIFIED_NOW' });
        } catch (failure) {
          if (auth.currentUser?.uid !== user.uid) return;
          // First online consent setup remains available; it grants no offline eligibility.
          const initialConsentRequired = (failure as { code?: string }).code === 'CONSENT_REQUIRED' && profile.consentVersion !== 'v1';
          useAuthStore.setState({ contextSource: initialConsentRequired ? 'UNKNOWN' : 'BLOCKED' });
        }
      } else if (profile.role === 'actor' && profile.status === 'rejected') {
        useAuthStore.setState({ contextSource: 'BLOCKED' });
      }

      if (import.meta.env.PROD) {
        // Set up real-time listener for profile updates (e.g. status approved/rejected, etc.)
        unsubscribeProfile = onSnapshot(doc(db, 'users', user.uid), (snapshot) => {
          if (snapshot.metadata.fromCache || !navigator.onLine || auth.currentUser?.uid !== user.uid) return;
          if (snapshot.exists()) {
            const updatedProfile = snapshot.data();
            const currentProfile = useAuthStore.getState().profile;
            if (currentProfile?.consentVersion !== 'v1' && updatedProfile.consentVersion === 'v1' &&
                updatedProfile.role === 'actor' && updatedProfile.status === 'approved') {
              void verify().then(verified => {
                if (auth.currentUser?.uid === user.uid && !useAuthStore.getState().isLocked) {
                  useAuthStore.setState({ offlineContext: verified.context, contextSource: 'ONLINE_SERVER_VERIFIED_NOW' });
                }
              }).catch(() => undefined);
            }
            const cachedScope = useAuthStore.getState().offlineContext?.productionId;
            if (cachedScope && (updatedProfile.role !== 'actor' || updatedProfile.status !== 'approved' ||
                !updatedProfile.productionIds?.includes(cachedScope))) {
              void clearActorBootstrap(user.uid).catch(() => undefined);
              useAuthStore.setState({ contextSource: 'BLOCKED', offlineContext: null });
            }

            if (currentProfile?.consentVersion === 'v1' && updatedProfile.consentVersion !== 'v1') {
              clearActorSessionCaches(user.uid);
              void clearActorBootstrap(user.uid).catch(() => undefined);
              useAuthStore.setState({ contextSource: 'BLOCKED', offlineContext: null });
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
          }
        }, () => {
          console.error('[AuthStore] Profile real-time sync failed.');
        });
      }
    } else {
      useAuthStore.setState({ user: null, profile: null, isLocked: true, loading: false, contextSource: 'UNKNOWN', offlineContext: null });
    }
    previousAuthUid = user?.uid ?? null;
  } catch {
    console.error('[Auth] Error syncing user profile.');
    // 에러 시에도 user는 유지하고 fallback profile 사용 (로그인 화면으로 튕기지 않도록)
    useAuthStore.setState({ user: user ?? null, profile: null, isLocked: !user, loading: false, contextSource: 'BLOCKED', offlineContext: null });
  }
});
