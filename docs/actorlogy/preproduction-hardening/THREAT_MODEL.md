# Actorology Pre-Production Security Threat Model

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

## Executive summary

Public-internet exposure and conditional App Check enforcement make configuration fail-open and cross-project authorization the dominant future Pilot risks. Current Canonical production capabilities are inactive and Firestore default-deny limits current exposure, but Pilot entry must remain blocked until App Check, environment/project identity, Rules and server-mediated access controls are implemented and tested.

## Scope and assumptions

### In scope

- Web/PWA client
- HTTPS Functions API
- Firebase Auth and App Check boundaries
- Firestore Rules and Canonical candidate boundaries
- feature/environment gates
- rollback, reconciliation and observability

### Out of scope

- Native iOS/Android attestation
- Production implementation
- Production project access
- Migration and backfill
- Deployment
- Real actor data

### Open questions

- Exact Production Firebase project ID
- Retention periods
- Quantitative alert thresholds
- Exact Pilot participant count

## System model

### Primary components

- Public Web/PWA
- Firebase Hosting
- HTTPS Functions Express API
- App Check middleware
- Firebase Auth middleware
- server authority and ACRDC gates
- Legacy Firestore store
- future Canonical placeholder
- operator incident workflow

### Data flows and trust boundaries

| boundary | data | channel | guarantees | validation |
| --- | --- | --- | --- | --- |
| Internet browser to Firebase Hosting/API | Auth token, optional App Check token, questionnaire payload | HTTPS | CORS, body limit, Firebase Auth on protected routes; App Check currently conditional | Auth, role/profile load, endpoint validation and rate limits |
| Functions middleware to domain routes | Verified UID and requester profile | In-process Express locals | App Check before Auth when enabled | Role, approval, membership and consent per route |
| Domain route to Firestore Admin SDK | Legacy and future Canonical records | Firebase Admin SDK | Rules bypass requires complete server authorization | Legacy validation, ACRDC, idempotency and server authority gates |
| Firestore client SDK to Rules | Self-read queries | Firebase client protocol | Current explicit self-read and default deny | UID, role/profile and project membership Rules |
| Operational alerts to human reviewers | PII-free reason codes and scoped evidence | Future operational process | Role separation and Product Owner approval | No automatic destructive correction |

#### Diagram

```mermaid
flowchart LR
  B["Public Web PWA"] --> H["Firebase Hosting"]
  B --> A["HTTPS Functions API"]
  A --> C["App Check and Auth"]
  C --> V["Authority and ACRDC"]
  V --> L["Legacy Store"]
  V --> P["Canonical Placeholder"]
  P --> O["Operator Review"]
```

## Assets and security objectives

| asset | why | objective |
| --- | --- | --- |
| Individual questionnaire responses | Sensitive personal self-report data | Confidentiality and integrity |
| Identity, membership and consent evidence | Determines every authorization decision | Integrity and confidentiality |
| Legacy authoritative records | Must remain available and unmodified by Candidate failures | Integrity and availability |
| Canonical and idempotency state | Prevents duplication, mutation and cross-scope collisions | Integrity |
| Feature/environment configuration | Controls production escape and fail-closed behavior | Integrity and availability |
| Audit and incident evidence | Required for safe reconciliation without leaking PII | Integrity and confidentiality |

## Attacker model

### Capabilities

- Send arbitrary public HTTPS requests
- Manipulate body, query, headers and cookies
- Use a valid account with one or more project memberships
- Replay observed client requests or idempotency keys
- Attempt role, project, consent and version spoofing
- Cause malformed configuration or operational mistakes through compromised deployment workflow assumptions

### Non-capabilities

- No assumed Admin SDK credentials
- No assumed repository or deployment access
- No assumed Firebase console access
- No assumed VPN bypass because no VPN is planned
- No native-device attestation surface in scope

## Entry points and attack surfaces

