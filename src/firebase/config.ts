import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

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

// VITE_USE_EMULATOR=true 일 때만 에뮬레이터에 연결
// 프로덕션에서는 절대 에뮬레이터 연결 안 함
const useEmulator = !import.meta.env.PROD && import.meta.env.VITE_USE_EMULATOR === 'true';

if (useEmulator) {
  try {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  } catch (err: any) {
    if (!err.message?.includes('already') && !err.code?.includes('config-failed')) {
      console.warn('Auth emulator connection warning:', err);
    }
  }

  try {
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
  } catch (err: any) {
    if (!err.message?.includes('already') && !err.code?.includes('config-failed')) {
      console.warn('Firestore emulator connection warning:', err);
    }
  }

  console.info('[Firebase] 🔧 에뮬레이터 모드 (Auth: 9099, Firestore: 8080)');
} else if (!import.meta.env.PROD) {
  console.info('[Firebase] ✅ 실제 Firebase 프로덕션에 연결');
}
