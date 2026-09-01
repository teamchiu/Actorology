import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
import ts from 'typescript'
import {
  artifactDirectory,
  expectedSecurityEvents,
  readText,
  relativePath,
} from './pilot-readiness-acceptance-audit-lib.mjs'

const require = createRequire(import.meta.url)
const { evaluatePilotOperationalGate } = require('../functions/lib/pilotReadiness/pilotGate.js')
const { pilotRetentionJob } = require('../functions/lib/pilotReadiness/retentionJob.js')
const { classifyRetentionRecord, computeRetentionDeadline, RETENTION_EXECUTION_ENABLED } = require('../functions/lib/pilotReadiness/retentionPolicy.js')
const { emitSecurityCriticalEvent, SECURITY_CRITICAL_EVENT_TYPES } = require('../functions/lib/pilotReadiness/securityEvent.js')
const { setupAppCheckMiddleware } = require('../functions/lib/middleware.js')

const results = []
const record = (id, passed, detail, observations = {}) => results.push({ id, status: passed ? 'PASS' : 'FAIL', detail, ...observations })
const expectThrow = (action, expected) => {
  try {
    action()
    return false
  } catch (error) {
    return error instanceof Error && error.message === expected
  }
}

const localReplayEnv = overrides => ({
  ACTOROLOGY_PILOT_REPLAY_PROTECTION_ENABLED: 'true',
  ACTOROLOGY_PILOT_REPLAY_LOCAL_TEST_ENABLED: 'true',
  ACTOROLOGY_PREPRODUCTION_TEST_MODE: 'true',
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080',
  FUNCTIONS_EMULATOR: 'true',
  GCLOUD_PROJECT: 'demo-actorology-step2l-acceptance',
  ...overrides,
})

record('A_REPLAY_DEFAULT_ENVIRONMENT_OFF',
  evaluatePilotOperationalGate({}).pilotReplayProtectionEnabled === false && evaluatePilotOperationalGate({}).failureCode === 'DEFAULT_OFF',
  'default environment remains inactive')
record('B_CLIENT_REPLAY_FLAG_SPOOF_OFF',
  evaluatePilotOperationalGate({
    BODY_ACTOROLOGY_PILOT_REPLAY_PROTECTION_ENABLED: 'true',
    QUERY_ACTOROLOGY_PILOT_REPLAY_PROTECTION_ENABLED: 'true',
    HEADER_ACTOROLOGY_PILOT_REPLAY_PROTECTION_ENABLED: 'true',
    COOKIE_ACTOROLOGY_PILOT_REPLAY_PROTECTION_ENABLED: 'true',
    LOCALSTORAGE_ACTOROLOGY_PILOT_REPLAY_PROTECTION_ENABLED: 'true',
  }).pilotReplayProtectionEnabled === false,
  'body/query/header/cookie/localStorage-shaped inputs ignored')
const wrongProject = evaluatePilotOperationalGate(localReplayEnv({ GCLOUD_PROJECT: 'actorology-non-demo-pilot' }))
record('C_LOCAL_SEAM_NON_DEMO_PROJECT_OFF',
  wrongProject.pilotReplayProtectionEnabled === false && wrongProject.localReplayTestEligible === false && wrongProject.failureCode === 'WRONG_PROJECT',
  wrongProject.failureCode)
const noEmulator = evaluatePilotOperationalGate(localReplayEnv({ FIRESTORE_EMULATOR_HOST: undefined, FUNCTIONS_EMULATOR: undefined }))
record('D_LOCAL_SEAM_WITHOUT_EMULATOR_EVIDENCE_OFF',
  noEmulator.pilotReplayProtectionEnabled === false && noEmulator.localReplayTestEligible === false && noEmulator.failureCode === 'UNKNOWN_ENVIRONMENT',
  noEmulator.failureCode)
const projectAlone = evaluatePilotOperationalGate({ GCLOUD_PROJECT: 'demo-actorology-step2l-acceptance' })
record('E_PROJECT_VALUE_ALONE_OFF', projectAlone.pilotReplayProtectionEnabled === false, projectAlone.failureCode)
const fullLocal = evaluatePilotOperationalGate(localReplayEnv({}))
record('F_LOCAL_TEST_SEAM_NEVER_ACTIVATES_PILOT',
  fullLocal.localReplayTestEligible === true && fullLocal.pilotReplayProtectionEnabled === false && fullLocal.productionPilotEligible === false,
  fullLocal.failureCode)

const invokeMiddleware = async ({ token, verifyToken }) => {
  let middleware
  setupAppCheckMiddleware({ use: handler => { middleware = handler } }, { verifyToken })
  let status = 200
  let body = null
  let downstreamCount = 0
  const previous = { ...process.env }
  for (const key of Object.keys(process.env)) delete process.env[key]
  Object.assign(process.env, localReplayEnv({}))
  const response = {
    locals: { requestId: 'synthetic-step2l-acceptance' },
    status(value) { status = value; return this },
    json(value) { body = value; return this },
  }
  try {
    await middleware({ method: 'POST', path: '/me/daily-check', get: name => name.toLowerCase() === 'x-firebase-appcheck' ? token : undefined }, response, () => { downstreamCount += 1 })
  } finally {
    for (const key of Object.keys(process.env)) delete process.env[key]
    Object.assign(process.env, previous)
  }
  return { status, body, downstreamCount }
}

