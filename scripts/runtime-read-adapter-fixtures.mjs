import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const checkOnly = process.argv.includes('--check')
const answered = (questionId, fieldName, value) => ({ questionId, fieldName, responseState: 'ANSWERED', value })
const missing = (questionId, fieldName, missingCode) => ({ questionId, fieldName, responseState: 'MISSING', missingCode })

const standard = [
  answered('ASDC-SLP-01', 'sleep_duration_min', 480), answered('ASDC-SLP-02', 'sleep_quality', 4),
  answered('ASDC-FAT-01', 'fatigue_current', 3), answered('ASDC-PHY-01', 'physical_discomfort_current', 2),
  answered('ASDC-PSY-01', 'shooting_related_burden', 1), answered('ASDC-GLB-01', 'global_condition_anchor', 7),
  answered('ASDC-SUP-01', 'support_request_status', 'YES'), answered('ASDC-SUP-02', 'preferred_support_timing', 'AFTER_SHOOT'),
  answered('ASDC-SUP-03', 'support_request_note', 'Synthetic local note.'),
]
const morning = (locale, localResponses = []) => ({ questionnaireVersion: 'ASDC-Q-0.1', locale, localResponses })

const valid = new Map([
  ['korean-morning-empty.valid.json', { metadata: { expectedValid: true, description: 'Korean Morning empty ViewModel.', assertions: { questionCount: 10, completionState: 'NOT_STARTED', locale: 'ko' } }, input: morning('ko') }],
  ['english-morning-empty.valid.json', { metadata: { expectedValid: true, description: 'English Morning empty ViewModel.', assertions: { questionCount: 10, completionState: 'NOT_STARTED', locale: 'en' } }, input: morning('en') }],
  ['korean-standard-local-draft.valid.json', { metadata: { expectedValid: true, description: 'Korean synthetic complete local draft.', assertions: { completionState: 'COMPLETED_LOCALLY_NOT_SUBMITTED', locale: 'ko' } }, input: morning('ko', standard) }],
  ['english-standard-local-draft.valid.json', { metadata: { expectedValid: true, description: 'English synthetic complete local draft.', assertions: { completionState: 'COMPLETED_LOCALLY_NOT_SUBMITTED', locale: 'en' } }, input: morning('en', standard) }],
  ['sleep-missing.valid.json', { metadata: { expectedValid: true, description: 'Actor-selectable sleep missing code.', assertions: { completionState: 'READY_FOR_SUBMISSION' } }, input: morning('ko', [missing('ASDC-SLP-01', 'sleep_duration_min', 'SL_NO_MAIN_SLEEP')]) }],
  ['optional-missing.valid.json', { metadata: { expectedValid: true, description: 'Actor-selectable optional missing code.', assertions: { completionState: 'READY_FOR_SUBMISSION' } }, input: morning('en', [missing('ASDC-FAT-01', 'fatigue_current', 'DK_DONT_KNOW')]) }],
  ['support-yes.valid.json', { metadata: { expectedValid: true, description: 'Independent support YES.', assertions: { supportValue: 'YES' } }, input: morning('ko', [answered('ASDC-SUP-01', 'support_request_status', 'YES')]) }],
  ['support-no.valid.json', { metadata: { expectedValid: true, description: 'Independent support NO.', assertions: { supportValue: 'NO' } }, input: morning('ko', [answered('ASDC-SUP-01', 'support_request_status', 'NO')]) }],
  ['support-unsure.valid.json', { metadata: { expectedValid: true, description: 'Independent support UNSURE.', assertions: { supportValue: 'UNSURE' } }, input: morning('en', [answered('ASDC-SUP-01', 'support_request_status', 'UNSURE')]) }],
  ['body-region-blocked.valid.json', { metadata: { expectedValid: true, description: 'Body Region remains blocked.', assertions: { bodyBlocked: true } }, input: morning('ko') }],
  ['required-count-zero.valid.json', { metadata: { expectedValid: true, description: 'Current AMR zero-required boundary.', assertions: { requiredCount: 0, completionState: 'READY_FOR_SUBMISSION' } }, input: morning('en', [answered('ASDC-FAT-01', 'fatigue_current', 3)]) }],
  ['partial-local-draft.valid.json', { metadata: { expectedValid: true, description: 'Partial synthetic local draft.', assertions: { completionState: 'READY_FOR_SUBMISSION' } }, input: morning('ko', [answered('ASDC-SLP-01', 'sleep_duration_min', 420), answered('ASDC-SLP-02', 'sleep_quality', 3)]) }],
  ['apex-draft.valid.json', { metadata: { expectedValid: true, description: 'Separate APEX draft ViewModel.', assertions: { questionCount: 1, status: 'DRAFT_NOT_RUNTIME_AUTHORIZED' } }, input: { questionnaireVersion: 'APEX-Q-0.1', locale: 'en', localResponses: [] } }],
  ['deterministic-repeat.valid.json', { metadata: { expectedValid: true, description: 'Repeated transformation is deep-equal.', assertions: { deterministicRepeats: 3 } }, input: morning('ko', [answered('ASDC-FAT-01', 'fatigue_current', 4)]) }],
  ['actor-selectable-missing-filter.valid.json', { metadata: { expectedValid: true, description: 'System missing codes are absent from Actor ViewModel.', assertions: { systemMissingAbsent: true } }, input: morning('en') }],
])

