import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { loadMasterRegistry, loadRuntimeContractSource } from './runtime-contract-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const checkOnly = process.argv.includes('--check')

function literalUnion(values) {
  return values.length ? values.map((value) => JSON.stringify(value)).join(' | ') : 'never'
}

function generatedTypes(source, registry) {
  const policy = source['x-actorology']
  const questionIds = registry.questions.map((entry) => entry.questionId)
  const fieldNames = registry.questions.map((entry) => entry.fieldName)
  const missingCodes = registry.missingCodes.map((entry) => entry.code)
  return `// GENERATED from shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json. Do not edit.\n` +
    `// ${policy.contractId} ${policy.contractVersion}; Development Contract Draft; type-only; runtime read/write unauthorized.\n\n` +
    `export type RuntimeContractId = ${JSON.stringify(policy.contractId)}\n` +
    `export type RuntimeContractVersion = ${JSON.stringify(policy.contractVersion)}\n` +
    `export type RuntimeRegistryVersion = ${JSON.stringify(policy.registryVersion)}\n` +
    `export type RuntimeQuestionId = ${literalUnion(questionIds)}\n` +
    `export type RuntimeFieldName = ${literalUnion(fieldNames)}\n` +
    `export type RuntimeMissingCode = ${literalUnion(missingCodes)}\n` +
    `export type ApprovedBodyRegionCode = ${literalUnion(policy.bodyRegionPolicy.approvedRegionCodes)}\n` +
    `export type OpaqueServerId = string & { readonly __opaqueServerId: unique symbol }\n\n` +
    `export type AnsweredResponse = Readonly<{ questionId: RuntimeQuestionId; fieldName: RuntimeFieldName; responseState: 'ANSWERED'; value: number | string }>\n` +
    `export type MissingResponse = Readonly<{ questionId: RuntimeQuestionId; fieldName: RuntimeFieldName; responseState: 'MISSING'; missingCode: RuntimeMissingCode }>\n` +
    `export type RuntimeResponse = AnsweredResponse | MissingResponse\n\n` +
    `export type BodyRegionEventDraft = Readonly<{ kind: 'BODY_REGION_EVENT_DRAFT'; eventId: string; questionId: 'ASDC-PHY-02'; fieldName: 'body_region_events'; bodyRegionDictionaryVersion: 'ABR-DICT-0.1' } & (\n` +
    `  | { responseState: 'ANSWERED'; regionCode: ApprovedBodyRegionCode; laterality: 'LEFT' | 'RIGHT' | 'MIDLINE' | 'NOT_APPLICABLE' | 'UNSPECIFIED' }\n` +
    `  | { responseState: 'MISSING'; missingCode: RuntimeMissingCode }\n` +
    `)>\n\n` +
    `export type ClientSubmission = Readonly<{ kind: 'CLIENT_SUBMISSION'; contractId: RuntimeContractId; contractVersion: RuntimeContractVersion; registryVersion: RuntimeRegistryVersion; submissionId: string; requestedProjectId: string; productionDayKey: string; questionnaireVersion: 'ASDC-Q-0.1' | 'APEX-Q-0.1'; idempotencyKey: string; clientSubmittedAt: string; responses: readonly RuntimeResponse[]; bodyRegionEvents?: readonly BodyRegionEventDraft[] }>\n\n` +
    `export type SupportResponseDraft = Readonly<{ kind: 'SUPPORT_RESPONSE_DRAFT'; contractId: RuntimeContractId; contractVersion: RuntimeContractVersion; registryVersion: RuntimeRegistryVersion; eventId: string; requestedProjectId: string; productionDayKey: string; questionnaireVersion: 'ASDC-Q-0.1'; idempotencyKey: string; sourceSubmissionId: string | null; clientSubmittedAt: string; responses: readonly RuntimeResponse[] }>\n\n` +
    `export type ServerVerification = Readonly<{ authenticationVerified: true; actorRoleVerified: true; approvalStatusVerified: true; projectMembershipVerified: true; serviceConsentVerified: true; serviceConsentVersion: string; verificationPerformedAt: string }>\n\n` +
    `export type ServerRecord = Readonly<{ kind: 'SERVER_RECORD'; contractId: RuntimeContractId; contractVersion: RuntimeContractVersion; registryVersion: RuntimeRegistryVersion; recordId: OpaqueServerId; authenticatedActorId: OpaqueServerId; verifiedProjectId: OpaqueServerId; receivedAt: string; serverVerification: ServerVerification; clientPayload: ClientSubmission | SupportResponseDraft }>\n\n` +
    `export type StaffSupportProcessingRecord = Readonly<{ kind: 'STAFF_SUPPORT_PROCESSING_RECORD'; contractId: RuntimeContractId; contractVersion: RuntimeContractVersion; recordId: OpaqueServerId; sourceSupportEventId: OpaqueServerId; verifiedProjectId: OpaqueServerId; staffProcessingState: 'ASSIGNED' | 'ACKNOWLEDGED' | 'CONTACTED' | 'COMPLETED'; verificationPerformedAt: string }>\n`
}

