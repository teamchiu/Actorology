// Narrow local reproduction; original test assertions/deadlines/concurrency unchanged.
import {readFile,writeFile,mkdir,mkdtemp,copyFile} from 'node:fs/promises';
import {createWriteStream,readFileSync,statSync,existsSync} from 'node:fs';
import {spawn,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {pathToFileURL} from 'node:url';
const root=process.cwd(),out=path.join(root,'artifacts/pilot-daily-check-convergence-correction/reproduce');await mkdir(out,{recursive:true});
const temp=await mkdtemp(path.join(tmpdir(),'actorology-convergence-capture-'));
const git=args=>execFileSync('git',['-c','core.quotepath=false',...args],{encoding:'utf8'}).trim();
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const pins=JSON.parse(await readFile('artifacts/actor-pilot-independent-final-acceptance/complete-inventory.json','utf8')).sourcePins.map(f=>({path:f.path,sha256:hash(f.path)}));
const files=git(['ls-files','--cached','--others','--exclude-standard']).split('\n').filter(p=>p&&existsSync(p)&&statSync(p).isFile()).map(p=>({path:p,sha256:hash(p)}));
const baseline={branch:git(['branch','--show-current']),head:git(['rev-parse','HEAD']),staged:git(['diff','--cached','--name-only']),status:git(['status','--short','--untracked-files=all']),diffNameStatus:git(['diff','--name-status']),diffStat:git(['diff','--stat']),pins,files};
if(baseline.branch!=='fix/daily-check-encryption-key-init-race-v0.1'||baseline.head!=='f39312e9487a78bc9e785c6dd564a31731c585d2'||baseline.staged)throw Error('BASELINE_MISMATCH');
await writeFile(path.join(out,'baseline.json'),JSON.stringify(baseline,null,2));
let runner=await readFile('scripts/daily-check-emulator-run.mjs','utf8');
runner=runner.replace("const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');",`const root = ${JSON.stringify(root)};`)
 .replace("browser ? '--browser-tests' : '--tests'","'--pilot-tests'");
const build="run(path.join(root, 'node_modules/typescript/bin/tsc'), ['--project', 'functions/tsconfig.json', '--outDir', path.join(source, 'lib')]);";
if(!runner.includes(build))throw Error('BUILD_ANCHOR_DRIFT');
runner=runner.replace(build,build+`\n await (await import(${JSON.stringify(pathToFileURL(path.join(root,'scripts/pilot-daily-check-convergence-instrument.mjs')).href)})).instrument(source);`);
runner=`if(process.argv.includes('--pilot-tests')) {
  const {spawnSync}=await import('node:child_process');
  if(process.env.GCLOUD_PROJECT!=='demo-actorology-step2f'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:18080'||process.env.ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE!=='PILOT_IDEMPOTENT_ONLY')throw Error('DEMO_ONLY');
  const r=spawnSync(process.execPath,[${JSON.stringify(path.join(root,'node_modules/vitest/vitest.mjs'))},'run','--config','tests/pilot-daily-check-rate-limit.vitest.config.ts','--maxWorkers=1','--testNamePattern','single Morning|20 concurrent clean identity run','--bail=1'],{cwd:${JSON.stringify(root)},env:process.env,stdio:'inherit'});process.exit(r.status??1);
}\n`+runner;
const file=path.join(temp,'runner.mjs');await writeFile(file,runner);
const env={...process.env,ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE:'PILOT_IDEMPOTENT_ONLY',PILOT_LIMITER_RESULT_PATH:path.join(out,'http-results.json')};delete env.GOOGLE_APPLICATION_CREDENTIALS;
const log=createWriteStream(path.join(out,'functions-and-test.log'));const child=spawn(process.execPath,[file],{cwd:root,env,stdio:['ignore','pipe','pipe']});
for(const s of [child.stdout,child.stderr])s.on('data',chunk=>{const safe=chunk.toString().replace(/Bearer\s+\S+/g,'Bearer [REDACTED]').replace(/idToken["'=:\s]+[^\s,"}]+/gi,'idToken:[REDACTED]');log.write(safe);for(const line of safe.split('\n'))if(/LOCAL_FIRST_CONVERGENCE_500|PILOT_LIMITER_EVIDENCE|Test Files|Tests |FAIL|Error:/.test(line))console.log(line);});
const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});await new Promise(resolve=>log.end(resolve));
if(existsSync('firestore-debug.log'))await copyFile('firestore-debug.log',path.join(out,'firestore-debug.log'));
const drift=pins.filter(p=>hash(p.path)!==p.sha256).map(p=>p.path);
await writeFile(path.join(out,'session.json'),JSON.stringify({code,temp,diagnosticRuntime:'DISPOSABLE_EMULATOR_BUILD_ONLY',functionalSourceDrift:drift,staged:git(['diff','--cached','--name-only']),head:git(['rev-parse','HEAD'])},null,2));console.log(JSON.stringify({code,drift,temp}));process.exitCode=code;
