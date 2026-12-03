import{readFile,writeFile}from'node:fs/promises';import path from'node:path';
export async function instrument(source){
if(!source.includes('actorology-daily-check-emulator-'))throw Error('DISPOSABLE_ONLY');
const route=path.join(source,'lib/routes/me.js'),helper=path.join(source,'lib/dailyCheckContention.js'),middleware=path.join(source,'lib/middleware.js');
let me=await readFile(route,'utf8');
const entry="meRouter.post('/me/daily-check', async (req, res, next) => {";
if(!me.includes(entry)||!me.includes('storageMode, scopedCapable, actorId, productionId, date);'))throw Error('ROUTE_ANCHOR');
me=me.replace(entry,entry+`\nres.locals.__reconciliationDiag={routeStart:Date.now(),requestId:res.locals.requestId};`);
me=me.replace('storageMode, scopedCapable, actorId, productionId, date);','storageMode, scopedCapable, actorId, productionId, date, res.locals.__reconciliationDiag);');await writeFile(route,me);
let text=await readFile(helper,'utf8');const start=text.indexOf('async function reconcileDailyCheckContention('),end=text.indexOf('\n//# sourceMappingURL',start);if(start<0||end<0)throw Error('HELPER_ANCHOR');
text=text.slice(0,start)+`async function reconcileDailyCheckContention(transaction,readAuthority,mode,capable,actorId,productionId,date,__reconciliationDiag){
 const d=__reconciliationDiag; if(!d||process.env.FUNCTIONS_EMULATOR!=='true'||process.env.GCLOUD_PROJECT!=='demo-actorology-step2f')throw Error('LOCAL_ONLY');
 d.transactionStart=Date.now();d.mode=mode;d.lookupPathType='SCOPED_DC2_AND_LEGACY_ACTOR_DATE';d.reconciliationEntered=false;d.classification='R10_UNRESOLVED';
 const scalar=x=>typeof x==='number'||typeof x==='string'&&/^[A-Za-z0-9_. -]{1,80}$/.test(x)?x:null;
 function validity(scoped,legacy){const record=scoped??(legacy?.productionId===productionId?legacy:undefined);return{recordExists:!!record,scopedExists:!!scoped,legacyExists:!!legacy,identityValid:!!record&&record.userId===actorId&&record.productionId===productionId,serverDateValid:!!record&&record.date===date&&record.metrics?.date===date,schemaValid:!!record&&isObject(record.answers)&&isObject(record.metrics)};}
 try{const result=await transaction();d.classification='R9_TRANSACTION_SUCCESS_THEN_OTHER_FAILURE';return result;}catch(originalError){
  const t0=Date.now();d.abortedAt=t0;const code=isObject(originalError)?originalError.code:undefined;
  d.rawErrorCode={type:typeof code,value:scalar(code),causeType:typeof originalError?.cause?.code,causeCode:scalar(originalError?.cause?.code)};d.normalizedCode=code===10||code==='10'||code==='ABORTED'?'ABORTED':'UNRECOGNIZED';d.errorName=scalar(originalError?.name);d.safeMessage=/Transaction lock timeout/i.test(originalError?.message||'')?'Transaction lock timeout':'DETAILS_REDACTED';d.attempts='SDK_NOT_EXPOSED';
  if(d.normalizedCode!=='ABORTED'){d.classification='R1_ERROR_NOT_CLASSIFIED_AS_EXPECTED_ABORTED';throw originalError;}
  d.classification='R2_ABORTED_CLASSIFIED_BUT_RECONCILIATION_NOT_ENTERED';d.reconciliationEntered=true;
  let stage='READ';
  try{
   d.firstReadStartedAt=Date.now();d.abortedToFirstReadMs=d.firstReadStartedAt-t0;
   const[scoped,legacy]=await readAuthority();d.firstReadEndedAt=Date.now();Object.assign(d,validity(scoped,legacy));
   stage='DECISION';const decision=(0,dailyCheckStorageMode_1.decideDailyCheckStorage)(mode,capable,scoped,legacy,actorId,productionId,date);d.decisionKind=decision.kind;
   if(decision.kind!=='existing'){
    d.classification=d.recordExists?'R7_STORAGE_MODE_PATH_MISMATCH':'R3_RECONCILIATION_ENTERED_EXACT_RECORD_NOT_FOUND';
    d.observations=[{at:d.firstReadEndedAt,exists:d.recordExists,identityValid:d.identityValid,serverDateValid:d.serverDateValid,schemaValid:d.schemaValid}];
    if(!d.recordExists){
     const budgetEnd=Math.min(t0+10000,d.routeStart+28500);
     for(const interval of[25,50,100,200,400,800,1000,1000,1000,1000,1000,1000,1000,1000]){
      if(Date.now()+interval>=budgetEnd)break;await new Promise(r=>setTimeout(r,interval));
      try{const[s,l]=await readAuthority(),v=validity(s,l);let exact=false;try{const x=(0,dailyCheckStorageMode_1.decideDailyCheckStorage)(mode,capable,s,l,actorId,productionId,date);if(x.kind==='existing'&&v.identityValid&&v.serverDateValid&&v.schemaValid){if(x.record.questionnaireVersion===morningIntake_1.MORNING_INTAKE_VERSION)(0,morningIntake_1.normalizeMorningAnswers)(x.record.answers);exact=true;}}catch{}
       d.observations.push({at:Date.now(),...v,exactValid:exact});if(exact){d.firstExactAuthorityVisibleAt=Date.now();d.visibilityDelayMs=d.firstExactAuthorityVisibleAt-t0;d.classification='R3_TRANSIENT_NOT_FOUND_BEFORE_WINNER_COMMIT';break;}
      }catch(e){d.observations.push({at:Date.now(),readErrorCode:scalar(e?.code)});break;}
     }
    }
    throw originalError;
   }
   stage='SCHEMA';const record=decision.record;if(!isObject(record.answers)||!isObject(record.metrics)){d.classification='R5_EXACT_RECORD_FOUND_BUT_SCHEMA_REJECTED';throw originalError;}
   if(record.questionnaireVersion===morningIntake_1.MORNING_INTAKE_VERSION)(0,morningIntake_1.normalizeMorningAnswers)(record.answers);
   d.recordValid=true;d.classification='R8_EXACT_AUTHORITY_REUSED_BUT_LATER_AUTHORITATIVE_STAGE_FAILED';return{existing:record};
  }catch(readError){
   if(stage==='READ'){d.classification='R6_RECONCILIATION_READ_FAILED';d.reconciliationReadErrorCode=scalar(readError?.code);}
   else if(stage==='DECISION'&&!d.decisionKind){d.classification=!d.identityValid||!d.serverDateValid?'R4_EXACT_RECORD_FOUND_BUT_IDENTITY_REJECTED':d.schemaValid?'R7_STORAGE_MODE_PATH_MISMATCH':'R5_EXACT_RECORD_FOUND_BUT_SCHEMA_REJECTED';}
   else if(stage==='SCHEMA')d.classification='R5_EXACT_RECORD_FOUND_BUT_SCHEMA_REJECTED';
   d.recordValid=false;throw originalError;
  }
 }
}`+text.slice(end);await writeFile(helper,text);
let mid=await readFile(middleware,'utf8');const anchor='if (status >= 500) {';if(!mid.includes(anchor))throw Error('MIDDLEWARE_ANCHOR');
mid=mid.replace(anchor,anchor+`\nif(process.env.FUNCTIONS_EMULATOR==='true'&&process.env.GCLOUD_PROJECT==='demo-actorology-step2f'&&req.path==='/me/daily-check'){const d=res.locals.__reconciliationDiag||{classification:'R10_UNRESOLVED'};console.error(JSON.stringify({event:'LOCAL_RECONCILIATION_500',...d,requestId:res.locals.requestId,routeElapsedMs:Date.now()-d.routeStart,transactionElapsedMs:Date.now()-d.transactionStart,stackOrigin:typeof err.stack==='string'?err.stack.split('\\n').filter(x=>/^\\s*at /.test(x)).slice(0,3):[]}));}`);await writeFile(middleware,mid);
}
