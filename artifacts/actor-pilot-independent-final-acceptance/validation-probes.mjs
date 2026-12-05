// Synthetic diagnostic requests only; fixed demo emulator hosts, no cloud fallback.
import {initializeApp,deleteApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {writeFileSync} from 'node:fs';
process.env.GCLOUD_PROJECT='demo-actorology-step2f';process.env.FIRESTORE_EMULATOR_HOST='127.0.0.1:18080';process.env.FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:19099';delete process.env.GOOGLE_APPLICATION_CREDENTIALS;
const project='demo-actorology-step2f',app=initializeApp({projectId:project},'independent-probes-'+Date.now()),db=getFirestore(app);
const endpoint=`http://127.0.0.1:15001/${project}/asia-northeast3/api/me/daily-check`;
const valid={sleep_duration_min:{responseState:'ANSWERED',value:480},sleep_quality:{responseState:'ANSWERED',value:4},fatigue_current:{responseState:'ANSWERED',value:2},physical_discomfort_current:{responseState:'ANSWERED',value:1},shooting_related_burden:{responseState:'ANSWERED',value:2},global_condition_anchor:{responseState:'ANSWERED',value:7},support_request_status:{responseState:'ANSWERED',value:'NO'}};
const cases=[['wrong-type',{sleep_duration_min:{responseState:'ANSWERED',value:'480'}}],['noninteger',{sleep_duration_min:{responseState:'ANSWERED',value:480.5}}],['out-of-range',{fatigue_current:{responseState:'ANSWERED',value:11}}],['invalid-enum',{support_request_status:{responseState:'ANSWERED',value:'MAYBE'}}],['invalid-missing-code',{sleep_quality:{responseState:'MISSING',missingCode:'OT_OTHER'}}],['invalid-support-combination',{support_request_note:{responseState:'ANSWERED',value:'SYNTHETIC_ONLY'}}],['note-wrong-shape',{support_request_status:{responseState:'ANSWERED',value:'YES'},support_request_note:{responseState:'ANSWERED',value:{synthetic:true}}}],['note-too-long',{support_request_status:{responseState:'ANSWERED',value:'YES'},support_request_note:{responseState:'ANSWERED',value:'x'.repeat(501)}}],['unexpected-canonical-field',{readiness:99}],['unexpected-answer-field',{sleep_quality:{responseState:'ANSWERED',value:4,extra:true}}],['unapproved-body-region',{support_request_status:{responseState:'ANSWERED',value:'YES'},body_region_events:{responseState:'ANSWERED',value:['HEAD']}}],['missing-required',null]];
const result=[];
try {
  for(let i=0;i<60;i++){try{await fetch(endpoint,{signal:AbortSignal.timeout(1000)});break;}catch{if(i===59)throw Error('LOCAL_EMULATOR_UNAVAILABLE');await new Promise(r=>setTimeout(r,1000));}}
  for(const [label,change] of cases){
    const uid='synthetic-independent-negative-'+Date.now()+'-'+result.length,email=uid+'@actorology.invalid',password='Synthetic-Audit-Only!',production='synthetic-independent-production';
    await getAuth(app).createUser({uid,email,password});await db.doc('users/'+uid).set({role:'actor',status:'approved',productionIds:[production]});await db.doc('users/'+uid+'/consents/v1').set({accepted:true,consentVersion:'v1',consentType:'daily_check_privacy',acceptedAt:new Date().toISOString()});
    const authResponse=await fetch('http://127.0.0.1:19099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=synthetic',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});const auth=await authResponse.json();if(!auth.idToken)throw Error('LOCAL_AUTH_FAILED');
    const answers={...valid,...change};if(change===null)delete answers.sleep_quality;
    const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+auth.idToken},body:JSON.stringify({productionId:production,questionnaireVersion:'ASDC_MORNING_V1',clientCapability:'daily_check_scoped_identity_v1',answers}),signal:AbortSignal.timeout(55000)});
    const body=await response.json(),authority=await db.collection('checkins').where('userId','==',uid).get(),candidate=await db.collection('__emulator_canonical_daily_checks').where('authenticatedActorId','==',uid).get();
    result.push({label,status:response.status,code:body.error_code,authoritative:authority.size,canonical:candidate.size,pass:response.status===422&&authority.empty&&candidate.empty});
  }
} finally {writeFileSync('artifacts/actor-pilot-independent-final-acceptance/validation-probes.json',JSON.stringify({class:'REAL_EMULATOR_HTTP',records:result},null,2));await deleteApp(app);}
console.log(JSON.stringify(result));if(result.some(x=>!x.pass)||result.length!==cases.length)process.exitCode=1;
