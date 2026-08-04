import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const fixtureRoot = path.join(root, 'shared', 'runtime-data-contract', 'fixtures')
const checkOnly = process.argv.includes('--check')

const answered = (questionId, fieldName, value) => ({ questionId, fieldName, responseState: 'ANSWERED', value })
const missing = (questionId, fieldName, missingCode) => ({ questionId, fieldName, responseState: 'MISSING', missingCode })
const clone = (value) => structuredClone(value)

function morning(overrides = {}) {
  return {
    kind: 'CLIENT_SUBMISSION',
    contractId: 'ACRDC-001',
    contractVersion: 'ACRDC-0.1-DRAFT',
    registryVersion: 'AMR-1.0-DRAFT',
    submissionId: 'synthetic_submission_001',
    requestedProjectId: 'synthetic_project_001',
    productionDayKey: '2026-08-04',
    questionnaireVersion: 'ASDC-Q-0.1',
    idempotencyKey: 'idem-morning-0001',
    clientSubmittedAt: '2026-08-04T00:00:00.000Z',
    responses: [
      answered('ASDC-SLP-01', 'sleep_duration_min', 480),
      answered('ASDC-SLP-02', 'sleep_quality', 4),
      answered('ASDC-FAT-01', 'fatigue_current', 3),
      answered('ASDC-PHY-01', 'physical_discomfort_current', 2),
      answered('ASDC-PSY-01', 'shooting_related_burden', 1),
    ],
    ...overrides,
  }
}

function support(value, overrides = {}) {
  return {
    kind: 'SUPPORT_RESPONSE_DRAFT',
    contractId: 'ACRDC-001',
    contractVersion: 'ACRDC-0.1-DRAFT',
    registryVersion: 'AMR-1.0-DRAFT',
    eventId: `synthetic_support_${String(value).toLowerCase()}`,
    requestedProjectId: 'synthetic_project_001',
    productionDayKey: '2026-08-04',
    questionnaireVersion: 'ASDC-Q-0.1',
    idempotencyKey: `idem-support-${String(value).toLowerCase()}-0001`,
    sourceSubmissionId: 'synthetic_submission_001',
    clientSubmittedAt: '2026-08-04T00:05:00.000Z',
    responses: [answered('ASDC-SUP-01', 'support_request_status', value)],
    ...overrides,
  }
}

function serverRecord(overrides = {}) {
  return {
    kind: 'SERVER_RECORD',
    contractId: 'ACRDC-001',
    contractVersion: 'ACRDC-0.1-DRAFT',
    registryVersion: 'AMR-1.0-DRAFT',
    recordId: 'synthetic_record_001',
    authenticatedActorId: 'synthetic_actor_001',
    verifiedProjectId: 'synthetic_project_001',
    receivedAt: '2026-08-04T00:06:00.000Z',
    serverVerification: {
      authenticationVerified: true,
      actorRoleVerified: true,
      approvalStatusVerified: true,
      projectMembershipVerified: true,
      serviceConsentVerified: true,
      serviceConsentVersion: 'SERVICE-CONSENT-1.0',
      verificationPerformedAt: '2026-08-04T00:05:59.000Z',
    },
    clientPayload: morning(),
    ...overrides,
  }
}

const bodyMissing = {
  kind: 'BODY_REGION_EVENT_DRAFT',
  eventId: 'synthetic_body_missing_001',
  questionId: 'ASDC-PHY-02',
  fieldName: 'body_region_events',
  bodyRegionDictionaryVersion: 'ABR-DICT-0.1',
  responseState: 'MISSING',
  missingCode: 'NA_NOT_APPLICABLE',
}

const valid = new Map()
function addValid(name, description, document, metadata = {}) {
  valid.set(name, { metadata: { expectedValid: true, description, ...metadata }, document })
}

