import{readFile,writeFile,mkdir}from'node:fs/promises';import path from'node:path';import{spawn}from'node:child_process';import{fileURLToPath,pathToFileURL}from'node:url';
const root='C:/Users/강민균/Desktop/Actorology',base=path.dirname(fileURLToPath(import.meta.url)),fresh=process.argv.includes('--fresh');
const out=path.join(base,(fresh?'fresh-':'first-')+Date.now());await mkdir(out);
let script=await readFile('C:/Users/강민균/AppData/Local/Temp/actorology-contention-20261002/soak.mjs','utf8');
script=script.replace("path.join(root, 'scripts/pilot-daily-check-convergence-instrument.mjs')",JSON.stringify(path.join(base,'instrument.mjs')));
script=script.replace("'convergenceOperation', 'LOCAL_FIRST_CONVERGENCE_500', '__firstConvergence500Captured'","'__createOnceObservedTransaction', 'LOCAL_CREATE_ONCE_', 'LOCAL_AUTHORITY_TRANSACTION_INVOKED'");
script=script.replace("['lib/routes/me.js','lib/middleware.js']","['lib/routes/me.js','lib/dailyCheckCreateOnce.js']");
script=script.replace("'--maxWorkers=1','--bail=1'",`'--maxWorkers=1','--bail=1','--testNamePattern=${fresh?'20 concurrent clean identity':'20 concurrent clean identity|100-way diagnostic robustness'}'`);
if(fresh)script=script.replace('length: 30','length: 10');
const testAnchor="const testFile = path.join(temp, 'bounded.integration.test.ts');";
script=script.replace(testAnchor,`
test=test.replaceAll('post(user, A, {}, ordinal)',"post(user,A,{answers:{...answers,fatigue_current:{responseState:'ANSWERED',value:ordinal%10}}},ordinal)")
 .replace('date: localDateStr(), answers });','date: localDateStr() });')
 .replace('productionId: A, answers });','productionId: A });');
test=test.replace('evidence.push(summary);',\`summary.winnerPayloadUnchanged=authoritative.size===1&&authoritative.docs[0].updateTime.toMillis()===authoritative.docs[0].createTime.toMillis();
    const winner=authoritative.docs[0]?.data().answers;
    summary.winnerMatchesOneSubmittedPayload=!!winner&&Array.from({length:10},(_,i)=>JSON.stringify({...answers,fatigue_current:{responseState:'ANSWERED',value:i}})).includes(JSON.stringify(winner));
    // Firestore map field order may differ: compare stable hashes in sorted representation instead.
    const stable=(x:any):string=>x&&typeof x==='object'&&!Array.isArray(x)?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+stable(x[k])).join(',')+'}':JSON.stringify(x);
    summary.winnerMatchesOneSubmittedPayload=!!winner&&Array.from({length:10},(_,i)=>stable({...answers,fatigue_current:{responseState:'ANSWERED',value:i}})).includes(stable(winner));
    if(/^(20-way-|100-way-)/.test(label)&&(!summary.winnerPayloadUnchanged||!summary.winnerMatchesOneSubmittedPayload))throw Error('WINNER_PAYLOAD_INTEGRITY');
    evidence.push(summary);\`);
${testAnchor}`);
script=script.replace('const logText = await readFile',`const functionLog=await readFile(path.join(temp,'functions-and-test.log'),'utf8');
const transactionInvocations=(functionLog.match(/\\"event\\":\\"LOCAL_AUTHORITY_TRANSACTION_INVOKED\\"/g)||[]).length;
const alreadyExists=(functionLog.match(/\\"event\\":\\"LOCAL_CREATE_ONCE_ALREADY_EXISTS\\"/g)||[]).length;
const createWins=(functionLog.match(/\\"event\\":\\"LOCAL_CREATE_ONCE_WON\\"/g)||[]).length;
const otherCreateErrors=(functionLog.match(/\\"event\\":\\"LOCAL_CREATE_ONCE_OTHER_ERROR\\"/g)||[]).length;
const logText = await readFile`);
script=script.replace('const session = { code, temp, restoreCode, markersRemaining,','const session = { code, temp, restoreCode, markersRemaining, transactionInvocations, alreadyExists, createWins, otherCreateErrors,');
script=script.replace('process.exitCode=code||restoreCode;','process.exitCode=code||restoreCode||transactionInvocations||markersRemaining.length;');
const file=path.join(out,'soak.mjs');await writeFile(file,script);await writeFile(path.join(base,fresh?'latest-fresh.json':'latest-first.json'),JSON.stringify({out}));
const child=spawn(process.execPath,[file],{cwd:root,stdio:'inherit'});process.exitCode=await new Promise(resolve=>child.once('close',resolve));
