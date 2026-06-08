import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// ─── Browser API Polyfills for JSDOM ──────────────────────────────────────────

// IntersectionObserver — used by SubmitRevealCTA
globalThis.IntersectionObserver = vi.fn().mockImplementation((_callback) => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
  root: null,
  rootMargin: '',
  thresholds: [],
  takeRecords: () => [],
}));

// ResizeObserver — used by Recharts
globalThis.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// matchMedia — used by responsive logic
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

// navigator.vibrate — used by haptic feedback
Object.defineProperty(navigator, 'vibrate', {
  writable: true,
  value: vi.fn(),
});

// ─── Firebase Mock (prevents auth/invalid-api-key in unit tests) ──────────────
vi.mock('./firebase/config', () => ({
  auth: {
    currentUser: null,
    onAuthStateChanged: vi.fn(() => () => {}),
    signInWithEmailAndPassword: vi.fn(),
    createUserWithEmailAndPassword: vi.fn(),
    signOut: vi.fn(),
  },
  db: {
    collection: vi.fn(),
    doc: vi.fn(),
  },
}));

// Mock firebase/auth module
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn(() => () => {}),
  signInAnonymously: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  createUserWithEmailAndPassword: vi.fn(),
  signOut: vi.fn(),
  getAuth: vi.fn(() => ({})),
  connectAuthEmulator: vi.fn(),
  setPersistence: vi.fn(() => Promise.resolve()),
  browserLocalPersistence: {},
  updateProfile: vi.fn(() => Promise.resolve()),
}));

// WebCrypto polyfill for AES-GCM tests
// @ts-ignore
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto?.subtle) {
  // @ts-ignore
  globalThis.crypto = webcrypto as Crypto;
}

let mockTodayCheckinData: any = null;

// Mock firebaseService to avoid Firestore connection failures in DOM tests
vi.mock('./services/firebaseService', () => ({
  firebaseService: {
    saveCheckin: vi.fn().mockImplementation((_userId, _date, _answers, metrics) => {
      mockTodayCheckinData = { metrics };
      return Promise.resolve();
    }),
    getTodayCheckin: vi.fn().mockImplementation(() => Promise.resolve(mockTodayCheckinData)),
    getRecentCheckins: vi.fn().mockResolvedValue([]),
    getProductionLatestCheckins: vi.fn().mockResolvedValue([]),
    syncUserProfile: vi.fn().mockResolvedValue(undefined),
    createProduction: vi.fn().mockResolvedValue(undefined),
    getProductions: vi.fn().mockResolvedValue([]),
    getUserProfile: vi.fn().mockResolvedValue(null),
    getActorList: vi.fn().mockResolvedValue([]),
    getPendingUsers: vi.fn().mockResolvedValue([]),
    getAllUsers: vi.fn().mockResolvedValue([]),
    updateUserStatus: vi.fn().mockResolvedValue(undefined),
    approveUserForProduction: vi.fn().mockResolvedValue(undefined),
    removeUserFromProduction: vi.fn().mockResolvedValue(undefined),
    updateActiveProduction: vi.fn().mockResolvedValue(undefined),
    deleteUser: vi.fn().mockResolvedValue(undefined),
    getActorCheckins: vi.fn().mockResolvedValue([]),
    bootstrapAdmin: vi.fn().mockResolvedValue(false),
  }
}));