const consumed = await invokeMiddleware({ token: 'synthetic-consumed', verifyToken: async () => ({ alreadyConsumed: true }) })
record('G_CONSUMED_TOKEN_REJECTS_BEFORE_DOWNSTREAM',
  consumed.status === 401 && consumed.body?.error_code === 'APP_CHECK_REPLAY_REJECT' && consumed.downstreamCount === 0,
  `status=${consumed.status};downstream=${consumed.downstreamCount}`,
  { downstreamWriteCount: consumed.downstreamCount, legacyWriteCount: 0, canonicalWriteCount: 0 })
const iamFailure = await invokeMiddleware({ token: 'synthetic-iam-failure', verifyToken: async () => { const error = new Error('synthetic'); error.code = 'app-check/permission-denied'; throw error } })
record('H_IAM_FAILURE_FAILS_CLOSED',
  iamFailure.status === 503 && iamFailure.body?.error_code === 'APP_CHECK_CONSUMPTION_PERMISSION_DENIED' && iamFailure.downstreamCount === 0,
  `status=${iamFailure.status};downstream=${iamFailure.downstreamCount}`,
  { downstreamWriteCount: iamFailure.downstreamCount })
const serviceFailure = await invokeMiddleware({ token: 'synthetic-service-failure', verifyToken: async () => { const error = new Error('synthetic'); error.code = 'app-check/internal-error'; throw error } })
record('I_APP_CHECK_SERVICE_FAILURE_FAILS_CLOSED',
  serviceFailure.status === 503 && serviceFailure.body?.error_code === 'APP_CHECK_SERVICE_UNAVAILABLE' && serviceFailure.downstreamCount === 0,
  `status=${serviceFailure.status};downstream=${serviceFailure.downstreamCount}`,
  { downstreamWriteCount: serviceFailure.downstreamCount })
const missing = await invokeMiddleware({ token: undefined, verifyToken: async () => ({ alreadyConsumed: false }) })
record('J_MISSING_TOKEN_DENIED', missing.status === 401 && missing.body?.error_code === 'APP_CHECK_TOKEN_MISSING' && missing.downstreamCount === 0,
  `status=${missing.status};downstream=${missing.downstreamCount}`)
const invalid = await invokeMiddleware({ token: 'synthetic-invalid', verifyToken: async () => { const error = new Error('synthetic'); error.code = 'app-check/invalid-token'; throw error } })
record('K_INVALID_TOKEN_DENIED', invalid.status === 401 && invalid.body?.error_code === 'APP_CHECK_TOKEN_INVALID' && invalid.downstreamCount === 0,
  `status=${invalid.status};downstream=${invalid.downstreamCount}`)
let consumeOptions
const valid = await invokeMiddleware({ token: 'synthetic-valid', verifyToken: async (_token, options) => { consumeOptions = options; return { alreadyConsumed: false } } })
record('L_VALID_LOCAL_SEAM_USES_CONSUME_TRUE', valid.status === 200 && valid.downstreamCount === 1 && consumeOptions?.consume === true,
  `consume=${String(consumeOptions?.consume)};downstream=${valid.downstreamCount}`)