const invalidCases = [
  ['unsupported-locale', 'UNSUPPORTED_LOCALE', 'EXPLICIT_KO_EN_ONLY', { input: morning('fr') }],
  ['unknown-questionnaire', 'QUESTIONNAIRE_NOT_FOUND', 'FROZEN_QUESTIONNAIRE_VERSION', { input: { questionnaireVersion: 'UNKNOWN-Q-0.1', locale: 'ko', localResponses: [] } }],
  ['unknown-question', 'UNKNOWN_QUESTION', 'AMR_QUESTION_ID', { input: morning('ko', [answered('UNKNOWN-Q-01', 'unknown_field', 1)]) }],
  ['pair-mismatch', 'QUESTION_FIELD_MISMATCH', 'AMR_QUESTION_FIELD_PAIR', { input: morning('ko', [answered('ASDC-SLP-01', 'sleep_quality', 480)]) }],
  ['invalid-local-response', 'INVALID_LOCAL_RESPONSE', 'ACRDC_LOCAL_RESPONSE_UNION', { input: morning('ko', [answered('ASDC-FAT-01', 'fatigue_current', 11)]) }],
  ['system-missing-injection', 'SYSTEM_MISSING_EXPOSED', 'ACTOR_SELECTABLE_MISSING_ONLY', { input: morning('ko', [missing('ASDC-SLP-01', 'sleep_duration_min', 'TE_TECHNICAL_ERROR')]) }],
  ['body-region-answered', 'BODY_REGION_DICTIONARY_UNAVAILABLE', 'BODY_REGION_ANSWERED_BLOCKED', { input: morning('ko', [answered('ASDC-PHY-02', 'body_region_events', 'INVENTED_REGION')]) }],
  ['body-region-control-enabled', 'BODY_REGION_CONTROL_ENABLED', 'BODY_REGION_CONTROL_DISABLED', { input: morning('ko'), mutation: { type: 'BODY_CONTROL_ENABLED', questionId: 'ASDC-PHY-02' } }],
  ['production-visible', 'PRODUCTION_VISIBILITY_VIOLATION', 'PRODUCTION_VISIBILITY_FALSE', { input: morning('ko'), mutation: { type: 'PRODUCTION_VISIBLE', questionId: 'ASDC-FAT-01' } }],
  ['score-input', 'SCORE_HOOK_DETECTED', 'NO_SCORE_READINESS_RISK_HOOK', { input: morning('ko'), mutation: { type: 'SCORE_INPUT', questionId: 'ASDC-FAT-01' } }],
  ['prediction-feature', 'PREDICTION_HOOK_DETECTED', 'NO_PREDICTION_HOOK', { input: morning('ko'), mutation: { type: 'PREDICTION_FEATURE', questionId: 'ASDC-FAT-01' } }],
  ['duplicate-focus-order', 'FOCUS_ORDER_INVALID', 'FOCUS_ORDER_UNIQUE_ALIGNED', { input: morning('ko'), mutation: { type: 'DUPLICATE_FOCUS', questionId: 'ASDC-FAT-01', value: 1 } }],
  ['missing-localization', 'LOCALIZATION_MISSING', 'EXACT_LOCALE_COPY_REQUIRED', { input: morning('ko'), mutation: { type: 'DELETE_LOCALIZATION', key: 'question.ASDC-FAT-01.wording', locale: 'ko' } }],
  ['empty-wording', 'LOCALIZATION_MISSING', 'EXACT_LOCALE_COPY_REQUIRED', { input: morning('en'), mutation: { type: 'EMPTY_LOCALIZATION', key: 'question.ASDC-FAT-01.wording', locale: 'en' } }],
  ['control-range-mismatch', 'CONTROL_CONTRACT_MISMATCH', 'AQD_AMR_CONTROL_PARITY', { input: morning('ko'), mutation: { type: 'CONTROL_RANGE', questionId: 'ASDC-FAT-01', value: 11 } }],
  ['enum-mismatch', 'CONTROL_CONTRACT_MISMATCH', 'AQD_AMR_CONTROL_PARITY', { input: morning('ko'), mutation: { type: 'CONTROL_ENUM', questionId: 'ASDC-SUP-01', value: 'MAYBE' } }],
  ['frozen-amr-version', 'FROZEN_SOURCE_VERSION_MISMATCH', 'AMR_ACRDC_AQD_VERSION_PIN', { input: morning('ko'), mutation: { type: 'AMR_VERSION', value: 'AMR-9.9' } }],
  ['frozen-acrdc-version', 'FROZEN_SOURCE_VERSION_MISMATCH', 'AMR_ACRDC_AQD_VERSION_PIN', { input: morning('ko'), mutation: { type: 'ACRDC_VERSION', value: 'ACRDC-9.9' } }],
  ['frozen-aqd-version', 'FROZEN_SOURCE_VERSION_MISMATCH', 'AMR_ACRDC_AQD_VERSION_PIN', { input: morning('ko'), mutation: { type: 'AQD_VERSION', value: 'AQD-9.9' } }],
  ['server-state-injection', 'INVALID_LOCAL_RESPONSE', 'INPUT_DATA_MINIMIZATION', { input: { ...morning('ko'), serverState: 'SAVED' } }],
  ['actor-id-input', 'INVALID_LOCAL_RESPONSE', 'INPUT_DATA_MINIMIZATION', { input: { ...morning('ko'), actorId: 'synthetic_actor_forbidden' } }],
  ['email-input', 'INVALID_LOCAL_RESPONSE', 'INPUT_DATA_MINIMIZATION', { input: { ...morning('ko'), email: 'SYNTHETIC_FORBIDDEN_EMAIL_VALUE' } }],
  ['risk-field', 'SCORE_HOOK_DETECTED', 'NO_SCORE_READINESS_RISK_HOOK', { input: { ...morning('ko'), risk: 0 } }],
  ['readiness-field', 'SCORE_HOOK_DETECTED', 'NO_SCORE_READINESS_RISK_HOOK', { input: { ...morning('ko'), readiness: 0 } }],
  ['prediction-field', 'PREDICTION_HOOK_DETECTED', 'NO_PREDICTION_HOOK', { input: { ...morning('ko'), prediction: 0 } }],
]

