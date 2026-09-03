import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { bullets, docsDirectory, document, expectedDocs, loadReview, relativePath, table } from './firebase-pilot-gate-c0-review-lib.mjs'

const review = await loadReview()
const check = process.argv.includes('--check')
const docs = new Map()
const authRows = Object.entries(review.authorization).map(([authority, value]) => ({ authority, value }))

docs.set('CURRENT_PROVIDER_INVENTORY.md', document(review, 'Current App Check Provider Inventory', `## Actual Source Inventory

${table(review.currentProviderInventory, ['surface', 'actual', 'evidence'])}
## Current Decision

The installed Runtime currently selects \`ReCaptchaV3Provider\` for every browser, non-emulator configuration with a non-empty site key. This is an accepted current-state observation, not a C0 failure. \`MODE === "pilot"\` has no provider-selection effect today.

The debug token is only assigned when \`!import.meta.env.PROD\`; a Vite Pilot production build therefore cannot enable it through the current path. Emulator mode skips production App Check provider initialization.`))

docs.set('ENTERPRISE_PROVIDER_TARGET_DESIGN.md', document(review, 'Enterprise Provider Target Design', `## Frozen Future Design

${table(review.targetDesign.rules, ['condition', 'provider', 'result'])}
The future authorized change is limited to importing \`ReCaptchaEnterpriseProvider\` and selecting it inside the existing site-key/non-emulator initialization block when \`import.meta.env.MODE === "pilot"\`. All other Firebase initialization, token helpers, auto-refresh, debug restrictions, and API client behavior remain byte-for-byte or behaviorally unchanged as required by the later implementation authorization.

## Pseudocode

\`\`\`ts
const provider = import.meta.env.MODE === 'pilot'
  ? new ReCaptchaEnterpriseProvider(appCheckSiteKey)
  : new ReCaptchaV3Provider(appCheckSiteKey);

appCheck = initializeAppCheck(app, {
  provider,
  isTokenAutoRefreshEnabled: true,
});
\`\`\`

This pseudocode is a frozen design, not implemented code.`))

docs.set('PROVIDER_SELECTION_MATRIX.md', document(review, 'Provider Selection Matrix', `${table(review.providerSelectionMatrix, ['case', 'mode', 'siteKey', 'emulator', 'prod', 'expected'])}
All five cases are mandatory acceptance cases for the future implementation. Provider selection is configuration behavior only and cannot grant authentication, authorization, replay, write, read, or Pilot authority.`))

docs.set('APP_CHECK_SECURITY_BOUNDARY.md', document(review, 'App Check Security Boundary', `## Authorization State

${table(authRows, ['authority', 'value'])}
## Trust Boundary

${bullets(review.securityBoundary)}

## Replay Protection Invariants

${table(review.replayProtectionInvariants, ['invariant', 'actualEvidence', 'mustRemain'])}
Client \`MODE\` and provider selection are attacker-observable build inputs. The backend/Firebase verification decision is the security boundary. Replay consumption and business idempotency remain separate controls.`))

docs.set('ENVIRONMENT_CONTRACT.md', document(review, 'Gate C0 Environment Contract', `${table(Object.entries(review.environmentContract).map(([field, value]) => ({ field, value })), ['field', 'value'])}
No environment file was edited. The existing \`VITE_FIREBASE_APP_CHECK_SITE_KEY\` name is reused. Its empty \`.env.pilot\` value is expected before Gate C1 and does not authorize guessing, selecting, creating, registering, or storing a key.`))

docs.set('TEST_ACCEPTANCE_PLAN.md', document(review, 'Gate C0 Test Acceptance Plan', `## Future Implementation Tests

${table(review.testAcceptancePlan.futureCases, ['id', 'scope', 'assertion'])}
## C0 Validation Commands

${table(review.testAcceptancePlan.validationCommands, ['command', 'result'])}
No existing test file was modified in C0. Future tests must mock provider constructors and initialization; hosted network tests remain separately authorized and are not part of C0.`))

docs.set('C1_EXTERNAL_CHANGE_PREREQUISITES.md', document(review, 'Gate C1 External Change Prerequisites', `${table(review.c1ExternalChangePrerequisites, ['prerequisite', 'currentState', 'requiredDisposition'])}
Gate C1 is external-change work and was not executed. Project and Web App identifiers are recorded only from the approved Gate B baseline. No principal is guessed and IAM remains outside C0.`))

docs.set('C0_LIMITATIONS.md', document(review, 'Gate C0 Limitations', `## Limitations

${bullets(review.limitations)}

## Official Guidance Boundary

The official Firebase pages below were checked on ${review.officialFirebaseGuidance.checkedOn}. They support the target design but do not themselves authorize any repository or cloud mutation.

${table(review.officialFirebaseGuidance.sources, ['title', 'url', 'lastUpdated', 'finding'])}`))

docs.set('FINAL_REVIEW_EVIDENCE.md', document(review, 'Gate C0 Final Review Evidence', `## Authorization Gate

${table(authRows, ['authority', 'value'])}
## Parent and Branch

- Parent frozen Gate: \`${review.parentFrozenGate.commit}\`
- Branch: \`${review.branch}\`
- Installed Firebase SDK: \`${review.sdkCapability.firebaseVersion}\`

## SDK Capability

${table(Object.entries(review.sdkCapability.exports).map(([name, available]) => ({ name, available })), ['name', 'available'])}
## Frozen Diff

${table(Object.entries(review.frozenIsolation).map(([surface, diff]) => ({ surface, diff })), ['surface', 'diff'])}
## Validation

${table(review.testAcceptancePlan.validationCommands, ['command', 'result'])}
## Final Decision

- **${review.finalDecision.result}**
- **${review.finalDecision.designFreeze}**
- **${review.finalDecision.eligibility}**

Current-provider v3 is not a blocker in this review-only gate. The exact Enterprise target design is precise, isolated, and testable; implementation and all external authorities remain false.`))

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

console.log(check ? `Gate C0 report drift PASS (${docs.size} files)` : `Gate C0 reports generated (${docs.size} files)`)
