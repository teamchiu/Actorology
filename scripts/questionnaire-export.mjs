import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadQuestionnaireSource } from './questionnaire-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const checkOnly = process.argv.includes('--check')

function union(values) { return values.map((value) => JSON.stringify(value)).join(' | ') || 'never' }
function questions(source) { return [...source.morningQuestionnaire.questions, ...source.exposureQuestionnaire.questions] }

function generatedTypes(source) {
  const items = questions(source)
  return `// GENERATED from shared/questionnaire-definition/questionnaire-definition.v0.1.json. Do not edit.\n` +
    `// AQD-001 AQD-0.1-DRAFT; static type-only adapter; runtime render/read/write unauthorized.\n\n` +
    `export type QuestionnaireDefinitionId = ${JSON.stringify(source.metadata.definitionId)}\n` +
    `export type QuestionnaireDefinitionVersion = ${JSON.stringify(source.metadata.definitionVersion)}\n` +
    `export type QuestionnaireQuestionId = ${union(items.map((entry) => entry.questionId))}\n` +
    `export type QuestionnaireFieldName = ${union(items.map((entry) => entry.fieldName))}\n` +
    `export type QuestionnaireSectionId = ${union([...source.sections.morning, ...source.sections.exposure].map((entry) => entry.sectionId))}\n` +
    `export type QuestionnaireControlType = ${union([...new Set(source.controls.map((entry) => entry.controlType))])}\n` +
    `export type QuestionnaireLocalizationKey = ${union(source.localization.entries.map((entry) => entry.key))}\n` +
    `export type QuestionnaireCompletionState = ${union(source.completion.allowedStates)}\n` +
    `export type QuestionnaireDefinitionAuthorization = Readonly<{ runtimeRenderAuthorized: false; runtimeReadAuthorized: false; runtimeWriteAuthorized: false; firestoreIntegrationAuthorized: false; productionDeploymentAuthorized: false; compositeAuthorized: false; predictionAuthorized: false } >\n`
}

function table(headers, rows) {
  return `| ${headers.join(' | ')} |\n| ${headers.map(() => '---').join(' | ')} |\n${rows.map((row) => `| ${row.join(' | ')} |`).join('\n')}`
}

const notice = `> **Development Questionnaire Draft.** Runtime render: **NO**. Runtime read/write: **NO**. Firestore integration: **NO**. Body Region answered input: **BLOCKED**. Production individual access: **PROHIBITED**. Composite, risk, and prediction use: **NO**. No real-user data may be used. Runtime import cannot begin before separately authorized Step 2C, and write-path work cannot begin before separately authorized Step 2D.\n\n`
const clarifiedCountNotice = `> **Development Questionnaire Draft.** Runtime render: **NO**. Runtime read/write: **NO**. Firestore integration: **NO**. Body Region answered input: **BLOCKED**. Production individual access: **PROHIBITED**. Composite, risk, and prediction use: **NO**. No real-user data may be used. Historical Step 2B gate: runtime import was prohibited before separate Step 2C authorization. This Step 2B document grants no runtime import authority, and write-path work cannot begin before separately authorized Step 2D.\n\n`

export function questionnaireCounts(source) {
  const morning = source.morningQuestionnaire.questions.length
  const exposure = source.exposureQuestionnaire.questions.length
  return { morning, exposure, total: morning + exposure }
}

