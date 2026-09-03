import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { bullets, docsDirectory, document, expectedDocs, loadImplementation, relativePath, table } from './firebase-pilot-gate-c0-implementation-lib.mjs'

const implementation = await loadImplementation()
const check = process.argv.includes('--check')
const docs = new Map()
const authRows = Object.entries(implementation.authorization).map(([authority, value]) => ({ authority, value }))

docs.set('IMPLEMENTATION_SUMMARY.md', document(implementation, 'Gate C0 Enterprise Provider Implementation Summary', `## Parent and Scope

- Parent frozen review: \`${implementation.parentFrozenReview.commit}\`
- Branch: \`${implementation.branch}\`
- Runtime file: \`${implementation.runtimeChange.path}\`
- Runtime helper added: **${implementation.runtimeChange.helperAdded}**

## Result

The existing App Check initialization boundary now selects \`ReCaptchaEnterpriseProvider\` only for \`MODE === 'pilot'\`. Non-Pilot builds retain \`ReCaptchaV3Provider\`. Site-key absence, emulator, debug-token, token helpers, replay, API header, Rules, Functions and canonical authorities remain unchanged.

- **${implementation.finalGate.result}**
- **${implementation.finalGate.acceptance}**
- **${implementation.finalGate.eligibility}**`))

docs.set('PROVIDER_IMPLEMENTATION_EVIDENCE.md', document(implementation, 'Provider Implementation Evidence', `## Minimal Runtime Diff

${table(implementation.runtimeChange.details, ['change', 'evidence'])}
## Source Hash

- Parent SHA-256: \`${implementation.runtimeChange.parentSha256}\`
- Implemented SHA-256: \`${implementation.runtimeChange.implementedSha256}\`

No helper or test-only Runtime switch was added. Provider construction remains inside the existing browser + site-key + non-emulator condition.`))

docs.set('PROVIDER_MATRIX_TEST_EVIDENCE.md', document(implementation, 'Provider Matrix Test Evidence', `${table(implementation.providerMatrix, ['case', 'condition', 'expected', 'result', 'test'])}
The matrix is exercised with mocked Firebase constructors and no Cloud or network access. The full focused suite passed ${implementation.tests.focused.passed}/${implementation.tests.focused.total}.`))

docs.set('DEBUG_TOKEN_INVARIANT_EVIDENCE.md', document(implementation, 'Debug Token Invariant Evidence', `${table([
  { field: 'Runtime condition', value: implementation.debugTokenInvariant.runtimeCondition },
  { field: 'Pilot production result', value: implementation.debugTokenInvariant.pilotProductionResult },
  { field: 'Test', value: implementation.debugTokenInvariant.test },
  { field: 'Production bypass added', value: implementation.debugTokenInvariant.productionBypassAdded },
], ['field', 'value'])}
The existing non-PROD restriction was not edited or weakened.`))

docs.set('REPLAY_PROTECTION_REGRESSION.md', document(implementation, 'Replay Protection Regression Evidence', `${table(implementation.replayInvariants, ['invariant', 'evidence', 'result'])}
Direct App Check/replay/security regression: **${implementation.tests.appCheckReplaySecurity.passed}/${implementation.tests.appCheckReplaySecurity.total} PASS**. Hosted App Check execution remained local contract-only; no external network execution occurred.`))

docs.set('BUILD_REGRESSION_EVIDENCE.md', document(implementation, 'Build and Regression Evidence', `## Commands

${table(implementation.validationCommands, ['command', 'result', 'evidence'])}
## Pilot Artifact Identity

${table(Object.entries(implementation.pilotBuildIdentity).map(([field, value]) => ({ field, value })), ['field', 'value'])}
The empty Pilot site key is expected before Gate C1. No Enterprise site-key literal or synthetic test key was embedded.`))

docs.set('SECURITY_BOUNDARY_RECHECK.md', document(implementation, 'Security Boundary Recheck', `## Authority

${table(authRows, ['authority', 'value'])}
## Static Assertions

${table(implementation.securityAssertions, ['assertion', 'result', 'evidence'])}
\`MODE\` selects a client provider only. Backend App Check verification, replay consumption, identity, authorization and canonical gates remain the security boundary.`))

docs.set('IMPLEMENTATION_LIMITATIONS.md', document(implementation, 'Gate C0 Implementation Limitations', `${bullets(implementation.limitations)}

## Unrelated Dirty Preservation

${table(Object.entries(implementation.unrelatedDirtyPreservation).map(([pathName, disposition]) => ({ path: pathName, disposition })), ['path', 'disposition'])}`))

docs.set('FINAL_IMPLEMENTATION_EVIDENCE.md', document(implementation, 'Gate C0 Final Implementation Evidence', `## Authorization Gate

${table(authRows, ['authority', 'value'])}
## Validation

${table(implementation.validationCommands, ['command', 'result', 'evidence'])}
## Protected Diff

${table(Object.entries(implementation.protectedDiff).map(([surface, diff]) => ({ surface, diff })), ['surface', 'diff'])}
## Final Gate

- **${implementation.finalGate.result}**
- **${implementation.finalGate.acceptance}**
- **${implementation.finalGate.eligibility}**

Blocker count: **${implementation.finalGate.blockers.length}**. Passing this local gate does not authorize any App Check external configuration, key creation, IAM, Hosted E2E, deployment, Production Write or Production Pilot action.`))

if (docs.size !== expectedDocs.length || expectedDocs.some(name => !docs.has(name))) throw new Error('EXPECTED_DOCUMENT_SET_MISMATCH')
for (const [name, content] of docs) {
  const target = relativePath(...docsDirectory.split('/'), name)
  const normalized = content.endsWith('\n') ? content : `${content}\n`
  if (check) {
    const current = await readFile(target, 'utf8').catch(() => null)
    if (current?.replaceAll('\r\n', '\n') !== normalized.replaceAll('\r\n', '\n')) throw new Error(`DRIFT:${name}`)
  } else {
    await mkdir(path.dirname(target), { recursive: true })
    await writeFile(target, normalized, 'utf8')
  }
}
console.log(check ? `Gate C0 implementation report drift PASS (${docs.size} files)` : `Gate C0 implementation reports generated (${docs.size} files)`)
