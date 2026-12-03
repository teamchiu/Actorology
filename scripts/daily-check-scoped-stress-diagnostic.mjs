// Synthetic local diagnostics only; original implementation and timeout unchanged.
import { readFile, writeFile, mkdir, mkdtemp } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import net from 'node:net';
const file = fileURLToPath(import.meta.url);
const root = path.resolve(path.dirname(file), '..');
const directory = path.join(root, 'artifacts/daily-check-scoped-stress-diagnostic');
const trace = path.join(directory, 'local-server-events.jsonl');
const requireFunctions = createRequire(path.join(root, 'functions/package.json'));
const run = async (args, env, name) => {
  const child = spawn(process.execPath, args, { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => {
    output += chunk.toString();
    // Only print lifecycle/test summary; never auth tokens or request payload.
    for (const line of chunk.toString().split('\n')) if (/Test Files|Tests |TimeoutError|LOCAL_COMMAND_FAILED|Script exited|DIAGNOSTIC_PROGRESS/.test(line)) process.stdout.write(line + '\n');
  });
  const code = await new Promise((resolve, reject) => { child.on('error', reject); child.on('close', resolve); });
  await writeFile(path.join(directory, `${name}.log`), output.replace(/Bearer\s+\S+/g, '[REDACTED]'));
  return { code, pid: child.pid };
};
async function ensureFree(port) {
  await new Promise((resolve, reject) => {
    const server = net.createServer(); server.once('error', () => reject(new Error(`PORT_BUSY:${port}`)));
    server.listen(port, '127.0.0.1', () => server.close(resolve));
  });
}
export async function experiments() {
  if (process.env.GCLOUD_PROJECT !== 'demo-actorology-step2f' || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:18080' ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:19099' || process.env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE !== 'SCOPED_DC2') throw new Error('LOCAL_ONLY');
  const { initializeApp } = requireFunctions('firebase-admin/app');
  const { getFirestore } = requireFunctions('firebase-admin/firestore');
  const { getAuth } = requireFunctions('firebase-admin/auth');
  const app = initializeApp({ projectId: 'demo-actorology-step2f' }, 'synthetic-stress-diagnostic');
  const db = getFirestore(app), auth = getAuth(app);
  const built = process.env.DC_DIAGNOSTIC_COMPILED;
  const { dailyCheckId } = requireFunctions(path.join(built, 'dailyCheckIdentity.js'));
  const { decideDailyCheckStorage } = requireFunctions(path.join(built, 'dailyCheckStorageMode.js'));
  const date = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const production = 'demo_project_alpha';
  const api = 'http://127.0.0.1:15001/demo-actorology-step2f/asia-northeast3/api/me/daily-check';
  const answers = { perceivedRecovery: 4, fatigue: 2, mentalTension: 2, energyLevel: 4, focusArea: 'General', sceneDemand: 2 };
  const canonical = () => ({ kind: 'CLIENT_SUBMISSION', contractId: 'ACRDC-001', contractVersion: 'ACRDC-0.1-DRAFT', registryVersion: 'AMR-1.0-DRAFT',
    submissionId: 'synthetic_submission_001', requestedProjectId: production, productionDayKey: date(), questionnaireVersion: 'ASDC-Q-0.1',
    idempotencyKey: 'synthetic-identity-0000001', clientSubmittedAt: new Date().toISOString(),
    responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 480 }] });
  let sequence = 0;
  async function actor() {
    const uid = `synthetic_stress_${Date.now()}_${sequence++}`, email = `${uid}@actorology.invalid`, password = 'Synthetic-Stress-Only!';
    await auth.createUser({ uid, email, password });
    await db.doc(`users/${uid}`).set({ role: 'actor', status: 'approved', productionIds: [production], activeProductionId: production });
    await db.doc(`users/${uid}/consents/v1`).set({ accepted: true, acceptedAt: new Date().toISOString(), consentType: 'daily_check_privacy', consentVersion: 'v1' });
    const response = await fetch('http://127.0.0.1:19099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
    const body = await response.json(); if (!response.ok || !body.idToken) throw new Error('SYNTHETIC_AUTH_FAILED');
    return { uid, token: body.idToken };
  }
  async function post(user, request) {
    const start = Date.now();
    try {
      const response = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}`, 'x-diagnostic-request': request },
        body: JSON.stringify({ productionId: production, date: '1999-01-01', answers, clientCapability: 'daily_check_scoped_identity_v1', canonicalSubmission: canonical() }),
        signal: AbortSignal.timeout(55000) });
      const body = await response.json();
      return { request, start: new Date(start).toISOString(), end: new Date().toISOString(), elapsedMs: Date.now() - start,
        status: response.status, requestId: body.request_id ?? null, code: body.error_code ?? null,
        safeBody: response.status >= 400 ? { error_code: body.error_code, message: body.message, request_id: body.request_id } : { success: body.success, existing: body.existing, identityValid: body.userId === user.uid && body.productionId === production && body.date === body.metrics?.date }, timeout: false };
    } catch (error) { return { request, start: new Date(start).toISOString(), end: new Date().toISOString(), elapsedMs: Date.now() - start, status: null, timeout: error.name === 'TimeoutError', errorClass: error.name }; }
  }
  async function counts(user) {
    const [records, candidates] = await Promise.all([db.collection('checkins').where('userId', '==', user.uid).get(), db.collection('__emulator_canonical_daily_checks').where('authenticatedActorId', '==', user.uid).get()]);
    return { authoritative: records.size, legacy: records.docs.filter(d => !d.id.startsWith('dc2:')).length, scoped: records.docs.filter(d => d.id.startsWith('dc2:')).length, candidates: candidates.size };
  }
  const runs = [];
  async function httpRun(kind, concurrency, round) {
    const user = await actor();
    if (kind === 'existing') { const seed = await post(user, `seed-${round}`); if (seed.status !== 200) throw new Error('APPROVED_SEED_FAILED'); }
    const start = Date.now();
    const requests = await Promise.all(Array.from({ length: concurrency }, (_, i) => post(user, `${kind}-${round}-${concurrency}-${i+1}`)));
    const initial = await counts(user);
    // Observation grace is not a client/test timeout increase; no HTTP retries.
    if (requests.some(r => r.timeout)) await new Promise(resolve => setTimeout(resolve, 10000));
    const final = await counts(user);
    const distribution = { '200': 0, '429': 0, other4xx: 0, '500': 0, other: 0, timeout: 0 };
    for (const r of requests) {
      if (r.timeout) distribution.timeout++; else if ([200,429,500].includes(r.status)) distribution[r.status]++;
      else if (r.status >= 400 && r.status < 500) distribution.other4xx++; else distribution.other++;
    }
    const pass = requests.every(r => [200,429].includes(r.status)) && distribution['200'] > 0 && final.authoritative === 1 && final.scoped === 1 && final.legacy === 0 && final.candidates === 1;
    const result = { kind, round, concurrency, requests, distribution, initial, final, wallMs: Date.now()-start, maxLatencyMs: Math.max(...requests.map(r=>r.elapsedMs)), status: pass ? 'PASS' : 'FAIL' };
    runs.push(result); await writeFile(path.join(directory, 'experiment-results.json'), JSON.stringify({ runs }, null, 2));
    console.log('DIAGNOSTIC_PROGRESS', JSON.stringify({ kind, round, concurrency, distribution, final, status: result.status }));
  }
  // Direct transaction mirrors the route's read-both/redecide/create-one callback; no rate/HTTP/candidate substitution.
  const user = await actor(), day = date();
  const scoped = db.doc(`checkins/${dailyCheckId(user.uid, production, day)}`), legacy = db.doc(`checkins/${user.uid}_${day}`);
  const direct = await Promise.all(Array.from({length:20}, async (_, i) => {
    const start = Date.now(); let attempts = 0;
    try { await db.runTransaction(async tx => {
      attempts++; const [a,b] = await Promise.all([tx.get(scoped),tx.get(legacy)]);
      const decision = decideDailyCheckStorage('SCOPED_DC2', true, a.data(), b.data(), user.uid, production, day);
      if (decision.kind === 'reject') throw new Error(decision.code);
      if (decision.kind === 'existing') return;
      tx.create(scoped, { userId:user.uid,productionId:production,date:day,metrics:{date:day},computedBy:'server' });
    }); return {ordinal:i+1,status:'PASS',attempts,elapsedMs:Date.now()-start}; }
    catch(error) {return {ordinal:i+1,status:'FAIL',attempts,elapsedMs:Date.now()-start,errorClass:error.name,code:error.code,message:error.message};}
  }));
  const directResult = { results:direct, final:await counts(user), candidateApplicable:false, status:direct.every(r=>r.status==='PASS')?'PASS':'FAIL' };
  await writeFile(path.join(directory,'direct-results.json'),JSON.stringify(directResult,null,2));
  for (let round=1;round<=5;round++) await httpRun('fresh',20,round);
  for (let round=1;round<=2;round++) await httpRun('existing',20,round);
  for (let round=1;round<=2;round++) for(const n of [1,2,4,8,12,16,20]) await httpRun('ramp',n,round);
}
if (path.resolve(process.argv[1] ?? '') === file) {
  await mkdir(directory,{recursive:true});
  for(const port of [18080,19099,15001,14400,14500]) await ensureFree(port);
  const base = await run([path.join(root,'scripts/daily-check-emulator-run.mjs')],process.env,'unmodified-original-suite');
  await writeFile(path.join(directory,'clean-start.json'),JSON.stringify({portsFree:true,ports:[18080,19099,15001,14400,14500],original:base},null,2));
  for(const port of [18080,19099,15001,14400,14500]) await ensureFree(port);
  const temporary=await mkdtemp(path.join(tmpdir(),'actorology-stress-diagnostic-'));
  let harness=await readFile(path.join(root,'scripts/daily-check-emulator-run.mjs'),'utf8');
  harness=harness.replace("const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');",`const root = ${JSON.stringify(root)};`);
  harness=`if(process.argv.includes('--tests')) { const {experiments}=await import(${JSON.stringify(pathToFileURL(file).href)}); await experiments(); process.exit(0); }\n`+harness;
  harness=harness.replace("delete env.GOOGLE_APPLICATION_CREDENTIALS;",`delete env.GOOGLE_APPLICATION_CREDENTIALS; env.DC_DIAGNOSTIC_COMPILED=path.join(temp,'functions/lib');`);
  const copied=path.join(temporary,'diagnostic-emulator-run.mjs');await writeFile(copied,harness);
  const env={...process.env,DC_DIAGNOSTIC_ROOT:root,DC_DIAGNOSTIC_TRACE:trace,NODE_OPTIONS:`--require ${JSON.stringify(path.join(root,'scripts/daily-check-scoped-stress-diagnostic-trace.cjs'))}`};
  delete env.GOOGLE_APPLICATION_CREDENTIALS;
  const experiment=await run([copied],env,'instrumented-experiments');
  await writeFile(path.join(directory,'runner-result.json'),JSON.stringify({original:base,experiment,temporary,timeoutUnchanged:55000},null,2));
  console.log('DIAGNOSTIC_PROGRESS',JSON.stringify({original:base.code,experiment:experiment.code}));
}
