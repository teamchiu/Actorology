import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadReadAdapterSources } from './runtime-read-adapter-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const checkOnly = process.argv.includes('--check')

function union(values) { return values.map((value) => JSON.stringify(value)).join(' | ') || 'never' }
function generatedTypes(contract) {
  return `// GENERATED from shared/runtime-read-adapter/runtime-read-adapter.v0.1.json. Do not edit.\n` +
    `// ARRA-001 ARRA-0.1-DRAFT; type-only; runtime import/render and Firebase read/write unauthorized.\n\n` +
    `export type ReadAdapterId = ${JSON.stringify(contract.metadata.adapterId)}\n` +
    `export type ReadAdapterVersion = ${JSON.stringify(contract.metadata.adapterVersion)}\n` +
    `export type ReadAdapterLocale = ${union(contract.inputContract.supportedLocales)}\n` +
    `export type ReadAdapterQuestionnaireVersion = ${union(contract.inputContract.supportedQuestionnaires)}\n` +
    `export type ReadAdapterCompletionState = ${union(contract.completionContract.allowedStates)}\n` +
    `export type ReadAdapterErrorCode = ${union(contract.errorContract.map((entry) => entry.errorCode))}\n` +
    `export type ReadAdapterAuthorization = Readonly<{ runtimeImportAuthorized: false; runtimeRenderAuthorized: false; firebaseReadAuthorized: false; firebaseWriteAuthorized: false; submissionAuthorized: false; productionDeploymentAuthorized: false }>\n`
}

const notice = `> **Development Read Adapter Draft.** Runtime import: **NO**. Runtime render: **NO**. Firebase read/write: **NO**. Submission: **NO**. Production deployment: **NO**. Body Region answered input remains blocked. Composite, risk, and prediction are unauthorized. No real-user data is used. A write path cannot begin before separately authorized Step 2D.\n\n`
function table(headers, rows) { return `| ${headers.join(' | ')} |\n| ${headers.map(() => '---').join(' | ')} |\n${rows.map((row) => `| ${row.join(' | ')} |`).join('\n')}` }

