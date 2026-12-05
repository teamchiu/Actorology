// Local emulator-only, disposable compiled-code isolation. Repository runtime stays untouched.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function install(lib,auditPath){
  if(process.env.ACTOROLOGY_LOCAL_STRESS_ERROR_CAPTURE!=='1'||process.env.GCLOUD_PROJECT!=='demo-actorology-step2f')throw Error('LOCAL_ONLY');
  const mode=process.env.DC_ISOLATION_MODE;
  if(!['PRIMARY','A','B','C','D','DEADLINE','THRESHOLD'].includes(mode))throw Error('INVALID_MODE');
  const entries=[];
  const patch=(relative,transform)=>{
    const file=path.join(lib,relative),original=fs.readFileSync(file);
    const replacement=transform(original.toString('utf8'));
    if(replacement===original.toString('utf8'))throw Error(`PATCH_MARKER_MISSING:${relative}:${mode}`);
    fs.writeFileSync(file,replacement);
    entries.push({file,original,relative,originalSha256:sha(original),temporarySha256:sha(Buffer.from(replacement))});
  };
  const safe=`const scrub = value => String(value ?? '').replace(/Bearer\\s+\\S+/gi,'[REDACTED]').replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+/g,'[REDACTED_EMAIL]').replace(/(?:token|key|password)[^\\s,}]*/gi,'[REDACTED_SECRET]').slice(0,220);\n        console.error('DC_ERROR_ONLY', JSON.stringify({at:new Date().toISOString(),requestId:res.locals.requestId||'unknown',name:scrub(err.name),code:scrub(err.code),message:scrub(err.message),causeName:scrub(err.cause?.name),causeCode:scrub(err.cause?.code),grpcCode:scrub(err.details?.code||err.status),stack:String(err.stack||'').split('\\n').slice(0,5).map(scrub)}));`;
  try{
    patch('middleware.js',s=>{
      const marker='app.use((err, req, res, _next) => {';
      if(!s.includes(marker))throw Error('ERROR_HANDLER_MARKER_DRIFT');
      return s.replace(marker,`${marker}\n      if (process.env.ACTOROLOGY_LOCAL_STRESS_ERROR_CAPTURE === '1') { ${safe} }`);
    });
    if(['A','B','C','DEADLINE'].includes(mode))patch('routes/me.js',s=>{
      const limiter="await (0, rateLimit_1.assertRateLimit)('daily_check_actor', actorId, rateLimit_1.DAILY_CHECK_RATE_LIMIT);";
      if(!s.includes(limiter))throw Error('LIMITER_MARKER_DRIFT');
      if(mode==='A')return s.replace(limiter,`${limiter}\n        res.json({ success:true, diagnosticOnly:true, productionId, date, userId:actorId }); return;`);
      if(mode==='B')return s.replace(limiter,`if (process.env.DC_ISOLATION_MODE !== 'B') ${limiter}`);
      if(mode==='C'){
        const marker="if ('existing' in transactionResult) {\n            assertExistingCheckinValid(transactionResult.existing || {});\n        }";
        if(!s.includes(marker))throw Error('CANONICAL_MARKER_DRIFT');
        return s.replace(marker,`${marker}\n        res.json({ success:true, diagnosticOnly:true, productionId, date, userId:actorId }); return;`);
      }
      // No Firestore and no health payload: isolated synthetic probe in same Function runtime.
      const route="exports.meRouter.post('/me/daily-check', async (req, res, next) => {";
      if(!s.includes(route))throw Error('ROUTE_MARKER_DRIFT');
      return s.replace(route,`${route}\n    if (process.env.DC_ISOLATION_MODE === 'DEADLINE' && req.headers['x-diagnostic-deadline'] === '1') { await new Promise(r=>setTimeout(r,35000)); res.json({diagnosticOnly:true}); return; }`);
    });
  }catch(error){for(const e of entries)fs.writeFileSync(e.file,e.original);throw error;}
  const evidence={mode,entries:entries.map(({relative,originalSha256,temporarySha256})=>({relative,originalSha256,temporarySha256})),restored:false};
  fs.writeFileSync(auditPath,JSON.stringify(evidence,null,2));
  const restore=()=>{for(const e of entries)fs.writeFileSync(e.file,e.original);evidence.entries.forEach((x,i)=>x.restoredSha256=sha(fs.readFileSync(entries[i].file)));evidence.restored=evidence.entries.every(x=>x.originalSha256===x.restoredSha256);fs.writeFileSync(auditPath,JSON.stringify(evidence,null,2));};
  process.once('exit',restore);
  return evidence;
}
