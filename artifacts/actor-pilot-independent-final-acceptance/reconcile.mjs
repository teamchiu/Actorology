// Evidence-only current inventory and historical-pin comparison; no Manifest reconciliation writes.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const dir='artifacts/actor-pilot-independent-final-acceptance/';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const baseline=read(dir+'baseline.json');
const old=read('artifacts/daily-check-scoped-identity-corrected-reconciliation/daily-check-corrected-reconciliation.v0.1.json');
const pilot=read('artifacts/pilot-daily-check-rate-limit-correction/pilot-daily-check-rate-limit-correction.v0.1.json');
const cold=read('artifacts/actor-cold-offline/local-hash-audit.json');
const intended=new Set([...old.implementationFiles.map(f=>f.path),...pilot.sourcePins.map(f=>f.path)]);
for(const folder of ['actor-cold-offline','actor-morning-check-completion','actor-pilot-ux']) {
  for(const name of fs.readdirSync('docs/actorlogy/'+folder).filter(n=>n.startsWith('FINAL_')&&n.endsWith('.md'))) {
    const text=fs.readFileSync('docs/actorlogy/'+folder+'/'+name,'utf8');
    for(const m of text.matchAll(/(?:src|functions|tests|scripts)\/[A-Za-z0-9_./-]+\.(?:tsx|ts|mjs|css)/g))intended.add(m[0]);
  }
}
for(const p of ['playwright.actor-cold-offline.config.ts','playwright.actor-pilot.config.ts','playwright.morning-check.config.ts','src/App.tsx','src/components/ui/AppUpdatePrompt.tsx','vite.config.ts'])intended.add(p);
const counts={};
const inventory=baseline.changed.map(p=>{
  const classification=intended.has(p)?'INTENDED_ACTOR_PILOT_CHANGE':/^(functions\/lib\/|test-results\/)/.test(p)?'GENERATED_LOCAL_OUTPUT':/^(artifacts\/|docs\/actorlogy\/)/.test(p)&&!p.includes('HUMAN-APPROVAL-051')?'EVIDENCE_ONLY':/^scripts\/daily-check-(failure-origin|limiter-deadline|rate-limiter|scoped-stress)/.test(p)?'EVIDENCE_ONLY':/^\.agents\/|^\.serena\/|^agency-agents\/?$/.test(p)||['.env.example','.repomixignore','repomix-output.xml','skills-lock.json'].includes(p)||p.includes('HUMAN-APPROVAL-051')?'PREEXISTING_UNRELATED_DIRTY':'UNEXPLAINED';
  counts[classification]=(counts[classification]??0)+1;
  const category=/^functions\/src\//.test(p)?'BACKEND_RUNTIME':/^src\/__tests__\//.test(p)?'UNIT_TEST':/^src\/utils\/encrypted|^src\/stores\/useMorningDraft/.test(p)?'ENCRYPTION_LOCAL_PERSISTENCE':/^src\/hooks\/useOffline|useAuthStore|AppUpdatePrompt|vite.config/.test(p)?'OFFLINE_PWA':/^src\//.test(p)?'FRONTEND_RUNTIME':/^tests\/e2e\/|^playwright/.test(p)?'BROWSER_E2E':/^tests\/|^scripts\//.test(p)?'EMULATOR_HARNESS':'OTHER';
  return {path:p,classification,category,sha256:baseline.files.find(f=>f.path===p)?.sha256??null};
});
const coldDrift=cold.files.filter(f=>fs.existsSync(f.path)&&hash(f.path)!==f.after.toLowerCase()).map(f=>f.path);
const pilotDrift=pilot.sourcePins.filter(f=>hash(f.path)!==f.sha256.toLowerCase()).map(f=>f.path);
const result={counts,inventory,unexplained:inventory.filter(f=>f.classification==='UNEXPLAINED'),coldPins:{checked:cold.files.length,drift:coldDrift,authorizedPilotDelta:['functions/src/routes/me.ts']},pilotPins:{checked:pilot.sourcePins.length,drift:pilotDrift},manifest:baseline.manifest,sourcePins:inventory.filter(f=>f.classification==='INTENDED_ACTOR_PILOT_CHANGE')};
fs.writeFileSync(dir+'complete-inventory.json',JSON.stringify(result,null,2));console.log(JSON.stringify({counts,unexplained:result.unexplained,coldPins:result.coldPins,pilotPins:result.pilotPins}));
