// Diagnostic-only synthetic HTTP reproduction. Never imported by production runtime.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const requireFunctions = createRequire(new URL('../functions/package.json', import.meta.url));
const { initializeApp } = requireFunctions('firebase-admin/app');
const { getFirestore } = requireFunctions('firebase-admin/firestore');
const { getAuth } = requireFunctions('firebase-admin/auth');
if (process.env.GCLOUD_PROJECT !== 'demo-actorology-step2f' || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:18080' ||
    process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:19099' || process.env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE !== 'SCOPED_DC2') throw Error('LOCAL_EMULATOR_ONLY');
const app = initializeApp({ projectId: 'demo-actorology-step2f' }, 'reconstruction-worker');
const db = getFirestore(app), auth = getAuth(app);
const output = process.env.DC_RECON_RESULT;
if (!output) throw Error('MISSING_DIAGNOSTIC_OUTPUT');
const production = 'demo_project_alpha';
const date = () => new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
const api = 'http://127.0.0.1:15001/demo-actorology-step2f/asia-northeast3/api/me/daily-check';
const answers = { perceivedRecovery: 4, fatigue: 2, mentalTension: 2, energyLevel: 4, focusArea: 'General', sceneDemand: 2 };
const canonical = () => ({ kind: 'CLIENT_SUBMISSION', contractId: 'ACRDC-001', contractVersion: 'ACRDC-0.1-DRAFT', registryVersion: 'AMR-1.0-DRAFT',
  submissionId: 'synthetic_submission_001', requestedProjectId: production, productionDayKey: date(), questionnaireVersion: 'ASDC-Q-0.1',
  idempotencyKey: 'synthetic-identity-0000001', clientSubmittedAt: new Date().toISOString(),
  responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'ANSWERED', value: 480 }] });
