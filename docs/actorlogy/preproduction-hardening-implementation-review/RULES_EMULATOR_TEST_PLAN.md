# Rules Emulator Test Plan

> REVIEW ONLY
> IMPLEMENTATION NOT AUTHORIZED
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

| id | principal | operation | expected |
| --- | --- | --- | --- |
| RT-01 | authenticated actor | create/update/delete Canonical document | DENY |
| RT-02 | authenticated actor | read own Canonical document | DENY |
| RT-03 | authenticated actor | read another actor Canonical document | DENY |
| RT-04 | TEAM CHIU assigned staff | direct Canonical read | DENY |
| RT-05 | Production role | raw Canonical read | DENY |
| RT-06 | unknown role | Canonical read/write | DENY |
| RT-07 | unauthenticated | Canonical read/write | DENY |

Execution: **NOT RUN — REVIEW ONLY**
