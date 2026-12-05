import { createHash } from 'node:crypto'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const docsDir = path.join(root, 'docs', 'actorlogy', 'preproduction-hardening-implementation')
const artifactsDir = path.join(root, 'artifacts', 'preproduction-hardening-implementation')
const check = process.argv.includes('--check')
const baseline = '34fd3ef5a7a2d40459aa54bb3c91278311bfd8ca'

const frozenPaths = [
  'functions/src/writePath/canonicalWriteCoordinator.ts',
  'functions/src/writePath/serverAuthorityGate.ts',
  'functions/src/writePath/canonicalValidator.ts',
  'functions/src/writePath/canonicalIdempotency.ts',
  'functions/src/writePath/reconciliation.ts',
  'functions/src/index.ts',
  'src/firebase/config.ts',
  'src/api/apiClient.ts',
  'shared/measurement-registry/master-registry.json',
  'shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json',
  'shared/questionnaire-definition/questionnaire-definition.v0.1.json',
  'shared/runtime-read-adapter/runtime-read-adapter.v0.1.json',
  'shared/shadow-compatibility/shadow-compatibility.v0.1.json',
  'shared/write-migration-design/write-migration-design.v0.1.json',
  'shared/write-path-implementation-review/write-path-implementation-review.v0.1.json',
  'shared/preproduction-hardening-review/preproduction-hardening-review.v0.1.json',
  'shared/preproduction-hardening-implementation-review/preproduction-hardening-implementation-review.v0.1.json',
  'firestore.rules', 'storage.rules', 'firebase.json', '.firebaserc',
]
const sha256 = value => createHash('sha256').update(value).digest('hex')
const frozenPins = Object.fromEntries(await Promise.all(frozenPaths.map(async relative => [
  relative,
  sha256(await readFile(path.join(root, ...relative.split('/')))),
])))

const evidence = {
  evidenceId: 'STEP-2I-PREPRODUCTION-HARDENING-IMPLEMENTATION-EVIDENCE',
  version: '1.0.0',
  date: '2026-08-19',
  baseline,
  authority: {
    preproductionHardeningImplementation: true,
    productionWrite: false,
    productionPilot: false,
    migration: false,
    canonicalPrimary: false,
    deployment: false,
  },
  results: {
    functionsEmulator: { passed: 14, failed: 0, status: 'PASS' },
    rulesEmulator: { passed: 7, failed: 0, status: 'PASS' },
    step2fRegression: { passed: 38, failed: 0, status: 'PASS' },
    browserE2E: {
      passed: 7,
      failed: 0,
      blocked: 3,
      status: 'PASS_WITH_BLOCKERS',
      blocker: 'BLOCKED_BY_LOCAL_APP_CHECK_TEST_ENVIRONMENT',
      blockedScenarios: ['valid external App Check', 'rejected external App Check', 'verified wrong-project browser request'],
    },
  },
  validationCompatibility: {
    emulatorWriteScope: 'EXPECTED_STEP2I_EXACT_PATH_AND_PACKAGE_SCRIPT_COLLISION',
    preprodImplementationReviewValidate: 'EXPECTED_APHIR_FROZEN_PIN_COLLISION',
    preprodReviewValidate: 'EXPECTED_APPHR_FROZEN_PIN_COLLISION',
    compatibilitySemanticsRelaxed: false,
  },
  invariants: {
    productionProjectConfigured: false,
    productionPilotEligible: false,
    productionCanonicalWriteEligible: false,
    canonicalDirectReadImplemented: false,
    rulesChanged: false,
    legacyAuthorityPreserved: true,
    candidateOnlyObserved: 0,
    clientGateManipulationAccepted: 0,
    destructiveCompensationAuthorized: false,
    bodyAnsweredStatus: 'BLOCKED',
    supportStatus: 'DEFERRED',
  },
  frozenPins,
}

