if(process.argv.includes('--reliability-tests')) {
  const {spawnSync}=await import('node:child_process');
  if(process.env.GCLOUD_PROJECT!=='demo-actorology-step2f'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:18080'||process.env.ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE!=='PILOT_IDEMPOTENT_ONLY')throw Error('DEMO_ONLY');
  const r=spawnSync(process.execPath,["C:\\Users\\강민균\\Desktop\\Actorology\\node_modules\\vitest\\vitest.mjs",'run','--config',"C:\\Users\\강민균\\AppData\\Local\\Temp\\actorology-create-once-20261002\\first-1790952550290\\vitest.config.mjs",'--maxWorkers=1','--bail=1','--testNamePattern=20 concurrent clean identity|100-way diagnostic robustness'],{cwd:"C:/Users/강민균/Desktop/Actorology",env:process.env,stdio:'inherit'});process.exit(r.status??1);
}
// Disposable demo-only Functions build: never writes functions/lib or copies env files.
import { mkdtemp, mkdir, readFile, writeFile, copyFile, symlink } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = "C:/Users/강민균/Desktop/Actorology";
const run = (script, args, env = process.env) => {
  const result = spawnSync(process.execPath, [script, ...args], { cwd: root, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`LOCAL_COMMAND_FAILED:${result.status}`);
};
if (process.argv.includes('--rules-tests')) {
  if (process.env.GCLOUD_PROJECT !== 'demo-actorology-step2i-rules' ||
      process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:18081') throw new Error('RULES_EMULATOR_ONLY');
  run(path.join(root, 'node_modules/vitest/vitest.mjs'), ['run', '--globals', '--testTimeout=15000',
    'tests/preproduction-hardening/firestore-canonical-deny.rules.test.ts']);
} else if (process.argv.includes('--cold-browser-tests') || process.argv.includes('--tests') || process.argv.includes('--browser-tests') || process.argv.includes('--morning-tests') || process.argv.includes('--morning-browser-tests')) {
  if (process.env.GCLOUD_PROJECT !== 'demo-actorology-step2f' ||
      process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:18080' ||
      process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:19099') throw new Error('EMULATOR_ONLY');
  if (process.argv.includes('--cold-browser-tests') || process.argv.includes('--browser-tests') || process.argv.includes('--morning-browser-tests')) {
    run(path.join(root, 'node_modules/@playwright/test/cli.js'), ['test', '--config', process.argv.includes('--cold-browser-tests') ? 'playwright.actor-cold-offline.config.ts' : process.argv.includes('--morning-browser-tests') ? 'playwright.morning-check.config.ts' : 'playwright.daily-check.config.ts']);
  } else {
    const testFile = process.argv.includes('--morning-tests') ? 'tests/morning-check.integration.test.ts' : process.argv.includes('--rolling')
      ? 'tests/daily-check-rolling.integration.test.ts'
      : process.argv.includes('--compat')
        ? 'tests/daily-check-rollout.integration.test.ts'
        : 'tests/daily-check-identity.integration.test.ts';
    run(path.join(root, 'node_modules/vitest/vitest.mjs'), ['run', '--config', process.argv.includes('--morning-tests') ? 'tests/morning-check.vitest.config.ts' : 'tests/daily-check.vitest.config.ts', '--globals', '--maxWorkers=1', '--testTimeout=60000', '--hookTimeout=60000',
      ...(process.argv.includes('--nonstress') ? ['--testNamePattern=^(?!.*concurrent).*$'] : []), testFile]);
  }
} else {
  const morningBrowser = process.argv.includes('--morning-browser');
  const coldBrowser = process.argv.includes('--cold-browser');
  const morning = process.argv.includes('--morning');
  const browser = process.argv.includes('--browser') || morningBrowser || coldBrowser;
  const rulesOnly = process.argv.includes('--rules');
  const rolling = process.argv.includes('--rolling');
  const compat = process.argv.includes('--compat') || browser;
  const temp = await mkdtemp(path.join(tmpdir(), 'actorology-daily-check-emulator-'));
  const emulatorCache = path.join(temp, 'emulators');
  await mkdir(emulatorCache);
  try {
    await copyFile(path.join(homedir(), '.cache/firebase/emulators/cloud-firestore-emulator-v1.21.0.jar'),
      path.join(emulatorCache, 'cloud-firestore-emulator-v1.21.0.jar'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (!rulesOnly) {
    const source = path.join(temp, 'functions');
    await mkdir(source);
    const pkg = JSON.parse(await readFile(path.join(root, 'functions/package.json'), 'utf8'));
    await writeFile(path.join(source, 'package.json'), JSON.stringify(pkg));
    await symlink(path.join(root, 'functions/node_modules'), path.join(source, 'node_modules'), 'junction');
    run(path.join(root, 'node_modules/typescript/bin/tsc'), ['--project', 'functions/tsconfig.json', '--outDir', path.join(source, 'lib')]);
 await writeFile("C:\\Users\\강민균\\AppData\\Local\\Temp\\actorology-create-once-20261002\\first-1790952550290\\disposable-source.json", JSON.stringify({source}));
 await (await import("file:///C:/Users/%EA%B0%95%EB%AF%BC%EA%B7%A0/AppData/Local/Temp/actorology-create-once-20261002/instrument.mjs")).instrument(source);
  }
  await copyFile(path.join(root, 'firestore.rules'), path.join(temp, 'firestore.rules'));
  await copyFile(path.join(root, 'firestore.indexes.json'), path.join(temp, 'firestore.indexes.json'));
  const config = path.join(temp, 'firebase.json');
  await writeFile(config, JSON.stringify(rulesOnly ? {
    firestore: { rules: 'firestore.rules', indexes: 'firestore.indexes.json' },
    emulators: { firestore: { host: '127.0.0.1', port: 18081 }, hub: { port: 14401 },
      logging: { port: 14501 }, ui: { enabled: false }, singleProjectMode: true },
  } : {
    functions: [{ source: 'functions', codebase: 'default' }],
    firestore: { rules: 'firestore.rules', indexes: 'firestore.indexes.json' },
    emulators: { auth: { host: '127.0.0.1', port: 19099 }, firestore: { host: '127.0.0.1', port: 18080 },
      functions: { host: '127.0.0.1', port: 15001 }, hub: { port: 14400 }, logging: { port: 14500 }, ui: { enabled: false }, singleProjectMode: true },
  }));
  const env = { ...process.env, GCLOUD_PROJECT: rulesOnly ? 'demo-actorology-step2i-rules' : 'demo-actorology-step2f',
    FIREBASE_EMULATORS_PATH: emulatorCache,
    ACTOROLOGY_DAILY_CHECK_STORAGE_MODE: rolling ? 'ROLLING_COMPAT' : compat ? 'LEGACY_COMPAT' : 'SCOPED_DC2',
    DAILY_CHECK_RESULT_PATH: path.join(temp, 'suite-result.json'),
    ACTOROLOGY_CANONICAL_WRITE_ENABLED: 'true', ACTOROLOGY_APP_CHECK_EMULATOR_BYPASS: 'true',
    ACTOROLOGY_PREPRODUCTION_TEST_MODE: 'true', FUNCTIONS_DISCOVERY_TIMEOUT: '60' };
  delete env.GOOGLE_APPLICATION_CREDENTIALS;
  run(path.join(root, 'node_modules/firebase-tools/lib/bin/firebase.js'), ['emulators:exec', '--project', env.GCLOUD_PROJECT,
    '--config', config, '--only', rulesOnly ? 'firestore' : 'auth,firestore,functions',
    `"${process.execPath}" "${fileURLToPath(import.meta.url)}" ${rulesOnly ? '--rules-tests' : coldBrowser ? '--cold-browser-tests' : morningBrowser ? '--morning-browser-tests' : morning ? '--morning-tests' : '--reliability-tests'}${rolling ? ' --rolling' : compat ? ' --compat' : ''}${process.argv.includes('--nonstress') ? ' --nonstress' : ''}`], env);
}