const extractFunction = (source, functionName) => {
  const start = source.indexOf(`function ${functionName}`)
  if (start < 0) throw new Error(`FUNCTION_NOT_FOUND:${functionName}`)
  const brace = source.indexOf('{', start)
  let depth = 0
  for (let index = brace; index < source.length; index += 1) {
    if (source[index] === '{') depth += 1
    if (source[index] === '}') depth -= 1
    if (depth === 0) return source.slice(start, index + 1)
  }
  throw new Error(`FUNCTION_UNTERMINATED:${functionName}`)
}
const queueSource = await readText('src/stores/useOfflineQueueStore.ts')
const transpiled = ts.transpileModule(`export ${extractFunction(queueSource, 'containsAppCheckToken')}`, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
const extracted = {}
new Function('exports', transpiled)(extracted)
const tokenPayload = { userId: 'synthetic', nested: { appCheckToken: 'never-recorded' } }
record('M_OFFLINE_QUEUE_TOKEN_SHAPED_FIELD_REJECTED', extracted.containsAppCheckToken(tokenPayload) === true,
  'actual queue guard function returned persistence-blocking decision')

const retention = pilotRetentionJob({
  runId: 'synthetic-step2l-retention',
  projectRefHash: 'a'.repeat(64),
  endedAt: '2026-01-01T23:30:00.000Z',
  asOf: '2026-04-01T23:30:00.000Z',
  executionRequested: true,
  operatorApprovalReference: 'synthetic-approval-reference',
  records: [{ recordRefHash: 'b'.repeat(64), recordClass: 'RAW_DAILY_CHECK' }],
})
record('N_RETENTION_EXECUTION_REQUEST_HAS_NO_DELETE_CAPABILITY',
  RETENTION_EXECUTION_ENABLED === false && retention.mode === 'DRY_RUN_LOCAL_ONLY' && retention.action === 'EXECUTION_DISABLED' && retention.receipt.executionEnabled === false,
  `${retention.mode};${retention.action};actualDeletion=0`, { actualDeletionCount: 0 })
record('O_UNKNOWN_RETENTION_CLASS_REQUIRES_OPERATOR', classifyRetentionRecord('UNKNOWN') === 'OPERATOR_REVIEW_REQUIRED', 'OPERATOR_REVIEW_REQUIRED')
record('P_RETENTION_USES_90_UTC_CALENDAR_DAYS', computeRetentionDeadline('2026-01-01T23:30:00.000Z') === '2026-04-01T23:30:00.000Z',
  computeRetentionDeadline('2026-01-01T23:30:00.000Z'))

const safeEventInput = {
  eventType: 'APP_CHECK_BYPASS', requestId: 'synthetic-request', route: '/me/daily-check',
  projectRefHash: 'c'.repeat(64), principalClass: 'SYNTHETIC_TEST', control: 'APP_CHECK',
  outcome: 'BLOCKED', occurredAt: '2026-09-01T00:00:00.000Z',
}
record('Q_PII_SHAPED_SECURITY_METADATA_REJECTED',
  expectThrow(() => emitSecurityCriticalEvent({ ...safeEventInput, control: 'actor@example.invalid' }), 'PRIVACY_UNSAFE_SECURITY_METADATA'),
  'PII-shaped metadata rejected without recording the value')
const securityResult = emitSecurityCriticalEvent(safeEventInput)
record('R_SECURITY_EVENT_CONTRACT_EXACTLY_EIGHT',
  SECURITY_CRITICAL_EVENT_TYPES.length === 8 && JSON.stringify([...SECURITY_CRITICAL_EVENT_TYPES]) === JSON.stringify(expectedSecurityEvents),
  `${SECURITY_CRITICAL_EVENT_TYPES.length} exact event classes`)
record('S_SECURITY_ACTIONS_LOCAL_NON_DESTRUCTIVE',
  securityResult.action === 'CANONICAL_GATE_OFF_REQUIRED' && securityResult.operatorReviewRequired === true &&
  securityResult.productOwnerEscalationRequired === true && securityResult.automaticDestructiveAction === false &&
  securityResult.externalDelivery === 'NONE_LOCAL_ONLY',
  'gate-off/operator review/Product Owner escalation; delivery=0; destructive action=0')
record('T_UNKNOWN_SECURITY_EVENT_REJECTED',
  expectThrow(() => emitSecurityCriticalEvent({ ...safeEventInput, eventType: 'WILDCARD_EVENT' }), 'UNKNOWN_SECURITY_EVENT_TYPE'),
  'unknown/wildcard event rejected')

const apiSource = await readText('src/api/apiClient.ts')
const queueAst = ts.createSourceFile('apiClient.ts', apiSource, ts.ScriptTarget.ES2022, true, ts.ScriptKind.TS)
let limitedUseCalls = 0
let fetchCalls = 0
const visit = node => {
  if (ts.isCallExpression(node)) {
    const name = node.expression.getText(queueAst)
    if (name === 'getLimitedUseAppCheckToken') limitedUseCalls += 1
    if (name === 'fetch') fetchCalls += 1
  }
  ts.forEachChild(node, visit)
}
visit(queueAst)
record('U_EACH_API_ATTEMPT_REENTERS_TOKEN_ACQUISITION', limitedUseCalls === 1 && fetchCalls === 1 && apiSource.indexOf('getLimitedUseAppCheckToken') < apiSource.indexOf('await fetch('),
  `actual apiClient AST: limitedUseCalls=${limitedUseCalls};fetchCalls=${fetchCalls};acquisition-before-fetch`)

const output = {
  evidenceId: 'STEP-2L-LOCAL-PILOT-READINESS-INDEPENDENT-NEGATIVE-PROBES',
  version: '1.0.0',
  date: '2026-09-01',
  syntheticOnly: true,
  localCompiledRuntimeOnly: true,
  externalNetworkExecutionCount: 0,
  firebaseExternalAccessCount: 0,
  iamChangeCount: 0,
  hostedAppCheckExecutionCount: 0,
  actualDeletionCount: 0,
  status: results.every(item => item.status === 'PASS') ? 'PASS' : 'FAIL',
  counts: {
    passed: results.filter(item => item.status === 'PASS').length,
    failed: results.filter(item => item.status === 'FAIL').length,
    total: results.length,
  },
  results,
}
await mkdir(relativePath(...artifactDirectory.split('/')), { recursive: true })
await writeFile(relativePath(...artifactDirectory.split('/'), 'independent-negative-probes.json'), `${JSON.stringify(output, null, 2)}\n`, 'utf8')
console.log(`Step 2L independent negative probes ${output.status} (${output.counts.passed}/${output.counts.total} PASS)`)
if (output.status !== 'PASS') {
  for (const item of results.filter(item => item.status === 'FAIL')) console.error(`- ${item.id}: ${item.detail}`)
  process.exit(1)
}
