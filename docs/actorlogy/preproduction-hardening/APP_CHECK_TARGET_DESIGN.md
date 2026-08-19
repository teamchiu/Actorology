# App Check Target Design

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
| production | REQUIRED |
| emulator | EXPLICIT_LOCAL_BYPASS_PERMITTED |
| unknownEnvironment | DENY_FAIL_CLOSED |
| missingConfig | CANONICAL_PRODUCTION_WRITE_OFF |
| invalidToken | CANONICAL_PRODUCTION_WRITE_DENIED |
| missingToken | CANONICAL_PRODUCTION_WRITE_DENIED |
| clientBypass | IMPOSSIBLE_SERVER_OWNED_DECISION |
| providerBaseline | WEB_RECAPTCHA_V3 |
| nativeAttestation | OUT_OF_SCOPE_SEPARATE_AUTHORIZATION |
| implementationStatus | NOT_IMPLEMENTED_DESIGN_ONLY |

Production enforcement is mandatory; an explicit local Emulator bypass is the only permitted bypass design.