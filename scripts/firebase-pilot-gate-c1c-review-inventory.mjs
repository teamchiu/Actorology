import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, statSync, readdirSync } from 'node:fs';

const project = 'actorlogy-pilot-kr-01', number = '157749312265', app = '1:157749312265:web:4a1035e9f5fb5dda9c31d8';
const parent = '1034aaaa05baf56dd0a9a9549bd66ccbe973d750';
const branch = 'review/gate-c1c-one-way-app-check-registration-v0.1';
const artifact = 'artifacts/firebase-pilot-gate-c1c-review/gate-c1c-one-way-app-check-registration-review.v0.1.json';
const priorPath = 'artifacts/firebase-pilot-gate-c1b-independent-audit/gate-c1b-independent-external-state-audit.v0.1.json';
const canon = x => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);
const sha = x => createHash('sha256').update(typeof x === 'string' || Buffer.isBuffer(x) ? x : canon(x)).digest('hex');
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
const must = (v, message) => { if (!v) throw Error(message); };
const prior = JSON.parse(git('show', `${parent}:${priorPath}`));
const hashPath = p => statSync(p).isDirectory() ? sha(readdirSync(p).sort().map(n => [n, hashPath(`${p}/${n}`)])) : sha(readFileSync(p));
const hashes = () => Object.fromEntries(Object.keys(prior.dirtyHashes).map(p => [p, hashPath(p)]));
const envHashes = () => Object.fromEntries(Object.keys(prior.envHashes).map(p => [p, sha(readFileSync(p, 'utf8'))]));
must(process.argv[process.argv.indexOf('--project') + 1] === project, 'EXACT_PROJECT');
must(git('rev-parse', 'HEAD') === parent && git('branch', '--show-current') === branch, 'BASELINE');
must(readFileSync('docs/actorlogy/HUMAN-APPROVAL-050_v1.0.0_Gate-C1C-One-Way-App-Check-Registration-Review.md', 'utf8').includes('Status: ACTIVE'), 'APPROVAL');
const resource = `projects/${number}/apps/${app}/recaptchaEnterpriseConfig`;
const encodedResource = resource.split('/').map(encodeURIComponent).join('/');
const r = { authority: 'HUMAN-APPROVAL-050', parent, branch, initialHead: git('rev-parse', 'HEAD'), initialDirty: git('status', '--short'), requestedReferenceDate: '2026-09-11', startedAt: new Date().toISOString(), target: { project, number, app }, priorEvidence: { path: priorPath, sha256: sha(readFileSync(priorPath)), capturedAt: prior.finishedAt }, localBefore: { dirty: hashes(), env: envHashes() }, cloudMutation: false, patchRequests: 0, queries: [], checks: {} };
const require = createRequire(import.meta.url), auth = require('firebase-tools/lib/auth'), { Client } = require('firebase-tools/lib/apiv2');
const account = auth.getProjectDefaultAccount(process.cwd()); must(account, 'ACCOUNT'); auth.setActiveAccount({}, account);
const defs = { su: ['serviceusage', 'v1'], rc: ['recaptchaenterprise', 'v1'], ac: ['firebaseappcheck', 'v1'], rm: ['cloudresourcemanager', 'v1'], fb: ['firebase', 'v1beta1'] };
const clients = Object.fromEntries(Object.entries(defs).map(([k, [host, apiVersion]]) => [k, new Client({ urlPrefix: `https://${host}.googleapis.com`, apiVersion, auth: true })]));
const readAllowed = (c, method, path) => method === 'GET' && (
  c === 'su' && ['recaptchaenterprise.googleapis.com', 'firebaseappcheck.googleapis.com'].some(s => path === `/projects/${project}/services/${s}`) ||
  c === 'rc' && (path === `/projects/${project}/keys` || new RegExp(`^/projects/${number}/keys/[A-Za-z0-9_-]+$`).test(path)) ||
  c === 'ac' && [`/${resource}`, `/${encodedResource}`, `/projects/${number}/services`].includes(path) ||
  c === 'rm' && path === `/projects/${project}` || c === 'fb' && path === `/projects/${project}/webApps`
) || method === 'POST' && c === 'rm' && [`/projects/${project}:getIamPolicy`, `/projects/${project}:testIamPermissions`].includes(path);
async function read(c, method, path, body, queryParams = {}) {
  must(readAllowed(c, method, path), 'READ_ONLY_ALLOWLIST');
  const log = { c, method, path, project, at: new Date().toISOString() }; r.queries.push(log);
  const options = { headers: { 'x-goog-user-project': project }, timeout: 30000, queryParams };
  try { const response = method === 'GET' ? await clients[c].get(path, options) : await clients[c].post(path, body, options); log.status = response.status ?? 200; return response.body; }
  catch (e) { log.status = Number(e.status) || null; throw Error('READ_FAILED'); }
}
async function list(c, path, field) {
  const all = [], tokens = new Set(); let token;
  do { const x = await read(c, 'GET', path, null, { pageSize: '100', ...(token ? { pageToken: token } : {}) }); all.push(...(x[field] ?? [])); token = x.nextPageToken; if (token) { must(!tokens.has(token), 'PAGINATION'); tokens.add(token); } } while (token);
  return all;
}
const check = (name, ok) => { r.checks[name] = Boolean(ok); must(ok, `BLOCK_${name.toUpperCase()}`); };
try {
  check('prior', prior.status === 'PASS' && prior.checks.identity);
  const p = await read('rm', 'GET', `/projects/${project}`), apps = await list('fb', `/projects/${project}/webApps`, 'apps');
  check('identity', p.projectId === project && String(p.projectNumber) === number && p.lifecycleState === 'ACTIVE' && apps.some(a => a.appId === app && a.displayName === 'Actorlogy Pilot Web' && a.state === 'ACTIVE'));
  r.apiStates = {};
  for (const s of ['recaptchaenterprise.googleapis.com', 'firebaseappcheck.googleapis.com']) r.apiStates[s] = (await read('su', 'GET', `/projects/${project}/services/${s}`)).state;
  check('apis', Object.values(r.apiStates).every(s => s === 'ENABLED'));
  const keys = await list('rc', `/projects/${project}/keys`, 'keys'); r.keyCount = keys.length; check('count', keys.length === 1);
  const key = await read('rc', 'GET', `/${keys[0].name}`), w = key.webSettings;
  const keyId = key.name.split('/').at(-1);
  r.key = { suffix: keyId.slice(-6), keyIdHash: sha(keyId), resourceHash: sha(key.name), displayName: key.displayName, webSettings: w, rawHash: sha(key) };
  // Remove full key identifier from the successful GET request ledger; only a hash is persisted.
  for (const q of r.queries) if (q.c === 'rc' && q.path.includes('/keys/')) q.path = `/projects/${number}/keys/LIVE_C1B_KEY_ID`;
  check('key', key.name === keys[0].name && sha(key.name) === prior.key.resourceHash && sha(key) === prior.key.rawHash && key.displayName === 'Actorlogy Pilot Web App Check' && w.integrationType === 'SCORE' && !w.allowAllDomains && !w.allowAmpTraffic && canon([...w.allowedDomains].sort()) === canon([`${project}.firebaseapp.com`, `${project}.web.app`]) && !key.testingOptions && !key.wafSettings && !w.challengeSettings && [undefined, 'CHALLENGE_SECURITY_PREFERENCE_UNSPECIFIED'].includes(w.challengeSecurityPreference));
  const c = await read('ac', 'GET', `/${resource}`), encoded = await read('ac', 'GET', `/${encodedResource}`);
  r.config = { name: c.name, siteKeyPresent: Object.hasOwn(c, 'siteKey'), tokenTtl: c.tokenTtl, minValidScore: c.riskAnalysis?.minValidScore, hash: sha(c) };
  check('config', c.name === resource && !r.config.siteKeyPresent && c.tokenTtl === '3600s' && c.riskAnalysis?.minValidScore === 0.5 && sha(c) === prior.config.rawHash);
  check('urlEncoding', sha(encoded) === sha(c)); r.urlEncoding = { logicalResource: resource, wireResource: encodedResource, independentGetEquivalent: true };
  const services = await list('ac', `/projects/${number}/services`, 'services'); r.enforcement = { count: services.length, hash: sha(services) }; check('enforcement', services.length === 0);
  const policy = await read('rm', 'POST', `/projects/${project}:getIamPolicy`, { options: { requestedPolicyVersion: 3 } });
  const bindings = (policy.bindings ?? []).map(b => ({ role: b.role, conditionHash: b.condition ? sha(b.condition) : null, members: (b.members ?? []).map(sha).sort() })).sort((a, b) => canon(a).localeCompare(canon(b)));
  const managed = (policy.bindings ?? []).flatMap(b => b.members ?? []).filter(m => /^serviceAccount:(?:service-157749312265@gcp-sa-[a-z0-9-]+\.iam\.gserviceaccount\.com|157749312265@cloudservices\.gserviceaccount\.com)$/.test(m)).map(sha).sort();
  r.iam = { policyHash: sha(bindings), fullPolicyHash: sha(policy), boundHash: sha(managed), owner: policy.bindings.some(b => b.role === 'roles/owner' && !b.condition && b.members?.includes(`user:${account.user.email}`)), unboundServiceAccounts: 'UNVERIFIED' };
  check('iam', r.iam.policyHash === prior.iam.policyHash && r.iam.boundHash === prior.iam.boundGoogleManagedIdentitySetHash && r.iam.fullPolicyHash === prior.iam.fullPolicyHash && r.iam.owner);
  const permissions = ['firebaseappcheck.recaptchaEnterpriseConfig.update', 'firebaseappcheck.recaptchaEnterpriseConfig.get', 'firebaseappcheck.services.get', 'recaptchaenterprise.keys.list', 'recaptchaenterprise.keys.get'];
  r.permissions = (await read('rm', 'POST', `/projects/${project}:testIamPermissions`, { permissions })).permissions ?? [];
  check('permission', permissions.every(v => r.permissions.includes(v)));
  r.localAfter = { dirty: hashes(), env: envHashes() }; check('local', canon(r.localBefore) === canon(r.localAfter) && canon(r.localAfter.env) === canon(prior.envHashes));
} catch (e) { r.failure = /^[A-Z_]+$/.test(e.message) ? e.message : 'ERROR_DETAILS_REDACTED'; }
// Redact resource IDs even on a failed GET; retain only exact project and placeholder.
for (const q of r.queries) if (q.c === 'rc' && q.path.includes('/keys/')) q.path = `/projects/${number}/keys/LIVE_C1B_KEY_ID`;
r.finishedAt = new Date().toISOString(); r.preStateStatus = r.failure ? 'BLOCKED' : 'PASS';
mkdirSync('artifacts/firebase-pilot-gate-c1c-review', { recursive: true });
writeFileSync(artifact, JSON.stringify(r, null, 2) + '\n');
console.log(JSON.stringify({ status: r.preStateStatus, checks: r.checks, queries: r.queries.length, failure: r.failure }));
if (r.failure) process.exitCode = 1;
