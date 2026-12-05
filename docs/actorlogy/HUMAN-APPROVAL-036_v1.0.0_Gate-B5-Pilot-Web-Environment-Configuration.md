# HUMAN-APPROVAL-036 v1.0.0

## Actorlogy Gate B5 — Pilot Web Environment Configuration

Product Owner: 강민균
Date: 2026-09-03 KST
Status: ACTIVE

Target:
actorlogy-pilot-kr-01

Purpose:
Create local Pilot-specific Vite environment configuration
without modifying Development or Production Firebase configuration.

Authorized:
- Create local .env.pilot
- Build using Vite mode "pilot"
- Validate resolved Pilot project identity
- Validate Development/Production files remain unchanged

Not Authorized:
- Modify .env.development
- Modify .env.production
- Modify Firebase runtime source
- App Check registration
- IAM changes
- Functions deployment
- Hosting deployment
- Firestore documents
- Pilot user creation
- Production data

Pilot mode must use:
Project ID = actorlogy-pilot-kr-01
Web App ID = approved Gate B2 Web App
API routing = same-origin /api candidate
MSW = false
Emulator = false

App Check site key:
NOT CONFIGURED YET

GATE C AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE