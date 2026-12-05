import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const checkOnly = process.argv.includes('--check')

const contract = {
  contractId: 'ACRDC-001', contractVersion: 'ACRDC-0.1-DRAFT', registryVersion: 'AMR-1.0-DRAFT',
}

function response(questionId, fieldName, value) {
  return { questionId, fieldName, responseState: 'ANSWERED', value }
}

function missing(questionId, fieldName, missingCode) {
  return { questionId, fieldName, responseState: 'MISSING', missingCode }
}

function submission(suffix, responses) {
  return {
    kind: 'CLIENT_SUBMISSION', ...contract, submissionId: `synthetic_questionnaire_${suffix}`,
    requestedProjectId: 'synthetic_project_questionnaire', productionDayKey: '2026-08-04',
    questionnaireVersion: 'ASDC-Q-0.1', idempotencyKey: `questionnaire-${suffix}-0001`,
    clientSubmittedAt: '2026-08-04T00:00:00.000Z', responses,
  }
}

function support(suffix, value) {
  return {
    kind: 'SUPPORT_RESPONSE_DRAFT', ...contract, eventId: `synthetic_support_${suffix}`,
    requestedProjectId: 'synthetic_project_questionnaire', productionDayKey: '2026-08-04',
    questionnaireVersion: 'ASDC-Q-0.1', idempotencyKey: `questionnaire-support-${suffix}-0001`,
    sourceSubmissionId: null, clientSubmittedAt: '2026-08-04T00:05:00.000Z',
    responses: [response('ASDC-SUP-01', 'support_request_status', value)],
  }
}

const standardResponses = [
  response('ASDC-SLP-01', 'sleep_duration_min', 480), response('ASDC-SLP-02', 'sleep_quality', 4),
  response('ASDC-FAT-01', 'fatigue_current', 3), response('ASDC-PHY-01', 'physical_discomfort_current', 2),
  response('ASDC-PSY-01', 'shooting_related_burden', 1), response('ASDC-GLB-01', 'global_condition_anchor', 7),
]

const valid = new Map([
  ['standard-morning-complete.valid.json', { metadata: { expectedValid: true, description: 'Synthetic standard Morning presentation contract scenario.' }, scenario: { locale: 'ko', document: submission('standard', standardResponses) } }],
  ['no-main-sleep-missing.valid.json', { metadata: { expectedValid: true, description: 'Synthetic no-main-sleep explicit missingness scenario.' }, scenario: { locale: 'ko', document: submission('no-main-sleep', [missing('ASDC-SLP-01', 'sleep_duration_min', 'SL_NO_MAIN_SLEEP'), missing('ASDC-SLP-02', 'sleep_quality', 'SL_NO_MAIN_SLEEP')]) } }],
  ['optional-missing.valid.json', { metadata: { expectedValid: true, description: 'Synthetic optional response represented with an approved missing code.' }, scenario: { locale: 'en', document: submission('optional-missing', [missing('ASDC-FAT-01', 'fatigue_current', 'DK_DONT_KNOW')]) } }],
  ['support-yes.valid.json', { metadata: { expectedValid: true, description: 'YES remains an independent synthetic support response, not an event creation.' }, scenario: { locale: 'ko', document: support('yes', 'YES') } }],
  ['support-no.valid.json', { metadata: { expectedValid: true, description: 'NO remains an independent synthetic support response.' }, scenario: { locale: 'ko', document: support('no', 'NO') } }],
  ['support-unsure.valid.json', { metadata: { expectedValid: true, description: 'UNSURE remains an independent synthetic support response.' }, scenario: { locale: 'en', document: support('unsure', 'UNSURE') } }],
  ['korean-locale-complete.valid.json', { metadata: { expectedValid: true, description: 'Korean localization keys resolve for a synthetic Morning document.' }, scenario: { locale: 'ko', document: submission('ko-locale', standardResponses) } }],
  ['english-locale-complete.valid.json', { metadata: { expectedValid: true, description: 'English localization keys resolve for a synthetic Morning document.' }, scenario: { locale: 'en', document: submission('en-locale', standardResponses) } }],
  ['body-region-blocked-notice.valid.json', { metadata: { expectedValid: true, description: 'Body Region answered control is blocked while the ABR approved code list is empty.' }, scenario: { locale: 'ko', mode: 'PRESENTATION_ONLY', expectedNoticeKey: 'notice.bodyRegionBlocked' } }],
  ['required-missing-completion.valid.json', { metadata: { expectedValid: true, description: 'AMR currently has zero required-for-submission questions; an allowed missing response does not block local readiness.', authorityConstraint: 'NO_AMR_REQUIRED_QUESTIONS' }, scenario: { locale: 'en', expectedCompletion: 'READY_FOR_SUBMISSION', document: submission('required-missing', [missing('ASDC-SLP-01', 'sleep_duration_min', 'RC_CANNOT_RECALL')]) } }],
])

