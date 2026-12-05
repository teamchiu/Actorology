import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.unmock('../firebase/config');

const mocks = vi.hoisted(() => {
  const app = { name: 'synthetic-app' };
  const auth = { name: 'synthetic-auth' };
  const db = { name: 'synthetic-db' };
  const storage = { name: 'synthetic-storage' };
  const appCheck = { name: 'synthetic-app-check' };
  return {
    app,
    auth,
    db,
    storage,
    appCheck,
    initializeApp: vi.fn(() => app),
    getAuth: vi.fn(() => auth),
    connectAuthEmulator: vi.fn(),
    getFirestore: vi.fn(() => db),
    connectFirestoreEmulator: vi.fn(),
    getStorage: vi.fn(() => storage),
    initializeAppCheck: vi.fn(() => appCheck),
    enterpriseProvider: vi.fn(function EnterpriseProvider(this: Record<string, unknown>, siteKey: string) {
      this.kind = 'enterprise';
      this.siteKey = siteKey;
    }),
    v3Provider: vi.fn(function V3Provider(this: Record<string, unknown>, siteKey: string) {
      this.kind = 'v3';
      this.siteKey = siteKey;
    }),
    getToken: vi.fn(async () => ({ token: 'synthetic-standard-token' })),
    getLimitedUseToken: vi.fn(async () => ({ token: 'synthetic-limited-token' })),
  };
});

vi.mock('firebase/app', () => ({ initializeApp: mocks.initializeApp }));
vi.mock('firebase/auth', () => ({
  initializeAuth: mocks.getAuth,
  indexedDBLocalPersistence: {},
  browserLocalPersistence: {},
  browserSessionPersistence: {},
  connectAuthEmulator: mocks.connectAuthEmulator,
}));
vi.mock('firebase/firestore', () => ({
  getFirestore: mocks.getFirestore,
  connectFirestoreEmulator: mocks.connectFirestoreEmulator,
}));
vi.mock('firebase/storage', () => ({ getStorage: mocks.getStorage }));
vi.mock('firebase/app-check', () => ({
  getLimitedUseToken: mocks.getLimitedUseToken,
  getToken: mocks.getToken,
  initializeAppCheck: mocks.initializeAppCheck,
  ReCaptchaEnterpriseProvider: mocks.enterpriseProvider,
  ReCaptchaV3Provider: mocks.v3Provider,
}));

type LoadOptions = Readonly<{
  mode?: string;
  prod?: boolean;
  siteKey?: string;
  emulator?: boolean;
  debugToken?: string;
}>;

async function loadConfig({
  mode = 'development',
  prod = false,
  siteKey = 'synthetic-site-key',
  emulator = false,
  debugToken = '',
}: LoadOptions = {}) {
  vi.resetModules();
  vi.stubEnv('MODE', mode);
  vi.stubEnv('PROD', prod);
  vi.stubEnv('VITE_FIREBASE_APP_CHECK_SITE_KEY', siteKey);
  vi.stubEnv('VITE_FIREBASE_APP_CHECK_DEBUG_TOKEN', debugToken);
  vi.stubEnv('VITE_USE_EMULATOR', emulator ? 'true' : 'false');
  return import('../firebase/config');
}

describe('Gate C0 App Check provider implementation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete window.FIREBASE_APPCHECK_DEBUG_TOKEN;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    delete window.FIREBASE_APPCHECK_DEBUG_TOKEN;
  });

  it('C0-IMP-01 selects Enterprise for Pilot with a site key outside the emulator', async () => {
    await loadConfig({ mode: 'pilot', prod: true });

    expect(mocks.enterpriseProvider).toHaveBeenCalledWith('synthetic-site-key');
    expect(mocks.v3Provider).not.toHaveBeenCalled();
    expect(mocks.initializeAppCheck).toHaveBeenCalledWith(mocks.app, {
      provider: expect.objectContaining({ kind: 'enterprise', siteKey: 'synthetic-site-key' }),
      isTokenAutoRefreshEnabled: true,
    });
  });

  it('C0-IMP-02 preserves v3 for non-Pilot mode', async () => {
    await loadConfig({ mode: 'production', prod: true });

    expect(mocks.v3Provider).toHaveBeenCalledWith('synthetic-site-key');
    expect(mocks.enterpriseProvider).not.toHaveBeenCalled();
  });

  it('C0-IMP-03 does not initialize App Check when the site key is absent', async () => {
    await loadConfig({ mode: 'pilot', prod: true, siteKey: '' });

    expect(mocks.enterpriseProvider).not.toHaveBeenCalled();
    expect(mocks.v3Provider).not.toHaveBeenCalled();
    expect(mocks.initializeAppCheck).not.toHaveBeenCalled();
  });

  it('C0-IMP-04 does not initialize a production provider in emulator mode', async () => {
    await loadConfig({ mode: 'development', prod: false, emulator: true });
    await vi.importActual('../firebase/database');

    expect(mocks.connectAuthEmulator).toHaveBeenCalled();
    expect(mocks.connectFirestoreEmulator).toHaveBeenCalled();
    expect(mocks.enterpriseProvider).not.toHaveBeenCalled();
    expect(mocks.v3Provider).not.toHaveBeenCalled();
    expect(mocks.initializeAppCheck).not.toHaveBeenCalled();
  });

  it('C0-IMP-05 keeps the App Check debug token disabled in a Pilot production build', async () => {
    await loadConfig({ mode: 'pilot', prod: true, debugToken: 'synthetic-debug-value' });

    expect(window.FIREBASE_APPCHECK_DEBUG_TOKEN).toBeUndefined();
  });

  it('C0-IMP-06 preserves standard getToken(appCheck, false) semantics', async () => {
    const config = await loadConfig({ mode: 'pilot', prod: true });

    await expect(config.getAppCheckToken()).resolves.toBe('synthetic-standard-token');
    expect(mocks.getToken).toHaveBeenCalledWith(mocks.appCheck, false);
  });

  it('C0-IMP-07 preserves limited-use token acquisition semantics', async () => {
    const config = await loadConfig({ mode: 'pilot', prod: true });

    await expect(config.getLimitedUseAppCheckToken()).resolves.toBe('synthetic-limited-token');
    expect(mocks.getLimitedUseToken).toHaveBeenCalledWith(mocks.appCheck);
  });
});
