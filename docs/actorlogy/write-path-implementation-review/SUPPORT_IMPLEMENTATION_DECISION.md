# Support Implementation Decision

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

Decision: **DEFER_TO_SEPARATE_IMPLEMENTATION**.

ACRDC separates SUPPORT_RESPONSE_DRAFT from CLIENT_SUBMISSION and marks staff processing as a separate server-owned contract. Support includes highly sensitive free text, notification/staff workflow, distinct retention and acknowledgement states; it must not share the Daily Check lifecycle without separate privacy, workflow and data-lifetime authorization.

| factor | finding |
| --- | --- |
| privacy | Highly sensitive support data and free text require isolated logging/redaction. |
| workflow | Independent operational event, not a measurement response side effect. |
| notification | No authorized notification contract exists in this step. |
| staffHandling | Separate server-owned processing states and project-scoped access required. |
| dataLifetime | Retention/deletion policy is not established for support notes. |
