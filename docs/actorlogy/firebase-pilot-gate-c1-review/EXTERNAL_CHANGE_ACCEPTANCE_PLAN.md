# External Change Acceptance Plan

Status: **BLOCKED PENDING C1-B01/B02/B03 DISPOSITION**

Before any Gate C1 external execution:

First resolve all three blockers in C1_LIMITATIONS.md. This checklist is not
evidence of external-change eligibility and does not approve staged enablement.

1. `HUMAN-APPROVAL-043` or later must explicitly authorize the two API enables,
   one key creation, one exact App Check config PATCH, ignored `.env.pilot`
   update and local build.
2. Execution environment and approved Product Owner account must be confirmed
   without printing credentials.
3. Exact identity preflight must pass.
4. API enablement must be sequential with read-back.
5. Key/config discovery must occur after enablement and before creation/PATCH.
6. Every unexpected existing resource, pagination, permission failure or
   enforcement state must stop the run.
7. Key read-back must match WEB/SCORE/exact domains/domain verification.
8. App Check read-back must match exact App ID, site key, TTL `3600s`, threshold
   `0.5`, and enforcement OFF.
9. `.env.pilot` must remain ignored; all other env files remain unchanged.
10. Local build and identity scan must pass; deployment and Hosted E2E remain
    prohibited.
11. An independent external-state acceptance audit is required after execution.

No mutation is authorized by this plan itself.

## HAP-044 corrected acceptance split

This combined checklist is superseded. Gate C1B accepts only verified key
preparation with siteKey still absent and enforcement OFF. Gate C1C separately
accepts the exact config PATCH only after explicit Product Owner acknowledgment
that exact UNCONFIGURED-state rollback is unavailable. Local env/deploy remain later.
