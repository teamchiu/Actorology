# API Enablement Plan

Status: **BLOCKED PROPOSAL; NOT EXECUTED**

Observed 2026-09-04: both APIs disabled. See C1-B01 and C1-B03 before enablement.

Minimal ordered plan for a separately authorized Gate:

1. Enable `recaptchaenterprise.googleapis.com` on
   `actorlogy-pilot-kr-01`; read back `ENABLED`.
2. List all keys before creation. Stop on an unexpected existing key or
   incomplete pagination.
3. Create and verify the one exact Web score key.
4. Enable `firebaseappcheck.googleapis.com` on
   `actorlogy-pilot-kr-01`; read back `ENABLED`.
5. GET the exact Enterprise config and App Check services before PATCH. Stop if
   enforcement is not OFF or a conflicting config exists.
6. Register and read back the exact App Check config.

No other API is required or approved. Every future CLI command must include
`--project=actorlogy-pilot-kr-01`; every REST call must contain the exact
project number or project ID in its resource path. Repository defaults are
prohibited.

Source checked 2026-09-04: [Service Usage enablement](https://cloud.google.com/service-usage/docs/enable-disable).

## HAP-044 correction

C1A resolved pre-state and permission uncertainty. Future C1B may request the
minimum API enablement needed for key preparation, but config PATCH is excluded.
API operations remain unauthorized until explicit C1B approval.
