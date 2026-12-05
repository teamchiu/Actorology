import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const source = JSON.parse(await readFile(path.join(root, 'shared', 'pilot-readiness-review', 'pilot-readiness-review.v0.1.json'), 'utf8'))
const dependencies = JSON.parse(await readFile(path.join(root, 'artifacts', 'pilot-readiness-review', 'dependency-advisory-evidence.json'), 'utf8'))
const outputDir = path.join(root, 'docs', 'actorlogy', 'pilot-readiness-review')
const artifactDir = path.join(root, 'artifacts', 'pilot-readiness-review')
const mode = process.argv.includes('--check') ? 'check' : 'write'

const authority = `> Status: ${source.status} · ${source.reviewVersion} · REVIEW ONLY
>
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE`

const doc = (title, body) => `# ${title}

${authority}

${body.trim()}
`

const gapRows = source.gaps.map(gap => `| ${gap.gapId} | ${gap.name} | ${gap.status} | ${gap.implementationNeeded} | ${gap.testNeeded} | ${gap.productOwnerInputNeeded} | ${gap.pilotBlocking} |`).join('\n')
const advisoryRows = [...dependencies.root.advisories.map(item => ({ scope: 'root', ...item })), ...dependencies.functions.advisories.map(item => ({ scope: 'functions', ...item }))]
  .map(item => `| ${item.scope} | ${item.package} | ${item.severity} | ${item.directOrTransitive} | ${item.runtimeOrDev} | ${item.affectedVersion} | ${item.fixedVersion} | ${item.pilotPathReachability} | ${item.exploitPrecondition} | ${item.recommendedDisposition} |`)
  .join('\n')