const invalid = new Map(invalidCases.map(([name, errorCode, expectedRule, value]) => [`${name}.invalid.json`, {
  metadata: { expectedValid: false, expectedErrorCode: errorCode, expectedRule, description: `Synthetic rejection for ${expectedRule}.` }, ...value,
}]))

export function buildReadAdapterFixtures() {
  const outputs = new Map()
  for (const [name, value] of valid) outputs.set(path.join(root, 'shared', 'runtime-read-adapter', 'fixtures', 'valid', name), `${JSON.stringify(value, null, 2)}\n`)
  for (const [name, value] of invalid) outputs.set(path.join(root, 'shared', 'runtime-read-adapter', 'fixtures', 'invalid', name), `${JSON.stringify(value, null, 2)}\n`)
  return outputs
}

export async function checkReadAdapterFixtures(outputs = buildReadAdapterFixtures()) {
  const mismatches = []
  for (const [target, expected] of outputs) {
    let actual
    try { actual = await readFile(target, 'utf8') } catch { mismatches.push(path.relative(root, target).replaceAll(path.sep, '/')); continue }
    if (actual !== expected) mismatches.push(path.relative(root, target).replaceAll(path.sep, '/'))
  }
  return mismatches
}

async function main() {
  const outputs = buildReadAdapterFixtures()
  if (checkOnly) {
    const mismatches = await checkReadAdapterFixtures(outputs)
    if (mismatches.length) { mismatches.forEach((entry) => console.error(`DRIFT: ${entry}`)); process.exitCode = 1; return }
    console.log(`ARRA fixture drift PASS (${valid.size} valid, ${invalid.size} invalid)`)
    return
  }
  for (const [target, content] of outputs) { await mkdir(path.dirname(target), { recursive: true }); await writeFile(target, content) }
  console.log(`ARRA fixtures exported (${valid.size} valid, ${invalid.size} invalid)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
