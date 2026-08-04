import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import {
  loadMasterRegistry,
  loadRuntimeContractSource,
} from './runtime-contract-lib.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const checkOnly = process.argv.includes('--check')

function literalUnion(values) {
  return values.map((value) => JSON.stringify(value)).join(' | ')
}

function generatedTypes(source, registry) {
  const policy = source['x-actorology']
  const questionIds = registry.questions.map((entry) => entry.questionId)
  const fieldNames = registry.questions.map((entry) => entry.fieldName)
  const missingCodes = registry.missingCodes.map((entry) => entry.code)
  return `// GENERATED from shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json. Do not edit.\n` +
    `// Registry reference: ${policy.registryVersion}. Type-only adapter; no runtime integration.\n\n` +
    `export type RuntimeContractVersion = ${JSON.stringify(policy.contractVersion)}\n` +
    `export type RuntimeRegistryVersion = ${JSON.stringify(policy.registryVersion)}\n` +
    `export type RuntimeQuestionId = ${literalUnion(questionIds)}\n` +
    `export type RuntimeFieldName = ${literalUnion(fieldNames)}\n` +
    `export type RuntimeMissingCode = ${literalUnion(missingCodes)}\n\n` +
    `export type AnsweredResponse = Readonly<{\n  questionId: RuntimeQuestionId\n  fieldName: RuntimeFieldName\n  responseState: 'ANSWERED'\n  value: number | string\n}>\n\n` +
    `export type MissingResponse = Readonly<{\n  questionId: RuntimeQuestionId\n  fieldName: RuntimeFieldName\n  responseState: 'MISSING'\n  missingCode: RuntimeMissingCode\n}>\n\n` +
    `export type RuntimeResponse = AnsweredResponse | MissingResponse\n\n` +
    `export type BodyRegionEventDraft = Readonly<{\n  kind: 'BODY_REGION_EVENT_DRAFT'\n  eventId: string\n  questionId: 'ASDC-PHY-02'\n  fieldName: 'body_region_events'\n  bodyRegionDictionaryVersion: 'ABR-DICT-0.1'\n} & (\n  | { responseState: 'ANSWERED'; regionCode: string; laterality: 'LEFT' | 'RIGHT' | 'MIDLINE' | 'NOT_APPLICABLE' | 'UNSPECIFIED' }\n  | { responseState: 'MISSING'; missingCode: RuntimeMissingCode }\n)>\n\n` +
    `export type ClientSubmission = Readonly<{\n  kind: 'CLIENT_SUBMISSION'\n  contractVersion: RuntimeContractVersion\n  registryVersion: RuntimeRegistryVersion\n  submissionId: string\n  requestedProjectId: string\n  questionnaireVersion: 'ASDC-Q-0.1' | 'APEX-Q-0.1'\n  clientSubmittedAt: string\n  responses: readonly RuntimeResponse[]\n  bodyRegionEvents?: readonly BodyRegionEventDraft[]\n}>\n\n` +
    `export type DirectSupportRequestDraft = Readonly<{\n  kind: 'DIRECT_SUPPORT_REQUEST_DRAFT'\n  contractVersion: RuntimeContractVersion\n  registryVersion: RuntimeRegistryVersion\n  eventId: string\n  requestedProjectId: string\n  operationalDayId: string\n  sourceSubmissionId: string | null\n  clientCreatedAt: string\n  responses: readonly RuntimeResponse[]\n}>\n\n` +
    `export type ServerRecord = Readonly<{\n  kind: 'SERVER_RECORD'\n  contractVersion: RuntimeContractVersion\n  registryVersion: RuntimeRegistryVersion\n  recordId: string\n  actorId: string\n  projectId: string\n  identitySource: 'FIREBASE_AUTH'\n  membershipVerified: true\n  consentVerified: true\n  receivedAt: string\n  clientPayload: ClientSubmission | DirectSupportRequestDraft\n}>\n`
}

function markdownTable(headers, rows) {
  return `| ${headers.join(' | ')} |\n| ${headers.map(() => '---').join(' | ')} |\n${rows.map((row) => `| ${row.join(' | ')} |`).join('\n')}`
}

