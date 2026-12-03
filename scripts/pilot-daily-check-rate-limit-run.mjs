// Actual local demo emulator acceptance; no production env files or functional temp patches.
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const storage = process.argv.includes('--pilot-tests') ? process.env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE : process.argv[2] ?? 'SCOPED_DC2';
if (!['SCOPED_DC2', 'ROLLING_COMPAT', 'LEGACY_COMPAT'].includes(storage)) throw Error('INVALID_TEST_STORAGE');
const out = path.join(root, 'artifacts/pilot-daily-check-rate-limit-correction');
await mkdir(out, { recursive: true });
const temp = await mkdtemp(path.join(tmpdir(), 'actorology-pilot-limiter-'));
const resultPath = path.join(out, `${storage.toLowerCase()}-emulator.json`);
if (process.argv.includes('--pilot-tests')) {
  if (process.env.GCLOUD_PROJECT !== 'demo-actorology-step2f' || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:18080' ||
      process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:19099' || process.env.ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE !== 'PILOT_IDEMPOTENT_ONLY') throw Error('LOCAL_DEMO_ONLY');
  const child = spawn(process.execPath, [path.join(root, 'node_modules/vitest/vitest.mjs'), 'run', '--config',
    'tests/pilot-daily-check-rate-limit.vitest.config.ts', '--maxWorkers=1'], { cwd: root, stdio: 'inherit' });
  process.exitCode = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', resolve); });
} else {
  let runner = await readFile(path.join(root, 'scripts/daily-check-emulator-run.mjs'), 'utf8');
  const replace = (from, to) => { if (!runner.includes(from)) throw Error(`RUNNER_DRIFT:${from}`); runner = runner.replace(from, to); };
  replace("const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');", `const root = ${JSON.stringify(root)};`);
  // Reuse existing disposable build/startup, not the historical compiled diagnostic patch.
  replace("delete env.GOOGLE_APPLICATION_CREDENTIALS;", `delete env.GOOGLE_APPLICATION_CREDENTIALS; env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE=${JSON.stringify(storage)};`);
  replace("browser ? '--browser-tests' : '--tests'", "'--pilot-tests'");
  runner = `if(process.argv.includes('--pilot-tests')) { await import(${JSON.stringify(import.meta.url)}); process.exit(process.exitCode || 0); }\n` + runner;
  const runnerPath = path.join(temp, 'runner.mjs'); await writeFile(runnerPath, runner);
  const env = { ...process.env, ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE: 'PILOT_IDEMPOTENT_ONLY', PILOT_LIMITER_RESULT_PATH: resultPath };
  delete env.GOOGLE_APPLICATION_CREDENTIALS;
  const log = createWriteStream(path.join(out, `${storage.toLowerCase()}-emulator.log`));
  const child = spawn(process.execPath, [runnerPath, storage], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
  for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => {
    const safe = chunk.toString().replace(/Bearer\s+\S+/g, 'Bearer [REDACTED]').replace(/idToken["'=:\s]+[^\s,"}]+/gi, 'idToken:[REDACTED]');
    log.write(safe);
    for (const line of safe.split('\n')) if (/PILOT_LIMITER_EVIDENCE|Test Files|Tests |Script exited|Error:|error:|FAIL/.test(line)) console.log(line);
  });
  const code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', resolve); });
  await new Promise(resolve => log.end(resolve)); console.log('PILOT_SESSION', JSON.stringify({ storage, code, resultPath, temp }));
  process.exitCode = code;
}
