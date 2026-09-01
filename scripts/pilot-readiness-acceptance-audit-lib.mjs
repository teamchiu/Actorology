import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const step2K = '7b13c4a033eeb7732ba8ba724dba01a2b13daf67'
export const step2L = '74cf9aead241a9315bd72df1c91df334491b1c06'
export const auditBranch = 'audit/step2l-local-pilot-readiness-v0.1'
export const docsDirectory = 'docs/actorlogy/pilot-readiness-acceptance-audit'
export const artifactDirectory = 'artifacts/pilot-readiness-acceptance-audit'

export const requiredDocs = [
  'STEP-2L-ACCEPTANCE-AUDIT.md',
  'REPLAY_ACCEPTANCE_AUDIT.md',
  'ACTIVATION_GUARD_AUDIT.md',
  'LEGACY_AUTHORITY_REAUDIT.md',
  'OFFLINE_TOKEN_PERSISTENCE_AUDIT.md',
  'RETENTION_SAFETY_AUDIT.md',
  'SECURITY_ALERT_AUDIT.md',
  'HOSTED_E2E_BOUNDARY_AUDIT.md',
  'DEPENDENCY_ISOLATION_AUDIT.md',
  'RULES_DIRECT_READ_ISOLATION.md',
  'RUNTIME_SCOPE_AUDIT.md',
  'EXTERNAL_CHANGE_AUDIT.md',
  'FINAL_ACCEPTANCE_EVIDENCE.md',
  'STEP-2L-FINAL-LIMITATIONS.md',
]

export const expectedSecurityEvents = [
  'PRIVACY_BOUNDARY_VIOLATION',
  'UNAUTHORIZED_READ_ACCEPTED',
  'UNAUTHORIZED_WRITE_ACCEPTED',
  'PRODUCTION_ENVIRONMENT_ESCAPE',
  'PROJECT_ISOLATION_BYPASS',
  'AUTHORITY_BYPASS',
  'APP_CHECK_BYPASS',
  'CANONICAL_LEGACY_UNEXPLAINED_DATA_LOSS',
]

export const functionalScope = [
  'functions/src/middleware.ts',
  'functions/src/pilotReadiness/__tests__/appCheckReplay.emulator.test.ts',
  'functions/src/pilotReadiness/__tests__/retention.emulator.test.ts',
  'functions/src/pilotReadiness/__tests__/securityAlerts.emulator.test.ts',
  'functions/src/pilotReadiness/pilotGate.ts',
  'functions/src/pilotReadiness/retentionJob.ts',
  'functions/src/pilotReadiness/retentionPolicy.ts',
  'functions/src/pilotReadiness/securityEvent.ts',
  'functions/src/writePath/types.ts',
  'package.json',
  'playwright.pilot-hosted.config.ts',
  'src/api/apiClient.ts',
  'src/firebase/config.ts',
  'src/services/checkinSubmission.ts',
  'src/stores/useOfflineQueueStore.ts',
  'tests/e2e/pilot-app-check-hosted.spec.ts',
  'tests/e2e/support/pilotSyntheticFixture.ts',
].sort()

export const frozenPaths = [
  'shared/measurement-registry/master-registry.json',
  'shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json',
  'shared/questionnaire-definition/questionnaire-definition.v0.1.json',
  'shared/runtime-read-adapter/runtime-read-adapter.v0.1.json',
  'shared/shadow-compatibility/shadow-compatibility.v0.1.json',
  'shared/write-migration-design/write-migration-design.v0.1.json',
  'shared/write-path-implementation-review/write-path-implementation-review.v0.1.json',
  'shared/preproduction-hardening-review/preproduction-hardening-review.v0.1.json',
  'shared/preproduction-hardening-implementation-review/preproduction-hardening-implementation-review.v0.1.json',
  'shared/pilot-readiness-review/pilot-readiness-review.v0.1.json',
  'shared/pilot-readiness-implementation-review/pilot-readiness-implementation-review.v0.1.json',
  'firestore.rules',
  'storage.rules',
  'firebase.json',
  '.firebaserc',
  'package-lock.json',
  'functions/package.json',
  'functions/package-lock.json',
]

export const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).trim()
export const gitBytes = args => execFileSync('git', args, { cwd: root, maxBuffer: 32 * 1024 * 1024 })
export const normalizePaths = value => value.split(/\r?\n/).filter(Boolean).map(item => item.replaceAll('\\', '/')).sort()
export const relativePath = (...parts) => path.join(root, ...parts)
export const sha256 = value => createHash('sha256').update(value).digest('hex')
export const readJson = async relative => JSON.parse(await readFile(relativePath(...relative.split('/')), 'utf8'))
export const readText = async relative => readFile(relativePath(...relative.split('/')), 'utf8')
export const commitJson = (commit, relative) => JSON.parse(git(['show', `${commit}:${relative}`]))

export const allowedAuditPath = relative => [
  'AGENTS.override.md',
  'docs/actorlogy/CODEX_HANDOFF.md',
  'docs/actorlogy/HUMAN-APPROVAL-026_v1.0.0_Step-2L-Local-Pilot-Readiness-Acceptance-Audit.md',
  'docs/actorlogy/spec-manifest.json',
].includes(relative) ||
  relative.startsWith(`${docsDirectory}/`) ||
  relative.startsWith(`${artifactDirectory}/`) ||
  /^scripts\/pilot-readiness-acceptance-audit-[^/]+\.mjs$/.test(relative)

export const unrelatedPreservedDirtyPath = relative => relative === '.env.example' ||
  relative.startsWith('functions/lib/') ||
  relative.startsWith('.agents/') ||
  relative.startsWith('agency-agents/')
