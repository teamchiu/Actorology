import{readFile,writeFile}from'node:fs/promises';import path from'node:path';
const base='C:/Users/강민균/AppData/Local/Temp/actorology-create-once-20261002';const fresh=process.argv.includes('--fresh');
const{out}=JSON.parse(await readFile(path.join(base,fresh?'latest-fresh.json':'latest-first.json'),'utf8'));
const http=JSON.parse(await readFile(path.join(out,'http-results.json'),'utf8'));const lines=(await readFile(path.join(out,'functions-and-test.log'),'utf8')).split('\n');
const groups=http.records.map(r=>({label:r.label,requests:r.requests,createsWon:0,alreadyExists:0,begun:0,finished:0}));let index=0;
for(const line of lines){const group=groups[index];if(!group)continue;
 if(line.includes('"event":"LOCAL_CREATE_ONCE_WON"'))group.createsWon++;
 if(line.includes('"event":"LOCAL_CREATE_ONCE_ALREADY_EXISTS"'))group.alreadyExists++;
 if(line.includes('Beginning execution of "asia-northeast3-api"'))group.begun++;
 if(line.includes('Finished "asia-northeast3-api"')){group.finished++;if(group.finished===group.requests)index++;}
}
const valid=index===groups.length&&groups.every(g=>g.createsWon===1&&g.begun===g.requests&&g.finished===g.requests);
const result={segmentationValidated:valid,method:'sequential HTTP batches; exact begin/finish count and one CREATE_WON per batch crosscheck',groups,totalAlreadyExists:groups.reduce((n,g)=>n+g.alreadyExists,0),twentyWayAlreadyExists:groups.filter(g=>g.requests===20).reduce((n,g)=>n+g.alreadyExists,0),hundredWayAlreadyExists:groups.filter(g=>g.requests===100).reduce((n,g)=>n+g.alreadyExists,0)};
await writeFile(path.join(out,'collision-counts.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));if(!valid)process.exitCode=1;
