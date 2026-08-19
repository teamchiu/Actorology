# Observability Implementation Scope

> REVIEW ONLY
> IMPLEMENTATION NOT AUTHORIZED
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

## Candidate Fields

- appCheckOutcome
- environmentGuardOutcome
- projectGuardOutcome
- gateFailureReason

## Prohibited

- raw questionnaire response
- support note
- body region
- email
- phone
- actor name
- auth token
- App Check token
- UID in general operational logs
- free text

- Allowed values: closed enums only
- Failure behavior: Unknown field is not emitted; validation failure keeps candidate OFF
