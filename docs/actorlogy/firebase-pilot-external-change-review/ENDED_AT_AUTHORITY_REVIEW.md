# productions/{productionId}.endedAt Authority Review

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

| field | value |
| --- | --- |
| field | productions/{productionId}.endedAt |
| actualSource | NONE_IN_CURRENT_RUNTIME |
| actualType | UNDEFINED |
| actualWriter | NONE |
| actualTimezoneContract | NONE |
| nullHandling | UNDEFINED |
| reopenHandling | UNDEFINED |
| correctionHandling | UNDEFINED |
| repositoryEvidence | functions/src/routes/admin.ts production creation writes title/status/createdAt/updatedAt only; functions/src/pilotReadiness/retentionJob.ts accepts endedAt as caller input but does not load productions; no archive/reopen production route found |
| result | UNRESOLVED_BLOCKER |
| earliestBlockingGate | GATE_F |
| doesNotBlock | GATE_A; GATE_B; GATE_C; GATE_D; GATE_E |
| workstreamRequired | exact Firestore path; exact field; Firestore type; null semantics; timezone semantics; writer authority; project close operation; reopen behavior; correction authority; audit evidence; retention clock restart or recalculation |
| inferenceProhibited | last check-in; current date |
| futureResolutionCandidate | server-authored Firestore Timestamp on audited active-to-archived transition; UTC instant; null/absent means not eligible; reopen/correction requires immutable audit evidence and separate contract authorization |
| contractChangeNow | false |

The local retention function accepts caller-supplied `endedAt`; it does not establish Firestore lifecycle authority. Production creation writes no `endedAt`, and no archive/reopen/correction writer exists. Result: **UNRESOLVED_BLOCKER**. This does not block empty-project creation or synthetic infrastructure; its earliest real-Pilot blocker is **Gate F**. No value may be inferred from last check-in or current date.
