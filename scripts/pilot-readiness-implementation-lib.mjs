import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const baseline = '7b13c4a033eeb7732ba8ba724dba01a2b13daf67'
export const docsDirectory = 'docs/actorlogy/pilot-readiness-implementation'
export const artifactDirectory = 'artifacts/pilot-readiness-implementation'
export const requiredDocs = [
  'LOCAL_IMPLEMENTATION_OVERVIEW.md',
  'APP_CHECK_REPLAY_IMPLEMENTATION.md',
  'REPLAY_ACTIVATION_GUARD.md',
  'REPLAY_IDEMPOTENCY_RETRY_EVIDENCE.md',
  'HOSTED_E2E_HARNESS.md',
  'RETENTION_LOCAL_IMPLEMENTATION.md',
  'RETENTION_DRY_RUN_SAFETY.md',
  'SECURITY_ALERT_LOCAL_IMPLEMENTATION.md',
  'DEPENDENCY_SECURITY_EVIDENCE.md',
  'LEGACY_AUTHORITY_REGRESSION.md',
  'LOCAL_TEST_RESULTS.md',
  'EXTERNAL_CHANGE_BOUNDARY.md',
  'STEP-2L-LIMITATIONS.md',
]

export const relativePath = (...parts) => path.join(root, ...parts)
export const readText = relative => readFile(relativePath(...relative.split('/')), 'utf8')
export const readJson = async relative => JSON.parse(await readText(relative))
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
export const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
export const normalizePaths = value => value.split(/\r?\n/).map(item => item.trim().replaceAll('\\', '/')).filter(Boolean)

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
]

export const allowedStep2LPaths = pathName => [
  'AGENTS.override.md',
  'docs/actorlogy/CODEX_HANDOFF.md',
  'docs/actorlogy/HUMAN-APPROVAL-025_v1.0.0_Step-2L-Local-Pilot-Readiness-Implementation.md',
  'docs/actorlogy/spec-manifest.json',
  'package.json',
  'src/firebase/config.ts',
  'src/api/apiClient.ts',
  'src/services/checkinSubmission.ts',
  'src/stores/useOfflineQueueStore.ts',
  'functions/src/middleware.ts',
  'functions/src/writePath/types.ts',
  'playwright.pilot-hosted.config.ts',
  'tests/e2e/pilot-app-check-hosted.spec.ts',
  'tests/e2e/support/pilotSyntheticFixture.ts',
].includes(pathName) ||
  pathName.startsWith('functions/src/pilotReadiness/') ||
  pathName.startsWith(`${docsDirectory}/`) ||
  pathName.startsWith(`${artifactDirectory}/`) ||
  /^scripts\/pilot-readiness-implementation-[^/]+\.mjs$/.test(pathName)

export const unrelatedDirtyPath = pathName => pathName === '.env.example' ||
  pathName.startsWith('functions/lib/') ||
  pathName.startsWith('.agents/') ||
  pathName.startsWith('agency-agents/')
