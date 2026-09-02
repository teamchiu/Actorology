# Legacy Idempotency Pilot Decision

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

## Recommendation

**EXPLICIT_LEGACY_BUSINESS_IDEMPOTENCY_REQUIRED_BEFORE_PILOT**

- functions/src/routes/me.ts uses checkins/{actorId}_{serverKstDate}
- transaction create plus existing-record response prevents a second actor/day document
- active DailyCheckSubmission sends no canonicalSubmission/idempotencyKey
- existing Legacy response does not compare immutable payload hash or explicit request idempotency key
- fresh App Check token proves freshness, not same-business-intent equivalence

- Current protection: ACTOR_AND_SERVER_KST_DAY_DOCUMENT_UNIQUENESS
- Limitation: same-day mutated retry is treated as existing success without payload-equivalence proof
- Required before: **GATE_F**
- Earliest blocking gate: **GATE_F**
- Contract change now: **false**

## Required Workstream

1. explicit Legacy business-idempotency design
2. implementation authorization review
3. implementation
4. independent acceptance audit

## Required Concerns

- network timeout ambiguity
- offline retry
- simultaneous submission
- actor/project/day scope
- payload equivalence
- mutated retry conflict
- Legacy/Canonical interaction

Actor/day document uniqueness prevents duplicate documents but does not prove retry payload equivalence. App Check freshness is not business idempotency. Gate D still requires a disposition sufficient to preserve HOSTED-06 retry integrity, but the feature's earliest mandatory real-Pilot blocker is Gate F.
