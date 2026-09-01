# Wrong Project and Wrong App Token Test

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-01

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

HOSTED-07 has two required variants:

1. A limited-use token whose verified subject belongs to a non-target project is sent to the target synthetic endpoint.
2. A limited-use token minted for a non-target Web App is sent to the target synthetic endpoint.

Both must return 401, execute downstream writes **0** times, and produce no raw token or token-claim logging. Test projects/apps and access must be explicitly named in a later authorization; this review did not create, select, or access them.
