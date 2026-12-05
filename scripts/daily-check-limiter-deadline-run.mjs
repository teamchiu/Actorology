// Diagnostic-only controller. Usage: node scripts/daily-check-limiter-deadline-run.mjs PRIMARY|A|B|C|D|THRESHOLD|DEADLINE
import {readFile,writeFile,mkdir,mkdtemp} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import net from 'node:net';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const mode=process.argv[2];if(!['PRIMARY','A','B','C','D','THRESHOLD','DEADLINE'].includes(mode))throw Error('MODE_REQUIRED');
const out=path.join(root,'artifacts/daily-check-limiter-deadline-isolation');await mkdir(out,{recursive:true});
async function free(port){return await new Promise(resolve=>{const s=net.createServer();s.once('error',()=>resolve(false));s.listen(port,'127.0.0.1',()=>s.close(()=>resolve(true)));});}
for(const port of [18080,19099,15001,14400,14500])if(!await free(port))throw Error(`PORT_BUSY:${port}`);
const stamp=new Date().toISOString().replace(/[:.]/g,'-'),prefix=`${mode.toLowerCase()}-${stamp}`;
const scratch=await mkdtemp(path.join(tmpdir(),'actorology-limiter-isolation-'));
const resultPath=path.join(out,`${prefix}.json`),logPath=path.join(out,`${prefix}.emulator.log`),auditPath=path.join(out,`${prefix}.restoration.json`);
let copied=await readFile(path.join(root,'scripts/daily-check-emulator-run.mjs'),'utf8');
const replace=(from,to)=>{if(!copied.includes(from))throw Error(`RUNNER_MARKER_DRIFT:${from}`);copied=copied.replace(from,to);};
replace("const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');",`const root = ${JSON.stringify(root)};`);
copied=`if(process.argv.includes('--isolation-worker')){await import(${JSON.stringify(pathToFileURL(path.join(root,'scripts/daily-check-limiter-deadline-worker.mjs')).href)});process.exit(process.exitCode||0);}\n`+copied;
replace("browser ? '--browser-tests' : '--tests'","'--isolation-worker'");
replace('delete env.GOOGLE_APPLICATION_CREDENTIALS;','delete env.GOOGLE_APPLICATION_CREDENTIALS; env.DC_ISOLATION_COMPILED=path.join(temp,\'functions/lib\');');
const build="run(path.join(root, 'node_modules/typescript/bin/tsc'), ['--project', 'functions/tsconfig.json', '--outDir', path.join(source, 'lib')]);";
replace(build,`${build} const {install}=await import(${JSON.stringify(pathToFileURL(path.join(root,'scripts/daily-check-limiter-deadline-patch.mjs')).href)}); install(path.join(source,'lib'),process.env.DC_ISOLATION_RESTORATION);`);
const runner=path.join(scratch,'runner.mjs');await writeFile(runner,copied);
const env={...process.env,GCLOUD_PROJECT:'demo-actorology-step2f',ACTOROLOGY_LOCAL_STRESS_ERROR_CAPTURE:'1',DC_ISOLATION_MODE:mode,DC_ISOLATION_RESULT:resultPath,DC_ISOLATION_RESTORATION:auditPath};
delete env.GOOGLE_APPLICATION_CREDENTIALS;
const log=createWriteStream(logPath),child=spawn(process.execPath,[runner],{cwd:root,env,stdio:['ignore','pipe','pipe']});
for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{const safe=chunk.toString().replace(/Bearer\s+\S+/g,'Bearer [REDACTED]').replace(/idToken["'=:\s]+[^\s,"}]+/gi,'idToken:[REDACTED]');log.write(safe);for(const line of safe.split('\n'))if(/ISOLATION_PROGRESS|DC_ERROR_ONLY|Script exited|Error:|error:/.test(line))console.log(line.slice(0,800));});
const exitCode=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve)});await new Promise(resolve=>log.end(resolve));
let result=null,restoration=null;try{result=JSON.parse(await readFile(resultPath,'utf8'))}catch{}try{restoration=JSON.parse(await readFile(auditPath,'utf8'))}catch{}
const summary={mode,exitCode,status:result?.status??'NO_RESULT',runCount:result?.runs?.length??0,restored:restoration?.restored??false,resultPath,logPath,auditPath,scratch,timeoutSeconds:30,concurrency:20,maxInstances:20,clientTimeoutMs:55000,cloudMutationCount:0};
await writeFile(path.join(out,`${prefix}.controller.json`),JSON.stringify(summary,null,2));console.log('ISOLATION_SESSION',JSON.stringify(summary));
if(exitCode!==0||summary.status!=='COMPLETE'||!summary.restored)process.exitCode=2;