const invalidCases = [
  ['unknown-question', 'UNKNOWN_QUESTION', 'MASTER_REGISTRY_QUESTION', { type: 'ADD_UNKNOWN_QUESTION' }],
  ['question-field-mismatch', 'QUESTION_FIELD_MISMATCH', 'MASTER_REGISTRY_PAIR', { type: 'QUESTION_FIELD_MISMATCH', questionId: 'ASDC-FAT-01' }],
  ['duplicate-display-order', 'DISPLAY_ORDER_DUPLICATE', 'DISPLAY_ORDER_UNIQUE', { type: 'DUPLICATE_DISPLAY_ORDER', questionId: 'ASDC-FAT-01', value: 1 }],
  ['duplicate-focus-order', 'FOCUS_ORDER_DUPLICATE', 'FOCUS_ORDER_UNIQUE', { type: 'DUPLICATE_FOCUS_ORDER', questionId: 'ASDC-FAT-01', value: 1 }],
  ['unknown-section', 'UNKNOWN_SECTION', 'SECTION_REFERENCE', { type: 'UNKNOWN_SECTION', questionId: 'ASDC-FAT-01' }],
  ['control-range', 'CONTROL_RANGE_MISMATCH', 'AMR_CONTROL_RANGE', { type: 'CONTROL_RANGE', questionId: 'ASDC-FAT-01', value: 11 }],
  ['control-enum', 'CONTROL_ENUM_MISMATCH', 'AMR_CONTROL_ENUM', { type: 'CONTROL_ENUM', questionId: 'ASDC-SUP-01', value: 'MAYBE' }],
  ['localization-ko-missing', 'LOCALIZATION_MISSING', 'KO_EN_REQUIRED', { type: 'DELETE_LOCALIZATION_LOCALE', key: 'question.ASDC-FAT-01.wording', locale: 'ko' }],
  ['localization-en-missing', 'LOCALIZATION_MISSING', 'KO_EN_REQUIRED', { type: 'DELETE_LOCALIZATION_LOCALE', key: 'question.ASDC-FAT-01.wording', locale: 'en' }],
  ['localization-empty', 'LOCALIZATION_EMPTY', 'LOCALIZATION_NONEMPTY', { type: 'EMPTY_LOCALIZATION', key: 'question.ASDC-FAT-01.wording', locale: 'en' }],
  ['system-missing-exposed', 'SYSTEM_MISSING_EXPOSED', 'SYSTEM_MISSING_NOT_ACTOR_VISIBLE', { type: 'EXPOSE_SYSTEM_MISSING', missingCode: 'TE_TECHNICAL_ERROR' }],
  ['missing-counts-valid', 'MISSING_VALID_RESPONSE_FORBIDDEN', 'MISSING_NOT_VALID_RESPONSE', { type: 'MISSING_COUNTS_VALID', missingCode: 'DK_DONT_KNOW' }],
  ['support-threshold', 'SUPPORT_THRESHOLD_DEPENDENCY', 'SUPPORT_ALWAYS_INDEPENDENT', { type: 'SUPPORT_THRESHOLD', questionId: 'ASDC-SUP-01' }],
  ['body-region-enabled', 'BODY_REGION_CONTROL_ENABLED', 'BODY_REGION_BLOCKED', { type: 'ENABLE_BODY', questionId: 'ASDC-PHY-02' }],
  ['body-region-code-invented', 'BODY_REGION_CODE_INVENTED', 'ABR_DICTIONARY_EMPTY', { type: 'ADD_BODY_CODE', value: 'INVENTED_REGION' }],
  ['production-visible', 'PRODUCTION_VISIBILITY_FORBIDDEN', 'NO_PRODUCTION_VISIBILITY', { type: 'PRODUCTION_VISIBLE', questionId: 'ASDC-FAT-01' }],
  ['score-input', 'SCORE_INPUT_FORBIDDEN', 'NO_SCORE_INPUT', { type: 'SCORE_INPUT', questionId: 'ASDC-FAT-01' }],
  ['prediction-feature', 'PREDICTION_FEATURE_FORBIDDEN', 'NO_PREDICTION_FEATURE', { type: 'PREDICTION_FEATURE', questionId: 'ASDC-FAT-01' }],
  ['unknown-visibility', 'VISIBILITY_RULE_UNSUPPORTED', 'REGISTERED_VISIBILITY_RULE', { type: 'UNKNOWN_VISIBILITY', questionId: 'ASDC-FAT-01' }],
  ['staff-state-exposed', 'STAFF_STATE_EXPOSED', 'STAFF_STATE_SERVER_OWNED', { type: 'EXPOSE_STAFF_STATE' }],
  ['touch-target-small', 'TOUCH_TARGET_TOO_SMALL', 'TOUCH_TARGET_MINIMUM_44', { type: 'SMALL_TOUCH_TARGET', questionId: 'ASDC-FAT-01', value: 32 }],
  ['screen-reader-label-missing', 'SCREEN_READER_LABEL_MISSING', 'SCREEN_READER_LABEL_REQUIRED', { type: 'REMOVE_SR_LABEL', questionId: 'ASDC-FAT-01' }],
  ['display-focus-conflict', 'FOCUS_ORDER_MISMATCH', 'DISPLAY_FOCUS_ALIGNMENT', { type: 'FOCUS_MISMATCH', questionId: 'ASDC-FAT-01', value: 99 }],
  ['text-max-length', 'TEXT_MAX_LENGTH_MISMATCH', 'ACRDC_TEXT_MAX_LENGTH', { type: 'TEXT_MAX', questionId: 'ASDC-SUP-03', value: 501 }],
  ['runtime-authorization', 'RUNTIME_AUTHORIZATION_FORBIDDEN', 'AUTHORIZATION_FLAGS_FALSE', { type: 'RUNTIME_FLAG', flag: 'runtimeRenderAuthorized' }],
]

