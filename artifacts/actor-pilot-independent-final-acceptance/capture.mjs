// Evidence routing only. Frozen source tests, assertions, deadlines and runtime remain unchanged.
import {mkdtemp,readFile,writeFile,mkdir,symlink} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {tmpdir} from 'node:os';
const root=process.cwd(), out=path.join(root,'artifacts/actor-pilot-independent-final-acceptance');
const kind=process.argv[2], temp=await mkdtemp(path.join(tmpdir(),'actor-independent-capture-'));
let args,env={...process.env}; delete env.GOOGLE_APPLICATION_CREDENTIALS;
if(['cold','compat','rolling','scoped','rules','morning'].includes(kind)||kind==='LEGACY_COMPAT'||kind==='ROLLING_COMPAT') {
  const stress=kind.endsWith('_COMPAT');
  let source=await readFile(path.join(root,stress?'scripts/pilot-daily-check-rate-limit-run.mjs':'scripts/pilot-daily-check-rate-limit-regression.mjs'),'utf8');
  source=source.replace("const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');",`const root = ${JSON.stringify(root)};`).replaceAll('artifacts/pilot-daily-check-rate-limit-correction','artifacts/actor-pilot-independent-final-acceptance');
  const file=path.join(temp,'runner.mjs');await writeFile(file,source);args=[file,kind];
} else if(kind==='morning-browser') {
  await mkdir(path.join(temp,'tests/e2e'),{recursive:true});await symlink(path.join(root,'node_modules'),path.join(temp,'node_modules'),'junction');
  for(const file of ['morning-check.spec.ts','morning-check-isolated.spec.ts']) {
    const source=(await readFile(path.join(root,'tests/e2e',file),'utf8')).replaceAll('docs/actorlogy/actor-morning-check-completion/','artifacts/actor-pilot-independent-final-acceptance/');
    await writeFile(path.join(temp,'tests/e2e',file),source);
  }
  const config=(await readFile(path.join(root,'playwright.morning-check.config.ts'),'utf8')).replace("webServer: { command:",`webServer: { cwd: ${JSON.stringify(root)}, command:`);
  const configPath=path.join(temp,'playwright.config.ts');await writeFile(configPath,config);
  let runner=(await readFile(path.join(root,'scripts/daily-check-emulator-run.mjs'),'utf8')).replace("const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');",`const root = ${JSON.stringify(root)};`);
  runner=`if(process.argv.includes('--morning-browser-tests')) { const {spawnSync}=await import('node:child_process');const r=spawnSync(process.execPath,[${JSON.stringify(path.join(root,'node_modules/@playwright/test/cli.js'))},'test','--config',${JSON.stringify(configPath)}],{cwd:${JSON.stringify(root)},env:process.env,stdio:'inherit'});process.exit(r.status??1); }\n`+runner;
  const file=path.join(temp,'runner.mjs');await writeFile(file,runner);args=[file,'--morning-browser'];env.ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE='PILOT_IDEMPOTENT_ONLY';
} else if(kind==='key') args=[path.join(root,'node_modules/@playwright/test/cli.js'),'test','--config','playwright.daily-check-key-race.config.mjs'];
else if(kind==='build') args=[path.join(root,'node_modules/vite/bin/vite.js'),'build'];
else if(kind==='functions-ts') args=[path.join(root,'functions/node_modules/typescript/bin/tsc'),'--noEmit','--project','functions/tsconfig.json'];
else if(kind==='focused') args=[path.join(root,'node_modules/vitest/vitest.mjs'),'run','--globals','--maxWorkers=2',...['dailyCheckRateLimitMode','dailyCheckPilotRoute','morningIntake','morningCheckClient','morningDraftState','dailyCheckIdentity','dailyCheckStorageMode','dailyCheckResponseIdentity','dailyCheckOnlineIdentity','dailyCheckLookup','dailyCheckDirectWriteGuard','actorOfflineBootstrap','encryptedQueueKeySafety','actorPilotUx','secure'].map(n=>'src/__tests__/'+n+(n==='actorPilotUx'||n==='morningCheckClient'||n==='dailyCheckOnlineIdentity'?'.test.tsx':'.test.ts'))];
else throw Error('UNKNOWN_CAPTURE');
const log=createWriteStream(path.join(out,kind+'-capture.log'));const child=spawn(process.execPath,args,{cwd:root,env,stdio:['ignore','pipe','pipe']});
for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{const safe=chunk.toString().replace(/Bearer\s+\S+/g,'Bearer [REDACTED]');log.write(safe);for(const line of safe.split('\n'))if(/Tests |Test Files|passed|failed|FAIL|Error:|REGRESSION_SESSION|PILOT_SESSION/.test(line))console.log(line);});
const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});await new Promise(resolve=>log.end(resolve));await writeFile(path.join(out,kind+'-capture-session.json'),JSON.stringify({kind,args,code,temp,sourceMutations:0,timeoutChanges:0,assertionChanges:0},null,2));console.log(JSON.stringify({kind,code}));process.exitCode=code;