function generatedDocuments(source) {
  const all = questions(source)
  const counts = questionnaireCounts(source)
  const identity = `- Definition: \`${source.metadata.definitionId}\` / \`${source.metadata.definitionVersion}\`\n- Master Registry: \`${source.metadata.registryId}\` / \`${source.metadata.registryVersion}\`\n- Runtime contract: \`${source.metadata.runtimeContractId}\` / \`${source.metadata.runtimeContractVersion}\`\n- Morning questionnaire: \`${source.metadata.morningQuestionnaireVersion}\`\n- Exposure questionnaire: \`${source.metadata.exposureQuestionnaireVersion}\`\n\n`
  const canonicalCountSummary = `## Canonical questions\n\n- ${source.metadata.morningQuestionnaireVersion} Morning Questionnaire: ${counts.morning}\n- ${source.metadata.exposureQuestionnaireVersion} Exposure Questionnaire Draft: ${counts.exposure}\n- Total: ${counts.total}\n\n`
  const questionRows = all.map((q) => [q.questionId, `\`${q.fieldName}\``, q.questionnaireVersion, q.sectionId, String(q.displayOrder), q.controlType, q.visibilityRule, String(q.requiredForSubmission)])
  const controlRows = source.controls.map((c) => [c.controlId, c.controlType, String(c.minimum), String(c.maximum), String(c.step), c.allowedValues.join(', ') || '-', String(c.maxLength), String(c.runtimeControlEnabled)])
  const localeRows = source.localization.entries.map((e) => [`\`${e.key}\``, e.ko.replaceAll('|', '\\|'), e.en.replaceAll('|', '\\|')])
  const missingRows = source.missingOptions.map((m) => [m.missingCode, String(m.actorSelectable), String(m.systemGenerated), String(m.presentedToActor), String(m.countsAsValidResponse), `\`${m.labelKey}\``])
  const validationRows = source.validationMessages.map((v) => [v.errorCode, `\`${v.messageKey}\``])
  return new Map([
    ['ADR-QUESTIONNAIRE-001.md', `# ADR-QUESTIONNAIRE-001: Canonical Questionnaire Definition\n\n${notice}${identity}## Decision\n\n\`shared/questionnaire-definition/questionnaire-definition.v0.1.json\` is the single authoritative, UI-neutral presentation definition. Generated adapters are type-only and byte-identical. This decision does not authorize a runtime import, UI change, endpoint, persistence, or production use.\n`],
    ['QUESTIONNAIRE_OVERVIEW.md', `# Questionnaire Definition Overview\n\n${clarifiedCountNotice}${identity}${canonicalCountSummary}AQD separates Morning and Exposure definitions and preserves exact AMR question/field pairs. AQD tracks the Registry exactly, creates no new question, and does not reclassify APEX. All constructs remain **REQUIRES VALIDATION**.\n`],
    ['MORNING_QUESTIONNAIRE_DEFINITION.md', `# Morning Questionnaire Definition\n\n${notice}${identity}${table(['Question', 'Field', 'Version', 'Section', 'Order', 'Control', 'Visibility', 'Required'], questionRows.filter((row) => row[2] === 'ASDC-Q-0.1'))}\n\nAll ten AMR ASDC questions are represented. Required-for-submission follows AMR and is currently false for every item.\n`],
    ['EXPOSURE_QUESTIONNAIRE_DRAFT.md', `# Exposure Questionnaire Draft\n\n${notice}${identity}${table(['Question', 'Field', 'Version', 'Section', 'Order', 'Control', 'Visibility', 'Required'], questionRows.filter((row) => row[2] === 'APEX-Q-0.1'))}\n\nThis one-item APEX definition is a static draft and is not runtime-authorized.\n`],
    ['SECTION_AND_ORDER.md', `# Section and Order Contract\n\n${notice}${identity}${table(['Question', 'Field', 'Version', 'Section', 'Display order', 'Control', 'Visibility', 'Required'], questionRows)}\n\nQuestion IDs, display orders, and focus orders are unique within each questionnaire. Display and focus order align. No new conditional skip logic is introduced.\n`],
    ['CONTROL_DICTIONARY.md', `# UI-Neutral Control Dictionary\n\n${notice}${identity}${table(['Control', 'Type', 'Min', 'Max', 'Step', 'Allowed values', 'Max length', 'Runtime enabled'], controlRows)}\n\nControls describe semantics only; they are not React components. Minimum touch target is 44 CSS pixels, keyboard support is required, and slider-only input is prohibited.\n`],
    ['LOCALIZATION_DICTIONARY.md', `# Localization Dictionary\n\n${notice}${identity}${table(['Key', 'Korean', 'English'], localeRows)}\n\nKorean and English are both required and non-empty. Cross-language fallback is not authorized. Copy is non-diagnostic and does not express readiness, risk, recovery, prediction, or shooting eligibility.\n`],
    ['MISSING_PRESENTATION.md', `# Missing-Response Presentation\n\n${notice}${identity}${table(['Code', 'Actor selectable', 'System generated', 'Presented', 'Counts valid', 'Label key'], missingRows)}\n\nMissingness is distinct from an answered value. System-generated codes are never offered to actors, and no missing code counts as an answered response.\n`],
    ['VISIBILITY_AND_SKIP_LOGIC.md', `# Visibility and Skip Logic\n\n${notice}${identity}Only registered \`ALWAYS\` visibility is authorized. The support YES/NO/UNSURE question is always accessible and independent of scores, thresholds, composite values, risk, or prediction. The existing AMR has no skip logic and AQD invents none. Staff processing states remain server-owned and hidden.\n`],
    ['ACCESSIBILITY_CONTRACT.md', `# Accessibility Contract\n\n${notice}${identity}Every question has Korean and English labels and help, an explicit screen-reader label, deterministic focus order, keyboard support, a 44-pixel minimum target, assertive error announcement, polite missing-state announcement, and no color-only state. Runtime implementation and usability validation remain future separately authorized work.\n`],
    ['COMPLETION_AND_VALIDATION.md', `# Local Completion and Validation\n\n${notice}${identity}Allowed local states are \`${source.completion.allowedStates.join('`, `')}\`. Server states \`${source.completion.excludedServerStates.join('`, `')}\` are explicitly excluded. AMR currently declares zero required-for-submission questions, so AQD does not invent mandatory items.\n\n${table(['Error code', 'Message key'], validationRows)}\n`],
    ['SYNTHETIC_SCENARIOS.md', `# Synthetic Questionnaire Scenarios\n\n${notice}${identity}The fixture package contains at least 10 valid scenarios and 25 invalid scenarios. Valid coverage includes standard Morning input, no-main-sleep missingness, optional missingness, support YES/NO/UNSURE, Korean and English localization, the blocked Body Region notice, and the AMR-zero-required completion boundary. Invalid fixtures pin an exact primary error code and rule for traceability. All identities and payloads are synthetic.\n`],
    ['STEP-2B-LIMITATIONS.md', `# Step 2B Limitations\n\n${clarifiedCountNotice}${identity}Step 2B produces a static questionnaire definition only. It does not change the Master Registry, ACRDC, runtime UI, Firestore schema or Rules, Storage Rules, Functions endpoints, Firebase configuration, migration, deployment, push, production access, or real-user data. Body Region answered input remains blocked because the approved ABR code list is empty.\n\n${canonicalCountSummary}AQD preserves the authoritative Registry split, creates no new question, and does not reclassify APEX.\n`],
  ])
}

