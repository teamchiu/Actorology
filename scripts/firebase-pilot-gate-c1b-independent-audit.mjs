import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, statSync, readdirSync } from 'node:fs';

const project = 'actorlogy-pilot-kr-01', number = '157749312265';
const app = '1:157749312265:web:4a1035e9f5fb5dda9c31d8';
const baseline = 'e09f1ff196d241cdf42b871b0a342afb242ea542';
const out = 'artifacts/firebase-pilot-gate-c1b-independent-audit/gate-c1b-independent-external-state-audit.v0.1.json';
const canon = x => JSON.stringify(x, (_, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v);
const hash = x => createHash('sha256').update(typeof x === 'string' || Buffer.isBuffer(x) ? x : canon(x)).digest('hex');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const old = JSON.parse(git('show', `${baseline}:artifacts/firebase-pilot-gate-c1b-direct-rest/gate-c1b-direct-rest-key-preparation.v0.1.json`));
const assert = (v, code) => { if (!v) throw new Error(code); };
assert(process.argv.includes('--project') && process.argv[process.argv.indexOf('--project') + 1] === project, 'EXACT_PROJECT_REQUIRED');
assert(git('branch', '--show-current') === 'audit/gate-c1b-independent-external-state-v0.1', 'BRANCH');
assert(readFileSync('docs/actorlogy/HUMAN-APPROVAL-049_v1.0.0_Gate-C1B-Independent-External-State-Audit.md', 'utf8').includes('Status: ACTIVE'), 'APPROVAL');
const protectedPaths = ['src', 'functions/src', 'tests', 'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc', ':(glob)package*.json', ':(glob)functions/package*.json', ':(glob).env*'];
const fileHash = p => statSync(p).isDirectory() ? hash(readdirSync(p).sort().map(n => [n, fileHash(`${p}/${n}`)])) : hash(readFileSync(p));
const snapshot = () => Object.fromEntries(git('ls-files', '-m', '-o', '--exclude-standard', '-z').split('\0').filter(Boolean).filter(p => /^(\.env|functions\/lib\/|\.agents\/|agency-agents\/)/.test(p)).map(p => [p, fileHash(p)]));
const result = { authority: 'HUMAN-APPROVAL-049', baseline, head: git('rev-parse', 'HEAD'), branch: git('branch', '--show-current'), startedAt: new Date().toISOString(), target: { project, number, app }, initialDirty: git('status', '--short'), dirtyHashes: snapshot(), requests: [], checks: {}, cloudMutation: false, limitations: [] };
const check = (name, ok) => { result.checks[name] = Boolean(ok); };
const req = createRequire(import.meta.url), auth = req('firebase-tools/lib/auth'), { Client } = req('firebase-tools/lib/apiv2');
const account = auth.getProjectDefaultAccount(process.cwd());
assert(account, 'ACCOUNT_REQUIRED'); auth.setActiveAccount({}, account);
const configPath = `/projects/${number}/apps/${app}/recaptchaEnterpriseConfig`;
const definitions = {
  rm: ['https://cloudresourcemanager.googleapis.com', 'v1'], su: ['https://serviceusage.googleapis.com', 'v1'],
  fb: ['https://firebase.googleapis.com', 'v1beta1'], rc: ['https://recaptchaenterprise.googleapis.com', 'v1'],
  ac: ['https://firebaseappcheck.googleapis.com', 'v1'], log: ['https://logging.googleapis.com', 'v2'],
};
const clients = Object.fromEntries(Object.entries(definitions).map(([k, [urlPrefix, apiVersion]]) => [k, new Client({ urlPrefix, apiVersion, auth: true })]));
const allowed = (c, method, p) => method === 'GET' && (
  c === 'rm' && p === `/projects/${project}` ||
  c === 'su' && ['recaptchaenterprise.googleapis.com', 'firebaseappcheck.googleapis.com'].some(a => p === `/projects/${project}/services/${a}`) ||
  c === 'fb' && p === `/projects/${project}/webApps` ||
  c === 'rc' && (p === `/projects/${project}/keys` || new RegExp(`^/projects/${number}/keys/[A-Za-z0-9_-]+$`).test(p)) ||
  c === 'ac' && (p === configPath || p === `/projects/${number}/services`)
) || method === 'POST' && (c === 'rm' && p === `/projects/${project}:getIamPolicy` || c === 'log' && p === '/entries:list');
async function call(c, method, p, body, queryParams = {}) {
  assert(allowed(c, method, p), 'READ_ONLY_ALLOWLIST_DENIED');
  const entry = { service: c, method, pathHash: hash(p), targetProject: project, at: new Date().toISOString() };
  result.requests.push(entry);
  const options = { headers: { 'x-goog-user-project': project }, timeout: 30000, queryParams };
  try { const response = method === 'GET' ? await clients[c].get(p, options) : await clients[c].post(p, body, options); entry.status = response.status; return response.body; }
  catch (e) { entry.status = Number(e.status) || null; throw Error('READ_REQUEST_FAILED'); }
}
async function pages(c, p, field) {
  const all = [], seen = new Set(); let token;
  do { const x = await call(c, 'GET', p, null, { pageSize: '100', ...(token ? { pageToken: token } : {}) }); all.push(...(x[field] ?? [])); token = x.nextPageToken; if (token) { assert(!seen.has(token), 'PAGINATION_CYCLE'); seen.add(token); } } while (token);
  return all;
}
try {
  const p = await call('rm', 'GET', `/projects/${project}`);
  const apps = await pages('fb', `/projects/${project}/webApps`, 'apps');
  check('identity', p.projectId === project && String(p.projectNumber) === number && p.lifecycleState === 'ACTIVE' && apps.some(a => a.appId === app && a.displayName === 'Actorlogy Pilot Web' && a.state === 'ACTIVE'));
  assert(result.checks.identity, 'WRONG_TARGET_BLOCK');
  result.apiStates = {};
  for (const api of ['recaptchaenterprise.googleapis.com', 'firebaseappcheck.googleapis.com']) result.apiStates[api] = (await call('su', 'GET', `/projects/${project}/services/${api}`)).state;
  check('apisEnabled', Object.values(result.apiStates).every(s => s === 'ENABLED'));
  assert(result.checks.apisEnabled, 'API_STATE_BLOCK');
  const keys = await pages('rc', `/projects/${project}/keys`, 'keys');
  result.keyCount = keys.length; check('oneKey', keys.length === 1); assert(keys.length === 1, 'KEY_COUNT_BLOCK');
  const key = await call('rc', 'GET', `/${keys[0].name}`), w = key.webSettings;
  result.key = { resourceHash: hash(key.name), suffix: key.name.slice(-6), displayName: key.displayName, webSettings: w, testingOptionsPresent: Object.hasOwn(key, 'testingOptions'), wafSettingsPresent: Object.hasOwn(key, 'wafSettings'), androidSettingsPresent: Object.hasOwn(key, 'androidSettings'), iosSettingsPresent: Object.hasOwn(key, 'iosSettings'), rawHash: hash(key) };
  check('keyIdentity', key.name === keys[0].name && hash(key.name) === 'd2d037afb0453d7ee23d9ffa94cad5742365a69cf821bb2c8940e649659e1f28' && key.name === old.keyReadBack.resourceName);
  check('keySpec', key.displayName === 'Actorlogy Pilot Web App Check' && w?.integrationType === 'SCORE' && !result.key.androidSettingsPresent && !result.key.iosSettingsPresent && (w.allowAllDomains === undefined || w.allowAllDomains === false) && (w.allowAmpTraffic === undefined || w.allowAmpTraffic === false) && !result.key.testingOptionsPresent && !result.key.wafSettingsPresent && !Object.hasOwn(w, 'challengeSettings') && [undefined, 'CHALLENGE_SECURITY_PREFERENCE_UNSPECIFIED'].includes(w.challengeSecurityPreference));
  check('domains', canon([...(w?.allowedDomains ?? [])].sort()) === canon([`${project}.web.app`, `${project}.firebaseapp.com`].sort()));
  result.provenance = { historicalLivePreCreateCount: old.livePreCreate.keyCount, historicalCreatePostCount: old.createPostCount, historicalPostCount: old.finalKeyCount, currentCount: keys.length, historicalArtifactHash: hash(git('show', `${baseline}:artifacts/firebase-pilot-gate-c1b-direct-rest/gate-c1b-direct-rest-key-preparation.v0.1.json`)) };
  check('provenance', old.livePreCreate.keyCount === 0 && old.createPostCount === 1 && old.finalKeyCount === 1 && old.createHttpResult === 'SUCCESS_KEY_RESPONSE');
  const cfg = await call('ac', 'GET', configPath);
  result.config = { siteKeyPresent: Object.hasOwn(cfg, 'siteKey'), tokenTtl: cfg.tokenTtl, minValidScore: cfg.riskAnalysis?.minValidScore, rawHash: hash(cfg) };
  check('config', !result.config.siteKeyPresent && cfg.tokenTtl === '3600s' && cfg.riskAnalysis?.minValidScore === 0.5 && hash(cfg) === old.finalConfig.rawHash);
  const services = await pages('ac', `/projects/${number}/services`, 'services');
  result.enforcement = { count: services.length, records: services.map(s => ({ resourceHash: hash(s.name), enforcementMode: s.enforcementMode ?? null, rawHash: hash(s) })) };
  check('enforcement', services.length === 0 || services.every(s => s.enforcementMode === 'OFF'));
  const policy = await call('rm', 'POST', `/projects/${project}:getIamPolicy`, { options: { requestedPolicyVersion: 3 } });
  const bindings = (policy.bindings ?? []).map(b => ({ role: b.role, conditionHash: b.condition ? hash(b.condition) : null, members: (b.members ?? []).map(hash).sort() })).sort((a,b) => canon(a).localeCompare(canon(b)));
  const managed = (policy.bindings ?? []).flatMap(b => b.members ?? []).filter(m => /^serviceAccount:(?:service-157749312265@gcp-sa-[a-z0-9-]+\.iam\.gserviceaccount\.com|157749312265@cloudservices\.gserviceaccount\.com)$/.test(m)).map(hash).sort();
  result.iam = { bindings, policyHash: hash(bindings), fullPolicyHash: hash(policy), boundGoogleManagedIdentitySetHash: hash(managed), boundCount: managed.length, owner: policy.bindings?.some(b => b.role === 'roles/owner' && !b.condition && b.members?.includes(`user:${account.user.email}`)), unboundServiceAccounts: 'UNVERIFIED' };
  check('iam', hash(bindings) === old.preIam.policyHash && hash(bindings) === old.finalIam.policyHash && hash(managed) === old.preIam.boundGoogleManagedIdentitySetHash && hash(managed) === old.finalIam.boundGoogleManagedIdentitySetHash);
  result.limitations.push('UNBOUND_SERVICE_ACCOUNT_SIDE_EFFECT = UNVERIFIED; no separate service-account inventory requested. Bound identities and policy verified; historical auditConfigs/etag comparison unavailable.');
  const events = []; let token; const seen = new Set();
  const filter = `timestamp>="${old.startedAt}" AND protoPayload.serviceName="recaptchaenterprise.googleapis.com" AND (protoPayload.methodName="google.cloud.recaptchaenterprise.v1.RecaptchaEnterpriseService.CreateKey" OR protoPayload.methodName="google.cloud.recaptchaenterprise.v1.RecaptchaEnterpriseService.DeleteKey")`;
  do {
    const x = await call('log', 'POST', '/entries:list', { resourceNames: [`projects/${project}`], filter, orderBy: 'timestamp desc', pageSize: 100, ...(token ? { pageToken: token } : {}) });
    events.push(...(x.entries ?? []).map(e => ({ timestamp: e.timestamp ?? e.receiveTimestamp, method: e.protoPayload?.methodName?.endsWith('CreateKey') ? 'CreateKey' : 'DeleteKey', status: e.protoPayload?.status?.code ?? 0, resourceHash: e.protoPayload?.resourceName ? hash(e.protoPayload.resourceName) : null })));
    token = x.nextPageToken; if (token) { assert(!seen.has(token), 'LOG_PAGINATION_CYCLE'); seen.add(token); }
  } while (token);
  result.activity = { since: old.startedAt, events, classification: events.some(e => e.method === 'CreateKey' && e.status === 0) ? 'SUCCESS_EVENT_OBSERVED' : 'LOG_VISIBILITY_DELAY' };
  for (const e of events) e.resourceConsistency = e.resourceHash === result.key.resourceHash ? 'EXACT_KEY' : [hash(`projects/${project}`), hash(`projects/${number}`)].includes(e.resourceHash) ? 'EXACT_PARENT_PROJECT_ONLY' : 'UNEXPECTED_RESOURCE';
  check('activity', !events.some(e => e.method === 'DeleteKey') && events.filter(e => e.method === 'CreateKey' && e.status === 0).every(e => e.resourceConsistency !== 'UNEXPECTED_RESOURCE' && Date.parse(e.timestamp) >= Date.parse(old.createStartedAt) && Date.parse(e.timestamp) <= Date.parse(old.finishedAt)) && events.filter(e => e.method === 'CreateKey' && e.status === 0).length <= 1);
  if (events.some(e => e.resourceConsistency === 'EXACT_PARENT_PROJECT_ONLY')) result.limitations.push('CreateKey Admin Activity resourceName identifies the exact parent project, not the key. Successful event timing matches HAP-048; key-level identity is independently established by current LIST/GET and frozen response. Initial strict key-hash comparison flagged this representation difference; no Cloud correction performed.');
  if (!events.length) result.limitations.push('LOG_VISIBILITY_DELAY; complete paginated query returned zero events; live LIST/GET is primary evidence.');
  result.committedFunctionalDiff = git('diff', '--name-only', baseline, 'HEAD', '--', ...protectedPaths);
  result.worktreeFunctionalDiff = git('diff', '--name-only', baseline, '--', ...protectedPaths);
  result.envHashes = Object.fromEntries(Object.keys(old.finalEnvHashes).map(p => [p, hash(readFileSync(p, 'utf8'))]));
  check('functional', result.committedFunctionalDiff === '' && result.worktreeFunctionalDiff.split('\n').filter(Boolean).every(p => p === '.env.example'));
  check('envUnchanged', canon(result.envHashes) === canon(old.finalEnvHashes));
  check('dirtyPreserved', canon(snapshot()) === canon(result.dirtyHashes));
} catch (e) { result.failure = /^[A-Z_]+$/.test(e.message) ? e.message : 'ERROR_DETAILS_REDACTED'; }
result.finishedAt = new Date().toISOString();
result.status = !result.failure && Object.values(result.checks).every(Boolean) ? 'PASS' : 'BLOCKED';
mkdirSync('artifacts/firebase-pilot-gate-c1b-independent-audit', { recursive: true });
writeFileSync(out, JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ status: result.status, checks: result.checks, failure: result.failure, requests: result.requests.length }));
if (result.status !== 'PASS') process.exitCode = 1;
