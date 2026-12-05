import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { approval, artifact, correctionDocs, c1Docs, fileSha, newPaths, root, scripts } from './firebase-pilot-gate-c1-review-correction-lib.mjs'
const mp=path.join(root,'docs/actorlogy/spec-manifest.json'),m=JSON.parse(await readFile(mp,'utf8'))
const items=[['HUMAN-APPROVAL-044','1.0.0',approval,1,'AUTHORITATIVE_PRODUCT_DIRECTION'],['GATE-C1-CORRECTION-ARTIFACT','GATE-C1-CORRECTION-0.1.0',artifact,9,'AUTHORITATIVE_PROVISIONAL'],...correctionDocs.map(p=>[`GATE-C1-CORRECTION-${p.split('/').at(-1).replace('.md','').replaceAll('_','-')}`,'GATE-C1-CORRECTION-0.1.0',p,9,'AUTHORITATIVE_PROVISIONAL']),...scripts.map(p=>[`GATE-C1-CORRECTION-${p.split('/').at(-1).replace('.mjs','').toUpperCase()}`,'GATE-C1-CORRECTION-0.1.0',p,9,'AUTHORITATIVE_PROVISIONAL'])]
m.document_registry=m.document_registry.filter(e=>!newPaths.includes(e.path)&&!items.some(i=>i[0]===e.document_id))
for(const [document_id,version,p,precedence_rank,classification] of items)m.document_registry.push({document_id,version,path:p,classification,precedence_rank,implementation_authority:false,real_data_authorized:false,external_change_authority:false,sha256:await fileSha(p)})
for(const p of [...c1Docs,'AGENTS.override.md','docs/actorlogy/CODEX_HANDOFF.md']){const e=m.document_registry.find(x=>x.path===p);if(!e)throw new Error(`ENTRY_NOT_FOUND:${p}`);e.sha256=await fileSha(p)}
await writeFile(mp,JSON.stringify(m,null,2)+'\n');console.log(`C1 correction manifest reconciled (${items.length} new entries; ${c1Docs.length} C1 hashes updated)`)
