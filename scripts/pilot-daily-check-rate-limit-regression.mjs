// Reuse frozen regression sources; relocate browser outputs without editing them.
import { mkdtemp, mkdir, readFile, writeFile, symlink } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const kind = process.argv[2];
const args = { cold: ['--cold-browser'], compat: ['--compat'], rolling: ['--rolling'], scoped: ['--nonstress'],
  rules: ['--rules'], morning: ['--morning'], warm: ['--browser'] }[kind];
if (!args) throw Error('REGRESSION_KIND_REQUIRED');
const out = path.join(root, 'artifacts/pilot-daily-check-rate-limit-correction'); await mkdir(out, { recursive: true });
const temp = await mkdtemp(path.join(tmpdir(), 'actorology-pilot-limiter-regression-'));
let runner = await readFile(path.join(root, 'scripts/daily-check-emulator-run.mjs'), 'utf8');
runner = runner.replace("const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');", `const root = ${JSON.stringify(root)};`);
const env = { ...process.env, ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE: kind === 'scoped' ? 'LEGACY_TRANSACTIONAL' : 'PILOT_IDEMPOTENT_ONLY' };
delete env.GOOGLE_APPLICATION_CREDENTIALS;
if (kind === 'cold') {
  await mkdir(path.join(temp, 'tests/e2e'), { recursive: true });
  await symlink(path.join(root, 'node_modules'), path.join(temp, 'node_modules'), 'junction');
  const test = await readFile(path.join(root, 'tests/e2e/actor-cold-offline.spec.ts'), 'utf8');
  const relocated = test.replaceAll('docs/actorlogy/actor-cold-offline/', 'artifacts/pilot-daily-check-rate-limit-correction/');
  await writeFile(path.join(temp, 'tests/e2e/actor-cold-offline.spec.ts'), relocated);
  let config = await readFile(path.join(root, 'playwright.actor-cold-offline.config.ts'), 'utf8');
  config = config.replace("'artifacts/actor-cold-offline/browser-results.json'", JSON.stringify(path.join(out, 'cold-browser-results.json')))
    .replace("'test-results/actor-cold-offline'", JSON.stringify(path.join(temp, 'test-results')))
    .replace("webServer: { command:", `webServer: { cwd: ${JSON.stringify(root)}, command:`);
  const configPath = path.join(temp, 'playwright.config.ts'); await writeFile(configPath, config);
  // Only output/config path differs; same 17 tests, original worker count, retries and deadlines.
  runner = `if(process.argv.includes('--cold-browser-tests')) {
    const {spawnSync}=await import('node:child_process');
    const result=spawnSync(process.execPath,[${JSON.stringify(path.join(root, 'node_modules/@playwright/test/cli.js'))},'test','--config',${JSON.stringify(configPath)}],{cwd:${JSON.stringify(root)},env:process.env,stdio:'inherit'});
    process.exit(result.status ?? 1);
  }\n` + runner;
}
const runnerPath = path.join(temp, 'runner.mjs'); await writeFile(runnerPath, runner);
const log = createWriteStream(path.join(out, `${kind}-regression.log`));
const child = spawn(process.execPath, [runnerPath, ...args], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => {
  const safe = chunk.toString().replace(/Bearer\s+\S+/g, 'Bearer [REDACTED]').replace(/idToken["'=:\s]+[^\s,"}]+/gi, 'idToken:[REDACTED]');
  log.write(safe);
  for (const line of safe.split('\n')) if (/Test Files|Tests |Script exited|Error:|^\s*FAIL|\d+ passed|\d+ failed/.test(line)) console.log(line);
});
const code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', resolve); });
await new Promise(resolve => log.end(resolve));
await writeFile(path.join(out, `${kind}-regression-session.json`), JSON.stringify({ kind, code, mode: env.ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE,
  emulatorOnly: true, historicalSourcesUnmodified: true, args, temp }, null, 2));
console.log('REGRESSION_SESSION', JSON.stringify({ kind, code })); process.exitCode = code;