addValid('client-submission.valid.json', 'All required synthetic morning questions answered.', morning())
addValid('no-main-sleep.valid.json', 'SL_NO_MAIN_SLEEP is explicit missingness for both sleep questions.', morning({
  submissionId: 'synthetic_submission_no_sleep', idempotencyKey: 'idem-no-sleep-0001',
  responses: [missing('ASDC-SLP-01', 'sleep_duration_min', 'SL_NO_MAIN_SLEEP'), missing('ASDC-SLP-02', 'sleep_quality', 'SL_NO_MAIN_SLEEP')],
}))
addValid('optional-missing.valid.json', 'Optional global anchor is explicitly missing.', morning({
  submissionId: 'synthetic_submission_optional', idempotencyKey: 'idem-optional-0001',
  responses: [missing('ASDC-GLB-01', 'global_condition_anchor', 'DK_DONT_KNOW')],
}))
addValid('direct-support-request.valid.json', 'YES is a valid support response and future candidate only.', support('YES'))
addValid('support-no.valid.json', 'NO is a valid support response.', support('NO'))
addValid('support-unsure.valid.json', 'UNSURE is a valid support response.', support('UNSURE'))
addValid('minimal-body.valid.json', 'Empty body array means reviewed with no region selected.', morning({
  submissionId: 'synthetic_submission_empty_body', idempotencyKey: 'idem-empty-body-0001', bodyRegionEvents: [],
}))
addValid('body-region-missing.valid.json', 'Body region missingness remains explicit without inventing a code.', bodyMissing)
addValid('server-record.valid.json', 'Server record contains complete server-owned verification.', serverRecord(), { idempotencyGroup: 'same-logical-submission-001' })
const equivalentRecord = serverRecord({ recordId: 'synthetic_record_002', receivedAt: '2026-08-04T00:07:00.000Z' })
equivalentRecord.clientPayload = morning({ submissionId: 'synthetic_submission_retry_002', clientSubmittedAt: '2026-08-04T00:01:00.000Z' })
addValid('idempotency-equivalent.valid.json', 'Different transport attempt shares the same five-part logical idempotency scope.', equivalentRecord, { idempotencyGroup: 'same-logical-submission-001' })

const invalid = new Map()
function addInvalid(name, description, expectedErrorCode, expectedRule, document) {
  invalid.set(name, { metadata: { expectedValid: false, expectedErrorCode, expectedRule, description }, document })
}
function mutated(base, change) { const value = clone(base); change(value); return value }

addInvalid('client-actor-id.invalid.json', 'Client injects server actor identity.', 'CLIENT_SERVER_FIELD_FORBIDDEN', 'CLIENT_FIELD_AUTHORITY', { ...morning(), authenticatedActorId: 'synthetic_actor_001' })
addInvalid('client-email.invalid.json', 'Email is not a contract field.', 'CLIENT_SERVER_FIELD_FORBIDDEN', 'CLIENT_FIELD_AUTHORITY', { ...morning(), email: 'synthetic@example.invalid' })
addInvalid('client-consent-verified.invalid.json', 'Client injects server consent decision.', 'CLIENT_SERVER_FIELD_FORBIDDEN', 'CLIENT_FIELD_AUTHORITY', { ...morning(), serviceConsentVerified: true })
addInvalid('client-received-at.invalid.json', 'Client injects server timestamp.', 'CLIENT_SERVER_FIELD_FORBIDDEN', 'CLIENT_FIELD_AUTHORITY', { ...morning(), receivedAt: '2026-08-04T00:00:00.000Z' })
addInvalid('unknown-question.invalid.json', 'Question is absent from Master Registry.', 'UNKNOWN_QUESTION', 'MASTER_REGISTRY_QUESTION', mutated(morning(), (d) => { d.responses[0].questionId = 'UNKNOWN-Q-001' }))
addInvalid('question-field-pair.invalid.json', 'Registered Question–Field pair is mismatched.', 'QUESTION_FIELD_MISMATCH', 'MASTER_REGISTRY_PAIR', mutated(morning(), (d) => { d.responses[0].fieldName = 'fatigue_current' }))
addInvalid('answered-and-missing.invalid.json', 'ANSWERED and MISSING representations coexist.', 'RESPONSE_STATE_CONFLICT', 'ANSWERED_XOR_MISSING', mutated(morning(), (d) => { d.responses[0].missingCode = 'RC_CANNOT_RECALL' }))
addInvalid('answered-value-missing.invalid.json', 'ANSWERED omits value.', 'ANSWER_VALUE_REQUIRED', 'ANSWERED_REQUIRES_VALUE', mutated(morning(), (d) => { delete d.responses[0].value }))
addInvalid('missing-code-required.invalid.json', 'MISSING omits missingCode.', 'MISSING_CODE_REQUIRED', 'MISSING_REQUIRES_CODE', morning({ responses: [{ questionId: 'ASDC-SLP-01', fieldName: 'sleep_duration_min', responseState: 'MISSING' }] }))
addInvalid('missing-code.invalid.json', 'Missing code is not approved for the question.', 'MISSING_CODE_NOT_ALLOWED', 'REGISTERED_MISSING_CODE', morning({ responses: [missing('ASDC-SLP-01', 'sleep_duration_min', 'DK_DONT_KNOW')] }))
addInvalid('range.invalid.json', 'Numeric response is above Registry maximum.', 'ANSWER_ABOVE_MAX', 'REGISTERED_MAXIMUM', mutated(morning(), (d) => { d.responses[2].value = 11 }))
addInvalid('below-min.invalid.json', 'Numeric response is below Registry minimum.', 'ANSWER_BELOW_MIN', 'REGISTERED_MINIMUM', mutated(morning(), (d) => { d.responses[1].value = 0 }))
addInvalid('float-step.invalid.json', 'Numeric response violates Registry integer step.', 'ANSWER_STEP_INVALID', 'REGISTERED_STEP', mutated(morning(), (d) => { d.responses[2].value = 1.5 }))
addInvalid('numeric-string.invalid.json', 'Numeric Registry response is submitted as string.', 'ANSWER_TYPE_INVALID', 'REGISTERED_RESPONSE_TYPE', mutated(morning(), (d) => { d.responses[2].value = '5' }))
addInvalid('duplicate-response.invalid.json', 'Question response is duplicated.', 'DUPLICATE_QUESTION_RESPONSE', 'ONE_RESPONSE_PER_QUESTION', mutated(morning(), (d) => { d.responses.push(clone(d.responses[0])) }))
addInvalid('unknown-property.invalid.json', 'Closed client object rejects unknown property.', 'UNKNOWN_PROPERTY', 'CLOSED_OBJECT', { ...morning(), unexpectedField: 'synthetic' })
addInvalid('readiness-field.invalid.json', 'Readiness output is prohibited.', 'PROHIBITED_OUTCOME_FIELD', 'NO_SCORE_RISK_PREDICTION', { ...morning(), readiness: 7 })
addInvalid('risk-field.invalid.json', 'Risk output is prohibited.', 'PROHIBITED_OUTCOME_FIELD', 'NO_SCORE_RISK_PREDICTION', { ...morning(), risk: 'LOW' })
addInvalid('prediction-field.invalid.json', 'Prediction output is prohibited.', 'PROHIBITED_OUTCOME_FIELD', 'NO_SCORE_RISK_PREDICTION', { ...morning(), prediction: 'synthetic' })
addInvalid('registry-version.invalid.json', 'Registry version is not the authoritative version.', 'REGISTRY_VERSION_INVALID', 'MASTER_REGISTRY_VERSION', { ...morning(), registryVersion: 'AMR-0.9' })
addInvalid('questionnaire-version.invalid.json', 'Questionnaire version is unregistered.', 'QUESTIONNAIRE_VERSION_INVALID', 'REGISTERED_QUESTIONNAIRE_VERSION', { ...morning(), questionnaireVersion: 'ASDC-Q-9.9' })
addInvalid('support-enum.invalid.json', 'Support response enum is closed.', 'SUPPORT_VALUE_INVALID', 'REGISTERED_ENUM', support('MAYBE'))
addInvalid('production-readable.invalid.json', 'Client cannot mutate field authority.', 'AUTHORITY_POLICY_MUTATION', 'AUTHORITY_MATRIX_IMMUTABLE', { ...morning(), productionReadable: true })
addInvalid('staff-state-injection.invalid.json', 'Client cannot submit staff processing state.', 'CLIENT_SERVER_FIELD_FORBIDDEN', 'CLIENT_FIELD_AUTHORITY', { ...support('YES'), staffProcessingState: 'ASSIGNED' })
addInvalid('diagnosis-field.invalid.json', 'Diagnosis fields are outside the contract.', 'PROHIBITED_CLINICAL_FIELD', 'NO_CLINICAL_OR_ELIGIBILITY_FIELD', { ...morning(), diagnosis: 'synthetic' })
const injuryEvent = { kind: 'BODY_REGION_EVENT_DRAFT', eventId: 'synthetic_body_001', questionId: 'ASDC-PHY-02', fieldName: 'body_region_events', bodyRegionDictionaryVersion: 'ABR-DICT-0.1', responseState: 'ANSWERED', regionCode: 'INJURY_ACL', laterality: 'LEFT' }
addInvalid('injury-acl.invalid.json', 'Diagnostic body code is not approved.', 'BODY_REGION_CODE_NOT_APPROVED', 'ABR_DICT_CLOSED_ENUM', injuryEvent)
addInvalid('duplicate-region.invalid.json', 'Region/laterality pair must be unique.', 'DUPLICATE_BODY_REGION', 'UNIQUE_BODY_REGION_LATERALITY', morning({ bodyRegionEvents: [injuryEvent, { ...injuryEvent, eventId: 'synthetic_body_002' }] }))
addInvalid('duplicate-body-event-id.invalid.json', 'Body event ID must be unique.', 'DUPLICATE_BODY_EVENT_ID', 'UNIQUE_BODY_EVENT_ID', morning({ bodyRegionEvents: [bodyMissing, { ...bodyMissing }] }))
addInvalid('idempotency-key.invalid.json', 'Idempotency key is too short.', 'IDEMPOTENCY_KEY_INVALID', 'IDEMPOTENCY_KEY_FORMAT', { ...morning(), idempotencyKey: 'short' })
addInvalid('server-verification-missing.invalid.json', 'Server verification object is required.', 'SERVER_VERIFICATION_REQUIRED', 'SERVER_VERIFICATION_OBJECT', mutated(serverRecord(), (d) => { delete d.serverVerification }))
addInvalid('server-consent.invalid.json', 'Server consent verification must be true.', 'SERVER_VERIFICATION_NOT_TRUE', 'SERVER_VERIFICATION_TRUE', mutated(serverRecord(), (d) => { d.serverVerification.serviceConsentVerified = false }))
addInvalid('server-project-mismatch.invalid.json', 'Verified project differs from untrusted claim.', 'VERIFIED_PROJECT_MISMATCH', 'SERVER_PROJECT_VERIFICATION', { ...serverRecord(), verifiedProjectId: 'synthetic_project_002' })
addInvalid('support-in-daily.invalid.json', 'Operational support question is separated from daily submission.', 'SUPPORT_QUESTION_IN_DAILY', 'SUPPORT_CONTRACT_SEPARATION', morning({ responses: [answered('ASDC-SUP-01', 'support_request_status', 'YES')] }))
addInvalid('support-without-yes.invalid.json', 'Support document must include a support status response.', 'SUPPORT_STATUS_REQUIRED', 'SUPPORT_RESPONSE_REQUIRED', support('YES', { responses: [answered('ASDC-SUP-02', 'preferred_support_timing', 'DURING_BREAK')] }))

