# Threat Review

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

## Scope and assumptions

Future emulator-only canonical write candidate attached to the existing Daily Check endpoint.

- Attackers may control all client payload fields and retry timing.
- Firebase Auth token verification remains a trusted external control.
- Functions Admin SDK bypasses Firestore Rules.
- No real or production data is used in the candidate.

## Trust boundaries

```mermaid
flowchart LR
  U["Untrusted Browser"] --> H["HTTPS / Auth / App Check"]
  H --> A["Server Authority Gate"]
  A --> V["ACRDC Validator"]
  V --> I["Idempotency Transaction"]
  I --> S["Emulator-only Store"]
  S --> R["Minimal Response"]
```

## Assets

- actor identity and membership
- service consent evidence
- highly sensitive self-report responses
- idempotency integrity
- legacy write availability
- audit confidentiality

## Prioritized risks

| priority | risk | likelihood | impact | requiredControl |
| --- | --- | --- | --- | --- |
| P0 | Production-environment escape | LOW | CRITICAL | Require emulator host plus demo-* project guard independent of feature flags. |
| P0 | Authorization or consent bypass | MEDIUM | CRITICAL | Server-derived identity, role, approval, membership and consent before validation or write. |
| P1 | Idempotency replay with mutated payload | MEDIUM | HIGH | Atomic five-element scope and canonical payload digest conflict. |
| P1 | Highly sensitive answer or support-note leakage | MEDIUM | HIGH | Audit allowlist, no raw payload logging, redaction assertions. |
| P1 | Partial-write ambiguity and destructive reconciliation | MEDIUM | HIGH | Legacy remains authoritative; preserve evidence and require operator-reviewed reconciliation. |

## Scenarios

| threatId | attackSurface | expectedDefense | currentDefense | implementationRequirement | testRequirement |
| --- | --- | --- | --- | --- | --- |
| T-01 | client actorId spoof | Ignore client identity; use verified uid. | Client userId omitted from transport and server uses res.locals.uid. | Canonical authority builder rejects all client identity fields. | Inject actorId/authenticatedActorId and expect zero writes. |
| T-02 | project spoof | Verify requested project against server profile. | productionIds membership check implemented. | Carry verifiedProjectId only from authority gate. | Nonmember project returns 403. |
| T-03 | role spoof | Use server profile/claims, never request body. | requesterProfile role check implemented. | Reject role field and require actor. | Client role actor with server staff role is rejected. |
| T-04 | consent spoof | Read server consent record. | Versioned consent document validated. | Reject consentVerified/client consent fields. | Injected consent with no record is rejected. |
| T-05 | consent stale version | Exact required version pin. | REQUIRED_SERVICE_CONSENT_VERSION v1 check. | Record verified server consent version. | Stale version returns mismatch and no writes. |
| T-06 | idempotency replay | Five-element scope and stored digest/result. | Actor/day duplicate exists only for legacy. | Atomic idempotency record and same-result replay. | Repeated identical request creates once. |
| T-07 | idempotency key collision | Scope key by actor/project/day/version/key. | Canonical key NOT_FOUND. | SHA-256 scoped key plus full-scope verification. | Same key across actor/project remains isolated. |
| T-08 | payload mutation after retry | Compare canonical payload digest. | Legacy existing response ignores mutation. | Return conflict without write. | Same scope/key changed response is rejected. |
| T-09 | canonical flag client manipulation | No client-readable/writable switch controls server gate. | Canonical flags do not exist. | Server module only; ignore request flags. | All flag fields in payload are rejected. |
| T-10 | production read attempt | productionReadable=false and default deny. | Candidate collection absent/default denied. | No production role path or export. | Production-context read denied. |
| T-11 | cross-actor read | Own actor or server-scoped access only. | Legacy checkin rule checks resource userId. | Candidate rule/endpoint binds verified uid. | Actor A cannot read actor B. |
| T-12 | staff outside project | Approved TEAM CHIU plus shared project. | Legacy staff endpoints are project scoped; candidate absent. | Minimum-field view and membership check. | Outside-project staff denied. |
| T-13 | raw support-note log | No raw sensitive free text in logs/audits. | Support runtime not implemented. | Allow privacy-safe code/digest only; support deferred. | Capture logs and assert note absent. |
| T-14 | body-region arbitrary code | Closed approved dictionary. | ACRDC makes ANSWERED impossible with zero codes. | Explicit reject ASDC-PHY-02 ANSWERED. | Arbitrary region code rejected. |
| T-15 | legacy composite injection | additionalProperties=false and prohibited outcomes. | Legacy endpoint only normalizes answers. | Canonical validator rejects metrics/composite. | metrics.readiness injection rejected. |
| T-16 | readiness injection | Prohibited outcome field list. | ACRDC prohibits readiness. | Validate before any idempotency/write side effect. | readiness field rejected. |
| T-17 | risk injection | Prohibited outcome field list. | ACRDC prohibits risk/riskScore. | Reject nested and top-level risk aliases. | risk injection rejected. |
| T-18 | prediction injection | Prohibited outcome/clinical fields. | ACRDC prohibits prediction/forecast. | Reject and never log payload. | prediction injection rejected. |
| T-19 | schema version drift | Frozen hashes and exact contract/version pins. | Review scripts pin AMR/ACRDC/AQD/ARRA/Shadow/AWMD. | Fail startup/test on pin mismatch. | Mutated version fixture fails before write. |
| T-20 | feature gate accidentally on | Multiple false gates plus emulator/project hard guard. | No canonical runtime exists. | Require explicit emulator flag and demo-* project; production flag remains false. | True canonical flag without emulator context fails closed. |
| T-21 | App Check bypass | Mandatory App Check for any separately authorized candidate. | PARTIAL; environment-controlled. | Candidate refuses when verified App Check context is absent. | Missing/invalid App Check rejected. |
| T-22 | oversized or deeply shaped payload | 64kb transport limit plus exact schema/depth bounds. | 64kb implemented; exact top-level shape partial. | ACRDC validation with additionalProperties=false. | Oversize and extra property cases rejected. |
| T-23 | concurrent submission race | Single Firestore transaction across idempotency and candidate record. | Legacy actor/day transaction implemented. | Atomic canonical idempotency/write transaction. | Concurrent identical and mutated pairs. |
| T-24 | audit identity or answer leakage | Codes, version and nonreversible operational hashes only. | Existing error log omits bodies; candidate audit absent. | Explicit audit allowlist and redaction tests. | Assert names, email, token, answers, region and note absent. |

## Risk summary

Highest risks are authorization bypass, production-environment escape, idempotency mutation, sensitive logging, and partial-write ambiguity. All require fail-closed gates and synthetic emulator evidence before implementation authorization.
