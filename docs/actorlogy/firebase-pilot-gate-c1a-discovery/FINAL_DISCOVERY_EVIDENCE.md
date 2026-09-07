# Final Discovery Evidence

Status: **PASS WITH DISCLOSED SERVICE-ACCOUNT-LIST LIMITATION**.

Exact target identity and pre-state passed. Both APIs were temporarily enabled,
read back, used only for GET/list diagnostics, and restored DISABLED. Hidden
state is now known: zero reCAPTCHA keys; exact Enterprise config empty with no
site key, TTL 3600s and threshold 0.5; zero App Check service/enforcement or
resource-policy records. Two enabled-state snapshots were identical.

Current Product Owner unconditional Owner binding and all 11 required permissions
were verified; IAM policy and bound Google-managed identity hashes were unchanged.
Separate unbound service-account enumeration remained HTTP 403 and is not
misrepresented. Key/config/enforcement/IAM/deploy mutations were zero. Runtime,
Rules, env and package committed diff is zero. Credentials/tokens were not stored.

`GATE C1A EXTERNAL STATE DISCOVERY PASS`

`HIDDEN EXTERNAL STATE RESOLVED`

`SERVICE PERMISSION EVIDENCE RESOLVED`

`APIS RESTORED TO PRE-GATE STATE`

`ELIGIBLE FOR GATE C1 REVIEW CORRECTION`

No eligibility for actual App Check mutation is declared. Key creation, App
Check config/enforcement, IAM, Hosted E2E, deployment and Production Pilot
authorities remain false.
