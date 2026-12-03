import { initializeApp } from 'firebase/app';
import {
  getLimitedUseToken,
  getToken,
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  ReCaptchaV3Provider,
  type AppCheck,
} from 'firebase/app-check';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

declare global {
  interface Window {
    FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
  }
}

// Standard Firebase config for team-chiu-os
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export let appCheck: AppCheck | null = null;

// VITE_USE_EMULATOR=true 일 때만 에뮬레이터에 연결
// 프로덕션에서는 절대 에뮬레이터 연결 안 함
const useEmulator = !import.meta.env.PROD && import.meta.env.VITE_USE_EMULATOR === 'true';

if (useEmulator) {
  // Optional local-test ports; production never enters this branch.
  const authEmulatorPort = Number(import.meta.env.VITE_AUTH_EMULATOR_PORT || 9099);
  const firestoreEmulatorPort = Number(import.meta.env.VITE_FIRESTORE_EMULATOR_PORT || 8080);
  try {
    connectAuthEmulator(auth, `http://127.0.0.1:${authEmulatorPort}`, { disableWarnings: true });
  } catch (err: unknown) {
    const e = err as { message?: string; code?: string };
    if (!e.message?.includes('already') && !e.code?.includes('config-failed')) {
      console.warn('Auth emulator connection warning.');
    }
  }

  try {
    connectFirestoreEmulator(db, '127.0.0.1', firestoreEmulatorPort);
  } catch (err: unknown) {
    const e = err as { message?: string; code?: string };
    if (!e.message?.includes('already') && !e.code?.includes('config-failed')) {
      console.warn('Firestore emulator connection warning.');
    }
  }

  console.info('[Firebase] 🔧 에뮬레이터 모드');
} else if (!import.meta.env.PROD) {
  console.info('[Firebase] ✅ 실제 Firebase 프로덕션에 연결');
}

const appCheckSiteKey = import.meta.env.VITE_FIREBASE_APP_CHECK_SITE_KEY;
const appCheckDebugToken = import.meta.env.VITE_FIREBASE_APP_CHECK_DEBUG_TOKEN;

if (typeof window !== 'undefined' && appCheckDebugToken && !import.meta.env.PROD) {
  window.FIREBASE_APPCHECK_DEBUG_TOKEN = appCheckDebugToken === 'true' ? true : appCheckDebugToken;
}

if (typeof window !== 'undefined' && appCheckSiteKey && !useEmulator) {
  const provider = import.meta.env.MODE === 'pilot'
    ? new ReCaptchaEnterpriseProvider(appCheckSiteKey)
    : new ReCaptchaV3Provider(appCheckSiteKey);
  appCheck = initializeAppCheck(app, {
    provider,
    isTokenAutoRefreshEnabled: true,
  });
}

export async function getAppCheckToken() {
  if (!appCheck) return null;
  try {
    const result = await getToken(appCheck, false);
    return result.token || null;
  } catch {
    console.warn('[Firebase] App Check token unavailable.');
    return null;
  }
}

export async function getLimitedUseAppCheckToken() {
  if (!appCheck) return null;
  try {
    const result = await getLimitedUseToken(appCheck);
    return result.token || null;
  } catch {
    console.warn('[Firebase] Limited-use App Check token unavailable.');
    return null;
  }
}
