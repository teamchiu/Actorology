#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { assessLocalAuditCheckinRecords, localAuditCheckinIds } from './daily-check-audit-identity.mjs';

const root = process.cwd();
const baseUrl = process.env.ACTOROLOGY_WEB_URL || 'http://127.0.0.1:5173';
const apiBase = process.env.ACTOROLOGY_API_URL || 'http://127.0.0.1:5001/team-chiu-os/asia-northeast3/api';
const authBase = process.env.ACTOROLOGY_AUTH_URL || 'http://127.0.0.1:9099';
const productionId = process.env.ACTOROLOGY_PRODUCTION_ID || 'DEMO_FILM_01';
const password = process.env.ACTOROLOGY_DEMO_PASSWORD || '';
const requestTimeoutMs = Number(process.env.ACTOROLOGY_AUDIT_TIMEOUT_MS || 10000);

const demoAccounts = {
  admin: 'demo.admin@actorology.local',
  staff: 'demo.staff@actorology.local',
  actor: 'demo.actor.ready@actorology.local',
  actorMissing: 'demo.actor.missing@actorology.local',
};

const localAudit = /^(https?:\/\/)?(127\.0\.0\.1|localhost)(:|\/)/.test(apiBase);

if (!password) {
  throw new Error('ACTOROLOGY_DEMO_PASSWORD is required for the local release audit.');
}

const scanRoots = [
  'src/routes/admin',
  'src/routes/staff',
  'src/components/auth',
  'src/components/dashboard',
  'functions/src',
  'docs/qa',
];

const blockedFragments = [
  '占',
  '夷',
  '塋',
  '獄',
  '疫',
  '椰',
  '嚥',
  '筌',
  '沃섎챷',
  '?꾩',
  '?댁',
  '?쇰',
  '諛',
  '臾대',
];

const results = [];

function pass(name, detail = '') {
  results.push({ status: 'PASS', name, detail });
}

function fail(name, detail = '') {
  results.push({ status: 'FAIL', name, detail });
}

async function walk(dir) {
  const absolute = path.join(root, dir);
  let entries = [];
  try {
    entries = await readdir(absolute, { withFileTypes: true });
  } catch {
    return [];
  }

  const files = [];
  for (const entry of entries) {
    const rel = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...await walk(rel));
    } else if (/\.(ts|tsx|md)$/.test(entry.name)) {
      files.push(rel);
    }
  }
  return files;
}

async function scanText() {
  const files = (await Promise.all(scanRoots.map(walk))).flat();
  const hits = [];
  for (const file of files) {
    const text = await readFile(path.join(root, file), 'utf8');
    const lines = text.split(/\r?\n/);
    lines.forEach((line, index) => {
      if (blockedFragments.some((fragment) => line.includes(fragment))) {
        hits.push(`${file}:${index + 1}`);
      }
    });
  }

  if (hits.length) {
    fail('No broken Korean or mojibake in release surfaces', hits.slice(0, 12).join(', '));
  } else {
    pass('No broken Korean or mojibake in release surfaces');
  }
}

async function fetchJson(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    signal: options.signal || AbortSignal.timeout(requestTimeoutMs),
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const bodyText = await response.text();
  let body = null;
  try {
    body = bodyText ? JSON.parse(bodyText) : null;
  } catch {
    body = bodyText;
  }
  if (!response.ok) {
    throw new Error(`${response.status} ${JSON.stringify(body)}`);
  }
  return body;
}

async function fetchResult(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    signal: options.signal || AbortSignal.timeout(requestTimeoutMs),
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { response, body };
}

