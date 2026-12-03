# Minimal error capture

`scripts/daily-check-limiter-deadline-patch.mjs` patches only disposable compiled emulator files after an OS-temp build. An explicit `ACTOROLOGY_LOCAL_STRESS_ERROR_CAPTURE=1` gate adds one error-handler log on errors only: timestamp, application request ID, exception name/code/scrubbed message, cause, canonical code if present, and five safe stack frames. It does not change HTTP response, normal-request logging, rate policy, or timeout. Modes A/B/C and deadline have additional explicit temporary route branches; D/PRIMARY do not.

No request body, health answers, Authorization header, token, cookie, or encryption key is logged. Controller redacts token-like stdout fragments. Each run has a restoration JSON with original, temporary, and restored SHA-256; `restored=true` for all completed runs. No patch touched repository runtime files.

Initial sandbox attempt failed on Firebase CLI configstore EPERM before emulator launch; elevated local emulator runs succeeded. It was not counted as a functional run.