function table(headers, rows) {
  return `| ${headers.join(' | ')} |\n| ${headers.map(() => '---').join(' | ')} |\n${rows.map((row) => `| ${row.join(' | ')} |`).join('\n')}`
}

const notice = `> **Development Contract Draft.** Runtime read authorized: **NO**. Runtime write authorized: **NO**. Firestore migration authorized: **NO**. Production deployment authorized: **NO**. Composite authorized: **NO**. Prediction authorized: **NO**. Production individual access is prohibited. No real-user data may be used. Questionnaire runtime work cannot begin before Step 2B authorization, and a write path cannot begin before Step 2D authorization.\n\n`

function generatedDocuments(source, registry) {
  const p = source['x-actorology']
  const identity = `- Contract ID: \`${p.contractId}\`\n- Contract version: \`${p.contractVersion}\`\n- Registry: \`${p.registryVersion}\`\n\n`
  const matrixRows = p.authorityMatrix.map((entry) => [
    `\`${entry.field}\``, String(entry.clientWritable), String(entry.serverOwned), String(entry.actorReadable),
    String(entry.actorCrossUserReadable), String(entry.teamChiuProjectScopedReadable), String(entry.productionReadable),
    String(entry.researchReadableWithSeparateConsent), entry.privacyClass,
  ])
  const traceRows = registry.questions.map((entry) => [entry.questionId, `\`${entry.fieldName}\``, entry.questionnaireVersion, entry.responseType, String(entry.operationalEvent), String(entry.productionVisible)])
  return new Map([
    ['ADR-RUNTIME-CONTRACT-001.md', `# ADR-RUNTIME-CONTRACT-001: ACRDC Identifier Decision\n\n${notice}${identity}## Decision\n\nThe Product Owner decision in HUMAN-APPROVAL-006 establishes **ACRDC** as **Actorlogy Canonical Runtime Data Contract**. \`ACRDC-001\` and \`ACRDC-0.1-DRAFT\` replace the rejected shortened identifiers in schemas, metadata, adapters, artifacts, fixtures, tests, and official documents. Filenames remain stable to avoid unnecessary path churn.\n\n## Consequences\n\nThis is identifier and static-contract correction only. Replacement and revision of submitted records remain \`NOT_AUTHORIZED\`; the server record identifier policy is \`OPAQUE_SERVER_ID\`.\n`],
    ['CONTRACT_OVERVIEW.md', `# ACRDC-001 Contract Overview\n\n${notice}${identity}The single authoritative source is \`shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json\`. Client submission, support response, server record, body event, and server-owned staff processing contracts are separated. Every object is closed with \`additionalProperties: false\`.\n`],
    ['CLIENT_SUBMISSION_CONTRACT.md', `# Client Submission Contract\n\n${notice}${identity}The client may submit only client-owned payload data. \`requestedProjectId\` is an untrusted claim. For idempotency it supplies \`productionDayKey\`, \`questionnaireVersion\`, and \`idempotencyKey\`; it never supplies \`authenticatedActorId\` or \`verifiedProjectId\`. Server authority, identity, consent, verification, record ID, and timestamps are rejected.\n`],
    ['SERVER_RECORD_CONTRACT.md', `# Server Record Contract\n\n${notice}${identity}The server owns \`recordId\` (policy \`OPAQUE_SERVER_ID\`), \`authenticatedActorId\`, \`verifiedProjectId\`, \`receivedAt\`, and the complete verification object. Authentication, actor role, approval status, project membership, and service consent must all be verified true. \`serviceConsentVersion\` and \`verificationPerformedAt\` are mandatory. This statically preserves Step 0.5 consent semantics without changing an endpoint. Replacement and revision are \`NOT_AUTHORIZED\`.\n`],
    ['RESPONSE_AND_MISSINGNESS.md', `# Response and Missingness\n\n${notice}${identity}Every response is an explicit \`ANSWERED\` or \`MISSING\` union. \`ANSWERED\` requires exactly a value; \`MISSING\` requires exactly a Registry-approved missing code. Zero and \`NO\` are answers, never missingness. Question ID, field name, questionnaire version, type, range, step, and missing codes are validated against the unchanged Master Registry.\n`],
    ['BODY_REGION_EVENT_DRAFT.md', `# Body Region Event Draft\n\n${notice}${identity}\`ABR-DICT-0.1\` is the required dictionary version, but the approved Registry currently publishes no region-code list. The closed approved set is therefore empty: arbitrary strings, diagnoses, diseases, shooting-eligibility terms, and \`INJURY_ACL\` are rejected. An empty array means reviewed with no region selected; omission means optional input not provided; a \`MISSING\` event records explicit missingness. Event IDs and region/laterality pairs must be unique. Production read is false.\n`],
    ['SUPPORT_REQUEST_EVENT_DRAFT.md', `# Support Response and Candidate Event Draft\n\n${notice}${identity}\`YES\`, \`NO\`, and \`UNSURE\` are valid actor responses. Only \`YES\` may be considered for a future candidate support event; event creation remains unauthorized. \`NO\` and \`UNSURE\` are retained as responses. Staff states (assigned, acknowledged, contacted, completed) live in a separate server-owned contract and are forbidden in client payloads. Notes are limited to 500 characters. Support data is not a score, risk, prediction input, or production-readable field.\n`],
    ['FIELD_AUTHORITY_MATRIX.md', `# Field Authority Matrix\n\n${notice}${identity}${table(['Field', 'Client writable', 'Server owned', 'Actor readable', 'Cross-user', 'TEAM CHIU project-scoped', 'Production', 'Research + separate consent', 'Privacy'], matrixRows)}\n\nResearch access additionally requires separate consent and pseudonymization. Email, phone, and display name are not contract fields.\n`],
    ['IDEMPOTENCY_CONTRACT.md', `# Idempotency Contract\n\n${notice}${identity}The logical key is \`authenticatedActorId + verifiedProjectId + productionDayKey + questionnaireVersion + idempotencyKey\`. The actor and verified project are assigned by the server. The client supplies the day, questionnaire version, key, and an untrusted project claim. The key is 16–128 characters from the restricted \`A-Z a-z 0-9 . _ : -\` set. The same five-part scope identifies the same logical submission; different actors or projects remain isolated. Replacement and revision are not authorized.\n`],
    ['SYNTHETIC_FIXTURES.md', `# Synthetic Fixtures\n\n${notice}${identity}Fixtures are synthetic-only wrappers containing \`metadata\` and \`document\`. Valid fixtures declare \`expectedValid: true\`; invalid fixtures pin \`expectedErrorCode\` and \`expectedRule\`. Coverage includes required morning answers, \`SL_NO_MAIN_SLEEP\`, optional missingness, support YES/NO/UNSURE, minimal body semantics, idempotency equivalence, server authority, closed objects, Registry pairs, ranges, prohibited outcomes, clinical fields, and verification failures.\n`],
    ['STEP-2A-LIMITATIONS.md', `# Step 2A Limitations\n\n${notice}${identity}This package defines and validates a static development contract only. It does not import into runtime code, create a Firestore shape, alter Rules, change an endpoint, migrate records, deploy, push, access production, authorize individual production access, implement composites or prediction, publish a questionnaire, or create support events. ABR region selection remains unavailable until an approved dictionary publishes codes.\n`],
    ['CANONICAL_RUNTIME_DATA_CONTRACT.md', `# Canonical Runtime Data Contract\n\n${notice}${identity}This index points to the eleven official ACRDC documents and the single authoritative schema. Generated adapters are type-only and byte-identical between client and Functions.\n`],
    ['TRACEABILITY_MATRIX.md', `# Runtime Contract Registry Traceability\n\n${notice}${identity}${table(['Question ID', 'Field', 'Questionnaire', 'Response type', 'Operational', 'Production visible'], traceRows)}\n`],
    ['SECURITY_BOUNDARY.md', `# Runtime Contract Security Boundary\n\n${notice}${identity}Identity, verified project, consent, verification, record ID, staff processing, and server timestamps are server-owned. All actor cross-user access and production read of raw responses, body data, support status, and notes are false. Real data and production access are prohibited.\n`],
  ])
}