function generatedDocuments(source, registry) {
  const policy = source['x-actorology']
  const notice = '> Status: **Static Contract Only**. No Runtime UI, Firestore, Rules, endpoint, migration, deployment, production access, or real-user data use is authorized.\n\n'
  const contract = `# Canonical Runtime Data Contract ${policy.contractVersion}\n\n${notice}` +
    `## Source\n\n- Single authoritative source: \`shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json\`\n- Registry: \`${policy.registryVersion}\`\n- JSON Schema: Draft 2020-12\n- Client and server records are separate schemas.\n- Response state is an explicit \`ANSWERED | MISSING\` union.\n- Unknown properties are rejected.\n\n` +
    `## Document kinds\n\n- \`CLIENT_SUBMISSION\`\n- \`DIRECT_SUPPORT_REQUEST_DRAFT\`\n- \`BODY_REGION_EVENT_DRAFT\`\n- \`SERVER_RECORD\`\n\n` +
    `Support requests remain operational events independent from daily submissions. Server records wrap, but do not mutate, the validated client payload.\n`
  const traceability = `# Runtime Contract Registry Traceability\n\n${notice}` +
    markdownTable(
      ['Question ID', 'Field', 'Response type', 'Questionnaire', 'Validation', 'Operational event'],
      registry.questions.map((entry) => [entry.questionId, `\`${entry.fieldName}\``, entry.responseType, entry.questionnaireVersion, entry.validationStatus, String(entry.operationalEvent)]),
    ) + '\n\nEvery pair is checked against the unchanged AMR source by `npm run runtime-contract:validate`.\n'
  const security = `# Runtime Contract Security Boundary\n\n${notice}` +
    markdownTable(
      ['Field', 'Authority', 'Client writable'],
      policy.authorityMatrix.map((entry) => [`\`${entry.field}\``, entry.authority, String(entry.clientWritable)]),
    ) + '\n\nClient identity, role, email, consent assertions, server timestamps, and record IDs are rejected. `requestedProjectId` is an untrusted routing claim and must be verified by the server before `projectId` is assigned. Sensitive free text is synthetic-only in fixtures and must never enter analytics or error payloads.\n'
  return { contract, traceability, security }
}

export async function buildRuntimeContractOutputs() {
  const [source, registry] = await Promise.all([
    loadRuntimeContractSource(),
    loadMasterRegistry(),
  ])
  const types = generatedTypes(source, registry)
  const schema = `${JSON.stringify(source, null, 2)}\n`
  const docs = generatedDocuments(source, registry)
  return new Map([
    [path.join(root, 'src', 'contracts', 'runtimeDataContract.generated.ts'), types],
    [path.join(root, 'functions', 'src', 'contracts', 'runtimeDataContract.generated.ts'), types],
    [path.join(root, 'artifacts', 'runtime-contract', 'canonical-runtime-data-contract.v0.1.schema.json'), schema],
    [path.join(root, 'docs', 'actorlogy', 'runtime-contract', 'CANONICAL_RUNTIME_DATA_CONTRACT.md'), docs.contract],
    [path.join(root, 'docs', 'actorlogy', 'runtime-contract', 'TRACEABILITY_MATRIX.md'), docs.traceability],
    [path.join(root, 'docs', 'actorlogy', 'runtime-contract', 'SECURITY_BOUNDARY.md'), docs.security],
  ])
}

export async function checkRuntimeContractOutputs(providedOutputs) {
  const outputs = providedOutputs ?? await buildRuntimeContractOutputs()
  const mismatches = []
  for (const [target, expected] of outputs) {
    let actual
    try {
      actual = await readFile(target, 'utf8')
    } catch {
      mismatches.push(path.relative(root, target).replaceAll(path.sep, '/'))
      continue
    }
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
    console.log(`Runtime contract drift check PASS (${outputs.size} generated files)`)
    return
  }
  for (const [target, contents] of outputs) {
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, contents, 'utf8')
  }
  console.log(`Runtime contract export PASS (${outputs.size} deterministic files)`)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main()
}
