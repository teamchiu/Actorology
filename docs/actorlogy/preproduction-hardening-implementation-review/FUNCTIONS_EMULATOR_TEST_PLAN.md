# Functions Emulator Test Plan

> REVIEW ONLY
> IMPLEMENTATION NOT AUTHORIZED
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

| id | scenario | expected |
| --- | --- | --- |
| FT-01 | valid explicit emulator bypass | Allowed only for emulator hosts/runtime and demo-* project |
| FT-02 | production-mode missing App Check | Canonical candidate OFF before store |
| FT-03 | invalid App Check | Canonical candidate OFF before store |
| FT-04 | missing hardening config | Fail closed |
| FT-05 | malformed hardening config | Fail closed |
| FT-06 | unknown environment | Fail closed |
| FT-07 | wrong project | Fail closed |
| FT-08 | query/body gate spoof | Ignored and denied |
| FT-09 | header/cookie gate spoof | Ignored and denied |
| FT-10 | Legacy authority | Legacy validation, commit, response, and rollback remain authoritative |
| FT-11 | Canonical gate default OFF | No Canonical store access |
| FT-12 | Production write | Impossible without later exact project and activation authorization |

Execution: **NOT RUN — REVIEW ONLY**
