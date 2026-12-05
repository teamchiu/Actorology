import{readFile,writeFile}from'node:fs/promises';import path from'node:path';
export async function instrument(source){
if(!source.includes('actorology-daily-check-emulator-'))throw Error('DISPOSABLE_ONLY');
const file=path.join(source,'lib/routes/me.js');let me=await readFile(file,'utf8');
const anchor='(0, helpers_1.db)().runTransaction(async (tx) => {';
if(!me.includes(anchor))throw Error('TX_ANCHOR');
me=me.replace(anchor,'__createOnceObservedTransaction((0, helpers_1.db)(), async (tx) => {');
me=`function __createOnceObservedTransaction(database,callback){if(process.env.FUNCTIONS_EMULATOR!=='true'||process.env.GCLOUD_PROJECT!=='demo-actorology-step2f')throw Error('DEMO_ONLY');console.error(JSON.stringify({event:'LOCAL_AUTHORITY_TRANSACTION_INVOKED'}));return database.runTransaction(callback);}\n`+me;await writeFile(file,me);
const helper=path.join(source,'lib/dailyCheckCreateOnce.js');let text=await readFile(helper,'utf8');
if(!text.includes('await create();')||!text.includes('catch (originalError) {'))throw Error('CREATE_ANCHOR');
text=text.replace('await create();',`await create();console.log(JSON.stringify({event:'LOCAL_CREATE_ONCE_WON'}));`).replace('catch (originalError) {',`catch (originalError) {const __createOnceCode=originalError?.code;console.log(JSON.stringify({event:__createOnceCode===6||__createOnceCode==='6'||__createOnceCode==='ALREADY_EXISTS'?'LOCAL_CREATE_ONCE_ALREADY_EXISTS':'LOCAL_CREATE_ONCE_OTHER_ERROR',code:typeof __createOnceCode==='number'?__createOnceCode:'REDACTED'}));`);await writeFile(helper,text);
}
