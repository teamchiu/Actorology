import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadShadowSources, root, runShadowCandidate, validateShadowSource } from './shadow-compatibility-lib.mjs'

const checkOnly = process.argv.includes('--check')
const base = { perceivedRecovery:3, fatigue:3, mentalTension:3, energyLevel:3, focusArea:'General', sceneDemand:3 }
const overrides = {
  'fatigue-scale-review': { fatigue:5 }, 'mental-tension-blocked': { mentalTension:5 }, 'scene-demand-blocked': { sceneDemand:5 },
  'recovery-blocked': { perceivedRecovery:5 }, 'energy-blocked': { energyLevel:5 }, 'focus-area-blocked': { focusArea:'Shoulder' },
  'custom-focus-area-blocked': { focusArea:'Other', customFocusArea:'synthetic region' }, 'sleep-duration-unit-ambiguous': { sleepDuration:3 },
  'sleep-quality-default-ambiguous': { sleepQuality:3 }, 'null-missingness': { fatigue:null }, 'zero-missingness': { fatigue:0 },
  'empty-string-missingness': { focusArea:'' }, 'false-missingness': { fatigue:false }, 'utility-default-missingness': { sleepDuration:3 },
  'client-user-id-blocked': { userId:'synthetic-actor' }, 'project-membership-review': { productionId:'synthetic-project' },
  'server-date-review': { date:'2030-01-02' }, 'server-timestamp-compatible': { createdAt:'2030-01-02T00:00:00.000Z' },
  'server-consent-compatible': { consentRecord:{accepted:true,version:'v1'} }, 'readiness-quarantined': {'metrics.readiness':75},
  'scene-risk-quarantined': {'metrics.sceneRisk':25}, 'action-level-quarantined': {'metrics.actionLevel':'MODERATE'}
}

export async function buildFixtures() {
  const sources = await loadShadowSources()
  const errors = validateShadowSource(sources)
  if (errors.length) throw new Error(errors.join('\n'))
  const outputs = new Map()
  for (const [id,description] of sources.shadow.fixtureScenarios) {
    const legacyInput = { ...base, ...(overrides[id] || {}) }
    if (id === 'omitted-field-missingness' || id === 'undefined-missingness') delete legacyInput.fatigue
    const result = runShadowCandidate(sources.shadow, legacyInput)
    const fixture = { fixtureId:id, syntheticOnly:true, description, specialValue:id==='undefined-missingness'?'fatigue=undefined represented by omission':null, legacyInput, expected:{ legacyAccepted:result.legacyAccepted, writeAuthorized:false, migrationAuthorized:false, unsafeAutomaticMappings:[], shadowOnly:true } }
    outputs.set(path.join(root,'shared','shadow-compatibility','fixtures',`${id}.synthetic.json`),`${JSON.stringify(fixture,null,2)}\n`)
  }
  return outputs
}

async function main() {
  const outputs = await buildFixtures()
  if (checkOnly) {
    const drift=[]
    for (const [target,expected] of outputs) { let actual; try { actual=await readFile(target,'utf8') } catch { drift.push(path.basename(target)); continue } if(actual!==expected) drift.push(path.basename(target)) }
    if(drift.length){drift.forEach((entry)=>console.error(`DRIFT: ${entry}`));process.exitCode=1;return}
    console.log(`Shadow fixture drift PASS (${outputs.size} files)`); return
  }
  for(const [target,content] of outputs){await mkdir(path.dirname(target),{recursive:true});await writeFile(target,content)}
  console.log(`Shadow fixtures exported (${outputs.size} files)`)
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) await main()
