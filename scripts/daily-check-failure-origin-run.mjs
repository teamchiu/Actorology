// Diagnostic-only disposable emulator controller. Usage: --controls or --fresh.
import {readFile,writeFile,mkdir,mkdtemp} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'artifacts/daily-check-scoped-failure-origin');
const mode=process.argv.includes('--controls')?'controls':process.argv.includes('--fresh')?'fresh':null;
if(!mode)throw Error('MODE_REQUIRED');
const runId=`${mode}-${new Date().toISOString().replace(/[:.]/g,'-')}`;
async function free(port){return await new Promise(resolve=>{const s=net.createServer();s.once('error',()=>resolve(false));s.listen(port,'127.0.0.1',()=>s.close(()=>resolve(true)));});}
await mkdir(out,{recursive:true});
for(const port of [18080,19099,15001,14400,14500])if(!await free(port))throw Error(`PORT_BUSY:${port}`);
const scratch=await mkdtemp(path.join(tmpdir(),'actorology-failure-origin-'));
const resultPath=path.join(out,`${runId}.json`),tracePath=path.join(out,`${runId}.trace.jsonl`),logPath=path.join(out,`${runId}.emulator.log`);
let copied=await readFile(path.join(root,'scripts/daily-check-emulator-run.mjs'),'utf8');
copied=copied.replace("const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');",`const root = ${JSON.stringify(root)};`);
copied=`if(process.argv.includes('--origin-worker')){await import(${JSON.stringify(pathToFileURL(path.join(root,'scripts/daily-check-failure-origin-worker.mjs')).href)});process.exit(process.exitCode||0);}\n`+copied;
const arg="browser ? '--browser-tests' : '--tests'";
if(!copied.includes(arg))throw Error('RUNNER_DRIFT_TEST_ARGUMENT');
copied=copied.replace(arg,"'--origin-worker'");
const envMarker='delete env.GOOGLE_APPLICATION_CREDENTIALS;';
if(!copied.includes(envMarker))throw Error('RUNNER_DRIFT_ENVIRONMENT');
copied=copied.replace(envMarker,`${envMarker} env.DC_ORIGIN_COMPILED=path.join(temp,'functions/lib');`);
const buildMarker="run(path.join(root, 'node_modules/typescript/bin/tsc'), ['--project', 'functions/tsconfig.json', '--outDir', path.join(source, 'lib')]);";
if(!copied.includes(buildMarker))throw Error('RUNNER_DRIFT_BUILD');
copied=copied.replace(buildMarker,`${buildMarker} const {install}=await import(${JSON.stringify(pathToFileURL(path.join(root,'scripts/daily-check-failure-origin-temp-instrument.mjs')).href)}); install(path.join(source,'lib'),process.env.DC_ORIGIN_INSTRUMENT_AUDIT);`);
const runner=path.join(scratch,'origin-runner.mjs');await writeFile(runner,copied);
const env={...process.env,GCLOUD_PROJECT:'demo-actorology-step2f',ACTOROLOGY_LOCAL_STRESS_DIAGNOSTIC:'1',DC_ORIGIN_RESULT:resultPath,DC_ORIGIN_TRACE:tracePath,
  DC_ORIGIN_ROOT:root,DC_ORIGIN_MODE:mode,DC_ORIGIN_INSTRUMENT_AUDIT:path.join(out,`${runId}.instrumentation.json`),
  NODE_OPTIONS:`--require ${JSON.stringify(path.join(root,'scripts/daily-check-failure-origin-preload.cjs'))}`};
delete env.GOOGLE_APPLICATION_CREDENTIALS;
const log=createWriteStream(logPath);
const child=spawn(process.execPath,[runner],{cwd:root,env,stdio:['ignore','pipe','pipe']});
for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{
  const sanitized=chunk.toString().replace(/Bearer\s+\S+/g,'Bearer [REDACTED]').replace(/idToken["'=:\s]+[^\s,"}]+/gi,'idToken:[REDACTED]');
  log.write(sanitized);
  for(const line of sanitized.split('\n'))if(/ORIGIN_PROGRESS|Script exited|Error:|error:|TimeoutError/.test(line))console.log(line.slice(0,500));
});
const exitCode=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve)});
await new Promise(resolve=>log.end(resolve));
let result=null;try{result=JSON.parse(await readFile(resultPath,'utf8'))}catch{}
const summary={runId,mode,exitCode,status:result?.status??'NO_RESULT',freshPassed:result?.freshPassed??null,
  workerError:result?.workerError??null,resultPath,tracePath,logPath,scratch,timeoutUnchangedSeconds:30,
  clientTimeoutUnchangedMs:55000,diagnosticFlag:'ACTOROLOGY_LOCAL_STRESS_DIAGNOSTIC=1',
  implementationFileMutationCount:0,cloudMutationCount:0};
await writeFile(path.join(out,`${runId}.controller.json`),JSON.stringify(summary,null,2));
console.log('ORIGIN_SESSION',JSON.stringify({mode,exitCode,status:summary.status,freshPassed:summary.freshPassed,resultPath}));
if(exitCode!==0||summary.status!=='COMPLETE')process.exitCode=2;
