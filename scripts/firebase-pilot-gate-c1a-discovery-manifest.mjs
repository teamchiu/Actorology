import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { approval, artifact, docs, docsDir, paths, root, scripts, sha } from './firebase-pilot-gate-c1a-discovery-lib.mjs'
const mp=path.join(root,'docs/actorlogy/spec-manifest.json'), m=JSON.parse(await readFile(mp,'utf8'))
const items=[['HUMAN-APPROVAL-043','1.0.0',approval,1,'AUTHORITATIVE_PRODUCT_DIRECTION'],['GATE-C1A-ARTIFACT','GATE-C1A-0.1.0',artifact,9,'AUTHORITATIVE_PROVISIONAL'],...docs.map(n=>[`GATE-C1A-${n.replace('.md','').replaceAll('_','-')}`,'GATE-C1A-0.1.0',`${docsDir}/${n}`,9,'AUTHORITATIVE_PROVISIONAL']),...scripts.map(p=>[`GATE-C1A-${p.split('/').at(-1).replace('.mjs','').toUpperCase()}`,'GATE-C1A-0.1.0',p,9,'AUTHORITATIVE_PROVISIONAL'])]
m.document_registry=m.document_registry.filter(e=>!paths.includes(e.path)&&!items.some(i=>i[0]===e.document_id))
for(const [document_id,version,p,precedence_rank,classification] of items)m.document_registry.push({document_id,version,path:p,classification,precedence_rank,implementation_authority:false,real_data_authorized:false,external_change_authority:false,sha256:sha(await readFile(path.join(root,p)))})
for(const p of ['AGENTS.override.md','docs/actorlogy/CODEX_HANDOFF.md']){const e=m.document_registry.find(x=>x.path===p);e.sha256=sha(await readFile(path.join(root,p)))}
await writeFile(mp,JSON.stringify(m,null,2)+'\n');console.log(`C1A manifest reconciled (${items.length} entries)`)