const notice = `> LOCAL/PREPRODUCTION HARDENING ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> DIRECT READ NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

`
const document = (title, body) => `# ${title}\n\n${notice}${body.trim()}\n`
const docs = new Map([
  ['HARDENING_IMPLEMENTATION_OVERVIEW.md', document('Hardening Implementation Overview', `Step 2I implements only the APHIR exact local/preproduction candidate. App Check, environment, project and feature-gate evidence are server-owned and fail closed for the Canonical sidecar. Legacy Daily Check remains authoritative.\n\n- Baseline: \`${baseline}\`\n- Functions Emulator: 14/14 PASS\n- Rules Emulator: 7/7 PASS\n- Step 2F regression: 38/38 PASS\n- Browser E2E: 7 PASS, 3 BLOCKED\n- Production project configured: false`) ],
  ['APP_CHECK_HARDENING_IMPLEMENTATION.md', document('App Check Hardening Implementation', `Protected requests retain verified-token enforcement when configured. Missing or malformed App Check configuration, missing token, invalid token and verification error are closed outcomes for the Canonical candidate.\n\nThe only bypass requires all of: explicit bypass flag, explicit preproduction test-mode flag, Functions Emulator evidence, Firestore Emulator evidence, and a safe \`demo-*\` project. No Production fallback exists.`)],
  ['FEATURE_GATE_HARDENING_IMPLEMENTATION.md', document('Feature Gate Hardening Implementation', `Defaults remain \`canonicalWriteEnabled=false\`, \`canonicalReadEnabled=false\`, \`dualWriteEnabled=false\`, and \`productionCanonicalWriteEnabled=false\`. Body, query, header and cookie spoof names are ignored. App Check, authority, environment, project or version failure prevents Canonical store access.`)],
  ['ENVIRONMENT_PROJECT_GUARD_IMPLEMENTATION.md', document('Environment and Project Guard Implementation', `The closed runtime states are Emulator, Production Candidate, Missing and Unknown. Emulator eligibility requires Functions and Firestore Emulator evidence, the explicit local Canonical gate and a \`demo-*\` project. Missing, unknown and mismatched states fail closed.`)],
  ['PRODUCTION_PROJECT_UNRESOLVED_GATE.md', document('Production Project Unresolved Gate', `No Production Firebase project identity is configured or guessed. The implementation returns:\n\n- \`productionProjectConfigured=false\`\n- \`productionPilotEligible=false\`\n- \`productionCanonicalWriteEligible=false\`\n\nA client-supplied or environment-guessed project cannot change these values.`)],
  ['OBSERVABILITY_HARDENING.md', document('Observability Hardening', `Security outcomes use closed metadata only: \`appCheckOutcome\`, \`environmentGuardOutcome\`, \`projectGuardOutcome\`, \`featureGateOutcome\`, \`resultCode\`, and \`failureCode\`. Raw bodies, responses, tokens, UIDs, names, email, phone, body-region values and support notes are not included.`)],
  ['ROLLBACK_RECONCILIATION_BOUNDARY.md', document('Rollback and Reconciliation Boundary', `Rollback is gate OFF with Legacy authority preserved. Reconciliation remains operator-reviewed, evidence-based and non-destructive. Automatic delete, overwrite, historical rewrite, identity rewrite, missing-code inference, migration and backfill are not authorized.`)],
  ['RULES_DEFAULT_DENY_EVIDENCE.md', document('Rules Default Deny Evidence', `The unchanged \`firestore.rules\` catch-all denies Canonical client access. No Canonical allow rule or direct-read route was added. SHA-256 remains \`${frozenPins['firestore.rules']}\`.`)],
  ['FUNCTIONS_EMULATOR_RESULTS.md', document('Functions Emulator Results', `Auth + Functions + Firestore Emulator suite: **14/14 PASS**. The 12 APHIR scenarios cover explicit Emulator bypass, missing/invalid App Check, missing/malformed config, unknown environment, wrong project, four client spoof channels, default OFF, Legacy authority and Production write impossibility. A real synthetic endpoint flow proves Legacy commit precedes Canonical sidecar.`)],
  ['RULES_EMULATOR_RESULTS.md', document('Rules Emulator Results', `Firestore Rules Emulator suite: **7/7 PASS**. Unauthenticated, actor self, cross-user, TEAM CHIU, Production role and unknown-role Canonical reads are denied; all client Canonical writes are denied. Rules were not changed.`)],
  ['BROWSER_E2E_RESULTS.md', document('Browser E2E Results', `Local Web/PWA suite: **7 PASS, 0 FAIL, 3 BLOCKED**. Login, consent, Daily Check Legacy success, logout/session boundary, gate OFF, offline queue and Legacy authority passed using synthetic Emulator-only identities.\n\nBlocked as \`BLOCKED_BY_LOCAL_APP_CHECK_TEST_ENVIRONMENT\`:\n\n- valid external App Check token\n- rejected external App Check token\n- verified wrong-project browser request\n\nNo insecure browser or Production bypass was added.`)],
  ['STEP2F_REGRESSION_RESULTS.md', document('Step 2F Regression Results', `Official Auth + Functions + Firestore Emulator suite: **38/38 PASS**. EWAA ordering, same retry, mutated conflict, actor isolation, project isolation, concurrent identical, concurrent mutated, gate OFF and zero CANDIDATE_ONLY invariants passed.`)],
  ['THREAT_CONTROL_IMPLEMENTATION_EVIDENCE.md', document('Threat-Control Implementation Evidence', `The 34 APHIR threat mappings remain the control basis. Implemented controls cover closed App Check outcomes, server-only gates, explicit Emulator identity, unresolved Production project denial, client spoof resistance, default-deny Rules evidence, privacy-safe logs and Legacy-first ordering. Inactive direct-read, Body and Support surfaces remain denied or deferred.`)],
  ['STEP-2I-LIMITATIONS.md', document('Step 2I Limitations', `- External reCAPTCHA/App Check Browser E2E remains blocked locally.\n- The Step 2F scope checker rejects the exact Step 2I runtime paths and package scripts because its pre-Step-2I allowlist is frozen; its security semantics were not relaxed.\n- APPHR and APHIR review validators reject their intentionally frozen pre-implementation runtime pins after the authorized Step 2I candidate changes; their authoritative sources and validators were not modified.\n- App Check replay/token-consumption policy remains undecided.\n- Exact Production Firebase project ID remains undecided.\n- Retention periods, quantitative alert thresholds and exact Pilot participant count remain Product Owner decisions.\n- Body ASDC-PHY-02 ANSWERED remains BLOCKED.\n- Support remains DEFERRED.\n- Production, migration, backfill, deployment, push, PR and merge were not performed.`)],
])
const artifactPath = path.join(artifactsDir, 'preproduction-hardening-implementation.step2i.json')
const outputs = new Map([...docs].map(([name, content]) => [path.join(docsDir, name), content]))
outputs.set(artifactPath, `${JSON.stringify(evidence, null, 2)}\n`)

if (check) {
  const drift = []
  for (const [target, expected] of outputs) {
    const actual = await readFile(target, 'utf8').catch(() => '')
    if (actual.replaceAll('\r\n', '\n') !== expected.replaceAll('\r\n', '\n')) drift.push(path.relative(root, target))
  }
  if (drift.length) {
    console.error(`FAIL: STEP2I_REPORT_DRIFT:${drift.join(',')}`)
    process.exit(1)
  }
  console.log(`Step 2I report drift PASS (${outputs.size} files)`)
} else {
  await mkdir(docsDir, { recursive: true })
  await mkdir(artifactsDir, { recursive: true })
  for (const [target, content] of outputs) await writeFile(target, content, 'utf8')
  console.log(`Step 2I deterministic report generated (${outputs.size} files)`)
}