export async function buildRuntimeContractOutputs() {
  const [source, registry] = await Promise.all([loadRuntimeContractSource(), loadMasterRegistry()])
  const outputs = new Map([
    [path.join(root, 'src', 'contracts', 'runtimeDataContract.generated.ts'), generatedTypes(source, registry)],
    [path.join(root, 'functions', 'src', 'contracts', 'runtimeDataContract.generated.ts'), generatedTypes(source, registry)],
    [path.join(root, 'artifacts', 'runtime-contract', 'canonical-runtime-data-contract.v0.1.schema.json'), `${JSON.stringify(source, null, 2)}\n`],
  ])
  for (const [name, contents] of generatedDocuments(source, registry)) outputs.set(path.join(root, 'docs', 'actorlogy', 'runtime-contract', name), contents)
  return outputs
}

export async function checkRuntimeContractOutputs(providedOutputs) {
  const outputs = providedOutputs ?? await buildRuntimeContractOutputs()
  const mismatches = []
  for (const [target, expected] of outputs) {
    let actual
    try { actual = await readFile(target, 'utf8') } catch { mismatches.push(path.relative(root, target).replaceAll(path.sep, '/')); continue }
    if (actual !== expected) mismatches.push(path.relative(root, target).replaceAll(path.sep, '/'))
  }
  return mismatches
}

async function main() {
  const outputs = await buildRuntimeContractOutputs()
  if (checkOnly) {
    const mismatches = await checkRuntimeContractOutputs(outputs)
    if (mismatches.length) {
      console.error(`Runtime contract drift detected:\n${mismatches.map((item) => `- ${item}`).join('\n')}`)
      process.exitCode = 1
      return
    }
    console.log(`ACRDC drift check PASS (${outputs.size} generated files)`)
    return
  }
  for (const [target, contents] of outputs) {
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, contents, 'utf8')
  }
  console.log(`ACRDC export PASS (${outputs.size} deterministic files)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
