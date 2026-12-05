# Step 2F EWAA-001 Endpoint Ordering Correction

- Authority: `HUMAN-APPROVAL-017 v1.0.0`
- Correction baseline: `6477fce`
- Runtime commit: `ee6a3d5`
- Test commit: `41e7528`
- Data class: synthetic-only, local Firebase Emulator Suite
- Production Write: `NOT ACTIVE`
- Migration: `NOT ACTIVE`
- Canonical Primary: `NOT ACTIVE`

## Root cause

Before correction, `functions/src/routes/me.ts` invoked
`coordinateEmulatorCanonicalWrite` at lines 89-112 before
`normalizeDailyAnswers` at line 137 and the Legacy Firestore transaction at
lines 155-172. A valid Canonical payload could therefore commit even when
Legacy validation later returned HTTP 400.

## Previous endpoint ordering

1. App Check and Firebase Authentication middleware: `functions/src/index.ts:28-29`.
2. Token verification and requester profile load: `functions/src/middleware.ts:101-107`.
3. Actor role and approval: previous `functions/src/routes/me.ts:58-64`.
4. Project membership: previous `functions/src/routes/me.ts:66-76`.
5. Service Consent: previous `functions/src/routes/me.ts:78-87`.
6. Canonical Candidate: previous `functions/src/routes/me.ts:89-112`.
7. Legacy validation: previous `functions/src/routes/me.ts:137`.
8. Legacy transaction: previous `functions/src/routes/me.ts:155-172`.
9. Existing public response: previous `functions/src/routes/me.ts:174-185`.

## Corrected endpoint ordering

1. Authentication remains in `functions/src/middleware.ts:101-107`.
2. Actor approval and project membership remain in `functions/src/routes/me.ts:61-76`.
3. Service Consent remains in `functions/src/routes/me.ts:80-89`.
4. New Legacy answers are validated at `functions/src/routes/me.ts:161`.
5. The Legacy transaction completes at `functions/src/routes/me.ts:179-196`.
6. Existing Legacy state is validated before sidecar execution at
   `functions/src/routes/me.ts:198-200`.
7. The Canonical Candidate sidecar is invoked only after that success at
   `functions/src/routes/me.ts:202`.
8. The existing public response remains at `functions/src/routes/me.ts:204-215`.

The already-existing retry path first validates the authoritative Legacy
record, then invokes the same sidecar at `functions/src/routes/me.ts:150-157`.
This preserves same-retry, mutated-retry, actor, project, and concurrency
idempotency behavior without permitting a candidate-only record.

## Exact runtime change

Only `functions/src/routes/me.ts` changed runtime behavior. The existing
Canonical invocation was encapsulated as `runCanonicalAfterLegacySuccess` and
called only after a valid existing Legacy record or a completed Legacy
transaction. Existing Canonical 4xx behavior remains unchanged. An internal
Canonical 5xx after Legacy success no longer rolls back or replaces the Legacy
public success response; it emits the existing privacy-safe audit shape with
`LEGACY_ONLY_OPERATOR_REVIEW_REQUIRED`.

No production file under `functions/src/writePath/**` changed. Authentication,
approval, membership, consent, Legacy normalization, `tx.create`, response
body, feature gates, emulator guard, ACRDC validation, Canonical idempotency,
Body Region, Support, App Check, Rules, UI, and Firebase configuration remain
unchanged.

## Candidate-only invariant

```text
if legacyAccepted == false:
    canonicalRecordCreated == false
```

`CANDIDATE_ONLY` is a prohibited observable state. The direct unit invariant,
EWAA-001 endpoint regression, rejected Legacy-state regression, and whole-suite
candidate-to-Legacy cross-check all enforce this boundary.