export function buildFixtureOutputs() {
  const outputs = new Map()
  for (const [name, fixture] of valid) outputs.set(path.join(fixtureRoot, 'valid', name), `${JSON.stringify(fixture, null, 2)}\n`)
  for (const [name, fixture] of invalid) outputs.set(path.join(fixtureRoot, 'invalid', name), `${JSON.stringify(fixture, null, 2)}\n`)
  return outputs
}

export async function checkFixtureOutputs(outputs = buildFixtureOutputs()) {
  const mismatches = []
  for (const [target, expected] of outputs) {
    let actual
    try { actual = await readFile(target, 'utf8') } catch { mismatches.push(path.relative(root, target).replaceAll(path.sep, '/')); continue }
    if (actual !== expected) mismatches.push(path.relative(root, target).replaceAll(path.sep, '/'))
  }
  return mismatches
}

async function main() {
  const outputs = buildFixtureOutputs()
  if (checkOnly) {
    const mismatches = await checkFixtureOutputs(outputs)
    if (mismatches.length) { console.error(`Fixture drift detected:\n${mismatches.map((item) => `- ${item}`).join('\n')}`); process.exitCode = 1; return }
    console.log(`ACRDC fixture drift check PASS (${valid.size} valid, ${invalid.size} invalid)`)
    return
  }
  for (const [target, contents] of outputs) {
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, contents, 'utf8')
  }
  console.log(`ACRDC fixture export PASS (${valid.size} valid, ${invalid.size} invalid)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
