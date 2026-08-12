import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildCanonicalInventory, limitationNotice, loadShadowSources, markdownTable, root, validateShadowSource } from './shadow-compatibility-lib.mjs'

const checkOnly = process.argv.includes('--check')
const yesNo = (value) => value ? 'true' : 'false'
const list = (values) => values.map((value) => `- ${value}`).join('\n')

function documents(sources, canonical) {
  const { shadow } = sources
  const mappings = shadow.mappingEntries
  const legacy = shadow.legacyContract.fields
  const common = limitationNotice
  const fieldColumns = ['legacyField','canonicalField','classification','automaticMigrationAuthorized','semanticReason','typeCompatibility','rangeCompatibility','missingnessCompatibility','informationLossRisk','runtimeBehaviorDifference','recommendedAction','gateState']
  const legacyColumns = ['legacyField','sourceLocation','type','range','required','nullable','missingBehavior','clientWritable','serverOwned','runtimeUsed','derivedMetricUsed','privacyNotes']
  const canonicalColumns = ['questionId','fieldName','type','range','missingCodes','required','clientWritable','serverOwned','productionVisible','scoreInput','predictionFeature','runtimeAuthorized']
  const questionRows = canonical.map((question) => {
    const matches = mappings.filter((entry) => entry.canonicalField === question.fieldName)
    return { questionId: question.questionId, canonicalField: question.fieldName, legacyFields: matches.map((entry) => entry.legacyField).filter(Boolean).join(', ') || 'none', classifications: matches.map((entry) => entry.classification).join(', ') || 'CANONICAL_ONLY', runtimeAuthorized: question.runtimeAuthorized }
  })
  const counts = Object.fromEntries(shadow.gateStates.map((state) => [state, mappings.filter((entry) => entry.gateState === state).length]))
  const docs = new Map()
  docs.set('SHADOW_COMPATIBILITY_OVERVIEW.md', `# Shadow Compatibility Overview\n\n${common}ASCG-001 compares the active legacy six-field daily-check contract with frozen AMR, ACRDC, AQD and ARRA sources. It is a pure, deterministic assessment. It creates only shadow candidates with \`shadowOnly=true\` and \`writeAuthorized=false\`. READY_FOR_EXPLICIT_MAPPING is not migration approval.\n\n## Frozen sources\n\n${list(Object.entries(shadow.frozenSources).map(([key,value]) => `${key}: ${value.path} (${value.sha256})`))}\n`)
  docs.set('LEGACY_CONTRACT_INVENTORY.md', `# Legacy Contract Inventory\n\n${common}Inventory was derived from static repository source, types, schema, Rules and tests only. Firestore was not queried.\n\n${markdownTable(legacy, legacyColumns)}`)
  docs.set('CANONICAL_TARGET_INVENTORY.md', `# Canonical Target Inventory\n\n${common}The inventory is derived from the frozen AMR question set, ACRDC authority matrix, AQD presentation state and ARRA boundary. All 11 questions are non-production and runtime controls remain disabled.\n\n${markdownTable(canonical, canonicalColumns)}`)
  docs.set('FIELD_COMPATIBILITY_MATRIX.md', `# Field Compatibility Matrix\n\n${common}Every automaticMigrationAuthorized value is false. READY_FOR_EXPLICIT_MAPPING means only that a later authorized design may specify an explicit mapping.\n\n${markdownTable(mappings, fieldColumns)}`)
  docs.set('QUESTION_COMPATIBILITY_MATRIX.md', `# Question Compatibility Matrix\n\n${common}Question-level results preserve ASDC 10 + APEX 1. APEX remains a separate exposure questionnaire draft.\n\n${markdownTable(questionRows, ['questionId','canonicalField','legacyFields','classifications','runtimeAuthorized'])}`)
  docs.set('MISSINGNESS_COMPATIBILITY.md', `# Missingness Compatibility\n\n${common}Legacy patterns observed: ${shadow.missingnessPolicy.legacyPatterns.join(', ')}. Canonical responses require the explicit ANSWERED/MISSING discriminated union. No pattern, default, falsy value or omission may be translated into a missingCode. Ambiguity is classified SEMANTIC_REVIEW_REQUIRED or BLOCKED_UNSAFE_MAPPING. Zero may be a valid canonical answer and must never be treated as missing.\n`)
  docs.set('SEMANTIC_DIFFERENCES.md', `# Semantic Differences\n\n${common}${mappings.filter((entry) => ['SEMANTIC_REVIEW_REQUIRED','BLOCKED_UNSAFE_MAPPING'].includes(entry.classification)).map((entry) => `- **${entry.legacyField ?? 'none'} → ${entry.canonicalField ?? 'none'}**: ${entry.semanticReason}`).join('\n')}\n`)
  docs.set('INFORMATION_LOSS_REGISTER.md', `# Information Loss Register\n\n${common}${mappings.filter((entry) => !['NOT_APPLICABLE'].includes(entry.informationLossRisk)).map((entry) => `- ${entry.legacyField ?? 'none'} → ${entry.canonicalField ?? 'none'}: ${entry.informationLossRisk}; action: ${entry.recommendedAction}.`).join('\n')}\n`)
  docs.set('LEGACY_COMPOSITE_ISOLATION.md', `# Legacy Composite Isolation\n\n${common}The following outputs are informational legacy-only values and never canonical candidates or write candidates:\n\n${list(shadow.legacyCompositeIsolation)}\n\nNo new score, risk, prediction, status band or composite is calculated by the shadow harness.\n`)
  docs.set('SUPPORT_COMPATIBILITY.md', `# Support Compatibility\n\n${common}There is no exact legacy direct-support response. \`support_request_status\`, \`preferred_support_timing\` and \`support_request_note\` are CANONICAL_ONLY. Legacy absence must not be interpreted as NO, UNSURE, a timing choice or an empty note. Support-event runtime creation remains unauthorized.\n`)
  docs.set('BODY_REGION_COMPATIBILITY.md', `# Body Region Compatibility\n\n${common}AMR says \`focusArea → body_region_events\` is KEEP_AND_WRAP, but ACRDC has zero approved ABR region codes. Free text cannot manufacture a code, event ID or explicit missing state. The mapping remains BLOCKED_UNSAFE_MAPPING and legacy text must be preserved without conversion.\n`)
  docs.set('IDENTITY_AND_CONSENT_COMPATIBILITY.md', `# Identity and Consent Compatibility\n\n${common}Legacy client \`userId\`, \`productionId\`, role-like claims and consent-like payload values are not authoritative. Canonical \`authenticatedActorId\`, \`verifiedProjectId\`, \`receivedAt\`, authentication/membership/role assertions and \`serviceConsentVerified\` are server-owned. A future authorized path must authenticate identity, verify membership and re-check consent server-side; it must never copy client identity or consent assertions.\n`)
  docs.set('IDEMPOTENCY_COMPATIBILITY.md', `# Idempotency Compatibility\n\n${common}Legacy scope: ${shadow.idempotencyComparison.legacyScope.join(' + ')}. Canonical scope: ${shadow.idempotencyComparison.canonicalScope.join(' + ')}. ${shadow.idempotencyComparison.blocker} This mismatch is BLOCKED and cannot be repaired by fabricating an idempotency key.\n`)
  docs.set('SYNTHETIC_SHADOW_SCENARIOS.md', `# Synthetic Shadow Scenarios\n\n${common}${shadow.fixtureScenarios.map(([id, description], index) => `${index + 1}. **${id}** — ${description}`).join('\n')}\n`)
  docs.set('MIGRATION_READINESS_SUMMARY.md', `# Migration Readiness Summary\n\n${common}This is a count summary, not a score or percentage.\n\n${Object.entries(counts).map(([state,count]) => `- ${state}: ${count}`).join('\n')}\n\nNo state grants migration approval. Current blockers include semantic non-equivalence, missingness ambiguity, absent ABR codes, server-owned identity/consent boundaries and insufficient idempotency scope.\n`)
  docs.set('STEP-2D-PRECONDITIONS.md', `# Step 2D Preconditions\n\n${common}Step 2D design may begin only as a separately authorized design activity. Preconditions include explicit Product Owner authority; a server-authenticated identity and membership design; consent re-verification; canonical five-part idempotency; no missingCode inference; an approved ABR dictionary before body-region answers; explicit treatment of canonical-only support fields; and permanent quarantine of legacy composites. Design eligibility is not write, migration, endpoint, Rules or deployment approval.\n`)
  docs.set('SHADOW_GATE_LIMITATIONS.md', `# Shadow Gate Limitations\n\n${common}This gate does not measure records, estimate migration success, inspect Firestore, validate production distributions, authorize a data reader, execute backfill, alter the runtime, or prove psychometric equivalence. Results are bounded to static repository evidence and synthetic fixtures. No Firebase configuration, Rules, endpoint, Actor UI or Staff UI was changed.\n`)
  return docs
}

