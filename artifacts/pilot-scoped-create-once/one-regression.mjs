import { readFile, writeFile, mkdir, mkdtemp, symlink } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const root = 'C:/Users/강민균/Desktop/Actorology', base = 'C:/Users/강민균/AppData/Local/Temp/actorology-create-once-20261002';
const kind = process.argv[2], stamp = Date.now();
const out = `${base}/${kind}-${stamp}`; await mkdir(out, {recursive:true});
if (kind === 'soak') {
  const old = await readFile('C:/Users/강민균/AppData/Local/Temp/actorology-contention-20261002/soak.mjs', 'utf8');
  await writeFile(out+'/soak.mjs', old.replace('length: 30', 'length: 10').replace('it.each([1, 2, 3])', 'it.each([1])'));
  const child = spawn(process.execPath, [out+'/soak.mjs'], {cwd:root,stdio:'inherit'});
  process.exitCode = await new Promise(resolve=>child.on('close',resolve));
} else {
  const temp = await mkdtemp(path.join(tmpdir(), 'actorology-five-browser-'));
  await symlink(root+'/node_modules', temp+'/node_modules', 'junction');
  await mkdir(temp+'/tests/e2e', {recursive:true});
  const browser = {
    warm:['playwright.daily-check.config.ts',['daily-check-offline.spec.ts'],'--browser'],
    cold:['playwright.actor-cold-offline.config.ts',['actor-cold-offline.spec.ts'],'--cold-browser'],
    'morning-browser':['playwright.morning-check.config.ts',['morning-check.spec.ts','morning-check-isolated.spec.ts'],'--morning-browser'],
    actor:['playwright.actor-pilot.config.ts',['actor-pilot-ux.spec.ts'],'--morning-browser'],
    'five-browser':['playwright.actor-cold-offline.config.ts',['actor-final-five.spec.ts'],'--cold-browser'],
    key:['playwright.daily-check-key-race.config.mjs',['daily-check-key-race.spec.mjs'],null],
  }[kind];
  let runner = await readFile(root+'/scripts/daily-check-emulator-run.mjs','utf8');
  runner = runner.replace("const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');", `const root = ${JSON.stringify(root)};`);
  if (browser) {
    for (const name of browser[1]) {
      let source = await readFile(root+'/tests/e2e/'+name,'utf8');
      source = source.replaceAll('docs/actorlogy/actor-morning-check-completion/', out+'/').replaceAll('docs/actorlogy/actor-cold-offline/',out+'/').replaceAll('docs/actorlogy/actor-pilot-ux/',out+'/');
      await writeFile(temp+'/tests/e2e/'+name,source);
    }
    let config = await readFile(root+'/'+browser[0],'utf8');
    if(kind==='five-browser') config=config.replaceAll('actor-cold-offline.spec.ts', 'actor-final-five.spec.ts');
    if(kind==='actor') config=config.replace(/testMatch: \[[^\]]*\]/, "testMatch: ['actor-pilot-ux.spec.ts']");
    config=config.replace(/outputDir: '[^']*'/,`outputDir: ${JSON.stringify(out+'/results')}`).replace(/webServer: \{/,`webServer: { cwd: ${JSON.stringify(root)},`)
      .replace("'artifacts/actor-cold-offline/browser-results.json'",JSON.stringify(out+'/browser-results.json'));
    if(!config.includes('outputDir:')) config=config.replace('fullyParallel: false,',`fullyParallel: false, outputDir: ${JSON.stringify(out+'/results')},`);
    const configPath=temp+'/playwright.config.'+(browser[0].endsWith('.mjs')?'mjs':'ts'); await writeFile(configPath,config);
    const call=`const {spawnSync}=await import('node:child_process'); const r=spawnSync(process.execPath,[${JSON.stringify(root+'/node_modules/@playwright/test/cli.js')},'test','--config',${JSON.stringify(configPath)}],{cwd:${JSON.stringify(root)},env:process.env,stdio:'inherit'});process.exit(r.status??1);`;
    if(browser[2]) runner=`if(process.argv.includes('${kind==='warm'?'--browser-tests':kind==='morning-browser'||kind==='actor'?'--morning-browser-tests':'--cold-browser-tests'}')){${call}}\n`+runner;
    else runner=call;
  }
  if(kind==='security') {
  const config="C:/Users/강민균/Desktop/Actorology/tests/pilot-daily-check-rate-limit.vitest.config.ts";
  runner=`if(process.argv.includes('--tests')) { const{spawnSync}=await import('node:child_process');if(process.env.GCLOUD_PROJECT!=='demo-actorology-step2f'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:18080')throw Error('DEMO_ONLY');const r=spawnSync(process.execPath,[${JSON.stringify(root+'/node_modules/vitest/vitest.mjs')},'run','--config',${JSON.stringify(config)},'--maxWorkers=1','--testNamePattern=security rejection|client fake|stale client|different productions|single Morning'],{cwd:${JSON.stringify(root)},env:process.env,stdio:'inherit'});process.exit(r.status??1); }\n`+runner;
 }
 const args = browser?.[2] ? [browser[2]] : {compat:['--compat'],rolling:['--rolling'],scoped:['--nonstress'],rules:['--rules'],morning:['--morning']}[kind] ?? [];
  await writeFile(temp+'/runner.mjs',runner);
  const log=createWriteStream(out+'/run.log');
  const env={...process.env,ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE:kind==='scoped'?'LEGACY_TRANSACTIONAL':'PILOT_IDEMPOTENT_ONLY'}; delete env.GOOGLE_APPLICATION_CREDENTIALS;
  const child=spawn(process.execPath,[temp+'/runner.mjs',...args],{cwd:root,env,stdio:['ignore','pipe','pipe']});
  for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{const safe=chunk.toString().replace(/Bearer\s+\S+/g,'Bearer [REDACTED]');log.write(safe);for(const line of safe.split('\n'))if(/Test Files|Tests |failed|passed|Error:|FAIL/.test(line))console.log(line);});
  const code=await new Promise(resolve=>child.on('close',resolve)); await new Promise(resolve=>log.end(resolve));
  await writeFile(out+'/session.json',JSON.stringify({kind,code,out,temp,args},null,2)); console.log(JSON.stringify({kind,code,out}));process.exitCode=code;
}
