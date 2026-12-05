# Threat to Control Traceability

> REVIEW ONLY
> IMPLEMENTATION NOT AUTHORIZED
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

| threatId | existingControl | implementationCandidate | testRequirement | remainingRisk | authorizationNeeded | priority |
| --- | --- | --- | --- | --- | --- | --- |
| TM-001 | Canonical gate exact true and emulator-only guard | Closed parser and preproductionHardeningGate | FT-04/FT-05/FT-11 | Implementation and authorization required | IMPLEMENTATION_AUTHORIZATION_REQUIRED | HIGH |
| TM-002 | Gate source is process.env | Ignore all request activation channels | FT-08 | Candidate test not implemented | IMPLEMENTATION_AUTHORIZATION_REQUIRED | HIGH |
| TM-003 | No body-to-gate mapping | Keep body untrusted | FT-08 | Candidate test not implemented | IMPLEMENTATION_AUTHORIZATION_REQUIRED | HIGH |
| TM-004 | No query-to-gate mapping | Keep query untrusted | FT-08 | Candidate test not implemented | IMPLEMENTATION_AUTHORIZATION_REQUIRED | MEDIUM |
| TM-005 | No header feature gate | Accept only App Check/Auth security headers | FT-09 | Candidate test not implemented | IMPLEMENTATION_AUTHORIZATION_REQUIRED | MEDIUM |
| TM-006 | No cookie feature gate | Keep cookies outside activation | FT-09 | Candidate test not implemented | IMPLEMENTATION_AUTHORIZATION_REQUIRED | MEDIUM |
| TM-007 | No client-controlled gate parser | Server-only gate evidence | FT-08/FT-09 | Candidate test not implemented | IMPLEMENTATION_AUTHORIZATION_REQUIRED | MEDIUM |
| TM-008 | demo-* emulator project guard | Exact future project config with mismatch deny | FT-07 | Production project ID undecided; fail closed | PRODUCT_OWNER_DECISION_REQUIRED | HIGH |
| TM-009 | Emulator evidence required | Closed environment enum | FT-06 | Environment contract not implemented | IMPLEMENTATION_AUTHORIZATION_REQUIRED | HIGH |
| TM-010 | Missing token denied only when conditional enforcement is enabled | Canonical candidate requires VALID App Check outcome | FT-02 | Current enforcement remains partial | APP_CHECK_CHANGE_AUTHORIZATION_REQUIRED | HIGH |
| TM-011 | Admin SDK verifyToken when enabled | Invalid token forces candidate OFF and safe event | FT-03 | Current enforcement remains partial | APP_CHECK_CHANGE_AUTHORIZATION_REQUIRED | HIGH |
| TM-012 | Token verification without consumption policy | Keep activation blocked pending replay decision | Future replay security test | Product Owner decision required before Pilot | PRODUCT_OWNER_DECISION_REQUIRED | MEDIUM |
| TM-013 | Server-loaded role and approval | Frozen authority dependency plus regression test | FT-08/FT-09 | No new authority path | IMPLEMENTATION_AUTHORIZATION_REQUIRED | HIGH |
| TM-014 | Server project membership | Frozen authority plus exact environment project guard | FT-07 | Future project ID undecided | IMPLEMENTATION_AUTHORIZATION_REQUIRED | HIGH |
| TM-015 | Server-required consent document | Preserve frozen authority semantics | Browser consent scenario | No hardening meaning change | IMPLEMENTATION_AUTHORIZATION_REQUIRED | HIGH |
| TM-016 | Exact consent version validation | Consent/session browser regression | Browser consent and session expiry | Lifecycle policy remains Product Owner decision | PRODUCT_OWNER_DECISION_REQUIRED | HIGH |
| TM-017 | Canonical collections fall through default deny | No read rule; prove deny | RT-02/RT-03 | Inactive surface | RULES_TEST_AUTHORIZATION_REQUIRED | HIGH |
| TM-018 | No Production role rule and default deny | Keep direct read absent | RT-05 | Inactive surface | RULES_TEST_AUTHORIZATION_REQUIRED | MEDIUM |
| TM-019 | Server-mediated project checks for current staff views | Canonical staff direct read remains deferred | RT-04 | Inactive surface | SEPARATE_ACCESS_AUTHORIZATION_REQUIRED | HIGH |
| TM-020 | No research role or rule | Keep research read prohibited | RT-06 | Inactive surface | SEPARATE_RESEARCH_AUTHORIZATION_REQUIRED | MEDIUM |
| TM-021 | Five-element idempotency scope and transaction | Frozen dependency; no production persistence authorization | Existing concurrency tests plus future retention decision | Retention/replay window undecided before Pilot | PRODUCT_OWNER_DECISION_REQUIRED | HIGH |
| TM-022 | Payload hash conflict | Preserve frozen idempotency semantics | Existing mutation/concurrency tests | No new mutation path | IMPLEMENTATION_AUTHORIZATION_REQUIRED | HIGH |
| TM-023 | Strict ACRDC constants | Preserve validator as read-only dependency | Existing schema tests | No downgrade fallback | IMPLEMENTATION_AUTHORIZATION_REQUIRED | HIGH |
| TM-024 | Frozen hashes and drift validators | Pin implementation commit and gate OFF on drift | Review validators and future preflight | Deployment remains unauthorized | DEPLOYMENT_AUTHORIZATION_REQUIRED | HIGH |
| TM-025 | No Canonical Rules match | Prove enumeration deny with Rules test | RT-02 through RT-07 | Inactive surface | RULES_TEST_AUTHORIZATION_REQUIRED | HIGH |
| TM-026 | Canonical audit allowlist omits payload | Closed App Check/environment/project/gate fields | Privacy-safe log capture test | Candidate fields not implemented | IMPLEMENTATION_AUTHORIZATION_REQUIRED | HIGH |
| TM-027 | Support deferred | Keep Support outside allowlist | Validator prohibition | Inactive surface | SEPARATE_SUPPORT_AUTHORIZATION_REQUIRED | HIGH |
| TM-028 | Body ANSWERED blocked and code count zero | Keep Body outside allowlist | Existing schema test and validator | Inactive surface | SEPARATE_BODY_AUTHORIZATION_REQUIRED | HIGH |
| TM-029 | Destructive compensation false | Gate-off runbook and evidence only | Future tabletop/dry-run | Operational drill not run | PRODUCT_OWNER_APPROVAL_REQUIRED | HIGH |
| TM-030 | Pure reconciliation classification | Operator-reviewed evidence queue; no mutation | Future workflow authorization test | Persistent queue not authorized | SEPARATE_RECONCILIATION_AUTHORIZATION_REQUIRED | HIGH |
| TM-031 | Legacy commit precedes Candidate | Only runCanonicalAfterLegacySuccess may be wired and ordering test required | FT-10 plus frozen EWAA tests | Ordering must be independently re-audited after implementation | IMPLEMENTATION_AUTHORIZATION_REQUIRED | MEDIUM |
| TM-032 | Emulator host/runtime and demo project required | Closed future guard with no configured Production project | FT-04 through FT-07 and FT-12 | Production activation remains impossible and unauthorized | IMPLEMENTATION_AND_DEPLOYMENT_AUTHORIZATION_REQUIRED | HIGH |
| TM-033 | Firebase ID token verification before protected routers | Preserve Auth middleware and add App Check/Auth ordering tests | FT-02/FT-03 plus browser login/session expiry | No unauthenticated Canonical route | IMPLEMENTATION_AUTHORIZATION_REQUIRED | HIGH |
| TM-034 | 64kb body limit and endpoint rate limits | Privacy-safe App Check abuse outcomes; no limit change in first scope | Future synthetic load and FT-03 | Quantitative thresholds undecided | SEPARATE_SECURITY_IMPLEMENTATION_APPROVAL | MEDIUM |

## Unresolved P0/P1

None. Every HIGH-priority active surface has a fail-closed implementation candidate and test requirement; inactive surfaces remain denied or deferred.
