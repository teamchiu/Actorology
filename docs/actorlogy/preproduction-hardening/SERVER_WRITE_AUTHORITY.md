# Server Write Authority

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

| setting | decision |
| --- | --- |
| clientDirectWrite | false |
| serverVerifies | ["authentication","role","approval","project membership","consent","consent version","questionnaire version","contract version","idempotency"] |
| serverOwned | ["actor identity","project identity","receivedAt","verification evidence","record ID"] |
| unknownOrMissingEvidence | DENY_FAIL_CLOSED |
| implementationAuthorized | false |
