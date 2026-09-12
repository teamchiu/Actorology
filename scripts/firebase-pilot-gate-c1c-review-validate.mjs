import { readFileSync, statSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import ts from 'typescript';

const parent = '1034aaaa05baf56dd0a9a9549bd66ccbe973d750';
const artifact = 'artifacts/firebase-pilot-gate-c1c-review/gate-c1c-one-way-app-check-registration-review.v0.1.json';
const r = JSON.parse(readFileSync(artifact, 'utf8'));
const canon = x => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);
const sha = x => createHash('sha256').update(typeof x === 'string' || Buffer.isBuffer(x) ? x : canon(x)).digest('hex');
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const manifest = JSON.parse(readFileSync('docs/actorlogy/spec-manifest.json', 'utf8'));
const old = JSON.parse(git('show', `${parent}:docs/actorlogy/spec-manifest.json`));
const prior = JSON.parse(git('show', `${parent}:${r.priorEvidence.path}`));
let checks = 0; const failures = [];
const test = (v, label) => { checks++; if (!v) failures.push(label); };
const resource = 'projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig';
const expectedLogical = `https://firebaseappcheck.googleapis.com/v1/${resource}?updateMask=siteKey`;
const expectedWire = `https://firebaseappcheck.googleapis.com/v1/${resource.split('/').map(encodeURIComponent).join('/')}?updateMask=siteKey`;
function validPlan(p) {
  return p.phase === 'REVIEW_ONLY' && p.status === 'PASS' && p.request.method === 'PATCH' && p.request.executable === false && p.request.resourceName === resource && p.request.logicalUrl === expectedLogical && p.request.wireUrl === expectedWire && p.request.updateMask === 'siteKey' && canon(p.request.body) === canon({ name: resource, siteKey: 'LIVE_C1B_KEY_ID' }) && p.preservation.expectedTokenTtl === '3600s' && p.preservation.expectedMinValidScore === 0.5 && canon(p.preservation.excludedMaskFields) === canon(['tokenTtl', 'riskAnalysis']) && p.dispatch.maximumPatchRequests === 1 && p.dispatch.automaticRetries === 0 && p.dispatch.automaticRedirects === 0 && p.dispatch.writeAheadAttemptRecord && p.dispatch.getAfterEveryResponseOutcome && p.dispatch.resetAttemptCounterForbidden && p.reconciliation.secondPatchAllowed === false && p.reconciliation.exactKey === 'RECONCILED_SUCCESS' && p.reconciliation.absentKey === 'NO_REGISTRATION_CONFIRMED / BLOCK' && p.reconciliation.unexpectedKey === 'CRITICAL_BLOCK' && p.reconciliation.getUnavailable === 'BLOCKED_UNVERIFIED' && p.reconciliation.noSpeculativeRepair && p.oneWay.documentedDelete === false && p.oneWay.exactAbsenceRollbackGuaranteed === false && p.oneWay.executionRiskAcceptanceRequired && p.siteKeyDecision.mustRefetchBeforeExecution && p.permission.required === 'firebaseappcheck.recaptchaEnterpriseConfig.update' && p.permission.tokenVerifierSeparateLaterGate && Object.keys(p.authority).length === 8 && Object.values(p.authority).every(v => v === false);
}
test(validPlan(r.review), 'EXACT_MINIMAL_PLAN');
const mutations = [
  p => { p.request.updateMask = '*'; }, p => { p.request.updateMask = 'siteKey,tokenTtl,riskAnalysis.minValidScore'; },
  p => { p.request.body.tokenTtl = '3600s'; }, p => { p.request.body.siteKey = 'f4ycFF'; },
  p => { p.request.body.name = 'projects/wrong/apps/wrong/recaptchaEnterpriseConfig'; }, p => { p.request.executable = true; },
  p => { p.dispatch.maximumPatchRequests = 2; }, p => { p.dispatch.automaticRetries = 1; },
  p => { p.dispatch.getAfterEveryResponseOutcome = false; }, p => { p.reconciliation.secondPatchAllowed = true; },
  p => { p.oneWay.exactAbsenceRollbackGuaranteed = true; }, p => { p.oneWay.executionRiskAcceptanceRequired = false; },
  p => { p.siteKeyDecision.mustRefetchBeforeExecution = false; }, p => { p.authority['IAM CHANGE AUTHORIZATION'] = true; },
  p => { p.request.wireUrl = expectedWire.replace('157749312265', '000000000000'); },
  p => { p.reconciliation.unexpectedKey = 'RECONCILED_SUCCESS'; }, p => { p.reconciliation.getUnavailable = 'RECONCILED_SUCCESS'; },
  p => { p.permission.tokenVerifierSeparateLaterGate = false; },
];
for (const [i, mutate] of mutations.entries()) { const p = structuredClone(r.review); mutate(p); test(!validPlan(p), `NEGATIVE_PLAN_${i + 1}`); }
test(r.authority === 'HUMAN-APPROVAL-050' && r.parent === parent && r.initialHead === parent, 'AUTHORITY_BASELINE');
test(git('branch', '--show-current') === 'review/gate-c1c-one-way-app-check-registration-v0.1', 'BRANCH');
test(r.preStateStatus === 'PASS' && Object.keys(r.checks).length === 11 && Object.values(r.checks).every(Boolean), 'LIVE_PRE_STATE');
test(r.target.project === 'actorlogy-pilot-kr-01' && r.target.number === '157749312265' && r.target.app === resource.split('/')[3], 'TARGET');
test(r.keyCount === 1 && r.key.resourceHash === prior.key.resourceHash && r.key.rawHash === prior.key.rawHash && r.key.suffix === 'f4ycFF', 'C1B_KEY_FROZEN');
test(r.config.name === resource && !r.config.siteKeyPresent && r.config.tokenTtl === '3600s' && r.config.minValidScore === 0.5 && r.config.hash === prior.config.rawHash && r.enforcement.count === 0, 'CONFIG_ENFORCEMENT');
test(r.urlEncoding.independentGetEquivalent && decodeURIComponent(expectedWire) === expectedLogical, 'ENCODING');
test(r.iam.owner && r.iam.fullPolicyHash === prior.iam.fullPolicyHash && r.iam.boundHash === prior.iam.boundGoogleManagedIdentitySetHash && r.permissions.includes('firebaseappcheck.recaptchaEnterpriseConfig.update'), 'PERMISSION_IAM');
test(r.cloudMutation === false && r.patchRequests === 0, 'MUTATION_ZERO');
const permittedRead = q => q.project === r.target.project && q.status === 200 && (
  q.method === 'GET' && (q.c === 'rm' && q.path === '/projects/actorlogy-pilot-kr-01' || q.c === 'fb' && q.path === '/projects/actorlogy-pilot-kr-01/webApps' || q.c === 'rc' && ['/projects/actorlogy-pilot-kr-01/keys', '/projects/157749312265/keys/LIVE_C1B_KEY_ID'].includes(q.path) || q.c === 'su' && ['recaptchaenterprise.googleapis.com', 'firebaseappcheck.googleapis.com'].some(a => q.path === `/projects/actorlogy-pilot-kr-01/services/${a}`) || q.c === 'ac' && [`/${resource}`, `/${resource.split('/').map(encodeURIComponent).join('/')}`, '/projects/157749312265/services'].includes(q.path)) ||
  q.method === 'POST' && q.c === 'rm' && ['/projects/actorlogy-pilot-kr-01:getIamPolicy', '/projects/actorlogy-pilot-kr-01:testIamPermissions'].includes(q.path)
);
test(r.queries.length >= 11 && r.queries.every(permittedRead), 'READ_ONLY_LEDGER');
for (const q of [{ c: 'ac', method: 'PATCH', path: `/${resource}`, project: r.target.project, status: 200 }, { c: 'rm', method: 'POST', path: '/projects/actorlogy-pilot-kr-01:setIamPolicy', project: r.target.project, status: 200 }, { c: 'rc', method: 'GET', path: '/projects/wrong/keys', project: r.target.project, status: 200 }]) test(!permittedRead(q), 'NEGATIVE_QUERY_ALLOWLIST');
const hashPath = p => statSync(p).isDirectory() ? sha(readdirSync(p).sort().map(n => [n, hashPath(`${p}/${n}`)])) : sha(readFileSync(p));
for (const [p, h] of Object.entries(r.localBefore.dirty)) test(hashPath(p) === h && r.localAfter.dirty[p] === h, `DIRTY_${p}`);
for (const [p, h] of Object.entries(r.localBefore.env)) test(sha(readFileSync(p, 'utf8')) === h && r.localAfter.env[p] === h && prior.envHashes[p] === h, `ENV_${p}`);
const protectedPaths = ['src', 'functions/src', 'tests', 'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc', ':(glob)package*.json', ':(glob)functions/package*.json', ':(glob).env*'];
test(git('diff', '--name-only', parent, 'HEAD', '--', ...protectedPaths) === '', 'COMMITTED_PROTECTED_DIFF');
test(git('diff', '--name-only', parent, '--', ...protectedPaths).split('\n').filter(Boolean).every(p => p === '.env.example'), 'WORKTREE_PROTECTED_DIFF');
test(canon(manifest.implementation_allowlist) === canon(old.implementation_allowlist), 'IMPLEMENTATION_ALLOWLIST_FROZEN');
for (const e of old.document_registry) test(canon(manifest.document_registry.find(n => n.document_id === e.document_id)) === canon(e), `HISTORICAL_${e.document_id}`);
const ids = new Set();
for (const e of manifest.document_registry) { test(!ids.has(e.document_id), `UNIQUE_${e.document_id}`); ids.add(e.document_id); test(sha(readFileSync(e.path)) === e.sha256, `HASH_${e.document_id}`); }
const fresh = manifest.document_registry.filter(e => !old.document_registry.some(p => p.document_id === e.document_id));
test(fresh.length === 19 && fresh.some(e => e.document_id === 'HUMAN-APPROVAL-050'), 'MANIFEST_REGISTRATION');
const keyRecord = JSON.parse(git('show', `${parent}:artifacts/firebase-pilot-gate-c1b-direct-rest/gate-c1b-direct-rest-key-preparation.v0.1.json`));
const fullKey = keyRecord.keyReadBack.resourceName.split('/').at(-1);
test(sha(fullKey) === r.key.keyIdHash, 'KEY_ID_HASH');
const credential = /ya29\.[A-Za-z0-9_-]{10,}|1\/\/[A-Za-z0-9_-]{20,}|AIza[A-Za-z0-9_-]{30,}|-----BEGIN (?:RSA |EC )?PRIVATE KEY-----|Bearer\s+[A-Za-z0-9._-]{15,}|eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}|"(?:access_token|refresh_token|client_secret|authorization|credential)"\s*:\s*"[^"\s]{8,}"/i;
function noMutator(s) {
  let safe = true;
  const visit = n => {
    if (ts.isCallExpression(n)) {
      const callee = n.expression;
      if (ts.isPropertyAccessExpression(callee) && ['patch', 'delete', 'put'].includes(callee.name.text)) safe = false;
      if (ts.isIdentifier(callee) && ['fetch', 'eval'].includes(callee.text)) safe = false;
    }
    ts.forEachChild(n, visit);
  };
  visit(ts.createSourceFile('review.mjs', s, ts.ScriptTarget.Latest, true, ts.ScriptKind.JS));
  return safe;
}
for (const e of fresh) {
  const s = readFileSync(e.path, 'utf8');
  test(!credential.test(s) && !s.includes(fullKey), `CREDENTIAL_KEY_SCAN_${e.document_id}`);
  test(!e.implementation_authority && !e.real_data_authorized && !e.external_change_authority && !e.production_authority, `AUTH_FALSE_${e.document_id}`);
  if (e.path.endsWith('.mjs')) test(noMutator(s), `NO_MUTATION_SOURCE_${e.document_id}`);
}
const approved = new Set(['docs/actorlogy/spec-manifest.json', ...fresh.map(e => e.path)]);
test(git('diff', '--name-only', parent).split('\n').filter(Boolean).every(p => approved.has(p) || p === '.env.example' || p.startsWith('functions/lib/')), 'EXACT_CHANGED_SCOPE');
test(git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean).every(p => approved.has(p) || /^(\.agents\/|agency-agents\/|functions\/lib\/)/.test(p)), 'EXACT_UNTRACKED_SCOPE');
for (const p of manifest.implementation_allowlist) test(manifest.document_registry.some(e => e.path === p), `ALLOWLIST_REGISTERED_${p}`);
console.log(JSON.stringify({ status: failures.length ? 'FAIL' : 'PASS', checks, negativeProbes: mutations.length + 3, failures }, null, 2));
if (failures.length) process.exitCode = 1;