| surface | howReached | trustBoundary | notes | evidence |
| --- | --- | --- | --- | --- |
| functions/src/middleware.ts | Conditional App Check and Auth trust boundary | See system boundary mapping | Manual review focus | functions/src/middleware.ts |
| functions/src/routes/me.ts | Legacy authority, consent and Canonical ordering boundary | See system boundary mapping | Manual review focus | functions/src/routes/me.ts |
| functions/src/writePath/featureGates.ts | Current emulator-only environment and project escape guard | See system boundary mapping | Manual review focus | functions/src/writePath/featureGates.ts |
| functions/src/writePath/serverAuthorityGate.ts | Server-derived identity, role, membership and consent | See system boundary mapping | Manual review focus | functions/src/writePath/serverAuthorityGate.ts |
| functions/src/writePath/canonicalValidator.ts | Strict payload, version and sensitive-field validation | See system boundary mapping | Manual review focus | functions/src/writePath/canonicalValidator.ts |
| functions/src/writePath/canonicalIdempotency.ts | Cross-scope replay and conflict integrity | See system boundary mapping | Manual review focus | functions/src/writePath/canonicalIdempotency.ts |
| firestore.rules | Client direct-read/write and project-isolation boundary | See system boundary mapping | Manual review focus | firestore.rules |
| src/firebase/config.ts | Web App Check initialization and emulator separation | See system boundary mapping | Manual review focus | src/firebase/config.ts |
| src/api/apiClient.ts | App Check/Auth header attachment and fail-open client behavior | See system boundary mapping | Manual review focus | src/api/apiClient.ts |
| firebase.json | Public Hosting/API routing and environment configuration boundary | See system boundary mapping | Manual review focus | firebase.json |

## Top abuse paths

1. Unset App Check flag -> public client omits token -> middleware skips verification -> protected API relies on Auth alone
2. Multi-project user spoofs requested project -> weak membership check -> cross-project record access
3. Misclassified environment or project -> production Candidate gate evaluates true -> unauthorized Canonical writes
4. Staff direct-read rule is broadened -> collection enumeration -> sensitive raw-response exposure
5. Idempotency key replay with mutated payload -> conflict mishandled -> record-integrity divergence
6. Sensitive response enters exception or audit payload -> centralized logs expose PII
7. Operator uses rollback tooling destructively -> Legacy or historical Canonical evidence is lost
8. Unauthorized reconciler edits identity or missingness -> audit trail and scientific meaning are corrupted

## Threat model table