function documents(sources) {
  const { contract, definition } = sources
  const identity = `- Adapter: \`${contract.metadata.adapterId}\` / \`${contract.metadata.adapterVersion}\`\n- AMR: \`${contract.metadata.registryId}\` / \`${contract.metadata.registryVersion}\`\n- ACRDC: \`${contract.metadata.runtimeContractId}\` / \`${contract.metadata.runtimeContractVersion}\`\n- AQD: \`${contract.metadata.questionnaireDefinitionId}\` / \`${contract.metadata.questionnaireDefinitionVersion}\`\n\n`
  const questions = [...definition.morningQuestionnaire.questions, ...definition.exposureQuestionnaire.questions]
  const questionRows = questions.map((q) => [q.questionId, `\`${q.fieldName}\``, q.questionnaireVersion, q.sectionId, String(q.displayOrder), q.controlType, String(q.productionVisible)])
  const controlRows = definition.controls.map((c) => [c.controlType, c.valueType, String(c.minimum), String(c.maximum), String(c.step), c.allowedValues.join(', ') || '-', String(c.maxLength)])
  const errorRows = contract.errorContract.map((e) => [e.errorCode, e.rule, e.safeMessage])
  return new Map([
    ['ADR-READ-ADAPTER-001.md', `# ADR-READ-ADAPTER-001: Pure Questionnaire Read Adapter\n\n${notice}${identity}## Decision\n\nARRA is a pure deterministic AQD-to-ViewModel transformation. Frozen sources and explicit input are its only dependencies. The generated client output is type-only, and no existing runtime consumer may import the adapter.\n`],
    ['READ_ADAPTER_OVERVIEW.md', `# Read Adapter Overview\n\n${notice}${identity}ARRA transforms exactly 10 ASDC Morning questions and 1 APEX Exposure draft question. It resolves one requested locale, filters missing options, preserves accessibility, maps local-only response state, and exposes no identity, server, score, risk, or prediction data.\n`],
    ['INPUT_CONTRACT.md', `# Input Contract\n\n${notice}${identity}Allowed input fields are \`questionnaireVersion\`, \`locale\`, and optional \`localResponses\`. Actor ID, email, authentication tokens, Firebase documents, production data, staff/server state, score, readiness, risk, and prediction fields are rejected. Frozen definitions are injected separately from user input.\n`],
    ['QUESTIONNAIRE_VIEW_MODEL.md', `# Questionnaire ViewModel\n\n${notice}${identity}${table(['Question', 'Field', 'Questionnaire', 'Section', 'Order', 'Control', 'Production visible'], questionRows)}\n\nMorning and Exposure outputs are separate. Exposure remains \`DRAFT_NOT_RUNTIME_AUTHORIZED\`; every output has \`runtimeRenderable=false\`.\n`],
    ['CONTROL_MAPPING.md', `# Control Mapping\n\n${notice}${identity}${table(['Control', 'Value type', 'Min', 'Max', 'Step', 'Allowed values', 'Max length'], controlRows)}\n\nControls are UI-neutral values, never React components or JSX. Range, step, enum, and text length are copied from frozen AQD/AMR.\n`],
    ['LOCALIZATION_RESOLUTION.md', `# Localization Resolution\n\n${notice}${identity}Only \`ko\` and \`en\` are accepted. Wording, help, section titles, missing labels, validation messages, blocked notices, and completion notices resolve from the exact requested locale. Missing or empty copy produces \`LOCALIZATION_MISSING\`; cross-language fallback is prohibited.\n`],
    ['MISSING_OPTION_MAPPING.md', `# Missing Option Mapping\n\n${notice}${identity}Only AMR/AQD options with \`actorSelectable=true\`, \`systemGenerated=false\`, and presentation enabled are returned. Every option retains \`countsAsValidResponse=false\`. Missingness is never converted into zero, NO, normal, or no-problem semantics.\n`],
    ['BODY_REGION_BLOCKED_STATE.md', `# Body Region Blocked State\n\n${notice}${identity}\`ASDC-PHY-02\` maps to \`controlEnabled=false\`, \`blocked=true\`, and \`BODY_REGION_DICTIONARY_UNAVAILABLE\`. No region list or free text is invented; an ANSWERED local response is rejected.\n`],
    ['SUPPORT_REQUEST_MAPPING.md', `# Support Request Mapping\n\n${notice}${identity}YES, NO, and UNSURE are always available independently of fatigue, discomfort, global condition, score, or threshold. Preferred timing and note remain separate optional questions; note maximum length is 500. Staff processing state is excluded.\n`],
    ['ACCESSIBILITY_MAPPING.md', `# Accessibility Mapping\n\n${notice}${identity}ARRA preserves resolved screen-reader label/help, unique aligned focus order, keyboard support, minimum 44-pixel touch target, error and missing announcement modes, and non-color-only state.\n`],
    ['LOCAL_COMPLETION.md', `# Local Completion\n\n${notice}${identity}Only \`${contract.completionContract.allowedStates.join('`, `')}\` may be produced. Current AMR required count is zero. Empty drafts remain NOT_STARTED; a valid response can be READY_FOR_SUBMISSION; all active questions resolved becomes COMPLETED_LOCALLY_NOT_SUBMITTED. These labels have no readiness or shooting-eligibility meaning.\n`],
    ['ERROR_CONTRACT.md', `# Error Contract\n\n${notice}${identity}${table(['Error code', 'Rule', 'Privacy-safe message'], errorRows)}\n\nErrors expose no PII and no stack traces in user-facing messages. Invalid fixtures pin exact primary code and rule.\n`],
    ['SYNTHETIC_READ_SCENARIOS.md', `# Synthetic Read Scenarios\n\n${notice}${identity}The package contains at least 15 valid and 25 invalid read scenarios. All inputs are synthetic and contain no names, personal email addresses, phone numbers, credentials, production records, or real body details. Coverage is unit/contract validation only, not browser, emulator, or production E2E.\n`],
    ['RUNTIME_IMPORT_BOUNDARY.md', `# Runtime Import Boundary\n\n${notice}${identity}Only Step 2C tests, validation scripts, and synthetic scenario tools may use the implementation. Existing Actor UI, Staff UI, check-in runtime, Firebase services, Functions endpoints, and other runtime consumers must have zero imports. Static scanning enforces this boundary.\n`],
    ['STEP-2C-LIMITATIONS.md', `# Step 2C Limitations\n\n${notice}${identity}Step 2C does not render UI, connect Firebase, read Firestore, submit data, change an endpoint or Rules, migrate records, deploy, push, or access production. It does not modify AMR, ACRDC, AQD, their existing adapters, existing validators, or existing runtime UI.\n`],
  ])
}

export async function buildReadAdapterOutputs() {
  const sources = await loadReadAdapterSources()
  const outputs = new Map([
    [path.join(root, 'src', 'questionnaires', 'runtime-read', 'generated', 'questionnaireReadAdapter.generated.ts'), generatedTypes(sources.contract)],
    [path.join(root, 'artifacts', 'runtime-read-adapter', 'runtime-read-adapter.arra-0.1-draft.json'), `${JSON.stringify(sources.contract, null, 2)}\n`],
  ])
  for (const [name, content] of documents(sources)) outputs.set(path.join(root, 'docs', 'actorlogy', 'runtime-read-adapter', name), content)
  return outputs
}

export async function checkReadAdapterOutputs(provided) {
  const outputs = provided ?? await buildReadAdapterOutputs()
  const mismatches = []
  for (const [target, expected] of outputs) {
    let actual
    try { actual = await readFile(target, 'utf8') } catch { mismatches.push(path.relative(root, target).replaceAll(path.sep, '/')); continue }
    if (actual !== expected) mismatches.push(path.relative(root, target).replaceAll(path.sep, '/'))
  }
  return mismatches
}

async function main() {
  const outputs = await buildReadAdapterOutputs()
  if (checkOnly) {
    const mismatches = await checkReadAdapterOutputs(outputs)
    if (mismatches.length) { mismatches.forEach((entry) => console.error(`DRIFT: ${entry}`)); process.exitCode = 1; return }
    console.log(`ARRA generated output drift PASS (${outputs.size} files)`)
    return
  }
  for (const [target, content] of outputs) { await mkdir(path.dirname(target), { recursive: true }); await writeFile(target, content) }
  console.log(`ARRA generated outputs exported (${outputs.size} files)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