export async function buildQuestionnaireOutputs() {
  const source = await loadQuestionnaireSource()
  const adapter = generatedTypes(source)
  const outputs = new Map([
    [path.join(root, 'src', 'questionnaires', 'generated', 'questionnaireDefinition.generated.ts'), adapter],
    [path.join(root, 'functions', 'src', 'questionnaires', 'generated', 'questionnaireDefinition.generated.ts'), adapter],
    [path.join(root, 'artifacts', 'questionnaire', 'questionnaire-definition.aqd-0.1-draft.json'), `${JSON.stringify(source, null, 2)}\n`],
  ])
  for (const [name, contents] of generatedDocuments(source)) outputs.set(path.join(root, 'docs', 'actorlogy', 'questionnaire', name), contents)
  return outputs
}

export async function checkQuestionnaireOutputs(providedOutputs) {
  const outputs = providedOutputs ?? await buildQuestionnaireOutputs()
  const mismatches = []
  for (const [target, expected] of outputs) {
    let actual
    try { actual = await readFile(target, 'utf8') } catch { mismatches.push(path.relative(root, target).replaceAll(path.sep, '/')); continue }
    if (actual !== expected) mismatches.push(path.relative(root, target).replaceAll(path.sep, '/'))
  }
  return mismatches
}

async function main() {
  const outputs = await buildQuestionnaireOutputs()
  if (checkOnly) {
    const mismatches = await checkQuestionnaireOutputs(outputs)
    if (mismatches.length) { mismatches.forEach((entry) => console.error(`DRIFT: ${entry}`)); process.exitCode = 1; return }
    console.log(`AQD generated output drift PASS (${outputs.size} files)`)
    return
  }
  for (const [target, contents] of outputs) { await mkdir(path.dirname(target), { recursive: true }); await writeFile(target, contents) }
  console.log(`AQD generated outputs exported (${outputs.size} files)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