| threatId | threatSource | prerequisites | threatAction | impact | impactedAssets | existingControls | gaps | recommendedMitigations | detectionIdeas | likelihood | impactSeverity | priority |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| TM-001 | Production feature gate | Public reach, a scoped account, or an operator/configuration error as applicable | Production gate accidentally true | Gate OFF | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Production flag hardcoded false in Step 2F | Separate server-owned approval plus App Check/environment/project conjunction | Separate server-owned approval plus App Check/environment/project conjunction | Privacy-safe TM-001 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-002 | App Check configuration | Public reach, a scoped account, or an operator/configuration error as applicable | Missing config | Gate OFF and APP_CHECK_CONFIG_MISSING | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Unset flags disable enforcement | Missing configuration blocks Canonical production write | Missing configuration blocks Canonical production write | Privacy-safe TM-002 reason code and alert correlation | HIGH | HIGH | high |
| TM-003 | Configuration parser | Public reach, a scoped account, or an operator/configuration error as applicable | Malformed config | Gate OFF and CONFIG_INVALID | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Exact true comparison but no typed production policy | Strict schema and invalid-value rejection | Strict schema and invalid-value rejection | Privacy-safe TM-003 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-004 | Request body | Public reach, a scoped account, or an operator/configuration error as applicable | Client gate spoof | No activation | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Current gate reads server environment only | Explicitly ignore and reject gate-like client fields | Explicitly ignore and reject gate-like client fields | Privacy-safe TM-004 reason code and alert correlation | HIGH | MEDIUM | medium |
| TM-005 | Query string | Public reach, a scoped account, or an operator/configuration error as applicable | Query gate spoof | No activation | Responses, authority evidence, Legacy/Canonical integrity, or configuration | No query gate source | No query-to-gate mapping | No query-to-gate mapping | Privacy-safe TM-005 reason code and alert correlation | HIGH | MEDIUM | medium |
| TM-006 | HTTP headers | Public reach, a scoped account, or an operator/configuration error as applicable | Header gate spoof | No activation | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Only App Check/Auth headers consumed | No feature header accepted | No feature header accepted | Privacy-safe TM-006 reason code and alert correlation | HIGH | MEDIUM | medium |
| TM-007 | Cookies | Public reach, a scoped account, or an operator/configuration error as applicable | Cookie gate spoof | No activation | Responses, authority evidence, Legacy/Canonical integrity, or configuration | No cookie gate parser | No cookie-to-gate mapping | No cookie-to-gate mapping | Privacy-safe TM-007 reason code and alert correlation | HIGH | MEDIUM | medium |
| TM-008 | Project identity | Public reach, a scoped account, or an operator/configuration error as applicable | Wrong project | PROJECT_MISMATCH and Gate OFF | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Step 2F requires demo-* runtime project | Exact approved environment-scoped allowlist | Exact approved environment-scoped allowlist | Privacy-safe TM-008 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-009 | Environment identity | Public reach, a scoped account, or an operator/configuration error as applicable | Unknown environment | ENVIRONMENT_UNKNOWN and Gate OFF | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Emulator evidence plus demo project only | Closed environment enum with unknown DENY | Closed environment enum with unknown DENY | Privacy-safe TM-009 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-010 | App Check header | Public reach, a scoped account, or an operator/configuration error as applicable | App Check missing | 401 and no datastore access | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Denied only if conditional enforcement is on | Required for all protected Pilot Canonical paths | Required for all protected Pilot Canonical paths | Privacy-safe TM-010 reason code and alert correlation | HIGH | HIGH | high |
| TM-011 | App Check token | Public reach, a scoped account, or an operator/configuration error as applicable | App Check invalid | 401 and Gate OFF | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Admin SDK verifyToken when enabled | Mandatory verification and privacy-safe failure code | Mandatory verification and privacy-safe failure code | Privacy-safe TM-011 reason code and alert correlation | HIGH | HIGH | high |
| TM-012 | App Check replay | Public reach, a scoped account, or an operator/configuration error as applicable | App Check replay | Reject replay where supported or rate-limit and alert | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Token verification without consumption design | Replay posture and limited-use token decision | Replay posture and limited-use token decision | Privacy-safe TM-012 reason code and alert correlation | MEDIUM | MEDIUM | medium |
| TM-013 | Role authority | Public reach, a scoped account, or an operator/configuration error as applicable | Role spoof | AUTHORITY_FAILED | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Server-loaded profile role and approval | Ignore all client role claims and test revocation | Ignore all client role claims and test revocation | Privacy-safe TM-013 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-014 | Project authority | Public reach, a scoped account, or an operator/configuration error as applicable | Project spoof | AUTHORITY_FAILED | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Server membership check | Exact per-request project verification with no inherited access | Exact per-request project verification with no inherited access | Privacy-safe TM-014 reason code and alert correlation | HIGH | HIGH | high |
| TM-015 | Consent authority | Public reach, a scoped account, or an operator/configuration error as applicable | Consent spoof | CONSENT_REQUIRED | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Server reads required consent document | Consent remains server-derived and versioned | Consent remains server-derived and versioned | Privacy-safe TM-015 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-016 | Consent lifecycle | Public reach, a scoped account, or an operator/configuration error as applicable | Stale consent | CONSENT_VERSION_MISMATCH | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Exact v1 validation | Revocation and stale-version enforcement | Revocation and stale-version enforcement | Privacy-safe TM-016 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-017 | Firestore direct read | Public reach, a scoped account, or an operator/configuration error as applicable | Actor cross-read | PERMISSION_DENIED | Responses, authority evidence, Legacy/Canonical integrity, or configuration | UID self-read and default deny | Canonical self-read rule proves exact UID and membership | Canonical self-read rule proves exact UID and membership | Privacy-safe TM-017 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-018 | Production-role access | Public reach, a scoped account, or an operator/configuration error as applicable | Production raw read | PERMISSION_DENIED | Responses, authority evidence, Legacy/Canonical integrity, or configuration | No production role and default deny | Explicit Production individual read DENY | Explicit Production individual read DENY | Privacy-safe TM-018 reason code and alert correlation | LOW | HIGH | medium |
| TM-019 | Staff scoped access | Public reach, a scoped account, or an operator/configuration error as applicable | Staff outside project | FORBIDDEN | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Functions verify production assignment; shared views use intersection | Server-mediated minimum view and revocation tests | Server-mediated minimum view and revocation tests | Privacy-safe TM-019 reason code and alert correlation | HIGH | HIGH | high |
| TM-020 | Research access | Public reach, a scoped account, or an operator/configuration error as applicable | Research without consent | DENY | Responses, authority evidence, Legacy/Canonical integrity, or configuration | No research role or direct rule | Separate consent, governance and data-minimization path | Separate consent, governance and data-minimization path | Privacy-safe TM-020 reason code and alert correlation | LOW | HIGH | medium |
| TM-021 | Idempotency store | Public reach, a scoped account, or an operator/configuration error as applicable | Idempotency replay | Same logical record or scoped rejection | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Five-element SHA-256 scope and transaction | Retention, replay window and operator visibility decisions | Retention, replay window and operator visibility decisions | Privacy-safe TM-021 reason code and alert correlation | HIGH | MEDIUM | high |
| TM-022 | Idempotency mutation | Public reach, a scoped account, or an operator/configuration error as applicable | Idempotency mutation | IDEMPOTENCY_CONFLICT | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Logical payload hash conflict | Preserve conflict semantics and alerting | Preserve conflict semantics and alerting | Privacy-safe TM-022 reason code and alert correlation | HIGH | HIGH | high |
| TM-023 | Contract version | Public reach, a scoped account, or an operator/configuration error as applicable | Version downgrade | VERSION_MISMATCH | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Strict ACRDC constants | No downgrade compatibility fallback | No downgrade compatibility fallback | Privacy-safe TM-023 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-024 | Deployed bundle drift | Public reach, a scoped account, or an operator/configuration error as applicable | Version drift | Gate OFF | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Frozen hashes and drift validators | Deployment pin and runtime version evidence | Deployment pin and runtime version evidence | Privacy-safe TM-024 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-025 | Canonical collection queries | Public reach, a scoped account, or an operator/configuration error as applicable | Canonical collection enumeration | PERMISSION_DENIED | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Emulator collection has no client Rules match | Default deny and no raw staff list access | Default deny and no raw staff list access | Privacy-safe TM-025 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-026 | Operational logs | Public reach, a scoped account, or an operator/configuration error as applicable | Raw response logging | Drop field and alert | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Canonical audit allowlist omits payload | Schema-validated PII-free logging | Schema-validated PII-free logging | Privacy-safe TM-026 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-027 | Support-note handling | Public reach, a scoped account, or an operator/configuration error as applicable | Support note logging | SUPPORT_DEFERRED | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Support deferred from Step 2F | Separate event authorization and log exclusion | Separate event authorization and log exclusion | Privacy-safe TM-027 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-028 | Body data handling | Public reach, a scoped account, or an operator/configuration error as applicable | Body data logging | BODY_REGION_DICTIONARY_UNAVAILABLE | Responses, authority evidence, Legacy/Canonical integrity, or configuration | ASDC-PHY-02 ANSWERED blocked; approved codes 0 | Separate dictionary and privacy approval | Separate dictionary and privacy approval | Privacy-safe TM-028 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-029 | Rollback operation | Public reach, a scoped account, or an operator/configuration error as applicable | Rollback misuse | No automatic delete or overwrite | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Destructive compensation false in Step 2F | Role-separated runbook and evidence retention | Role-separated runbook and evidence retention | Privacy-safe TM-029 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-030 | Reconciliation workflow | Public reach, a scoped account, or an operator/configuration error as applicable | Reconciliation unauthorized edit | Queue only; no mutation | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Operator review classification only | Owner separation and immutable evidence | Owner separation and immutable evidence | Privacy-safe TM-030 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-031 | Legacy authority | Public reach, a scoped account, or an operator/configuration error as applicable | Legacy authority disable attempt | Legacy preserved | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Legacy commit precedes Candidate and remains public authority | Pilot gate cannot disable or overwrite Legacy | Pilot gate cannot disable or overwrite Legacy | Privacy-safe TM-031 reason code and alert correlation | LOW | HIGH | medium |
| TM-032 | Production escape | Public reach, a scoped account, or an operator/configuration error as applicable | Production escape | Gate OFF and critical alert | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Step 2F requires emulator host, Functions emulator and demo project | Closed environment state plus exact approved project and App Check | Closed environment state plus exact approved project and App Check | Privacy-safe TM-032 reason code and alert correlation | MEDIUM | HIGH | high |
| TM-033 | Authentication | Public reach, a scoped account, or an operator/configuration error as applicable | Missing or forged Auth token | UNAUTHORIZED | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Firebase ID token verification | No unauthenticated Canonical path and recent-auth where warranted | No unauthenticated Canonical path and recent-auth where warranted | Privacy-safe TM-033 reason code and alert correlation | HIGH | HIGH | high |
| TM-034 | Public API availability | Public reach, a scoped account, or an operator/configuration error as applicable | Public endpoint resource exhaustion | TOO_MANY_REQUESTS without data mutation | Responses, authority evidence, Legacy/Canonical integrity, or configuration | Body limit and endpoint rate limits | App Check-aware rate limiting and privacy-safe abuse alerts | App Check-aware rate limiting and privacy-safe abuse alerts | Privacy-safe TM-034 reason code and alert correlation | HIGH | MEDIUM | medium |

