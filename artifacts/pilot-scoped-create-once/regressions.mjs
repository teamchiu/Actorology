import{readFile,writeFile,mkdir}from'node:fs/promises';import{spawn}from'node:child_process';import path from'node:path';
const root='C:/Users/강민균/Desktop/Actorology',base='C:/Users/강민균/AppData/Local/Temp/actorology-create-once-20261002';
let source=await readFile('C:/Users/강민균/AppData/Local/Temp/actorology-final-five-20261002/run-regression.mjs','utf8');
source=source.replace("base = 'C:/Users/강민균/AppData/Local/Temp/actorology-final-five-20261002'",`base = '${base}'`);
// Additional existing security/stale-client tests, without repeating stress cases.
source=source.replace('const args = browser?.[2]',`if(kind==='security') {
  const config=${JSON.stringify(root+'/tests/pilot-daily-check-rate-limit.vitest.config.ts')};
  runner=\`if(process.argv.includes('--tests')) { const{spawnSync}=await import('node:child_process');if(process.env.GCLOUD_PROJECT!=='demo-actorology-step2f'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:18080')throw Error('DEMO_ONLY');const r=spawnSync(process.execPath,[\${JSON.stringify(root+'/node_modules/vitest/vitest.mjs')},'run','--config',\${JSON.stringify(config)},'--maxWorkers=1','--testNamePattern=security rejection|client fake|stale client|different productions|single Morning'],{cwd:\${JSON.stringify(root)},env:process.env,stdio:'inherit'});process.exit(r.status??1); }\\n\`+runner;
 }
 const args = browser?.[2]`);
const file=path.join(base,'one-regression.mjs');await writeFile(file,source);
const kinds=process.argv.slice(2);const results=[];
for(const kind of kinds){console.log('REGRESSION_START '+kind);const child=spawn(process.execPath,[file,kind],{cwd:root,stdio:'inherit'});const code=await new Promise(resolve=>child.once('close',resolve));results.push({kind,code});await writeFile(path.join(base,'regressions-results.json'),JSON.stringify(results,null,2));}
console.log(JSON.stringify({results}));process.exitCode=results.some(x=>x.code!==0)?1:0;
