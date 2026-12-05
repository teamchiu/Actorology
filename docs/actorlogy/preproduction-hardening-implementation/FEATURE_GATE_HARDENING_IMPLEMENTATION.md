# Feature Gate Hardening Implementation

> LOCAL/PREPRODUCTION HARDENING ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> DIRECT READ NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Defaults remain `canonicalWriteEnabled=false`, `canonicalReadEnabled=false`, `dualWriteEnabled=false`, and `productionCanonicalWriteEnabled=false`. Body, query, header and cookie spoof names are ignored. App Check, authority, environment, project or version failure prevents Canonical store access.
