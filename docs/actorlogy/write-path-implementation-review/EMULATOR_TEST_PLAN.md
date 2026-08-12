# Emulator Test Plan

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

Status: **NOT RUN**. These synthetic-only tests require a separate implementation authorization.

| id | scenario | expected |
| --- | --- | --- |
| EM-01 | valid canonical write | One emulator candidate and one idempotency record after all gates. |
| EM-02 | unauthenticated reject | 401; zero legacy/canonical candidate writes. |
| EM-03 | wrong role reject | 403; zero candidate writes. |
| EM-04 | unapproved actor reject | 403; zero candidate writes. |
| EM-05 | wrong project membership reject | 403; zero candidate writes. |
| EM-06 | consent missing reject | CONSENT_REQUIRED; zero candidate writes. |
| EM-07 | consent version mismatch reject | CONSENT_VERSION_MISMATCH; zero candidate writes. |
| EM-08 | valid idempotency retry | Same result and record; no duplicate. |
| EM-09 | idempotency conflict | Same scope/key with different payload digest is rejected. |
| EM-10 | different actor same key | Isolated records and no collision. |
| EM-11 | different project same key | Isolated records and no collision. |
| EM-12 | invalid ACRDC payload | Schema error; zero writes. |
| EM-13 | server-owned field injection | Reject actorId, consentVerified, receivedAt and peers. |
| EM-14 | production read denied | Production role/client cannot read candidate. |
| EM-15 | actor cross-user read denied | Permission denied. |
| EM-16 | TEAM CHIU scoped read | Only approved shared-project minimum-field access after separate read authorization. |
| EM-17 | body region ANSWERED reject | ASDC-PHY-02 ANSWERED rejected while approved code count is zero. |
| EM-18 | support note privacy | No raw support note in log, idempotency or audit event. |
| EM-19 | feature gate OFF prevents canonical write | Legacy path unchanged; no candidate collections touched. |
| EM-20 | legacy behavior preserved | Same response and one checkins/{actor_day} record. |
| EM-21 | non-emulator project refusal | Coordinator fails closed even if canonicalWriteEnabled is true. |
| EM-22 | readiness/risk/prediction injection | All prohibited outcome fields rejected. |
| EM-23 | request above 64kb | Request rejected before handler; zero writes. |
| EM-24 | concurrent identical submission | One candidate result, deterministic duplicate response. |
| EM-25 | concurrent mutated submission | One wins; other returns idempotency conflict. |
