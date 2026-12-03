// Synthetic-only worker launched by a disposable Firebase emulator controller.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const requireFunctions=createRequire(new URL('../functions/package.json',import.meta.url));
if(process.env.ACTOROLOGY_LOCAL_STRESS_DIAGNOSTIC!=='1'||process.env.GCLOUD_PROJECT!=='demo-actorology-step2f'||
  process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:18080'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:19099')throw Error('LOCAL_SYNTHETIC_ONLY');
const {initializeApp}=requireFunctions('firebase-admin/app');
const {getFirestore}=requireFunctions('firebase-admin/firestore');
const {getAuth}=requireFunctions('firebase-admin/auth');
const app=initializeApp({projectId:'demo-actorology-step2f'});
const db=getFirestore(app),auth=getAuth(app);
const built=process.env.DC_ORIGIN_COMPILED;
const {assertRateLimit,DAILY_CHECK_RATE_LIMIT}=requireFunctions(`${built}/rateLimit.js`);
const {dailyCheckId}=requireFunctions(`${built}/dailyCheckIdentity.js`);
const {decideDailyCheckStorage}=requireFunctions(`${built}/dailyCheckStorageMode.js`);
const output=process.env.DC_ORIGIN_RESULT;
if(!output)throw Error('MISSING_RESULT_PATH');
const mode=process.env.DC_ORIGIN_MODE;
const production='demo_project_alpha';
const today=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
const api='http://127.0.0.1:15001/demo-actorology-step2f/asia-northeast3/api/me/daily-check';
const answers={perceivedRecovery:4,fatigue:2,mentalTension:2,energyLevel:4,focusArea:'General',sceneDemand:2};
const canonical=()=>({kind:'CLIENT_SUBMISSION',contractId:'ACRDC-001',contractVersion:'ACRDC-0.1-DRAFT',registryVersion:'AMR-1.0-DRAFT',
  submissionId:'synthetic_submission_001',requestedProjectId:production,productionDayKey:today(),questionnaireVersion:'ASDC-Q-0.1',
  idempotencyKey:'synthetic-identity-0000001',clientSubmittedAt:new Date().toISOString(),
  responses:[{questionId:'ASDC-SLP-01',fieldName:'sleep_duration_min',responseState:'ANSWERED',value:480}]});
