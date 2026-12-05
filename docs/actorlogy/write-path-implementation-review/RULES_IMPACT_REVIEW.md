# Rules Impact Review

> REVIEW ONLY. IMPLEMENTATION NOT AUTHORIZED. PRODUCTION WRITE NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. MIGRATION NOT AUTHORIZED.

Decision: **RULES_CHANGE_REQUIRED**. Rules changed in this review: **NO**.

## Minimum future requirements

- Production individual access=false
- Actor may never read another actor record
- TEAM CHIU read requires approved role and shared verified project
- All writes remain server-owned
- Idempotency and audit collections deny all client access
- Default deny remains final fallback
