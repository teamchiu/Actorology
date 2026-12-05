# Observability Contract

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

## Allowed metadata

- environmentClass
- projectClass
- contractVersion
- questionnaireVersion
- gateOutcome
- appCheckOutcome
- authorityOutcome
- idempotencyOutcome
- resultCode
- failureCode
- latencyBucket
- retryCount
- reconciliationRequired

## Prohibited data

- actor UID
- name
- email
- phone
- raw answer
- support note
- body region raw value
- token

| setting | decision |
| --- | --- |
| freeTextAllowed | false |
| unknownFieldBehavior | DROP_AND_FLAG_SCHEMA_VIOLATION |
| retention | PRODUCT_OWNER_DECISION_REQUIRED |
