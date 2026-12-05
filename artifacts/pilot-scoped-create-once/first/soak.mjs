import { readFile, writeFile, mkdir, symlink, copyFile } from 'node:fs/promises';
import { readFileSync, statSync, existsSync, createWriteStream } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = 'C:/Users/강민균/Desktop/Actorology';
const temp = path.dirname(fileURLToPath(import.meta.url));
const git = args => execFileSync('git', ['-c', 'core.quotepath=false', ...args], { cwd: root, encoding: 'utf8' }).trim();
const hash = f => createHash('sha256').update(readFileSync(path.resolve(root, f))).digest('hex');
const baseline = { branch: git(['branch', '--show-current']), head: git(['rev-parse', 'HEAD']), staged: git(['diff', '--cached', '--name-only']), status: git(['status', '--short', '--untracked-files=all']), diffNameStatus: git(['diff', '--name-status']), diffStat: git(['diff', '--stat']) };
if (baseline.branch !== 'fix/daily-check-encryption-key-init-race-v0.1' || baseline.head !== 'f39312e9487a78bc9e785c6dd564a31731c585d2' || baseline.staged) throw Error('BASELINE_MISMATCH');
baseline.files = git(['ls-files', '--cached', '--others', '--exclude-standard']).split('\n').filter(f => f && existsSync(path.resolve(root, f)) && statSync(path.resolve(root, f)).isFile()).map(f => ({ path: f, sha256: hash(f) }));
baseline.pins = JSON.parse(await readFile(path.join(root, 'artifacts/actor-pilot-independent-final-acceptance/complete-inventory.json'), 'utf8')).sourcePins.map(f => ({ path: f.path, sha256: hash(f.path) }));
await writeFile(path.join(temp, 'soak-baseline.json'), JSON.stringify(baseline, null, 2));
try { await symlink(path.join(root, 'node_modules'), path.join(temp, 'node_modules'), 'junction'); } catch (e) { if (e.code !== 'EEXIST') throw e; }
let test = await readFile(path.join(root, 'tests/pilot-daily-check-rate-limit.integration.test.ts'), 'utf8');
test = test.replaceAll("'../functions/", `'${root}/functions/`)
  .replace('Array.from({ length: 10 }, (_, i) => i + 1)', 'Array.from({ length: 30 }, (_, i) => i + 1)')
  .replace("it.skipIf(mode !== 'SCOPED_DC2')('100-way diagnostic robustness, no data corruption', async () => {", "it.each([1, 2, 3])('100-way diagnostic robustness, no data corruption run %s', async run => {")
  .replace("summarize('100-way-robustness', user, results)", "summarize(`100-way-${run}`, user, results)");
// Original assertions remain intact. Additional envelope validation is required
// because the historical 100-way diagnostic only checked <=1 counts.
test = test.replace('evidence.push(summary);', `evidence.push(summary);
    writeFileSync(${JSON.stringify(path.join(temp, 'checkpoint.json'))}, JSON.stringify({records: evidence, process: {pid:process.pid,uptime:process.uptime(),memoryUsage:process.memoryUsage()}}, null, 2));
    if (/^(20-way-|100-way-)/.test(label)) {
      if (results.some(r => r.status !== 200 || r.timeout) || summary.authoritative !== 1 || summary.canonical !== 1 || summary.candidateOnly || !summary.authorityBeforeCandidate)
        throw Error('BOUNDED_RELIABILITY_STOP:' + label);
    }`);

test=test.replaceAll('post(user, A, {}, ordinal)',"post(user,A,{answers:{...answers,fatigue_current:{responseState:'ANSWERED',value:ordinal%10}}},ordinal)")
 .replace('date: localDateStr(), answers });','date: localDateStr() });')
 .replace('productionId: A, answers });','productionId: A });');
test=test.replace('evidence.push(summary);',`summary.winnerPayloadUnchanged=authoritative.size===1&&authoritative.docs[0].updateTime.toMillis()===authoritative.docs[0].createTime.toMillis();
    const winner=authoritative.docs[0]?.data().answers;
    summary.winnerMatchesOneSubmittedPayload=!!winner&&Array.from({length:10},(_,i)=>JSON.stringify({...answers,fatigue_current:{responseState:'ANSWERED',value:i}})).includes(JSON.stringify(winner));
    // Firestore map field order may differ: compare stable hashes in sorted representation instead.
    const stable=(x:any):string=>x&&typeof x==='object'&&!Array.isArray(x)?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}':JSON.stringify(x);
    summary.winnerMatchesOneSubmittedPayload=!!winner&&Array.from({length:10},(_,i)=>stable({...answers,fatigue_current:{responseState:'ANSWERED',value:i}})).includes(stable(winner));
    if(/^(20-way-|100-way-)/.test(label)&&(!summary.winnerPayloadUnchanged||!summary.winnerMatchesOneSubmittedPayload))throw Error('WINNER_PAYLOAD_INTEGRITY');
    evidence.push(summary);`);