## Criticality calibration

| setting | decision |
| --- | --- |
| critical | Public or cross-project sensitive-data exposure, unauthorized production write, or destructive loss with no reliable containment |
| high | App Check/authority/environment bypass or unexplained divergence affecting scoped records |
| medium | Contained integrity or observability failure requiring operator review without confirmed exposure |
| low | Low-impact noisy denial or blocked probe with reliable detection and no data effect |


- Critical examples: public cross-project response exposure; unauthorized Production Canonical writes; destructive loss of Legacy authority.
- High examples: App Check bypass; project-membership bypass; unexplained Canonical/Legacy divergence.
- Medium examples: contained idempotency conflict; blocked research request without consent; scoped availability abuse.
- Low examples: noisy rejected probes; safe configuration validation failures; alerts with no data effect.

## Focus paths for security review

| path | reason | threatIds |
| --- | --- | --- |
| functions/src/middleware.ts | Conditional App Check and Auth trust boundary | TM-001,TM-002,TM-003,TM-010,TM-011,TM-012 |
| functions/src/routes/me.ts | Legacy authority, consent and Canonical ordering boundary | TM-013,TM-014,TM-015,TM-016,TM-031 |
| functions/src/writePath/featureGates.ts | Current emulator-only environment and project escape guard | TM-001,TM-008,TM-009,TM-032 |
| functions/src/writePath/serverAuthorityGate.ts | Server-derived identity, role, membership and consent | TM-013,TM-014,TM-015,TM-016 |
| functions/src/writePath/canonicalValidator.ts | Strict payload, version and sensitive-field validation | TM-023,TM-024,TM-026,TM-027,TM-028 |
| functions/src/writePath/canonicalIdempotency.ts | Cross-scope replay and conflict integrity | TM-021,TM-022 |
| firestore.rules | Client direct-read/write and project-isolation boundary | TM-017,TM-018,TM-019,TM-020,TM-025 |
| src/firebase/config.ts | Web App Check initialization and emulator separation | TM-002,TM-003,TM-010,TM-011 |
| src/api/apiClient.ts | App Check/Auth header attachment and fail-open client behavior | TM-004,TM-005,TM-006,TM-007,TM-010 |
| firebase.json | Public Hosting/API routing and environment configuration boundary | TM-008,TM-009,TM-032 |

## Quality check

- All discovered protected HTTP, client Rules, Admin SDK, configuration and operator entry points are represented.
- Every documented trust boundary maps to at least one threat.
- Runtime behavior is separated from design-only scripts and future tests.
- Product Owner assumptions are reflected; unresolved decisions remain explicit.
- Native clients, Production implementation, deployment and real data are out of scope.
