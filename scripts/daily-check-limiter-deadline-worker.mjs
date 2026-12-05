// Synthetic-only worker inside disposable auth/Firestore/Functions emulators.
import fs from 'node:fs';
import net from 'node:net';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const req=createRequire(new URL('../functions/package.json',import.meta.url));
if(process.env.GCLOUD_PROJECT!=='demo-actorology-step2f'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:18080'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:19099'||process.env.ACTOROLOGY_LOCAL_STRESS_ERROR_CAPTURE!=='1')throw Error('EMULATOR_ONLY');
const {initializeApp}=req('firebase-admin/app'),{getAuth}=req('firebase-admin/auth'),{getFirestore}=req('firebase-admin/firestore');
const app=initializeApp({projectId:'demo-actorology-step2f'}),auth=getAuth(app),db=getFirestore(app);
const {assertRateLimit,DAILY_CHECK_RATE_LIMIT}=req(`${process.env.DC_ISOLATION_COMPILED}/rateLimit.js`);
const mode=process.env.DC_ISOLATION_MODE,output=process.env.DC_ISOLATION_RESULT;
const report={schemaVersion:'0.1',mode,startedAt:new Date().toISOString(),runs:[],status:'RUNNING'};
const save=()=>fs.writeFileSync(output,JSON.stringify(report,null,2));
const production='demo_project_alpha';
const date=()=>new Date(Date.now()+9*3600000).toISOString().slice(0,10);
const api='http://127.0.0.1:15001/demo-actorology-step2f/asia-northeast3/api/me/daily-check';
const answers={perceivedRecovery:4,fatigue:2,mentalTension:2,energyLevel:4,focusArea:'General',sceneDemand:2};
let serial=0;
const uid=label=>`synthetic_isolation_${label}_${Date.now()}_${process.pid}_${++serial}`;
async function actor(label){
  const id=uid(label),email=`${id}@actorology.invalid`,password='Synthetic-Isolation-Only!';
  await auth.createUser({uid:id,email,password});
  await db.doc(`users/${id}`).set({role:'actor',status:'approved',productionIds:[production],activeProductionId:production});
  await db.doc(`users/${id}/consents/v1`).set({accepted:true,acceptedAt:new Date().toISOString(),consentType:'daily_check_privacy',consentVersion:'v1'});
  const response=await fetch('http://127.0.0.1:19099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});
  const data=await response.json();if(!response.ok||!data.idToken)throw Error('SYNTHETIC_AUTH_FAILED');return {uid:id,token:data.idToken};
}
function canonical(){return {kind:'CLIENT_SUBMISSION',contractId:'ACRDC-001',contractVersion:'ACRDC-0.1-DRAFT',registryVersion:'AMR-1.0-DRAFT',submissionId:'synthetic_submission_001',requestedProjectId:production,productionDayKey:date(),questionnaireVersion:'ASDC-Q-0.1',idempotencyKey:'synthetic-identity-0000001',clientSubmittedAt:new Date().toISOString(),responses:[{questionId:'ASDC-SLP-01',fieldName:'sleep_duration_min',responseState:'ANSWERED',value:480}]};}
async function post(user,id,deadline=false){const start=Date.now();try{
  const response=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${user.token}`,...(deadline?{'x-diagnostic-deadline':'1'}:{})},body:deadline?'{}':JSON.stringify({productionId:production,date:'1999-01-01',answers,clientCapability:'daily_check_scoped_identity_v1',canonicalSubmission:canonical()}),signal:AbortSignal.timeout(55000)});
  const body=await response.json().catch(()=>({}));return {id,start:new Date(start).toISOString(),end:new Date().toISOString(),elapsedMs:Date.now()-start,status:response.status,code:body.error_code??null,requestId:body.request_id??null,diagnosticSuccess:body.diagnosticOnly===true};
}catch(error){return {id,start:new Date(start).toISOString(),end:new Date().toISOString(),elapsedMs:Date.now()-start,status:null,timeout:error?.name==='TimeoutError',errorName:error?.name};}}
const distribution=items=>({ok:items.filter(x=>x.status===200).length,rateLimited:items.filter(x=>x.status===429).length,internal:items.filter(x=>x.status===500).length,timeouts:items.filter(x=>x.timeout).length,other:items.filter(x=>![200,429,500].includes(x.status)&&!x.timeout).length});
async function state(id){
  const [records,candidates]=await Promise.all([db.collection('checkins').where('userId','==',id).get(),db.collection('__emulator_canonical_daily_checks').where('authenticatedActorId','==',id).get()]);
  const key=createHash('sha256').update(`daily_check_actor:${id}`).digest('hex').slice(0,40),limiter=await db.doc(`_rate_limits/daily_check_actor_${key}`).get();
  return {authoritative:records.size,scoped:records.docs.filter(d=>d.id.startsWith('dc2:')).length,legacy:records.docs.filter(d=>!d.id.startsWith('dc2:')).length,candidate:candidates.size,limiter:limiter.exists?{count:limiter.get('count'),lockedUntil:limiter.get('lockedUntil')}:null};
}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function port(port){return await new Promise(resolve=>{const socket=net.connect(port,'127.0.0.1');socket.once('connect',()=>{socket.destroy();resolve(true)});socket.once('error',()=>resolve(false));setTimeout(()=>{socket.destroy();resolve(false)},1000).unref()});}
async function stress(round){
  const user=await actor(`${mode.toLowerCase()}_${round}`);
  const outcomes=await Promise.all(Array.from({length:20},(_,i)=>post(user,`${mode}-${round}-${String(i+1).padStart(2,'0')}`)));
  const result={round,actorId:user.uid,outcomes,distribution:distribution(outcomes),postconditions:{immediate:await state(user.uid)}};
  report.runs.push(result);save();console.log('ISOLATION_PROGRESS',JSON.stringify({mode,round,distribution:result.distribution}));
  const d=result.distribution,failed=d.internal>0||d.timeouts>0||d.other>0;
  if(failed&&report.runs.filter(r=>r.distribution&&(r.distribution.internal>0||r.distribution.timeouts>0||r.distribution.other>0)).length===1){result.processState={workerPid:process.pid,emulatorPorts:{auth:await port(19099),firestore:await port(18080),functions:await port(15001)}};for(const [label,ms] of [['plus5s',5000],['plus15s',10000],['plus30s',15000]]){await pause(ms);result.postconditions[label]=await state(user.uid);save();}}
  return failed;
}
async function threshold(){for(let round=1;round<=3;round++){
  const id=uid(`threshold_${round}`),attempts=[];
  for(let n=1;n<=14;n++){const start=Date.now();let outcome='ALLOWED',errorCode=null;try{await assertRateLimit('daily_check_actor',id,DAILY_CHECK_RATE_LIMIT)}catch(error){outcome=error.message==='TOO_MANY_REQUESTS'?'REJECTED':'ERROR';errorCode=error.code??null}if(n>=11)attempts.push({n,outcome,errorCode,elapsedMs:Date.now()-start});}
  report.runs.push({round,attempts,postcondition:await state(id)});save();console.log('ISOLATION_PROGRESS',JSON.stringify({mode,round,threshold:attempts}));}}
try{save();if(mode==='THRESHOLD')await threshold();else if(mode==='DEADLINE'){const user=await actor('deadline');const result=await post(user,'DEADLINE-1',true);report.runs.push({result,postcondition:await state(user.uid)});save();console.log('ISOLATION_PROGRESS',JSON.stringify({mode,result}));}
else for(let round=1;round<=(mode==='PRIMARY'?20:5);round++){const failed=await stress(round);if(failed&&(mode==='PRIMARY'||mode==='D'))break;}
report.status='COMPLETE';report.finishedAt=new Date().toISOString();save();}catch(error){report.status='ERROR';report.workerError={name:error?.name,message:String(error?.message??'').slice(0,200)};save();process.exitCode=2;}
