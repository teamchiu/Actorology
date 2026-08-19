# Direct Read Policy

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

| policy | decision | scope | conditions |
| --- | --- | --- | --- |
| ACTOR_SELF_READ | ALLOW_CANDIDATE | Privacy-filtered immutable self record only | Separate implementation authorization, App Check, authenticated UID equality, project membership, consent, version and Rules emulator coverage |
| ACTOR_CROSS_USER_READ | DENY | All canonical and derived records | No exception or inherited project access |
| TEAM_CHIU_PROJECT_SCOPED_READ | DEFER | Raw Canonical direct read remains denied; consider a minimum-necessary server-mediated view | Separate access design and implementation authorization required |
| PRODUCTION_INDIVIDUAL_READ | DENY | All individual raw responses, body, support, comments and priority | Mandatory Product Owner policy |
| RESEARCH_READ | SEPARATE_AUTHORIZATION_REQUIRED | Denied without separate research consent and governance | No direct production-store access by default |
