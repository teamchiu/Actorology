import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
const project='actorlogy-pilot-kr-01',number='157749312265',apis=['recaptchaenterprise.googleapis.com','firebaseappcheck.googleapis.com']
const i=process.argv.indexOf('--project');if(i<0||process.argv[i+1]!==project)throw new Error('EXACT_PROJECT_REQUIRED')
const file='artifacts/firebase-pilot-gate-c1b-key-preparation/gate-c1b-enterprise-key-preparation.v0.1.json'
const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v)
const hash=x=>createHash('sha256').update(typeof x==='string'?x:canonical(x)).digest('hex')
const require=createRequire(import.meta.url),auth=require('firebase-tools/lib/auth'),{Client}=require('firebase-tools/lib/apiv2')
const account=auth.getProjectDefaultAccount(process.cwd());if(!account)throw new Error('NO_ACCOUNT');auth.setActiveAccount({},account)
const su=new Client({urlPrefix:'https://serviceusage.googleapis.com',apiVersion:'v1',auth:true}),rm=new Client({urlPrefix:'https://cloudresourcemanager.googleapis.com',apiVersion:'v1',auth:true}),headers={'x-goog-user-project':project}
const states={};for(const api of apis)states[api]=(await su.get(`/projects/${number}/services/${api}`,{headers})).body.state
if(!Object.values(states).every(x=>x==='DISABLED'))throw new Error('API_RECOVERY_NOT_CONFIRMED')
const p=(await rm.post(`/projects/${project}:getIamPolicy`,{options:{requestedPolicyVersion:3}},{headers})).body
const normalized=(p.bindings??[]).map(b=>({role:b.role,conditionHash:b.condition?hash(b.condition):null,members:(b.members??[]).map(hash).sort()})).sort((a,b)=>canonical(a).localeCompare(canonical(b)))
const gm=(p.bindings??[]).flatMap(b=>b.members??[]).filter(x=>/^serviceAccount:(?:service-157749312265@gcp-sa-|157749312265@cloudservices)/.test(x)).map(hash).sort()
const a=JSON.parse(await readFile(file,'utf8'))
const postIam={policyHash:hash(normalized),boundGoogleManagedIdentitySetHash:hash(gm),boundGoogleManagedIdentityCount:gm.length}
if(postIam.policyHash!==a.preIam.policyHash||postIam.boundGoogleManagedIdentitySetHash!==a.preIam.boundGoogleManagedIdentitySetHash)throw new Error('IAM_SIDE_EFFECT_DETECTED')
for(const [name,before] of Object.entries(a.preEnvHashes)){const after=hash(await readFile(name,'utf8'));if(after!==before)throw new Error(`ENV_CHANGED:${name}`)}
a.status='BLOCKED_ROLLED_BACK';a.finalGate='NOT_ELIGIBLE_FOR_INDEPENDENT_GATE_C1B_AUDIT';a.failureDisposition='NO_RETRY_WITHOUT_NEW_PRODUCT_OWNER_CORRECTION_AUTHORIZATION'
a.recovery={completedAt:new Date().toISOString(),method:'EXACT_SERVICE_USAGE_DISABLE_WITH_DEPENDENT_CASCADE_FALSE',apiState:states,keyCreationReached:false,keyCountBasis:'C1A_COUNT_ZERO_PLUS_NO_KEY_CREATE_COMMAND',appCheckPatchCount:0,enforcementMutationCount:0,iamMutationCount:0,envMutationCount:0,deployCount:0,postIam,iamUnchanged:true,boundGoogleManagedIdentitySetUnchanged:true,unboundServiceAccountSideEffect:'UNVERIFIED'}
a.cloudMutations.apiEnableAttempt=1;a.cloudMutations.apiEnableOutcome='UNVERIFIED_TIMEOUT_THEN_RESTORED';a.finishedAt=new Date().toISOString()
await writeFile(file,JSON.stringify(a,null,2)+'\n')
console.log(JSON.stringify({status:a.status,apiState:states,keyCreationReached:false,iamUnchanged:true,boundGoogleManagedIdentitySetUnchanged:true}))
