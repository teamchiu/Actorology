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

interface AuthStore {
  user: User | null;
  profile: UserProfileSummary | null;
  isLocked: boolean;
  loading: boolean;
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
          .catch((err) => console.warn('[Auth] Admin profile sync skipped:', err));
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
      .catch((err) => console.warn('[Auth] Initial profile sync skipped:', err));
    return fallbackProfile;
  } catch (err) {
    console.error('[Auth] Failed to resolve user profile:', err);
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
    } catch (err) {
      console.error('[Auth] Name update failed:', err);
    }
  },

  logout: async () => {
    const currentUid = get().user?.uid;
    localStorage.removeItem('offlineQueue');
    if (currentUid) {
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

onAuthStateChanged(auth, async (user) => {
  // Clean up any existing profile subscription
  if (unsubscribeProfile) {
    unsubscribeProfile();
    unsubscribeProfile = null;
  }

  // 프로필 조회 중 loading: true 유지 → AppShell이 중간에 로그인 화면을 보여주는 것 방지
  useAuthStore.setState({ loading: true });
  try {
    if (previousAuthUid && previousAuthUid !== user?.uid) {
      clearActorSessionCaches(previousAuthUid);
      await useOfflineQueueStore.getState().clearQueueForUser(previousAuthUid);
    }
    if (user) {
      purgeForeignActorSessionCaches(user.uid);
      const profile = await resolveUserProfile(user);
      useAuthStore.setState({ user, profile, isLocked: false, loading: false });

      if (import.meta.env.PROD) {
        // Set up real-time listener for profile updates (e.g. status approved/rejected, etc.)
        unsubscribeProfile = onSnapshot(doc(db, 'users', user.uid), (snapshot) => {
          if (snapshot.exists()) {
            const updatedProfile = snapshot.data();
            const currentProfile = useAuthStore.getState().profile;

            if (currentProfile?.consentVersion === 'v1' && updatedProfile.consentVersion !== 'v1') {
              clearActorSessionCaches(user.uid);
              useCheckinDraftStore.getState().clearDraft();
              void useOfflineQueueStore.getState().clearQueueForUser(user.uid);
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
        }, (error) => {
          console.error('[AuthStore] Profile real-time sync failed:', error);
        });
      }
    } else {
      useAuthStore.setState({ user: null, profile: null, isLocked: true, loading: false });
    }
    previousAuthUid = user?.uid ?? null;
  } catch (err) {
    console.error('[Auth] Error syncing user profile:', err);
    // 에러 시에도 user는 유지하고 fallback profile 사용 (로그인 화면으로 튕기지 않도록)
    useAuthStore.setState({ user: user ?? null, profile: null, isLocked: !user, loading: false });
  }
});
