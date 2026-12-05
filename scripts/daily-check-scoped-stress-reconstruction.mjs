// Diagnostic-only controller: copies the existing disposable runner into OS temp.
import { readFile, writeFile, mkdir, mkdtemp } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const out=path.join(root,'artifacts/daily-check-scoped-stress-reconstruction');
const sessions=Number(process.argv[process.argv.indexOf('--sessions')+1]||1);
const rounds=Number(process.argv[process.argv.indexOf('--rounds')+1]||1);
const prefix=process.argv.includes('--trace')?'trace-session':process.argv.includes('--same')?'same-session':process.argv.includes('--fresh')?'fresh-session':'sequence';
if(!Number.isInteger(sessions)||sessions<1||!Number.isInteger(rounds)||rounds<1||sessions>20||rounds>50)throw Error('INVALID_DIAGNOSTIC_BOUNDS');
async function free(port){return await new Promise(resolve=>{const s=net.createServer();s.once('error',()=>resolve(false));s.listen(port,'127.0.0.1',()=>s.close(()=>resolve(true)));});}
await mkdir(out,{recursive:true});
const summary={schemaVersion:'0.1',prefix,sessions,rounds,startedAt:new Date().toISOString(),results:[]};
for(let n=1;n<=sessions;n++){
  const ports=[18080,19099,15001,14400,14500];
  const portState=await Promise.all(ports.map(free));
  if(portState.some(x=>!x))throw Error(`PORT_NOT_FREE_BEFORE_SESSION:${JSON.stringify({ports,portState})}`);
  const temp=await mkdtemp(path.join(tmpdir(),'actorology-reconstruction-'));
  const id=`${prefix}-${String(n).padStart(2,'0')}`;
  const resultPath=path.join(out,`${id}.json`);
  const logPath=path.join(out,`${id}.emulator.log`);
  let copied=await readFile(path.join(root,'scripts/daily-check-emulator-run.mjs'),'utf8');
  copied=copied.replace("const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');",`const root = ${JSON.stringify(root)};`);
  copied=`if(process.argv.includes('--reconstruction-worker')){await import(${JSON.stringify(pathToFileURL(path.join(root,'scripts/daily-check-scoped-stress-reconstruction-worker.mjs')).href)});process.exit(process.exitCode||0);}\n`+copied;
  const original="browser ? '--browser-tests' : '--tests'";
  if(!copied.includes(original))throw Error('RUNNER_COMMAND_DRIFT');
  copied=copied.replace(original,"'--reconstruction-worker'");
  const runner=path.join(temp,'reconstruction-runner.mjs');
  await writeFile(runner,copied);
  const env={...process.env,DC_RECON_RESULT:resultPath,DC_RECON_ROUNDS:String(rounds),DC_RECON_SESSION:id};
  if(process.argv.includes('--trace')) {
    env.DC_DIAGNOSTIC_TRACE=path.join(out,`${id}.server-events.jsonl`);
    env.DC_DIAGNOSTIC_ROOT=root;
    env.NODE_OPTIONS=`--require ${JSON.stringify(path.join(root,'scripts/daily-check-scoped-stress-diagnostic-trace.cjs'))}`;
  }
  delete env.GOOGLE_APPLICATION_CREDENTIALS;
  const log=await import('node:fs').then(m=>m.createWriteStream(logPath));
  const child=spawn(process.execPath,[runner],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  let tail='';
  for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{
    const sanitized=chunk.toString().replace(/Bearer\s+\S+/g,'Bearer [REDACTED]').replace(/idToken["'=:\s]+[^\s,"}]+/g,'idToken:[REDACTED]');
    log.write(sanitized); tail=(tail+sanitized).slice(-16000);
    for(const line of sanitized.split('\n'))if(/RECON_PROGRESS|Script exited|Error:|error:|TimeoutError/.test(line))console.log(line.slice(0,800));
  });
  const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve)});
  await new Promise(resolve=>log.end(resolve));
  let result=null;try{result=JSON.parse(await readFile(resultPath,'utf8'))}catch{}
  const item={session:id,childPid:child.pid,exitCode:code,status:result?.status??'NO_RESULT',iterations:result?.iterations?.length??0,
    failure:result?.failure??null,logPath};
  summary.results.push(item);await writeFile(path.join(out,`${prefix}-controller.json`),JSON.stringify(summary,null,2));
  console.log('RECON_SESSION',JSON.stringify({session:id,exitCode:code,status:item.status,iterations:item.iterations}));
  if(code!==0||item.status!=='PASS'){summary.stoppedOnFailure=true;break;}
}
summary.finishedAt=new Date().toISOString();await writeFile(path.join(out,`${prefix}-controller.json`),JSON.stringify(summary,null,2));
if(summary.stoppedOnFailure)process.exitCode=2;
