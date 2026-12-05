import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { allowed, approval, artifact, assert, branch, c1aArtifact, c1Docs, correctionDocs, fileSha, git, newPaths, original, parent, readJson, root } from './firebase-pilot-gate-c1-review-correction-lib.mjs'
const a=await readJson(artifact),d=await readJson(c1aArtifact),checks=[];const check=(v,c)=>{assert(v,c);checks.push(c)}
check(await git(['branch','--show-current'])===branch,'BRANCH')
check(await git(['rev-parse','HEAD'])===parent||await git(['merge-base','--is-ancestor',parent,'HEAD'])==='', 'PARENT_ANCESTRY')
check((await git(['show','-s','--format=%H',original]))===original,'ORIGINAL_PRESENT')
check((await readFile(path.join(root,approval),'utf8')).includes('Status: ACTIVE'),'APPROVAL_ACTIVE')
check(a.status==='PASS'&&a.authority==='HUMAN-APPROVAL-044'&&a.originalC1Commit===original&&a.c1aCommit===parent,'AUTHORITY')
check(d.status==='PASS'&&d.finalGate==='ELIGIBLE_FOR_GATE_C1_REVIEW_CORRECTION','C1A_PASS')
const e=d.finalEnabledDiscovery;check(e.keys.count===0,'KEY_ZERO');check(e.config.classification==='UNCONFIGURED/EMPTY'&&!e.config.siteKeyPresent&&e.config.tokenTtl==='3600s'&&e.config.minValidScore===0.5,'CONFIG_DEFAULT_EMPTY');check(e.enforcement.services.length===0&&e.enforcement.resourcePolicies.length===0,'ENFORCEMENT_ZERO')
check(Object.values(d.postApiState).every(x=>x==='DISABLED'),'APIS_DISABLED');check(d.preIam.bindingsHash===d.postIam.bindingsHash&&d.preIam.boundGoogleManagedIdentityHashesHash===d.postIam.boundGoogleManagedIdentityHashesHash,'IAM_UNCHANGED');check(d.preIam.serviceAccountList==='UNVERIFIED_HTTP_403','UNBOUND_UNVERIFIED')
check(JSON.stringify(a.restCapability.methods)===JSON.stringify(['batchGet','get','patch'])&&!a.restCapability.deletePresent&&!a.restCapability.exactAbsenceRollbackAvailable,'NO_DELETE')
check(a.defaults.tokenTtl==='3600s'&&a.defaults.tokenTtlRange==='1800s..604800s'&&a.defaults.minValidScore===0.5&&a.defaults.matchesC1A,'DEFAULTS')
check(a.stateModel.stateA==='UNCONFIGURED_APP_CHECK_METADATA'&&a.stateModel.stateB==='CONFIGURED_APP_CHECK_ENTERPRISE_METADATA'&&!a.stateModel.exactAtoBReversalGuaranteed,'STATE_MODEL')
check(a.twoPhasePlan.C1B.appCheckPatch===false&&a.twoPhasePlan.C1B.localEnvChange===false&&a.twoPhasePlan.C1C.separateExplicitOwnerAuthorizationRequired,'PHASE_SPLIT')
check(a.operationalSafeStop.exactMetadataRollback===false&&a.operationalSafeStop.enforcement==='OFF'&&!a.operationalSafeStop.hostingDeploy&&!a.operationalSafeStop.functionsDeploy&&!a.operationalSafeStop.servedSiteKeyUse,'SAFE_STOP')
check(a.keySpec.platform==='WEB'&&a.keySpec.integrationType==='SCORE'&&!a.keySpec.allowAllDomains&&!a.keySpec.localhost&&!a.keySpec.customDomain&&!a.keySpec.challengeConfiguration&&a.keySpec.allowedDomains.length===2,'KEY_SPEC')
check(a.cloudMutationCount===0&&a.hostedE2ECount===0&&Object.values(a.authorities).every(x=>x===false),'AUTHORITY_FALSE')
for(const p of c1Docs){const t=await readFile(path.join(root,p),'utf8');check(t.includes('HAP-044'),'C1_HISTORY_CORRECTED:'+p)}
const protectedPaths=['src','functions/src','tests','firestore.rules','storage.rules','firebase.json','.firebaserc','package.json','package-lock.json','functions/package.json','functions/package-lock.json','.env','.env.pilot','.env.example','.env.development','.env.production','docs/actorlogy/firebase-pilot-gate-c0-implementation-audit','artifacts/firebase-pilot-gate-c0-implementation-audit']
for(const p of protectedPaths)check(!(await git(['diff','--name-only',`${parent}..HEAD`,'--',p])),'FROZEN:'+p)
for(const [p,h] of Object.entries(d.localEnvHashes))check(await fileSha(p)===h,'ENV_PRESERVED:'+p)
const preserved={
  'functions/lib/admin/setClaims.js':'fb7a7d65a1fc4ef5849b191096584e1836f9ed23b17fc97be38bef8afa5fa1bc',
  'functions/lib/admin/setClaims.js.map':'bf3447661a0c508a66bd5fc14b847f1040440fa085e47d958e06552239c5cfb9',
  'functions/lib/index.js':'6e4f5b95f89634692291cc6e9305d11a28fce5f8cb7d19d970042540d6c87207',
  'functions/lib/index.js.map':'71ef44ec967bf03a10a63d8178f36def8500271d3c0056015eff341b088ef933'
};for(const [p,h] of Object.entries(preserved))check(await fileSha(p)===h,'DIRTY_PRESERVED:'+p)
for(const mode of [[`${parent}..HEAD`],['--cached']]){const files=(await git(['diff','--name-only',...mode])).split('\n').filter(Boolean);check(files.every(allowed),'SCOPE')}
const m=await readJson('docs/actorlogy/spec-manifest.json'),ids=m.document_registry.map(x=>x.document_id),ps=m.document_registry.map(x=>x.path);check(new Set(ids).size===ids.length&&new Set(ps).size===ps.length,'MANIFEST_UNIQUE');for(const x of m.document_registry)check(await fileSha(x.path)===x.sha256,'HASH:'+x.document_id)
const entries=m.document_registry.filter(x=>x.document_id==='HUMAN-APPROVAL-044'||x.document_id.startsWith('GATE-C1-CORRECTION-'));check(entries.length===newPaths.length&&entries.every(x=>!x.implementation_authority&&!x.real_data_authorized&&!x.external_change_authority),'MANIFEST_CORRECTION')
const old=JSON.parse(await git(['show',`${parent}:docs/actorlogy/spec-manifest.json`]));check(JSON.stringify(old.implementation_allowlist)===JSON.stringify(m.implementation_allowlist),'ALLOWLIST')
for(const x of old.document_registry){const now=m.document_registry.find(y=>y.document_id===x.document_id),expected={...x};if([...c1Docs,'AGENTS.override.md','docs/actorlogy/CODEX_HANDOFF.md'].includes(x.path))expected.sha256=now?.sha256;check(JSON.stringify(now)===JSON.stringify(expected),'OLD_ENTRY:'+x.document_id)}
check(correctionDocs.length===8,'CORRECTION_DOCS')
console.log(`Gate C1 correction validation PASS (${checks.length} checks including ${m.document_registry.length} hashes)`)
console.log('GATE C1 EXTERNAL APP CHECK CHANGE REVIEW CORRECTION PASS')
