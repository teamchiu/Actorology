import { createRequire } from 'node:module'
import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const exec=promisify(execFile),root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const project='actorlogy-pilot-kr-01',number='157749312265',app='1:157749312265:web:4a1035e9f5fb5dda9c31d8'
const parent='6665605e1c3f33f2ffd64009b786ba05373ec4c5',branch='impl/gate-c1b-enterprise-key-preparation-v0.1'
const apis=['recaptchaenterprise.googleapis.com','firebaseappcheck.googleapis.com']
const domains=['actorlogy-pilot-kr-01.web.app','actorlogy-pilot-kr-01.firebaseapp.com']
const display='Actorlogy Pilot Web App Check'
const out=path.join(root,'artifacts/firebase-pilot-gate-c1b-key-preparation/gate-c1b-enterprise-key-preparation.v0.1.json')
const gcloud=path.join(process.env.LOCALAPPDATA??'','Google','Cloud SDK','google-cloud-sdk','bin','gcloud.ps1')
const configPath=`/projects/${number}/apps/${app}/recaptchaEnterpriseConfig`
const assert=(v,c)=>{if(!v)throw new Error(c)}
const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v)
const hash=x=>createHash('sha256').update(typeof x==='string'?x:canonical(x)).digest('hex')
const safeError=e=>({status:Number.isInteger(e?.status)?e.status:null,code:typeof e?.code==='string'?e.code:null,reason:/^[A-Z][A-Z0-9_]+$/.test(e?.message??'')?e.message:'ERROR_DETAILS_REDACTED'})
const keySummary=k=>({resourceHash:hash(k.name??''),resourceSuffix:(k.name??'').slice(-6),displayName:k.displayName??null,platform:k.webSettings?'WEB':'OTHER',integrationType:k.webSettings?.integrationType??null,allowedDomains:[...(k.webSettings?.allowedDomains??[])].sort(),allowAllDomains:k.webSettings?.allowAllDomains===true,allowAmpTraffic:k.webSettings?.allowAmpTraffic===true,challengeSecurityPreference:k.webSettings?.challengeSecurityPreference??null,testingOptionsPresent:Boolean(k.testingOptions),wafSettingsPresent:Boolean(k.wafSettings),rawHash:hash(k)})
const origins={su:'https://serviceusage.googleapis.com',rm:'https://cloudresourcemanager.googleapis.com',fb:'https://firebase.googleapis.com',rc:'https://recaptchaenterprise.googleapis.com',ac:'https://firebaseappcheck.googleapis.com',iam:'https://iam.googleapis.com'}
function allowed(service,method,resource){
  if(method==='GET'){
    if(service==='su')return apis.some(x=>resource===`/projects/${number}/services/${x}`)
    if(service==='rm')return resource===`/projects/${project}`
    if(service==='fb')return resource===`/projects/${project}/webApps`
    if(service==='rc')return resource===`/projects/${project}/keys`||/^\/projects\/actorlogy-pilot-kr-01\/keys\/[A-Za-z0-9_-]+$/.test(resource)
    if(service==='ac')return resource===configPath||resource===`/projects/${number}/services`||/^\/projects\/157749312265\/services\/[A-Za-z0-9.-]+$/.test(resource)
    if(service==='iam')return resource===`/projects/${project}/serviceAccounts`
  }
  return method==='POST'&&service==='rm'&&resource===`/projects/${project}:getIamPolicy`
}
const gcloudAllowed=args=>{
  const joined=args.join('\u0000')
  if(args.at(-1)!==`--project=${project}`)return false
  const exactCreate=['recaptcha','keys','create','--web',`--display-name=${display}`,'--integration-type=score',`--domains=${domains.join(',')}`,'--format=json',`--project=${project}`].join('\u0000')
  return (args.length===4&&args[0]==='services'&&args[1]==='enable'&&apis.includes(args[2]))||joined===exactCreate||
    (args.length===6&&args[0]==='recaptcha'&&args[1]==='keys'&&args[2]==='delete'&&/^[-A-Za-z0-9_]+$/.test(args[3])&&args[4]==='--quiet')||
    (args.length===5&&args[0]==='services'&&args[1]==='disable'&&apis.includes(args[2])&&args[3]==='--quiet')
}
if(process.argv.includes('--self-test')){
  const good=[['services','enable',apis[0],`--project=${project}`],['recaptcha','keys','create','--web',`--display-name=${display}`,'--integration-type=score',`--domains=${domains.join(',')}`,'--format=json',`--project=${project}`],['recaptcha','keys','delete','abc123','--quiet',`--project=${project}`],['services','disable',apis[0],'--quiet',`--project=${project}`]]
  for(const a of good)assert(gcloudAllowed(a),'GOOD_DENIED')
  for(const a of [['services','enable','iam.googleapis.com',`--project=${project}`],['recaptcha','keys','create','--web','--allow-all-domains',`--project=${project}`],['recaptcha','keys','delete','../x','--quiet',`--project=${project}`],['services','disable',apis[0],'--force',`--project=${project}`]])assert(!gcloudAllowed(a),'BAD_ALLOWED')
  console.log('C1B command allowlist self-test PASS (8 checks)')
}else{
  const pi=process.argv.indexOf('--project');assert(pi>=0&&process.argv[pi+1]===project,'EXACT_PROJECT_REQUIRED')
  const execute=process.argv.includes('--prepare-key'),preflight=process.argv.includes('--preflight');assert(execute||preflight,'MODE_REQUIRED')
  const {stdout:head}=await exec('git',['rev-parse','HEAD'],{cwd:root});assert(head.trim()===parent,'PARENT')
  const {stdout:br}=await exec('git',['branch','--show-current'],{cwd:root});assert(br.trim()===branch,'BRANCH')
  assert((await readFile(path.join(root,'docs/actorlogy/HUMAN-APPROVAL-045_v1.0.0_Gate-C1B-Enterprise-Key-Preparation.md'),'utf8')).includes('Status: ACTIVE'),'APPROVAL')
  let old;try{old=JSON.parse(await readFile(out,'utf8'))}catch(e){if(e.code!=='ENOENT')throw e};if(execute)assert(!old?.mutationLedger?.length,'PRIOR_MUTATION_EXISTS')
  const require=createRequire(import.meta.url),auth=require('firebase-tools/lib/auth'),{Client}=require('firebase-tools/lib/apiv2')
  const account=auth.getProjectDefaultAccount(root);assert(account,'NO_ACCOUNT');auth.setActiveAccount({},account)
  const clients=Object.fromEntries(Object.entries(origins).map(([k,urlPrefix])=>[k,new Client({urlPrefix,apiVersion:k==='fb'?'v1beta1':'v1',auth:true})]))
  const result={gate:'C1B',authority:'HUMAN-APPROVAL-045',parent,branch,target:{projectId:project,projectNumber:number,appId:app},mode:execute?'PREPARE_KEY':'PREFLIGHT',status:'IN_PROGRESS',startedAt:new Date().toISOString(),accountHash:hash(account.user.email),requestLedger:[],mutationLedger:[],failures:[],cloudMutations:{apiEnable:0,keyCreate:0,keyDeleteRollback:0,appCheckPatch:0,enforcement:0,iam:0,env:0,deploy:0}}
  const persist=async()=>{await mkdir(path.dirname(out),{recursive:true});await writeFile(out,JSON.stringify(result,null,2)+'\n')}
  async function call(service,method,resource,body={},queryParams={}){assert(allowed(service,method,resource),'HTTP_SCOPE_DENIED');result.requestLedger.push({service,method,resourceHash:hash(resource),kind:resource.includes('recaptchaEnterpriseConfig')?'APP_CHECK_CONFIG':resource.includes('/keys')?'KEY_READ':resource.includes('/services')?'SERVICE_READ':resource.includes('IamPolicy')?'IAM_POLICY':'IDENTITY'});const opts={headers:{'x-goog-user-project':project},queryParams,timeout:30000};return (method==='GET'?await clients[service].get(resource,opts):await clients[service].post(resource,body,opts)).body}
  async function pages(service,resource,field){let token,all=[];do{const r=await call(service,'GET',resource,{}, {pageSize:'100',...(token?{pageToken:token}:{})});all.push(...(r[field]??[]));token=r.nextPageToken}while(token);return all}
  async function runGcloud(args,kind){assert(gcloudAllowed(args),'GCLOUD_SCOPE_DENIED');result.mutationLedger.push({kind,argsHash:hash(args),projectExplicit:args.at(-1)===`--project=${project}`,startedAt:new Date().toISOString()});await persist();try{const r=await exec('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',gcloud,...args],{cwd:root,encoding:'utf8',windowsHide:true,maxBuffer:5e6,timeout:180000});result.mutationLedger.at(-1).status='COMMAND_SUCCESS';return r.stdout}catch(e){result.mutationLedger.at(-1).status='COMMAND_FAILED';throw new Error('GCLOUD_COMMAND_FAILED')}}
  const states=async()=>Object.fromEntries(await Promise.all(apis.map(async x=>[x,(await call('su','GET',`/projects/${number}/services/${x}`)).state])))
  const iam=async()=>{const p=await call('rm','POST',`/projects/${project}:getIamPolicy`,{options:{requestedPolicyVersion:3}});const normalized=(p.bindings??[]).map(b=>({role:b.role,conditionHash:b.condition?hash(b.condition):null,members:(b.members??[]).map(hash).sort()})).sort((a,b)=>canonical(a).localeCompare(canonical(b)));const gm=(p.bindings??[]).flatMap(b=>b.members??[]).filter(x=>/^serviceAccount:(?:service-157749312265@gcp-sa-|157749312265@cloudservices)/.test(x)).map(hash).sort();return{policyHash:hash(normalized),boundGoogleManagedIdentitySetHash:hash(gm),boundGoogleManagedIdentityCount:gm.length,currentAccountOwner:(p.bindings??[]).some(b=>b.role==='roles/owner'&&!b.condition&&b.members?.includes(`user:${account.user.email}`))}}
  const config=async()=>{const c=await call('ac','GET',configPath);return{classification:c.siteKey?'CONFIGURED':'UNCONFIGURED/EMPTY',siteKeyPresent:Boolean(c.siteKey),siteKeyHash:c.siteKey?hash(c.siteKey):null,tokenTtl:c.tokenTtl??null,minValidScore:c.riskAnalysis?.minValidScore??null,rawHash:hash(c)}}
  const enforcement=async()=>{const s=await pages('ac',`/projects/${number}/services`,'services');const full=[];for(const x of s)full.push(await call('ac','GET',`/${x.name}`));return{count:full.length,records:full.map(x=>({name:x.name,enforcementMode:x.enforcementMode??null,baselineProtection:x.baselineProtection??null,replayProtection:x.replayProtection??null,hash:hash(x)}))}}
  const listKeys=async()=>await pages('rc',`/projects/${project}/keys`,'keys')
  const envNames=['.env','.env.pilot','.env.example','.env.development','.env.production'];const envHashes=async()=>Object.fromEntries(await Promise.all(envNames.map(async p=>[p,hash(await readFile(path.join(root,p),'utf8'))])))
  let createdName=null,armed=false
  try{
    result.preApiState=await states();assert(Object.values(result.preApiState).every(x=>x==='DISABLED'),'PRE_API_MISMATCH')
    const p=await call('rm','GET',`/projects/${project}`);assert(p.projectId===project&&String(p.projectNumber)===number&&p.lifecycleState==='ACTIVE','PROJECT_MISMATCH')
    const apps=await pages('fb',`/projects/${project}/webApps`,'apps');assert(apps.some(x=>x.appId===app&&x.displayName==='Actorlogy Pilot Web'&&x.state==='ACTIVE'),'APP_MISMATCH')
    result.preIam=await iam();assert(result.preIam.currentAccountOwner,'NOT_OWNER');result.preEnvHashes=await envHashes()
    const c1a=JSON.parse(await readFile(path.join(root,'artifacts/firebase-pilot-gate-c1a-discovery/gate-c1a-external-state-discovery.v0.1.json'),'utf8'));assert(c1a.finalEnabledDiscovery.keys.count===0&&!c1a.finalEnabledDiscovery.config.siteKeyPresent&&c1a.finalEnabledDiscovery.enforcement.services.length===0,'C1A_BASELINE_MISMATCH');result.preHiddenStateSource={commit:'e0de19d139287717555255e7f7765750f667fc4a',keyCount:0,siteKeyPresent:false,enforcementCount:0}
    await persist();if(execute){armed=true
      for(const api of apis){await runGcloud(['services','enable',api,`--project=${project}`],`ENABLE_${api}`);result.cloudMutations.apiEnable++;const state=(await states())[api];assert(state==='ENABLED',`ENABLE_READBACK_${api}`)}result.enabledApiState=await states();assert(Object.values(result.enabledApiState).every(x=>x==='ENABLED'),'ENABLE_READBACK')
      const before=await listKeys();assert(before.length===0,'PRE_CREATE_KEY_COUNT');result.preCreateKeyCount=0
      const beforeConfig=await config();assert(!beforeConfig.siteKeyPresent&&beforeConfig.tokenTtl==='3600s'&&beforeConfig.minValidScore===0.5,'PRE_CONFIG');assert((await enforcement()).count===0,'PRE_ENFORCEMENT')
      const stdout=await runGcloud(['recaptcha','keys','create','--web',`--display-name=${display}`,'--integration-type=score',`--domains=${domains.join(',')}`,'--format=json',`--project=${project}`],'CREATE_EXACT_KEY');result.cloudMutations.keyCreate=1
      const created=JSON.parse(stdout);createdName=created.name;assert(/^projects\/actorlogy-pilot-kr-01\/keys\/[A-Za-z0-9_-]+$/.test(createdName),'CREATE_RESOURCE_INVALID');result.createdKeyEvidence={resourceHash:hash(createdName),resourceSuffix:createdName.slice(-6),recoverFromCloudByExactDisplayName:true}
      const listed=await listKeys();assert(listed.length===1&&listed[0].name===createdName,'POST_KEY_COUNT');const full=await call('rc','GET',`/${createdName}`);const k=keySummary(full);result.keyReadBack=k
      assert(k.displayName===display&&k.platform==='WEB'&&k.integrationType==='SCORE'&&!k.allowAllDomains&&!k.allowAmpTraffic&&!k.challengeSecurityPreference&&!k.testingOptionsPresent&&!k.wafSettingsPresent&&canonical(k.allowedDomains)===canonical([...domains].sort()),'KEY_ACCEPTANCE')
      result.postConfig=await config();assert(!result.postConfig.siteKeyPresent&&result.postConfig.tokenTtl==='3600s'&&result.postConfig.minValidScore===0.5,'POST_CONFIG_MUTATED')
      result.postEnforcement=await enforcement();assert(result.postEnforcement.count===0,'POST_ENFORCEMENT_MUTATED')
      result.postIam=await iam();assert(result.preIam.policyHash===result.postIam.policyHash,'IAM_CHANGED');result.postEnvHashes=await envHashes();assert(canonical(result.preEnvHashes)===canonical(result.postEnvHashes),'ENV_CHANGED')
      result.finalApiState=await states();assert(Object.values(result.finalApiState).every(x=>x==='ENABLED'),'SUCCESS_APIS_NOT_ENABLED')
      result.status='PASS';result.finalGate='ELIGIBLE_FOR_INDEPENDENT_GATE_C1B_EXTERNAL_STATE_AUDIT'
    }else result.status='PREFLIGHT_PASS'
  }catch(e){result.failures.push(safeError(e));result.status='BLOCKED'
    if(execute&&armed){
      try{const c=await config();if(createdName){assert(!c.siteKeyPresent,'ROLLBACK_CONFIG_REFERENCED');const full=await call('rc','GET',`/${createdName}`);assert(full.name===createdName,'ROLLBACK_IDENTITY');await runGcloud(['recaptcha','keys','delete',createdName.split('/').at(-1),'--quiet',`--project=${project}`],'DELETE_FAILED_NEW_KEY');result.cloudMutations.keyDeleteRollback=1;assert((await listKeys()).length===0,'ROLLBACK_KEYS_NOT_ZERO')}}catch(x){result.failures.push(safeError(x))}
      for(const api of [...apis].reverse())try{await runGcloud(['services','disable',api,'--quiet',`--project=${project}`],`RESTORE_${api}`)}catch(x){result.failures.push(safeError(x))}
      try{result.rollbackApiState=await states();assert(Object.values(result.rollbackApiState).every(x=>x==='DISABLED'),'ROLLBACK_API_STATE');result.status='BLOCKED_ROLLED_BACK'}catch(x){result.failures.push(safeError(x))}
    }
  }finally{result.finishedAt=new Date().toISOString();await persist();console.log(JSON.stringify({status:result.status,preApiState:result.preApiState,enabledApiState:result.enabledApiState,finalApiState:result.finalApiState,rollbackApiState:result.rollbackApiState,keyReadBack:result.keyReadBack,postConfig:result.postConfig,postEnforcement:result.postEnforcement,iamUnchanged:result.preIam&&result.postIam?result.preIam.policyHash===result.postIam.policyHash:null,failures:result.failures}));if(result.status==='BLOCKED'||result.status==='BLOCKED_ROLLED_BACK')process.exitCode=2}
}