let sequence = 0;
const report = { schemaVersion: '0.1', kind: 'synthetic-emulator-reconstruction', session: process.env.DC_RECON_SESSION, startedAt: new Date().toISOString(), iterations: [], failure: null };
const save = () => fs.writeFileSync(output, JSON.stringify(report, null, 2));
async function actor() {
  const uid = `synthetic_recon_${Date.now()}_${process.pid}_${sequence++}`;
  const email = `${uid}@actorology.invalid`, password = 'Synthetic-Reconstruction-Only!';
  await auth.createUser({ uid, email, password });
  await db.doc(`users/${uid}`).set({ role: 'actor', status: 'approved', productionIds: [production], activeProductionId: production });
  await db.doc(`users/${uid}/consents/v1`).set({ accepted: true, acceptedAt: new Date().toISOString(), consentType: 'daily_check_privacy', consentVersion: 'v1' });
  const response = await fetch('http://127.0.0.1:19099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }) });
  const body = await response.json(); if (!response.ok || !body.idToken) throw Error('SYNTHETIC_AUTH_FAILED');
  return { uid, token: body.idToken };
}
async function post(user, ordinal) {
  const start = Date.now();
  try {
    const response = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${user.token}`, 'x-diagnostic-request': `ordinal-${ordinal}` },
      body: JSON.stringify({ productionId: production, date: '1999-01-01', answers, clientCapability: 'daily_check_scoped_identity_v1', canonicalSubmission: canonical() }),
      signal: AbortSignal.timeout(55000) });
    const body = await response.json();
    return { ordinal, start: new Date(start).toISOString(), end: new Date().toISOString(), elapsedMs: Date.now()-start,
      status: response.status, code: body.error_code ?? null, safeResponse: response.status >= 400 ? { error_code: body.error_code ?? null, request_id: body.request_id ?? null } :
        { success: body.success, existing: body.existing, identityMatches: body.userId === user.uid && body.productionId === production && body.date === body.metrics?.date } };
  } catch(error) { return { ordinal, start: new Date(start).toISOString(), end: new Date().toISOString(), elapsedMs: Date.now()-start,
    status: null, timeout: error.name === 'TimeoutError', errorClass: error.name }; }
}
async function postcondition(uid) {
  const [records, candidates] = await Promise.all([db.collection('checkins').where('userId','==',uid).get(),
    db.collection('__emulator_canonical_daily_checks').where('authenticatedActorId','==',uid).get()]);
  const limiterKey = createHash('sha256').update(`daily_check_actor:${uid}`).digest('hex').slice(0,40);
  const limiter = await db.doc(`_rate_limits/daily_check_actor_${limiterKey}`).get();
  return { authoritativeCount: records.size, scopedCount: records.docs.filter(d=>d.id.startsWith('dc2:')).length,
    legacyCount: records.docs.filter(d=>!d.id.startsWith('dc2:')).length, candidateCount: candidates.size,
    authoritative: records.docs.map(d=>({ id:d.id, productionId:d.get('productionId'), date:d.get('date'), createTime:d.createTime?.toDate().toISOString() })),
    candidates: candidates.docs.map(d=>({ id:d.id, createTime:d.createTime?.toDate().toISOString() })),
    limiter: limiter.exists ? { count:limiter.get('count'), lockedUntil:limiter.get('lockedUntil'), windowStart:limiter.get('windowStart') } : null };
}
async function portOpen(port) { try { const s = await import('node:net'); return await new Promise(resolve=>{ const c=s.connect(port,'127.0.0.1'); c.once('connect',()=>{c.destroy();resolve(true)}); c.once('error',()=>resolve(false)); setTimeout(()=>{c.destroy();resolve(false)},1000); }); } catch { return false; } }
try {
  const rounds = Number(process.env.DC_RECON_ROUNDS || 1);
  for(let iteration=1;iteration<=rounds;iteration++) {
    const user = await actor(), started=Date.now();
    const requests = await Promise.all(Array.from({length:20},(_,i)=>post(user,i+1)));
    const state = await postcondition(user.uid);
    const distribution = { '200':requests.filter(r=>r.status===200).length, '429':requests.filter(r=>r.status===429).length,
      '500':requests.filter(r=>r.status===500).length, timeout:requests.filter(r=>r.timeout).length,
      other:requests.filter(r=>![200,429,500].includes(r.status)&&!r.timeout).length };
    const latencies=requests.map(r=>r.elapsedMs).sort((a,b)=>a-b);
    const pass=distribution['200']>0&&distribution['500']===0&&distribution.timeout===0&&distribution.other===0&&
      state.authoritativeCount===1&&state.scopedCount===1&&state.legacyCount===0&&state.candidateCount===1&&
      new Date(state.authoritative[0].createTime)<=new Date(state.candidates[0].createTime);
    const result={iteration, startedAt:new Date(started).toISOString(), durationMs:Date.now()-started, uid:user.uid, distribution,
      latencyMs:{min:latencies[0],median:latencies[9],p95:latencies[18],max:latencies[19]}, postcondition:state, requests, pass};
    report.iterations.push(result); save();
    console.log('RECON_PROGRESS',JSON.stringify({session:report.session,iteration,distribution,latency:result.latencyMs,pass}));
    if(!pass) {
      report.failure={iteration, capturedAt:new Date().toISOString(), ports:{functions:await portOpen(15001),firestore:await portOpen(18080),auth:await portOpen(19099)},
        postconditionAfterFailure:await postcondition(user.uid)};
      save(); break;
    }
  }
  report.finishedAt=new Date().toISOString(); report.status=report.failure?'FAIL':'PASS'; save();
  if(report.failure) process.exitCode=2;
} catch(error) { report.failure={phase:'worker',errorClass:error.name,message:error.message,at:new Date().toISOString(),
  ports:{functions:await portOpen(15001),firestore:await portOpen(18080),auth:await portOpen(19099)}}; report.status='FAIL'; save(); process.exitCode=2; }