async function signIn(email) {
  return fetchJson(`${authBase}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=fake`, {
    method: 'POST',
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
}

function currentKstDate() {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function resetLocalAuditCheckin(actorId) {
  if (!localAudit) return false;
  process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080';
  const [{ getApps, initializeApp }, { getFirestore }] = await Promise.all([
    import('firebase-admin/app'),
    import('firebase-admin/firestore'),
  ]);
  const app = getApps().find((candidate) => candidate.name === 'actorology-release-audit')
    ?? initializeApp({ projectId: 'team-chiu-os' }, 'actorology-release-audit');
  const firestore = getFirestore(app);
  const rateLimitKey = createHash('sha256')
    .update(`daily_check_actor:${actorId}`)
    .digest('hex')
    .slice(0, 40);
  await Promise.all([
    ...localAuditCheckinIds(actorId, productionId, currentKstDate())
      .map((id) => firestore.doc(`checkins/${id}`).delete()),
    firestore.doc(`_rate_limits/daily_check_actor_${rateLimitKey}`).delete(),
  ]);
  return true;
}

async function readLocalAuditCheckinState(actorId, date) {
  if (!localAudit) return null;
  process.env.FIRESTORE_EMULATOR_HOST ||= '127.0.0.1:8080';
  const [{ getApps, initializeApp }, { getFirestore }] = await Promise.all([
    import('firebase-admin/app'), import('firebase-admin/firestore'),
  ]);
  const app = getApps().find((candidate) => candidate.name === 'actorology-release-audit')
    ?? initializeApp({ projectId: 'team-chiu-os' }, 'actorology-release-audit');
  const ids = localAuditCheckinIds(actorId, productionId, date);
  const snapshots = await Promise.all(ids.map((id) => getFirestore(app).doc(`checkins/${id}`).get()));
  return { legacy: snapshots[0].exists ? snapshots[0].data() : null,
    scoped: snapshots[1].exists ? snapshots[1].data() : null };
}

async function checkFrontend() {
  const response = await fetch(baseUrl, { signal: AbortSignal.timeout(requestTimeoutMs) });
  if (response.ok) pass('Frontend is reachable', baseUrl);
  else fail('Frontend is reachable', `${response.status} ${baseUrl}`);
}

async function checkAuthAndApi() {
  const adminLogin = await signIn(demoAccounts.admin);
  const staffLogin = await signIn(demoAccounts.staff);
  const actorLogin = await signIn(demoAccounts.actor);
  const freshActorLogin = localAudit ? await signIn(demoAccounts.actorMissing) : actorLogin;
  pass('Demo accounts can sign in');

  const checkEmail = await fetchJson(`${apiBase}/auth/check-email`, {
    method: 'POST',
    body: JSON.stringify({ email: demoAccounts.admin }),
  });
  if (checkEmail?.accepted === true && !('exists' in checkEmail)) pass('Auth email check preserves account privacy');
  else fail('Auth email check works', JSON.stringify(checkEmail));

  const adminHeaders = { Authorization: `Bearer ${adminLogin.idToken}` };
  const staffHeaders = { Authorization: `Bearer ${staffLogin.idToken}` };
  const actorHeaders = { Authorization: `Bearer ${actorLogin.idToken}` };
  const freshActorHeaders = { Authorization: `Bearer ${freshActorLogin.idToken}` };
  const forcedFreshCreate = await resetLocalAuditCheckin(freshActorLogin.localId);

  const growth = await fetchJson(`${apiBase}/me/growth`, { headers: actorHeaders });
  if (typeof growth?.weekStart === 'string' && Array.isArray(growth?.missionCompletions) && Array.isArray(growth?.missionHistory)) {
    pass('Actor private growth loop is available', growth.goal || 'goal not selected');
  } else {
    fail('Actor private growth loop is available', `invalid private growth response: ${JSON.stringify(growth)}`);
  }

  const adminActors = await fetchJson(`${apiBase}/staff/production/${productionId}/checkins`, { headers: adminHeaders });
  const staffActors = await fetchJson(`${apiBase}/staff/production/${productionId}/checkins`, { headers: staffHeaders });
  if (Array.isArray(adminActors) && adminActors.length >= 4) pass('Admin production checkins include actors', `${adminActors.length}`);
  else fail('Admin production checkins include actors', JSON.stringify(adminActors));
  if (Array.isArray(staffActors) && staffActors.length >= 4) pass('Staff production checkins include actors', `${staffActors.length}`);
  else fail('Staff production checkins include actors', JSON.stringify(staffActors));

  const missing = adminActors.filter((item) => item.status === 'MISSING');
  if (missing.length >= 1) pass('Missing actors are visible to operations', `${missing.length}`);
  else fail('Missing actors are visible to operations');

  const firstActor = adminActors.find((item) => item.status !== 'MISSING') ?? adminActors[0];
  if (!firstActor?.actor_id) {
    fail('Actor detail target is available');
    return;
  }

  const trend = await fetchJson(`${apiBase}/staff/actor/${encodeURIComponent(firstActor.actor_id)}/checkins?productionId=${productionId}&days=28`, { headers: adminHeaders });
  if (trend?.count >= 7 && Array.isArray(trend.items)) pass('Actor 28-day trend API works', `${firstActor.actor_name}: ${trend.count}`);
  else fail('Actor 28-day trend API works', JSON.stringify(trend));

  try {
    const dailyCheckRequest = {
      method: 'POST',
      headers: freshActorHeaders,
      body: JSON.stringify({
        productionId,
        clientCapability: 'daily_check_scoped_identity_v1',
        answers: {
          perceivedRecovery: 4,
          fatigue: 2,
          mentalTension: 2,
          energyLevel: 4,
          focusArea: '전신',
          sceneDemand: 3,
        },
      }),
    };
    const { response: actorPostResponse, body: actorPost } = await fetchResult(`${apiBase}/me/daily-check`, dailyCheckRequest);
    if (actorPostResponse.ok && actorPost?.success === true) {
      pass('Actor Daily Check creates a new Firestore record', actorPost.date);
      if (actorPost.userId === freshActorLogin.localId && actorPost.productionId === productionId &&
          actorPost.date === currentKstDate() && actorPost.metrics?.date === actorPost.date) {
        pass('Actor Daily Check response identity matches request and server date');
      } else {
        fail('Actor Daily Check response identity matches request and server date');
      }
      const storage = await readLocalAuditCheckinState(freshActorLogin.localId, actorPost.date);
      if (storage) {
        const mode = process.env.ACTOROLOGY_DAILY_CHECK_STORAGE_MODE || 'LEGACY_COMPAT';
        if (assessLocalAuditCheckinRecords(mode, storage.legacy, storage.scoped,
          freshActorLogin.localId, productionId, actorPost.date) === 'PASS') {
          pass('Actor Daily Check phase-aware authoritative storage', mode);
        } else {
          fail('Actor Daily Check phase-aware authoritative storage', `${mode}: legacy=${Boolean(storage.legacy)}, scoped=${Boolean(storage.scoped)}`);
        }
        if (mode === 'ROLLING_COMPAT' || mode === 'SCOPED_DC2') {
          const oldClientRequest = { ...dailyCheckRequest, body: JSON.stringify({
            ...JSON.parse(dailyCheckRequest.body), clientCapability: undefined,
          }) };
          const { response: staleResponse, body: staleBody } = await fetchResult(`${apiBase}/me/daily-check`, oldClientRequest);
          const afterStale = await readLocalAuditCheckinState(freshActorLogin.localId, actorPost.date);
          if (staleResponse.status === 503 && staleBody?.error_code === 'CLIENT_UPGRADE_REQUIRED' &&
            !afterStale?.legacy && Boolean(afterStale?.scoped)) {
            pass('Stale old client cannot create a duplicate authoritative record');
          } else {
            fail('Stale old client cannot create a duplicate authoritative record', `${staleResponse.status} ${JSON.stringify(staleBody)}`);
          }
        }
      }
      const { response: retryResponse, body: retryBody } = await fetchResult(`${apiBase}/me/daily-check`, dailyCheckRequest);
      if (retryResponse.ok && retryBody?.success === true && retryBody?.existing === true &&
          retryBody.userId === actorPost.userId && retryBody.productionId === actorPost.productionId &&
          retryBody.date === actorPost.date && JSON.stringify(retryBody.metrics) === JSON.stringify(actorPost.metrics)) {
        pass('Actor Daily Check retry is idempotent', 'existing record acknowledged');
      } else {
        fail('Actor Daily Check retry is idempotent', `${retryResponse.status} ${JSON.stringify(retryBody)}`);
      }
    } else if (!forcedFreshCreate && actorPostResponse.status === 409 && actorPost?.message === 'DAILY_CHECK_ALREADY_EXISTS') {
      pass('Actor Daily Check enforces one immutable record per day', 'existing record');
    } else {
      fail('Actor Daily Check creates a new Firestore record', `${actorPostResponse.status} ${JSON.stringify(actorPost)}`);
    }
  } finally {
    if (forcedFreshCreate) await resetLocalAuditCheckin(freshActorLogin.localId);
  }
}

async function main() {
  console.log('[release-audit] ACTOROLOGY local release audit');
  console.log(`[release-audit] web=${baseUrl}`);
  console.log(`[release-audit] api=${apiBase}`);
  await scanText();
  try {
    await checkFrontend();
  } catch (error) {
    fail('Frontend is reachable', error.message);
  }
  try {
    await checkAuthAndApi();
  } catch (error) {
    fail('Auth/API release flow', error.message);
  }

  const failed = results.filter((item) => item.status === 'FAIL');
  for (const item of results) {
    const suffix = item.detail ? ` - ${item.detail}` : '';
    console.log(`[${item.status}] ${item.name}${suffix}`);
  }

  if (failed.length) {
    console.error(`[release-audit] FAILED ${failed.length}/${results.length}`);
    process.exit(1);
  }

  console.log(`[release-audit] PASS ${results.length}/${results.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
