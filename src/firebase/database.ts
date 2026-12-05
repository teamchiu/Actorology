import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { app, useEmulator } from './config';

export const db = getFirestore(app);
if (useEmulator) {
  connectFirestoreEmulator(db, '127.0.0.1', Number(import.meta.env.VITE_FIRESTORE_EMULATOR_PORT || 8080));
}