export async function buildOutputs() {
  const sources = await loadShadowSources()
  const errors = validateShadowSource(sources)
  if (errors.length) throw new Error(errors.join('\n'))
  const canonical = buildCanonicalInventory(sources)
  const artifact = { ...sources.shadow, canonicalTargetInventory: canonical }
  const outputs = new Map([[path.join(root,'artifacts','shadow-compatibility','shadow-compatibility.ascg-0.1-draft.json'), `${JSON.stringify(artifact,null,2)}\n`]])
  for (const [name,content] of documents(sources,canonical)) outputs.set(path.join(root,'docs','actorlogy','shadow-compatibility',name),content)
  return outputs
}

export async function outputMismatches(outputs) {
  const mismatches = []
  for (const [target,expected] of outputs) {
    let actual
    try { actual = await readFile(target,'utf8') } catch { mismatches.push(path.relative(root,target).replaceAll(path.sep,'/')); continue }
    if (actual !== expected) mismatches.push(path.relative(root,target).replaceAll(path.sep,'/'))
  }
  return mismatches
}

async function main() {
  const outputs = await buildOutputs()
  if (checkOnly) {
    const mismatches = await outputMismatches(outputs)
    if (mismatches.length) { mismatches.forEach((entry) => console.error(`DRIFT: ${entry}`)); process.exitCode=1; return }
    console.log(`Shadow report drift PASS (${outputs.size} files)`)
    return
  }
  for (const [target,content] of outputs) { await mkdir(path.dirname(target),{recursive:true}); await writeFile(target,content) }
  console.log(`Shadow reports exported (${outputs.size} files)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