const report={schemaVersion:'0.1',mode,startedAt:new Date().toISOString(),stages:[],status:'RUNNING'};
const save=()=>fs.writeFileSync(output,JSON.stringify(report,null,2));
let seq=0;
const uid=label=>`synthetic_origin_${label}_${Date.now()}_${process.pid}_${seq++}`;
async function actor(label){
  const id=uid(label),email=`${id}@actorology.invalid`,password='Synthetic-Origin-Only!';
  await auth.createUser({uid:id,email,password});
  await db.doc(`users/${id}`).set({role:'actor',status:'approved',productionIds:[production],activeProductionId:production});
  await db.doc(`users/${id}/consents/v1`).set({accepted:true,acceptedAt:new Date().toISOString(),consentType:'daily_check_privacy',consentVersion:'v1'});
  const response=await fetch('http://127.0.0.1:19099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic',{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
  const data=await response.json();if(!response.ok||!data.idToken)throw Error('EMULATOR_AUTH_FAILED');
  return {uid:id,token:data.idToken};
}
async function state(actorId){
  const [records,candidates]=await Promise.all([db.collection('checkins').where('userId','==',actorId).get(),
    db.collection('__emulator_canonical_daily_checks').where('authenticatedActorId','==',actorId).get()]);
  const key=createHash('sha256').update(`daily_check_actor:${actorId}`).digest('hex').slice(0,40);
  const limiter=await db.doc(`_rate_limits/daily_check_actor_${key}`).get();
  return {authoritative:records.size,scoped:records.docs.filter(d=>d.id.startsWith('dc2:')).length,
    legacy:records.docs.filter(d=>!d.id.startsWith('dc2:')).length,candidate:candidates.size,
    recordIds:records.docs.map(d=>d.id),authorityCreateTimes:records.docs.map(d=>d.createTime?.toDate().toISOString()),
    candidateCreateTimes:candidates.docs.map(d=>d.createTime?.toDate().toISOString()),
    limiter:limiter.exists?{count:limiter.get('count'),lockedUntil:limiter.get('lockedUntil'),windowStart:limiter.get('windowStart')}:null};
}
async function measured(fn,ordinal){const started=Date.now();try{const value=await fn();return {ordinal,status:'ACCEPTED',elapsedMs:Date.now()-started,transactionAttempts:typeof value==='number'?value:undefined};}
  catch(error){return {ordinal,status:error?.message==='TOO_MANY_REQUESTS'?'REJECTED':'ERROR',elapsedMs:Date.now()-started,
    errorName:error?.name,code:error?.code??null,message:String(error?.message??'').slice(0,160)};}}
async function httpPost(user,diagnosticRequestId,withCanonical=true){const start=Date.now();
  try{const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${user.token}`,
    'x-diagnostic-request':diagnosticRequestId},body:JSON.stringify({productionId:production,date:'1999-01-01',answers,
      clientCapability:'daily_check_scoped_identity_v1',...(withCanonical?{canonicalSubmission:canonical()}:{})}),signal:AbortSignal.timeout(55000)});
    const body=await response.json();return {diagnosticRequestId,start:new Date(start).toISOString(),end:new Date().toISOString(),elapsedMs:Date.now()-start,
      status:response.status,code:body.error_code??null,requestId:body.request_id??null,
      successIdentity:response.status===200?body.userId===user.uid&&body.productionId===production&&body.date===body.metrics?.date:null};}
  catch(error){return {diagnosticRequestId,start:new Date(start).toISOString(),end:new Date().toISOString(),elapsedMs:Date.now()-start,
    status:null,timeout:error?.name==='TimeoutError',errorName:error?.name};}}
const distribution=requests=>({ok:requests.filter(r=>r.status===200).length,rateLimited:requests.filter(r=>r.status===429).length,
  internal:requests.filter(r=>r.status===500).length,timeouts:requests.filter(r=>r.timeout).length,
  other:requests.filter(r=>![200,429,500].includes(r.status)&&!r.timeout).length});
const persist=(name,value)=>{report.stages.push({name,...value});save();console.log('ORIGIN_PROGRESS',JSON.stringify({name,summary:value.summary??value.distribution??null}));};
async function txCreate(actorId){
  const date=today(),scoped=db.doc(`checkins/${dailyCheckId(actorId,production,date)}`),legacy=db.doc(`checkins/${actorId}_${date}`);
  let attempts=0;
  await db.runTransaction(async tx=>{attempts++;const [a,b]=await Promise.all([tx.get(scoped),tx.get(legacy)]);
    const decision=decideDailyCheckStorage('SCOPED_DC2',true,a.data(),b.data(),actorId,production,date);
    if(decision.kind==='reject')throw Error(decision.code);
    if(decision.kind==='existing')return;
    tx.create(scoped,{userId:actorId,productionId:production,date,metrics:{date},computedBy:'server'});
  });return attempts;
}
async function controls(){
  const same=uid('rlsame');
  const a=await Promise.all(Array.from({length:20},(_,i)=>measured(()=>assertRateLimit('daily_check_actor',same,DAILY_CHECK_RATE_LIMIT),i+1)));
  persist('RL_A_SAME_ACTOR',{actorId:same,results:a,postcondition:await state(same),summary:{accepted:a.filter(x=>x.status==='ACCEPTED').length,rejected:a.filter(x=>x.status==='REJECTED').length,errors:a.filter(x=>x.status==='ERROR').length}});
  const ids=Array.from({length:20},(_,i)=>uid(`rldiff${i+1}`));
  const b=await Promise.all(ids.map((id,i)=>measured(()=>assertRateLimit('daily_check_actor',id,DAILY_CHECK_RATE_LIMIT),i+1)));
  persist('RL_B_DIFFERENT_ACTORS',{results:b,summary:{accepted:b.filter(x=>x.status==='ACCEPTED').length,rejected:b.filter(x=>x.status==='REJECTED').length,errors:b.filter(x=>x.status==='ERROR').length}});
  const txId=uid('txonly'),tx=await Promise.all(Array.from({length:20},(_,i)=>measured(()=>txCreate(txId),i+1)));
  persist('AUTHORITATIVE_TX_ONLY',{actorId:txId,results:tx,postcondition:await state(txId),summary:{completed:tx.filter(x=>x.status==='ACCEPTED').length,errors:tx.filter(x=>x.status==='ERROR').length}});
  const composed=uid('composed');
  const c=await Promise.all(Array.from({length:20},(_,i)=>measured(async()=>{await assertRateLimit('daily_check_actor',composed,DAILY_CHECK_RATE_LIMIT);await txCreate(composed);},i+1)));
  persist('COMPOSED_DIRECT',{actorId:composed,results:c,postcondition:await state(composed),summary:{accepted:c.filter(x=>x.status==='ACCEPTED').length,rejected:c.filter(x=>x.status==='REJECTED').length,errors:c.filter(x=>x.status==='ERROR').length}});
  const existingPlain=await actor('existingplain');
  await db.doc(`checkins/${dailyCheckId(existingPlain.uid,production,today())}`).create({userId:existingPlain.uid,productionId:production,date:today(),
    metrics:{date:today()},computedBy:'server'});
  const plainRequests=await Promise.all(Array.from({length:20},(_,i)=>httpPost(existingPlain,`existing-plain-001-${String(i+1).padStart(2,'0')}`,false)));
  persist('EXISTING_HTTP_NO_CANONICAL',{actorId:existingPlain.uid,requests:plainRequests,distribution:distribution(plainRequests),postcondition:await state(existingPlain.uid)});
  const existing=await actor('existing');
  await db.doc(`checkins/${dailyCheckId(existing.uid,production,today())}`).create({userId:existing.uid,productionId:production,date:today(),
    metrics:{date:today()},computedBy:'server'});
  const requests=await Promise.all(Array.from({length:20},(_,i)=>httpPost(existing,`existing-001-${String(i+1).padStart(2,'0')}`)));
  persist('EXISTING_HTTP',{actorId:existing.uid,requests,distribution:distribution(requests),postcondition:await state(existing.uid)});
}
async function fresh(){
  const user=await actor('fresh');
  const requests=await Promise.all(Array.from({length:20},(_,i)=>httpPost(user,`stress-001-${String(i+1).padStart(2,'0')}`)));
  const immediate=await state(user.uid);
  persist('FRESH_HTTP_IMMEDIATE',{actorId:user.uid,requests,distribution:distribution(requests),postcondition:immediate});
  // Observation only: client timeout remains 55s, server and emulator settings unchanged.
  await new Promise(resolve=>setTimeout(resolve,10000));
  const delayed=await state(user.uid);
  persist('FRESH_HTTP_DELAYED',{actorId:user.uid,postcondition:delayed});
  const d=distribution(requests);
  report.freshPassed=d.ok>0&&d.internal===0&&d.timeouts===0&&d.other===0&&delayed.authoritative===1&&delayed.candidate===1;
}
try{save();if(mode==='controls')await controls();else if(mode==='fresh')await fresh();else throw Error('UNKNOWN_MODE');
  report.status='COMPLETE';report.finishedAt=new Date().toISOString();save();}
catch(error){report.status='ERROR';report.workerError={name:error?.name,message:String(error?.message??'').slice(0,180)};
  report.finishedAt=new Date().toISOString();save();process.exitCode=2;}
