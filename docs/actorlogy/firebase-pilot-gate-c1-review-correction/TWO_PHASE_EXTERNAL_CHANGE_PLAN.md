# Two-Phase External Change Plan

1. **C1B — key preparation only.** Exact-project precheck, enable required APIs,
   create/read back exactly one WEB/SCORE key, verify inventory=1, verify App
   Check siteKey remains absent and enforcement OFF, no env change, independent audit.
2. **C1C — one-way metadata registration.** Separate Product Owner authorization
   acknowledging exact UNCONFIGURED rollback is unavailable; only then PATCH the
   exact app config with approved C1B key, TTL 3600s and threshold 0.5.

C1B must never invoke RecaptchaEnterpriseConfig PATCH. C1C cannot be bundled
with C1B. Enforcement remains OFF throughout both phases and local integration.
