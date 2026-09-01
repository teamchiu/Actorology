# Replay Acceptance Audit

> INDEPENDENT AUDIT ONLY
> FIREBASE EXTERNAL CHANGE AUTHORIZATION = NOT ACTIVE
> HOSTED APP CHECK E2E AUTHORIZATION = NOT ACTIVE
> IAM CHANGE AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE

Replay protection is default OFF. Project, environment, App Check token, request header, query, cookie, localStorage or client-supplied flags alone cannot activate it. The approved local seam still returns `pilotReplayProtectionEnabled=false`; production/pilot true states do not exist. Consumed token returned HTTP 401 `APP_CHECK_REPLAY_REJECT` with downstream/Auth/Legacy/Canonical write count 0.
