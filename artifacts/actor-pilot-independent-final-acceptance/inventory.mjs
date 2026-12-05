// Independent read-only inventory; writes audit evidence only.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
const git = args => execFileSync('git', ['-c', 'core.quotepath=false', ...args], {encoding:'utf8'}).trim();
const hash = p => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const dir = 'artifacts/actor-pilot-independent-final-acceptance/';
const excluded = p => p.startsWith(dir) || p.startsWith('docs/actorlogy/actor-pilot-independent-final-acceptance/');
if (process.argv[2] === 'verify') {
  const baseline = JSON.parse(fs.readFileSync(dir+'baseline.json','utf8'));
  const drift = baseline.files.filter(f => f.sha256 && (!fs.existsSync(f.path) || hash(f.path)!==f.sha256)).map(f=>f.path);
  const result = {drift, staged:git(['diff','--cached','--name-only']), head:git(['rev-parse','HEAD']), baselineFiles:baseline.files.length};
  fs.writeFileSync(dir+'audit-drift.json',JSON.stringify(result,null,2)); console.log(JSON.stringify(result));
} else {
  const files = [...new Set(git(['ls-files','--cached','--others','--exclude-standard']).split('\n'))].filter(p=>p&&!excluded(p)).sort().map(p=>({path:p,sha256:fs.existsSync(p)&&fs.statSync(p).isFile()?hash(p):null,kind:fs.existsSync(p)&&fs.statSync(p).isDirectory()?'DIRECTORY_OR_GITLINK':'FILE'}));
  const manifest = JSON.parse(fs.readFileSync('docs/actorlogy/spec-manifest.json','utf8'));
  const missing=[], mismatches=[];
  for(const e of manifest.document_registry) {if(!fs.existsSync(e.path))missing.push(e.path);else if(hash(e.path)!==e.sha256.toLowerCase())mismatches.push({path:e.path,registered:e.sha256,current:hash(e.path)});}
  const result={branch:git(['branch','--show-current']),head:git(['rev-parse','HEAD']),staged:git(['diff','--cached','--name-only']),status:git(['status','--short','--untracked-files=all']),diffNameStatus:git(['diff','--name-status']),diffStat:git(['diff','--stat']),changed:git(['ls-files','--modified','--others','--exclude-standard']).split('\n').filter(p=>p&&!excluded(p)),manifest:{entries:manifest.document_registry.length,missing,mismatches,implementationAllowlist:manifest.implementation_allowlist},files};
  fs.writeFileSync(dir+'baseline.json',JSON.stringify(result,null,2)); console.log(JSON.stringify({files:files.length,changed:result.changed.length,branch:result.branch,head:result.head,staged:result.staged,manifest:result.manifest}));
}
