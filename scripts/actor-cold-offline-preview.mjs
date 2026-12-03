// Isolated localhost/demo acceptance build. Never edits Firebase/App Check source.
import { build, preview } from 'vite';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

if (process.env.GCLOUD_PROJECT !== 'demo-actorology-step2f' ||
    process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:18080') throw new Error('LOCAL_DEMO_ONLY');
Object.assign(process.env, { VITE_FIREBASE_PROJECT_ID: 'demo-actorology-step2f', VITE_USE_EMULATOR: 'true',
  VITE_FIREBASE_API_KEY: 'synthetic-emulator-only', VITE_FIREBASE_AUTH_DOMAIN: 'demo-actorology-step2f.firebaseapp.com',
  VITE_FIREBASE_APP_ID: '1:000000000000:web:synthetic-cold', VITE_FIREBASE_STORAGE_BUCKET: 'demo-actorology-step2f.appspot.com',
  VITE_FIREBASE_MESSAGING_SENDER_ID: '000000000000', VITE_FIREBASE_APP_CHECK_SITE_KEY: '', VITE_FIREBASE_APP_CHECK_DEBUG_TOKEN: '',
  VITE_AUTH_EMULATOR_PORT: '19099', VITE_FIRESTORE_EMULATOR_PORT: '18080',
  VITE_API_BASE_URL: 'http://127.0.0.1:15001/demo-actorology-step2f/asia-northeast3/api' });
const outDir = await mkdtemp(path.join(tmpdir(), 'actorology-cold-shell-'));
const shellBuild = (version) => build({ configFile: 'vite.config.ts', mode: 'cold-offline-test', build: { outDir, emptyOutDir: false },
  plugins: [{ name: 'synthetic-demo-emulator-only', enforce: 'pre', transform(code, id) {
    if (!id.replaceAll('\\', '/').endsWith('/src/firebase/config.ts')) return;
    const original = "const useEmulator = !import.meta.env.PROD && import.meta.env.VITE_USE_EMULATOR === 'true';";
    if (!code.includes(original)) throw new Error('FROZEN_CONFIG_TEST_ADAPTER_DRIFT');
    return code.replace(original, "const useEmulator = location.hostname === '127.0.0.1' && location.port === '5173' && import.meta.env.VITE_FIREBASE_PROJECT_ID === 'demo-actorology-step2f' && import.meta.env.VITE_USE_EMULATOR === 'true';");
  } }, { name: 'synthetic-shell-version', transformIndexHtml: html => html.replace('</head>', `<meta name="synthetic-shell-version" content="${version}"></head>`) }],
});
await shellBuild(1);
let failWorkerOnce = false;
await preview({ configFile: 'vite.config.ts', build: { outDir }, preview: { host: '127.0.0.1', port: 5173, strictPort: true },
  plugins: [{ name: 'local-synthetic-update-trigger', configurePreviewServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (req.url === '/__cold-offline-test/fail-worker-once' && req.method === 'POST') {
        failWorkerOnce = true; res.end('SYNTHETIC_STATIC_FAILURE_ARMED'); return;
      }
      if (failWorkerOnce && req.url?.startsWith('/sw.js')) {
        failWorkerOnce = false; res.statusCode = 503; res.setHeader('Cache-Control', 'no-store'); res.end('SYNTHETIC_WORKER_UPDATE_UNAVAILABLE'); return;
      }
      if (req.url !== '/__cold-offline-test/update' || req.method !== 'POST') return next();
      try { await shellBuild(2); res.setHeader('Content-Type', 'application/json'); res.end('{"syntheticBuild":2}'); }
      catch { res.statusCode = 500; res.end('LOCAL_BUILD_FAILED'); }
    });
  } }],
});
