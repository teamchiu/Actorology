import { create } from 'zustand';
import {
  type User,
  browserLocalPersistence,
  signInAnonymously,
  onAuthStateChanged,
  signOut,
  setPersistence,
  updateProfile,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from 'firebase/auth';
import { auth } from '../firebase/config';
import { firebaseService, normalizeProductionName } from '../services/firebaseService';

type UserProfile = {
  displayName?: string;
  photoURL?: string;
  role?: 'actor' | 'staff' | 'trainer' | 'admin';
  status?: 'pending' | 'approved' | 'rejected';
  activeProductionId?: string;
  productionIds?: string[];
  email?: string;
  privacySettings?: {
    shareDetailedPain?: boolean;
    shareCoachingMessage?: boolean;
  };
};

interface AuthStore {
  user: User | null;
  profile: UserProfile | null;
  isLocked: boolean;
  loading: boolean;
  lock: () => void;
  signIn: (email: string, pass: string) => Promise<void>;
  signUp: (email: string, pass: string, name: string, role: 'actor' | 'staff', productionName: string) => Promise<void>;
  signInAnonymous: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
  logout: () => Promise<void>;
  _unlock: () => void;
  _forceUnlock: () => void;
}

async function resolveUserProfile(user: User): Promise<UserProfile> {
  try {
    const profile = await firebaseService.getUserProfile(user.uid);

    // Auto-promote target email to admin
    if (user.email === 'teamchiu8055@gmail.com') {
      const adminProfile: UserProfile = {
        displayName: profile?.displayName || user.displayName || '대표 관리자',
        email: 'teamchiu8055@gmail.com',
        role: 'admin',
        status: 'approved',
        activeProductionId: profile?.activeProductionId || 'DEFAULT_PROD',
        productionIds: profile?.productionIds || ['DEFAULT_PROD'],
        privacySettings: (profile as any)?.privacySettings || {
          shareDetailedPain: true,
          shareCoachingMessage: true,
        },
      };

      if (profile?.role !== 'admin' || profile?.status !== 'approved') {
        await firebaseService.syncUserProfile(user.uid, adminProfile);
      }
      return adminProfile;
    }

    if (profile) {
      const p = profile as UserProfile;
      if (!p.privacySettings) {
        p.privacySettings = {
          shareDetailedPain: true,
          shareCoachingMessage: true,
        };
        await firebaseService.syncUserProfile(user.uid, p);
      }
      return p;
    }

    const fallbackProfile: UserProfile = {
      displayName: user.displayName || user.email || '사용자',
      email: user.email || undefined,
      role: 'actor',
      status: 'pending',
      activeProductionId: '',
      productionIds: [],
      privacySettings: {
        shareDetailedPain: true,
        shareCoachingMessage: true,
      },
    };

    await firebaseService.syncUserProfile(user.uid, fallbackProfile);
    return fallbackProfile;
  } catch (err) {
    console.error('[Auth] Failed to resolve user profile:', err);
    return {
      displayName: user.displayName || user.email || '사용자',
      email: user.email || undefined,
      role: 'actor',
      status: 'pending',
      activeProductionId: '',
      productionIds: [],
      privacySettings: {
        shareDetailedPain: true,
        shareCoachingMessage: true,
      },
    };
  }
}

function getBootstrapAdminUrl() {
  return '/api/auth/bootstrap-admin';
}

async function bootstrapFirstAdmin(user: User): Promise<UserProfile | null> {
  try {
    const token = await user.getIdToken(true);
    const response = await fetch(getBootstrapAdminUrl(), {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      console.warn('[Auth] First admin bootstrap skipped:', response.status);
      return null;
    }

    const data = await response.json();
    return data?.bootstrapped && data?.profile ? data.profile as UserProfile : null;
  } catch (err) {
    console.warn('[Auth] First admin bootstrap failed:', err);
    return null;
  }
}

function getApiUrl(endpoint: string): string {
  const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';
  return BASE_URL && !BASE_URL.includes(window.location.host)
    ? `${BASE_URL}${endpoint}`
    : endpoint;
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
    // 1. Check if email is registered
    let emailCheckAvailable = true;
    try {
      const url = getApiUrl('/api/auth/check-email');
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const err = new Error('Email registration check unavailable');
        (err as any).code = 'auth/email-check-unavailable';
        throw err;
      }

      const data = await response.json();
      if (data && data.exists === false) {
        // Treat this as a hint only. The callable/proxied check can point at a
        // different environment during local work, so Firebase Auth remains the
        // source of truth for whether sign-in should succeed.
        emailCheckAvailable = false;
      }
    } catch (err: any) {
      if (err.code === 'auth/user-not-found') {
        throw err;
      }

      console.warn('[Auth] Pre-login email registration check failed:', err);
      emailCheckAvailable = false;
    }

    // 2. Perform regular sign in
    await setPersistence(auth, browserLocalPersistence);
    try {
      await signInWithEmailAndPassword(auth, email, pass);
    } catch (err: any) {
      const code = err?.code || err?.message || '';
      if (!emailCheckAvailable && (code.includes('auth/invalid-credential') || code.includes('auth/wrong-password'))) {
        const wrapped = new Error('Invalid email or password');
        (wrapped as any).code = 'auth/invalid-login';
        throw wrapped;
      }
      throw err;
    }
  },

  signUp: async (email, pass, name, role, productionName) => {
    await setPersistence(auth, browserLocalPersistence);
    const result = await createUserWithEmailAndPassword(auth, email, pass);
    await updateProfile(result.user, { displayName: name });
    const normalizedProductionName = normalizeProductionName(productionName);

    const isTargetAdmin = email === 'teamchiu8055@gmail.com';

    const newProfile: UserProfile = {
      displayName: name,
      role: isTargetAdmin ? 'admin' : role,
      status: isTargetAdmin ? 'approved' : 'pending',
      email,
      activeProductionId: normalizedProductionName,
      productionIds: [normalizedProductionName],
      privacySettings: {
        shareDetailedPain: true,
        shareCoachingMessage: true,
      }
    };

    await firebaseService.syncUserProfile(result.user.uid, newProfile);
    // bootstrapFirstAdmin은 백그라운드로 처리 (onAuthStateChanged가 이미 profile 세팅)
    bootstrapFirstAdmin(result.user).catch(() => {});
    // onAuthStateChanged가 user/profile/loading을 처리함
  },

  signInAnonymous: async () => {
    try {
      await signInAnonymously(auth);
      // onAuthStateChanged가 user/profile/loading을 처리함
    } catch (error: any) {
      console.warn('[Auth] Anonymous failed:', error.message);
      set({ isLocked: false });
    }
  },

  updateName: async (name: string) => {
    const { user } = get();
    if (!user) return;
    try {
      await updateProfile(user, { displayName: name });
      await firebaseService.syncUserProfile(user.uid, { displayName: name, role: 'actor' });
      const updatedProfile = await firebaseService.getUserProfile(user.uid);
      set({ profile: updatedProfile as UserProfile | null });
    } catch (err) {
      console.error('[Auth] Name update failed:', err);
    }
  },

  logout: async () => {
    await signOut(auth);
    // onAuthStateChanged가 user: null 상태를 처리함
  }
}));

onAuthStateChanged(auth, async (user) => {
  // 프로필 조회 중 loading: true 유지 → AppShell이 중간에 로그인 화면을 보여주는 것 방지
  useAuthStore.setState({ loading: true });
  try {
    if (user) {
      const profile = await resolveUserProfile(user);
      useAuthStore.setState({ user, profile, isLocked: false, loading: false });
    } else {
      useAuthStore.setState({ user: null, profile: null, isLocked: true, loading: false });
    }
  } catch (err) {
    console.error('[Auth] Error syncing user profile:', err);
    // 에러 시에도 user는 유지하고 fallback profile 사용 (로그인 화면으로 튕기지 않도록)
    useAuthStore.setState({ user: user ?? null, profile: null, isLocked: !user, loading: false });
  }
});
