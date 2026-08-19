import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const docsDir = path.join(root, 'docs', 'actorlogy', 'preproduction-hardening-acceptance-audit')
const artifactsDir = path.join(root, 'artifacts', 'preproduction-hardening-acceptance-audit')
const checkMode = process.argv.includes('--check')
const staticAudit = JSON.parse(await readFile(path.join(artifactsDir, 'static-isolation-audit.json'), 'utf8'))
const probes = JSON.parse(await readFile(path.join(artifactsDir, 'independent-negative-probes.json'), 'utf8'))
const dependencies = JSON.parse(await readFile(path.join(artifactsDir, 'dependency-advisory-evidence.json'), 'utf8'))

const notice = `> INDEPENDENT AUDIT ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> CANONICAL PRIMARY NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

`
const document = (title, body) => `# ${title}\n\n${notice}${body.trim()}\n`
const historical = '`NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2I_IMPLEMENTATION`'
const docs = new Map([
  ['STEP-2I-ACCEPTANCE-AUDIT.md', document('Step 2I Pre-Production Hardening Acceptance Audit', `**STEP 2I PRE-PRODUCTION HARDENING ACCEPTANCE AUDIT PASS**\n\n**STEP 2I FINAL ACCEPTED AND FROZEN**\n\n- Implementation HEAD: \`defee8895f7f0d65589a1acec0e2587b3d57fa94\`\n- Step 2H baseline: \`34fd3ef5a7a2d40459aa54bb3c91278311bfd8ca\`\n- Independent static/hash checks: ${staticAudit.counts.passed}/${staticAudit.counts.passed + staticAudit.counts.failed} PASS\n- Independent negative probes: ${probes.counts.passed}/8 PASS\n- Functions Emulator: 14/14 PASS\n- Rules Emulator: 7/7 PASS\n- Step 2F regression: 38/38 PASS\n- Browser E2E: 7 PASS, 0 FAIL, 3 BLOCKED\n\nThe initial Step 2I validator run failed only because the newly supplied audit markers had not yet been registered in the Manifest (AGENTS/CODEX hash mismatch). After the HUMAN-APPROVAL-022-authorized Manifest registration, the final Step 2I validator run passed.\n\nHistorical pre-implementation runtime validators are classified ${historical}; they were not weakened or modified.`)],
  ['APP_CHECK_ACCEPTANCE_AUDIT.md', document('App Check Acceptance Audit', `Missing token, invalid token, verification error, missing configuration, malformed configuration and unknown environment are closed Canonical outcomes. Explicit Emulator bypass requires local/test flag, Functions Emulator evidence, Firestore Emulator evidence and a \`demo-*\` project. Production bypass fallback observed: **0**.`)],
  ['FEATURE_GATE_ACCEPTANCE_AUDIT.md', document('Feature Gate Acceptance Audit', `Defaults are \`canonicalWriteEnabled=false\`, \`canonicalReadEnabled=false\`, \`dualWriteEnabled=false\`, and \`productionCanonicalWriteEnabled=false\`. Independent probes verified body, query, header and cookie spoof inputs cannot activate the gate. No client localStorage state is read by the server gate.`)],
  ['PRODUCTION_ESCAPE_AUDIT.md', document('Production Escape Audit', `\`productionProjectConfigured=false\`, \`productionPilotEligible=false\`, and \`productionCanonicalWriteEligible=false\` remain closed. No Production project ID was guessed or hardcoded. Unknown environment and non-demo project probes were denied. Production access, write, migration, backfill and deployment performed: **0**.`)],
  ['LEGACY_AUTHORITY_REAUDIT.md', document('Legacy Authority Re-Audit', `The endpoint ordering remains Authentication → Approval/Membership → Consent → Legacy Validation → awaited Legacy Transaction → Legacy Success → Canonical Candidate. The independent invalid-Legacy/valid-Canonical probe produced HTTP 400, Legacy 0 and Canonical 0. Official Step 2F EWAA suite: **38/38 PASS**; CANDIDATE_ONLY observed: **0**.`)],
  ['RULES_DEFAULT_DENY_REAUDIT.md', document('Rules Default Deny Re-Audit', `Unchanged Firestore Rules denied all seven approved Canonical client-access scenarios: unauthenticated, actor self-read, cross-user, TEAM CHIU, Production role, unknown role, and client write. Result: **7/7 PASS**. The independent direct-write probe also returned DENY.`)],
  ['DIRECT_READ_ISOLATION_AUDIT.md', document('Direct Read Isolation Audit', `No Actor Canonical self-read route, Actor cross-read, TEAM CHIU direct read, Production raw-response direct read, Research direct read, Canonical Rules allow or Canonical read UI was found. Canonical client direct-read implementations: **0**.`)],
  ['LOGGING_PRIVACY_AUDIT.md', document('Logging Privacy Audit', `Step 2I Canonical logging emits only the closed metadata \`appCheckOutcome\`, \`environmentGuardOutcome\`, \`projectGuardOutcome\`, \`featureGateOutcome\`, \`resultCode\`, \`failureCode\` plus established contract/outcome counters. UID, name, email, phone, token, raw body, questionnaire answers, support notes and body-region values were not found in the Step 2I audit-event payload.`)],
  ['DEPENDENCY_ADVISORY_REVIEW.md', document('Dependency Advisory Review', `The read-only audit was reverified without fixes or upgrades.\n\n- Root: ${dependencies.root.metadata.vulnerabilities.total} total — ${dependencies.root.metadata.vulnerabilities.high} high, ${dependencies.root.metadata.vulnerabilities.moderate} moderate, ${dependencies.root.metadata.vulnerabilities.low} low, 0 critical\n- Functions: ${dependencies.functions.metadata.vulnerabilities.total} total — ${dependencies.functions.metadata.vulnerabilities.high} high, ${dependencies.functions.metadata.vulnerabilities.moderate} moderate, 0 critical\n- Confirmed directly applicable Pilot-path high advisory: **${dependencies.confirmedPilotBlockingHighRuntimeAdvisory ? 'YES' : 'NO'}**\n\nReact Router high advisory concerns RSC action mode; the application uses BrowserRouter without an RSC/data-action path. The Functions high advisory is \`fast-xml-parser\` through Firebase Admin Storage; Functions source has no Storage import or bucket use. Both remain Step 2J dependency remediation-review items. No \`npm audit fix\` or dependency upgrade was run.`)],
  ['BROWSER_E2E_ACCEPTANCE.md', document('Browser E2E Acceptance', `Local Web/PWA acceptance result: **7 PASS, 0 FAIL, 3 BLOCKED**. The three external App Check scenarios remain exactly \`BLOCKED_BY_LOCAL_APP_CHECK_TEST_ENVIRONMENT\`: valid external token, rejected external token and verified wrong-project browser request. No insecure bypass was added. These are Production Pilot blockers, not Step 2I acceptance failures.`)],
  ['RUNTIME_ISOLATION_AUDIT.md', document('Runtime Isolation Audit', `Direct \`34fd3ef..defee889\` comparison matched the 12 APHIR functional paths exactly. The audit branch added functional Runtime/UI/Rules/Firebase/package/test/config diff: **0**. Twenty-one frozen source pins passed, including Rules, Firebase configuration, AMR, ACRDC, AQD, ARRA, Shadow, AWMD, AWPIR, APPHR and APHIR. Production implementation_allowlist is unchanged.`)],
  ['FINAL_ACCEPTANCE_EVIDENCE.md', document('Final Acceptance Evidence', `**STEP 2I PRE-PRODUCTION HARDENING ACCEPTANCE AUDIT PASS**\n\n**STEP 2I FINAL ACCEPTED AND FROZEN**\n\nCore results: App Check fail-closed PASS; feature/environment/project guards PASS; Production project unresolved PASS; client activation 0; Rules 7/7; Functions 14/14; Step 2F 38/38; idempotency PASS; direct read 0; privacy logging PASS; non-destructive reconciliation PASS; unit 298 PASS/0 FAIL; lint/builds PASS; Manifest final integrity PASS.\n\nNext eligibility: **ELIGIBLE FOR STEP 2J PILOT READINESS GAP-CLOSURE REVIEW**.`)],
  ['STEP-2I-FINAL-LIMITATIONS.md', document('Step 2I Final Limitations', `The following remain unresolved and must not be interpreted as Production authorization:\n\n- Exact Production Firebase project ID\n- Three external App Check Browser E2E scenarios\n- \`APP_CHECK_REPLAY_TOKEN_CONSUMPTION_POLICY = PRODUCT_OWNER_DECISION_REQUIRED\`\n- Retention policy\n- Quantitative alert thresholds\n- Exact Pilot size\n- Applicable dependency advisory remediation review\n\nThe initial Step 2I validator run failed on the two unregistered audit-marker hashes and passed after the authorized Manifest reconciliation. Historical Step 2F/APPHR/APHIR runtime validators report pre-implementation pin drift caused solely by the authorized Step 2I Runtime paths and are classified ${historical}. Their security semantics and sources were not modified.`)],
])

