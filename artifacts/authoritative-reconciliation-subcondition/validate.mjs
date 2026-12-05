import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import path from 'node:path';
const root='C:/Users/강민균/Desktop/Actorology';
const base='C:/Users/강민균/AppData/Local/Temp/actorology-reconciliation-20261002';
const dir=path.join(base,'validation-'+Date.now());await mkdir(dir);
const commands=[['unit','npm.cmd test -- --maxWorkers=2'],['lint','npm.cmd run lint'],['build','npm.cmd run build'],['functions-typecheck','node node_modules/typescript/bin/tsc --project functions/tsconfig.json --noEmit'],['diff-check','git diff --check']];
const results=[];
for(const[name,command]of commands){const file=path.join(dir,name+'.log');let output='';const child=spawn('C:/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',['-NoProfile','-Command',command],{cwd:root,stdio:['ignore','pipe','pipe']});for(const stream of[child.stdout,child.stderr])stream.on('data',x=>output+=x.toString());const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve);});await writeFile(file,output);results.push({name,command,code,log:file});console.log(JSON.stringify({name,code,summary:output.split('\n').filter(x=>/Test Files|Tests |error |Error|built in/.test(x)).slice(-12)}));}
await writeFile(path.join(dir,'results.json'),JSON.stringify(results,null,2));await writeFile(path.join(base,'latest-validation.json'),JSON.stringify({dir}));console.log(JSON.stringify({dir,results}));