const invalid = new Map(invalidCases.map(([name, code, rule, mutation]) => [`${name}.invalid.json`, {
  metadata: { expectedValid: false, expectedErrorCode: code, expectedRule: rule, description: `Synthetic rejection for ${rule}.` }, mutation,
}]))

export function buildQuestionnaireFixtures() {
  const outputs = new Map()
  for (const [name, value] of valid) outputs.set(path.join(root, 'shared', 'questionnaire-definition', 'fixtures', 'valid', name), `${JSON.stringify(value, null, 2)}\n`)
  for (const [name, value] of invalid) outputs.set(path.join(root, 'shared', 'questionnaire-definition', 'fixtures', 'invalid', name), `${JSON.stringify(value, null, 2)}\n`)
  return outputs
}

export async function checkQuestionnaireFixtures(outputs = buildQuestionnaireFixtures()) {
  const mismatches = []
  for (const [target, expected] of outputs) {
    let actual
    try { actual = await readFile(target, 'utf8') } catch { mismatches.push(path.relative(root, target).replaceAll(path.sep, '/')); continue }
    if (actual !== expected) mismatches.push(path.relative(root, target).replaceAll(path.sep, '/'))
  }
  return mismatches
}

async function main() {
  const outputs = buildQuestionnaireFixtures()
  if (checkOnly) {
    const mismatches = await checkQuestionnaireFixtures(outputs)
    if (mismatches.length) { mismatches.forEach((entry) => console.error(`DRIFT: ${entry}`)); process.exitCode = 1; return }
    console.log(`AQD fixture drift PASS (${valid.size} valid, ${invalid.size} invalid)`)
    return
  }
  for (const [target, contents] of outputs) { await mkdir(path.dirname(target), { recursive: true }); await writeFile(target, contents) }
  console.log(`AQD fixtures exported (${valid.size} valid, ${invalid.size} invalid)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
