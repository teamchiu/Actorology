# E2E Test Plan

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

Status: **NOT RUN**. Browser E2E is prohibited during this review.

| id | scenario | expected |
| --- | --- | --- |
| E2E-01 | Actor auth | Only authenticated actor reaches Daily Check. |
| E2E-02 | membership | Unassigned project cannot submit. |
| E2E-03 | consent | Missing/stale consent routes to consent screen. |
| E2E-04 | Daily Check | Existing six-step flow remains usable. |
| E2E-05 | one submit | One legacy success and no canonical write when off. |
| E2E-06 | retry | Existing result returned; UI locks today. |
| E2E-07 | network interruption | Encrypted queue retains then retries without duplicate. |
| E2E-08 | invalid submission | Safe error, no completion state. |
| E2E-09 | canonical feature OFF | No canonical collection access and unchanged response. |
| E2E-10 | legacy flow unaffected | Snapshots and behavior match the pre-implementation baseline. |