const testFile = path.join(temp, 'bounded.integration.test.ts');
await writeFile(testFile, test);
const config = path.join(temp, 'vitest.config.mjs');
await writeFile(config, `import {defineConfig} from ${JSON.stringify(pathToFileURL(path.join(root, 'node_modules/vitest/dist/config.js')).href)}; export default defineConfig({test:{environment:'node',globals:true,include:[${JSON.stringify(testFile.replaceAll('\\','/'))}],testTimeout:60000,hookTimeout:60000}});`);
let runner = await readFile(path.join(root, 'scripts/daily-check-emulator-run.mjs'), 'utf8');
runner = runner.replace("const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');", `const root = ${JSON.stringify(root)};`)
 .replace("browser ? '--browser-tests' : '--tests'", "'--reliability-tests'");
const build = "run(path.join(root, 'node_modules/typescript/bin/tsc'), ['--project', 'functions/tsconfig.json', '--outDir', path.join(source, 'lib')]);";
if (!runner.includes(build)) throw Error('BUILD_ANCHOR_DRIFT');
runner = runner.replace(build, build + `\n await writeFile(${JSON.stringify(path.join(temp, 'disposable-source.json'))}, JSON.stringify({source}));\n await (await import(${JSON.stringify(pathToFileURL("C:\\Users\\강민균\\AppData\\Local\\Temp\\actorology-create-once-20261002\\instrument.mjs").href)})).instrument(source);`);
runner = `if(process.argv.includes('--reliability-tests')) {
  const {spawnSync}=await import('node:child_process');
  if(process.env.GCLOUD_PROJECT!=='demo-actorology-step2f'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:18080'||process.env.ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE!=='PILOT_IDEMPOTENT_ONLY')throw Error('DEMO_ONLY');
  const r=spawnSync(process.execPath,[${JSON.stringify(path.join(root, 'node_modules/vitest/vitest.mjs'))},'run','--config',${JSON.stringify(config)},'--maxWorkers=1','--bail=1','--testNamePattern=20 concurrent clean identity|100-way diagnostic robustness'],{cwd:${JSON.stringify(root)},env:process.env,stdio:'inherit'});process.exit(r.status??1);
}\n` + runner;
const file = path.join(temp, 'emulator.mjs'); await writeFile(file, runner);
const env = { ...process.env, ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE: 'PILOT_IDEMPOTENT_ONLY', PILOT_LIMITER_RESULT_PATH: path.join(temp, 'http-results.json') }; delete env.GOOGLE_APPLICATION_CREDENTIALS;
const log = createWriteStream(path.join(temp, 'functions-and-test.log'));
const child = spawn(process.execPath, [file], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => {
  const safe = chunk.toString().replace(/Bearer\s+\S+/g, 'Bearer [REDACTED]').replace(/idToken["'=:\s]+[^\s,"}]+/gi, 'idToken:[REDACTED]'); log.write(safe);
  for (const line of safe.split('\n')) if (/LOCAL_FIRST_CONVERGENCE_500|PILOT_LIMITER_EVIDENCE|Test Files|Tests |BOUNDED_RELIABILITY_STOP/.test(line)) console.log(line);
});
const code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', resolve); });
await new Promise(resolve => log.end(resolve));
if (existsSync(path.join(root, 'firestore-debug.log'))) await copyFile(path.join(root, 'firestore-debug.log'), path.join(temp, 'firestore-debug.log'));
const state = JSON.parse(await readFile(path.join(temp, 'disposable-source.json'), 'utf8'));
let restoreCode = 0;
try { execFileSync(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '--project', 'functions/tsconfig.json', '--outDir', path.join(state.source, 'lib')], { cwd: root, stdio: 'inherit' }); } catch (e) { restoreCode = e.status ?? 1; }
const markers = ['__createOnceObservedTransaction', 'LOCAL_CREATE_ONCE_', 'LOCAL_AUTHORITY_TRANSACTION_INVOKED'];
const markersRemaining = ['lib/routes/me.js','lib/dailyCheckCreateOnce.js'].flatMap(f => markers.filter(m => readFileSync(path.join(state.source,f),'utf8').includes(m)));
const functionLog=await readFile(path.join(temp,'functions-and-test.log'),'utf8');
const transactionInvocations=(functionLog.match(/\"event\":\"LOCAL_AUTHORITY_TRANSACTION_INVOKED\"/g)||[]).length;
const alreadyExists=(functionLog.match(/\"event\":\"LOCAL_CREATE_ONCE_ALREADY_EXISTS\"/g)||[]).length;
const createWins=(functionLog.match(/\"event\":\"LOCAL_CREATE_ONCE_WON\"/g)||[]).length;
const otherCreateErrors=(functionLog.match(/\"event\":\"LOCAL_CREATE_ONCE_OTHER_ERROR\"/g)||[]).length;
const logText = await readFile(path.join(temp, 'firestore-debug.log'), 'utf8');
const session = { code, temp, restoreCode, markersRemaining, transactionInvocations, alreadyExists, createWins, otherCreateErrors, lockTimeoutWarningCount: (logText.match(/WARNING: Operation failed: Transaction lock timeout\./g)||[]).length,
  functionalSourceDrift: baseline.pins.filter(f => hash(f.path)!==f.sha256).map(f=>f.path), baselineFileDrift: baseline.files.filter(f => !existsSync(path.resolve(root,f.path))||hash(f.path)!==f.sha256).map(f=>f.path), staged:git(['diff','--cached','--name-only']), head:git(['rev-parse','HEAD']) };
await writeFile(path.join(temp,'session.json'), JSON.stringify(session,null,2)); console.log(JSON.stringify(session));process.exitCode=code||restoreCode||transactionInvocations||markersRemaining.length;