const documents = new Map([
  ['PILOT_READINESS_OVERVIEW.md', doc('Pilot Readiness Overview', `APRR-001 reviews whether the frozen Step 2I acceptance baseline can proceed to a separately authorized Pilot-readiness implementation phase. It does not activate a Pilot.

The review envelope is one dedicated Firebase project, no more than 20 authorized users, and Web/PWA only. Cross-project permission inheritance and automatic expansion are prohibited.

Seven gaps are tracked independently. Only the Pilot-size decision is closed. Dedicated project setup, hosted App Check E2E, replay consumption, retention controls, security alerting, and dependency security acceptance still block Pilot entry.

Decision: **${source.pilotEntry.nextStepEligibility}**.`)],

  ['PILOT_GAP_REGISTER.md', doc('Pilot Gap Register', `| Gap | Name | Status | Implementation | Test | PO input | Pilot blocking |
|---|---|---|---:|---:|---:|---:|
${gapRows}

Each row is independently gated. Closing one gap does not close or waive another, and review completion does not grant Production or Pilot authority.`)],

  ['DEDICATED_FIREBASE_PROJECT_REQUIREMENTS.md', doc('Dedicated Firebase Project Requirements', `A dedicated Pilot Firebase project is required. The development/emulator project must not be reused as the Pilot production project. The actual project ID is **PRODUCT_OWNER_DECISION_REQUIRED**; this review did not access or create any Firebase project.

Configuration checklist (identifiers and state only; never secrets):

- project ID and project number
- Web app ID
- Hosting site and release channel
- Functions region
- Firestore database/location and deny-by-default Rules deployment evidence
- Authentication providers, authorized domains, and test-account boundary
- Web App Check registration and provider configuration
- token-consumption service account has the least-privilege Firebase App Check Token Verifier IAM role, with non-secret role-binding evidence
- service-account inventory, least privilege, rotation owner, and no secret material in evidence
- explicit environment markers that fail closed on missing, malformed, unknown, or mismatched values

Before any authorization, a reviewer must match the checklist to the dedicated project, record non-secret identifiers, confirm separation from development/emulator projects, and verify rollback ownership.`)],

  ['HOSTED_APP_CHECK_E2E_PLAN.md', doc('Hosted App Check E2E Plan', `Run only after a dedicated hosted Web/PWA candidate exists and separate implementation authorization is active. Use synthetic accounts and synthetic Daily Check payloads.

Required cases:

- A — valid App Check token: request reaches the remaining Auth, membership, approval, consent, role, project, validation, rate-limit, idempotency, and feature gates.
- B — missing App Check token: request is denied before business write behavior.
- C — invalid App Check token: malformed, expired, or valid-but-wrong-project tokens are denied before business write behavior.

Recommended cases:

- D — replay a consumed limited-use token: APP_CHECK_REPLAY_REJECT.
- E — acquire a fresh limited-use token and retry the same key/payload: SAME_LOGICAL_SUBMISSION.

Capture hosting URL class, non-secret project/app identifiers, build/commit, provider/enforcement state, request case ID, HTTP/result code, privacy-safe server audit result, and timestamp. Do not capture token values, raw answers, user identity, or secrets. All A–C cases require actual hosted PASS evidence before Pilot authorization; D–E become required if replay consumption is implemented.`)],

  ['APP_CHECK_REPLAY_POLICY.md', doc('App Check Replay Policy', `General endpoints use a standard enforced App Check token. POST /api/me/daily-check is a candidate for a Web limited-use token acquired immediately before network delivery, sent only in X-Firebase-AppCheck, and verified by the Admin SDK with token consumption enabled.

Candidate behavior:

1. The offline queue stores the business request and idempotency key, never an App Check token.
2. On reconnect or retry, the client acquires a fresh limited-use token.
3. The server verifies and consumes the token before accepting the Daily Check write path. The verification service account must hold the least-privilege Firebase App Check Token Verifier IAM role, and the role binding must be reviewed without exposing credentials.
4. A token already consumed returns APP_CHECK_REPLAY_REJECT; HTTP 401 is the review candidate, subject to implementation authorization.
5. Failures log only closed outcome/result fields—never token, raw request, answers, or identity.

Firebase documents replay protection as beta and limited-use tokens as single-consumption tokens. Server consumption adds a network round trip and can affect latency, quotas, and cost. Those impacts require hosted measurement and quota review before implementation authorization. This review implements none of this behavior.`)],

  ['REPLAY_IDEMPOTENCY_INTERACTION.md', doc('Replay and Idempotency Interaction', `App Check token uniqueness is not business idempotency uniqueness.

| App Check credential | Idempotency key | Payload | Result |
|---|---|---|---|
| Same already-consumed token | Any | Any | APP_CHECK_REPLAY_REJECT |
| Fresh limited-use token | Same | Same | SAME_LOGICAL_SUBMISSION |
| Fresh limited-use token | Same | Mutated | IDEMPOTENCY_CONFLICT |
| Fresh limited-use token | New | Valid new payload | normal gated submission candidate |

Consumption protects transport replay; the existing idempotency contract protects logical submission identity. The offline queue must preserve the business idempotency key and canonical payload hash while acquiring a fresh token per attempt.`)],

  ['RETENTION_POLICY.md', doc('Retention Policy', `Actor-level operational Daily Check raw data is retained for the active project duration plus 90 days. At expiry, **DELETE_OR_DEIDENTIFY_REQUIRED** applies.

This rule does not silently determine retention for other record classes. Consent records, security-audit evidence, legal/contract records, and de-identified aggregate reports require separate classification, lawful purpose, access boundary, retention period, disposal action, and owner. A longer period for one class must not extend raw Daily Check retention by inheritance.

The policy creates no Production read entitlement. Production individual raw-response access remains DENY for every Production role.`)],

  ['RETENTION_IMPLEMENTATION_PLAN.md', doc('Retention Implementation Plan', `Future work requires separate implementation authorization.

1. Inventory collections and fields; map each to RAW_DAILY_CHECK, CONSENT, SECURITY_AUDIT, LEGAL_OR_CONTRACT, or DEIDENTIFIED_AGGREGATE.
2. Define the project-end source of truth and calculate expiry as project end plus 90 days for raw Daily Check records.
3. Build a dry-run inventory that reports counts and opaque record IDs without raw content.
4. Require an approval runbook before execution; ensure project-scoped queries and bounded batches.
5. Delete or irreversibly de-identify expired raw records. De-identification must be tested against re-identification and linkage risk.
6. Emit privacy-safe audit receipts, failure alerts, retry state, and completion verification.
7. Test boundary dates, multiple-project membership, partial failure/resume, idempotent rerun, legal hold isolation, aggregate separation, and unauthorized cross-project access.

No deletion job, data access, migration, backfill, or Production action was performed in Step 2J.`)],

  ['SECURITY_ALERT_POLICY.md', doc('Security Alert Policy', `One observed event causes immediate escalation for each of the following:

${source.securityAlertPolicy.criticalEvents.map(event => `- ${event}`).join('\n')}

Default response: mark Canonical Gate OFF as the technical candidate, begin SYSTEM_OPERATOR incident review, preserve privacy-safe evidence, and escalate to PRODUCT_OWNER. Gate-off must be controlled and reversible; no destructive rollback is automatic.

General App Check rejection-rate and latency signals are **MONITOR_ONLY_UNTIL_BASELINE**. This review invents no percentage, count-window, or latency threshold. Hosted synthetic measurements must establish a baseline before a quantitative threshold can be proposed and approved.`)],

  ['PILOT_SIZE_POLICY.md', doc('Pilot Size Policy', `The initial envelope is exactly one project, no more than 20 authorized users total, and Web/PWA only. A user may participate only through explicit project-scoped membership. No cross-project permission inheritance is allowed.

The roster/import process must reject a 21st authorization, reject a second Pilot project, and record all membership changes through approved operational controls. Native iOS/Android attestation, multiple projects, more than 20 users, and any expansion are separate Product Owner decisions and require a new authorization review.`)],

  ['DEPENDENCY_ADVISORY_REVIEW.md', doc('Dependency Advisory Review', `Read-only npm audit JSON was captured for root and Functions. No audit fix, install, lockfile edit, or version upgrade occurred.

- Root: ${dependencies.root.metadata.vulnerabilities.total} total; ${dependencies.root.metadata.vulnerabilities.critical} critical, ${dependencies.root.metadata.vulnerabilities.high} high, ${dependencies.root.metadata.vulnerabilities.moderate} moderate, ${dependencies.root.metadata.vulnerabilities.low} low.
- Functions: ${dependencies.functions.metadata.vulnerabilities.total} total; ${dependencies.functions.metadata.vulnerabilities.critical} critical, ${dependencies.functions.metadata.vulnerabilities.high} high, ${dependencies.functions.metadata.vulnerabilities.moderate} moderate, ${dependencies.functions.metadata.vulnerabilities.low} low.
- Confirmed reachable Critical/High runtime advisories: ${dependencies.pilotGate.criticalOrHighReachableRuntimeCount}.
- Non-reachable High runtime advisories requiring security acceptance: ${dependencies.pilotGate.highNonReachableRuntimeAdvisoryCount}.

React Router graph: react-router-dom@7.18.1 → react-router@7.18.1. The advisory requires RSC Action mode; repository evidence uses BrowserRouter and contains no RouterProvider/createBrowserRouter/RSC action path.

Functions graph: firebase-admin@13.10.0 → @google-cloud/storage@7.21.0 → fast-xml-parser@5.10.0. No firebase-admin/storage import, getStorage call, bucket call, or @google-cloud/storage import exists in Functions source.

Other root High findings in brace-expansion, fast-uri, and nanoid are under the Vite/PWA build graph, not the browser runtime path. Exact upstream records follow; an exact fixed version may be unavailable when npm audit reports only fixAvailable=true.

| Scope | Package | Severity | Direct/transitive | Runtime/dev | Affected | Fixed | Pilot-path reachability | Exploit precondition | Disposition |
|---|---|---|---|---|---|---|---|---|---|
${advisoryRows}

Advisory responses are time-varying registry snapshots. Re-run and obtain security acceptance immediately before Pilot entry.`)],

  ['RECAPTCHA_PROVIDER_DECISION.md', doc('reCAPTCHA Provider Decision', `Decision: **KEEP_V3_FOR_INITIAL_PILOT_CANDIDATE**—not Pilot authorization.

The repository's frozen Web baseline is reCAPTCHA v3. For one project and at most 20 users, changing provider inside this review would add an unapproved migration without resolving the current blockers: dedicated-project registration, enforcement configuration, and hosted A–C evidence. Therefore v3 may remain the initial Pilot candidate only if those blockers pass and monitoring is established.

Firebase recommends reCAPTCHA Enterprise for new integrations and recommends that v3 integrations upgrade when possible. Enterprise provides additional risk/fraud signals and a documented no-cost assessment allowance, but quota/cost and key configuration still require review. Enterprise is the required future hardening candidate before scale expansion, or earlier if hosted security/abuse evidence warrants it.

No provider migration, key creation, Firebase configuration, or enforcement change occurred.`)],

  ['ROLLBACK_OWNERSHIP.md', doc('Rollback Ownership', `| Responsibility | Owner |
|---|---|
| Detection | SYSTEM_OPERATOR |
| Technical gate-off | SYSTEM_OPERATOR |
| Reconciliation review | TEAM_CHIU_LEAD |
| Operational review | TEAM_CHIU_LEAD |
| Restart / Pilot decision | PRODUCT_OWNER |

For any one-event critical alert, SYSTEM_OPERATOR validates the signal and may execute the separately authorized fail-closed gate-off runbook. TEAM_CHIU_LEAD assesses operational impact and coordinates participant handling. Only PRODUCT_OWNER may approve restart or Pilot continuation. No role may perform automatic destructive rollback, migration, deletion, or data rewrite.`)],

  ['PILOT_ENTRY_PRECONDITIONS.md', doc('Pilot Entry Preconditions', `Pilot entry remains unauthorized. Every blocking gap must close with reviewed evidence:

- dedicated project identifiers/configuration and environment isolation reviewed without secrets;
- hosted synthetic App Check A–C PASS evidence, including wrong-project rejection under C, plus D–E if replay consumption is implemented;
- separately authorized replay/token-consumption implementation and tests;
- token-consumption service-account IAM review proving the least-privilege Firebase App Check Token Verifier role;
- separately authorized retention job/runbook/verification controls;
- separately authorized critical alert routing, gate-off runbook, and evidence tests;
- roster enforcement for one project and at most 20 Web/PWA users;
- fresh dependency audit with no reachable Critical/High runtime advisory and explicit security acceptance for non-reachable High findings;
- Canonical Direct Read OFF, Production Raw Read DENY, Body ANSWERED BLOCKED, and Support DEFERRED;
- rollback and reconciliation owners explicitly assigned, with no automatic destructive rollback;
- Unit, lint, root build, Functions build, Manifest integrity, and frozen Runtime/Rules/UI diff all PASS.

Meeting these preconditions permits only a future Product Owner Pilot authorization decision; it does not automatically activate Pilot authority.`)],

  ['STEP-2J-LIMITATIONS.md', doc('Step 2J Limitations', `Step 2J is a local review package. It did not modify Functions runtime source, Firestore or Storage Rules, Firebase configuration, Actor/Staff UI, existing tests, package manifests, lockfiles, prior validators, or Production implementation allowlists.

It did not access or create a Firebase project, acquire secrets, register App Check, consume tokens, implement retention, configure alerts, fix dependencies, migrate data, backfill records, deploy, push, open a PR, merge, or access real actor/staff data.

Official Firebase behavior is used as design evidence, not proof that the future hosted configuration works. npm advisories are a timestamped registry snapshot. Hosted E2E, quota/latency measurement, security acceptance, and implementation evidence remain future work.

Final eligibility: **${source.pilotEntry.nextStepEligibility}**. Production Write, Production Pilot, Migration, Canonical Primary, and Deployment authorizations remain inactive.`)],
])

