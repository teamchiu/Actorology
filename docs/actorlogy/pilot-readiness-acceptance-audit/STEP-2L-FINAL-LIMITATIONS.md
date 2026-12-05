# Step 2L Final Limitations

> INDEPENDENT AUDIT ONLY
> FIREBASE EXTERNAL CHANGE AUTHORIZATION = NOT ACTIVE
> HOSTED APP CHECK E2E AUTHORIZATION = NOT ACTIVE
> IAM CHANGE AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

Acceptance does not activate Pilot or external changes. Remaining blockers:

- P0 — dedicated Pilot Firebase project ID, project number, Web App ID and domains
- P0 — exact IAM principal and least-privilege binding
- P0 — Hosted App Check six-case E2E
- P0 — authoritative `endedAt` and record-disposition integration
- P0 — external monitoring, notification channel and runbook validation
- P1 — Legacy business idempotency decision
- P1 — dependency security remediation/reachability review or explicit acceptance, including the original two High Pilot items and the expanded current advisory set

Historical validators that pin earlier runtime states were not modified and are recorded as `NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2L_IMPLEMENTATION`. The independent EWAA command first hit sandbox EPERM on Firebase CLI local configstore, then passed unchanged after approved local escalation. The Step 2F official suite itself had no socket/timeout functional failure.
