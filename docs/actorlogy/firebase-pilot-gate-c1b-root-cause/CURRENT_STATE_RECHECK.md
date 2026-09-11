# Current State Recheck

Live Service Usage read-back:

- `recaptchaenterprise.googleapis.com = DISABLED`
- `firebaseappcheck.googleapis.com = DISABLED`

Direct key, App Check config, and enforcement GET probes returned HTTP 403 while
the APIs remained disabled. They were not enabled for diagnosis. Key count `0`,
siteKey absent, and enforcement `0` are derived from the HAP-046 live zero
inventory immediately before rollback, its absent successful CreateKey event,
and the final disabled state. These are evidence-derived, not new live GETs.
