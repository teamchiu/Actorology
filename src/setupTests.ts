import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';
// Unit/DOM tests do not establish current server authorization or cold-start E2E.
vi.mock('./services/actorBootstrap', () => ({
  verifyActorContext: vi.fn().mockResolvedValue({ profile: {}, context: {} }),
  bootstrapProfile: vi.fn(),
}));

// ─── Browser API Polyfills for JSDOM ──────────────────────────────────────────

// IntersectionObserver — browser API shim for component tests
globalThis.IntersectionObserver = vi.fn().mockImplementation(() => ({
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
  getAppCheckToken: vi.fn(() => Promise.resolve(null)),
}));
vi.mock('./firebase/database', () => ({ db: {} }));

// Mock firebase/auth module
vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn(() => () => {}),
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
// @ts-expect-error - intentional test mock
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto?.subtle) {
  globalThis.crypto = webcrypto as Crypto;
}

let mockTodayCheckinData: unknown = null;
vi.mock('./services/morningCheck', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./services/morningCheck')>();
  return { ...actual, getMorningServerDate: vi.fn().mockImplementation(async () =>
    new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })) };
});

vi.mock('./services/checkinSubmission', () => ({
  submitDailyCheck: vi.fn().mockImplementation((payload) => {
    const metrics = {
      date: payload.date,
      readiness: 75,
      sceneRisk: 25,
      sceneStrain: 4,
      confidence: 100,
      actionLevel: 'Green',
      status: 'OK',
      color: 'rgba(0, 255, 157, 0.4)',
      labels: { sleep: 75, load: 25, scene: 75 },
      subscores: {
        sleepRecovery: 75,
        bodyReadiness: 75,
        mentalReadiness: 75,
        strainReserve: 75,
        sceneTolerance: 75,
      },
      burden: { fatigue: 50, pain: 0, mental: 50, illness: 0, scene: 50 },
      reportMetrics: [],
      riskFlags: [],
      inferredFields: [],
      protocol: {
        mode: 'triage',
        directFields: ['perceivedRecovery', 'fatigue', 'mentalTension', 'energyLevel', 'focusArea', 'sceneDemand'],
        inferredFields: [],
        adaptiveBranches: [],
        evidenceModel: 'subjective-readiness-v7',
        researchUse: {
          suitableForImmediateTriage: true,
          suitableForTrendDisplay: true,
          minimumDailyProfileComplete: false,
        },
      },
      coachingMessage: { ko: '', en: '' },
      insight: { ko: '', en: '' },
      answers: payload.answers,
    };
    mockTodayCheckinData = { metrics, productionId: payload.productionId, questionnaireVersion: payload.questionnaireVersion };
    return Promise.resolve({ success: true, userId: payload.userId, date: payload.date, productionId: payload.productionId,
      questionnaireVersion: payload.questionnaireVersion, metrics });
  }),
}));

// Mock firebaseService to avoid Firestore connection failures in DOM tests
vi.mock('./services/firebaseService', () => ({
  firebaseService: {
    saveCheckin: vi.fn().mockImplementation((_userId, _date, _answers, metrics) => {
      mockTodayCheckinData = { metrics };
      return Promise.resolve();
    }),
    getTodayCheckin: vi.fn().mockImplementation(() => Promise.resolve(mockTodayCheckinData)),
    getRecentCheckins: vi.fn().mockResolvedValue([]),
    getRecentSubmissionDates: vi.fn().mockResolvedValue([]),
    getProductionLatestCheckins: vi.fn().mockResolvedValue([]),
    uploadUserPhoto: vi.fn().mockResolvedValue('https://example.com/profile.jpg'),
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
