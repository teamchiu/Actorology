// Temporarily instruments disposable compiled emulator code, never repository source.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const hash=value=>crypto.createHash('sha256').update(value).digest('hex');
export function install(compiledDir,auditPath){
  if(process.env.ACTOROLOGY_LOCAL_STRESS_DIAGNOSTIC!=='1'||process.env.GCLOUD_PROJECT!=='demo-actorology-step2f')throw Error('LOCAL_DIAGNOSTIC_ONLY');
  const file=path.join(compiledDir,'middleware.js');
  const backupDir=path.join(path.dirname(compiledDir),'origin-diagnostic-backup');
  fs.mkdirSync(backupDir,{recursive:true});
  const backup=path.join(backupDir,'middleware.js');
  const original=fs.readFileSync(file);
  fs.copyFileSync(file,backup);
  const marker='const decodedToken = await admin.auth().verifyIdToken(token);';
  const source=original.toString('utf8');
  if(!source.includes(marker))throw Error('COMPILED_AUTH_MARKER_DRIFT');
  const instrumented=source.replace(marker,
    `globalThis.__DC_ORIGIN_DIAG?.('AUTH_START');\n            ${marker}\n            globalThis.__DC_ORIGIN_DIAG?.('AUTH_DONE');`);
  fs.writeFileSync(file,instrumented);
  const evidence={file:'disposable-compiled/middleware.js',backup,
    originalSha256:hash(original),instrumentedSha256:hash(Buffer.from(instrumented)),restoredSha256:null,restored:false};
  fs.writeFileSync(auditPath,JSON.stringify(evidence,null,2));
  process.on('exit',()=>{
    fs.copyFileSync(backup,file);
    evidence.restoredSha256=hash(fs.readFileSync(file));
    evidence.restored=evidence.restoredSha256===evidence.originalSha256;
    fs.writeFileSync(auditPath,JSON.stringify(evidence,null,2));
  });
  return evidence;
}