const summaryArtifact = {
  evidenceId: 'APRR-001-REVIEW-SUMMARY',
  reviewVersion: source.reviewVersion,
  status: source.status,
  sevenGapCount: source.gaps.length,
  closedGapCount: source.gaps.filter(gap => !gap.pilotBlocking).length,
  blockingGapCount: source.gaps.filter(gap => gap.pilotBlocking).length,
  dependencySnapshot: {
    capturedAt: dependencies.capturedAt,
    root: dependencies.root.metadata.vulnerabilities,
    functions: dependencies.functions.metadata.vulnerabilities,
    pilotGate: dependencies.pilotGate,
  },
  providerDecision: source.recaptchaProviderDecision.decision,
  pilotAuthorized: false,
  nextStepEligibility: source.pilotEntry.nextStepEligibility,
}

const expected = new Map([...documents, ['__artifact__', `${JSON.stringify(summaryArtifact, null, 2)}\n`]])
const targets = new Map([...documents.keys()].map(name => [name, path.join(outputDir, name)]))
targets.set('__artifact__', path.join(artifactDir, 'pilot-readiness-review.aprr-0.1-draft.json'))

if (mode === 'write') {
  await mkdir(outputDir, { recursive: true })
  await mkdir(artifactDir, { recursive: true })
  for (const [name, content] of expected) await writeFile(targets.get(name), content, 'utf8')
  console.log(`APRR report generated: ${documents.size} documents + 1 summary artifact`)
} else {
  const drift = []
  for (const [name, content] of expected) {
    try {
      if (await readFile(targets.get(name), 'utf8') !== content) drift.push(name)
    } catch {
      drift.push(name)
    }
  }
  console.log(drift.length ? `APRR report drift: ${drift.join(', ')}` : 'APRR report drift: PASS')
  if (drift.length) process.exit(1)
}