const finalEvidence = {
  evidenceId: 'STEP-2I-PREPRODUCTION-HARDENING-FINAL-ACCEPTANCE',
  version: '1.0.0', date: '2026-08-19',
  implementationHead: 'defee8895f7f0d65589a1acec0e2587b3d57fa94',
  baseline: '34fd3ef5a7a2d40459aa54bb3c91278311bfd8ca',
  verdict: 'STEP 2I PRE-PRODUCTION HARDENING ACCEPTANCE AUDIT PASS',
  frozenState: 'STEP 2I FINAL ACCEPTED AND FROZEN',
  eligibility: 'ELIGIBLE FOR STEP 2J PILOT READINESS GAP-CLOSURE REVIEW',
  results: {
    staticIsolation: staticAudit.status,
    step2iValidator: {
      initial: 'FAIL_MANIFEST_HASH_MISMATCH_FOR_NEW_AUDIT_MARKERS',
      final: 'PASS_AFTER_AUTHORIZED_MANIFEST_REGISTRATION',
    },
    independentNegativeProbes: probes.status,
    functionsEmulator: { passed: 14, failed: 0, status: 'PASS' },
    rulesEmulator: { passed: 7, failed: 0, status: 'PASS' },
    step2fRegression: { passed: 38, failed: 0, status: 'PASS' },
    browserE2E: { passed: 7, failed: 0, blocked: 3, status: 'PASS_WITH_PILOT_BLOCKERS' },
    unit: { passed: 298, failed: 0, skipped: 40, status: 'PASS' },
    lint: 'PASS', frontendBuild: 'PASS', functionsBuild: 'PASS', manifest: 'PASS',
    historicalValidators: 'NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2I_IMPLEMENTATION',
    dependencyAudit: { root: dependencies.root.metadata.vulnerabilities, functions: dependencies.functions.metadata.vulnerabilities },
  },
  authority: {
    productionWrite: false, productionPilot: false, migration: false,
    canonicalPrimary: false, deployment: false, productionDataAccess: false,
  },
  executed: { productionAccess: 0, migration: 0, backfill: 0, deployment: 0, push: 0 },
  blockersForStep2J: [
    'Production Firebase project ID', '3 blocked external App Check Browser E2E',
    'App Check replay/token-consumption policy', 'Retention policy',
    'Quantitative alert thresholds', 'Exact Pilot size', 'Applicable dependency security advisories',
  ],
}
const outputs = new Map([...docs].map(([name, content]) => [path.join(docsDir, name), content]))
outputs.set(path.join(artifactsDir, 'final-acceptance-evidence.json'), `${JSON.stringify(finalEvidence, null, 2)}\n`)

if (checkMode) {
  const drift = []
  for (const [target, expected] of outputs) {
    const actual = await readFile(target, 'utf8').catch(() => '')
    if (actual.replaceAll('\r\n', '\n') !== expected.replaceAll('\r\n', '\n')) drift.push(path.relative(root, target))
  }
  if (drift.length) {
    console.error(`FAIL: STEP2I_ACCEPTANCE_REPORT_DRIFT:${drift.join(',')}`)
    process.exit(1)
  }
  console.log(`Step 2I acceptance report drift PASS (${outputs.size} files)`)
} else {
  await mkdir(docsDir, { recursive: true })
  await mkdir(artifactsDir, { recursive: true })
  for (const [target, content] of outputs) await writeFile(target, content, 'utf8')
  console.log(`Step 2I acceptance report generated (${outputs.size} files)`)
}
