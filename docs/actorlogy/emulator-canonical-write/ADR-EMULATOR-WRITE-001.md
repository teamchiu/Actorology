# ADR-EMULATOR-WRITE-001 — Candidate placement

The candidate runs in `POST /api/me/daily-check` only after the existing authentication, approved-actor, membership, and service-consent checks. It is placed before legacy validation/write so an enabled synthetic candidate failure cannot be reported as a canonical success. With the feature OFF or no `canonicalSubmission`, the coordinator returns before guard or store access and the legacy flow is exact.

Trade-off: local enabled tests may reject an invalid candidate before the legacy write. This is confined to the explicit emulator-only branch; production defaults OFF and the legacy record remains the only authority.

EMULATOR ONLY · FEATURE DEFAULT OFF · LEGACY AUTHORITY UNCHANGED · PRODUCTION WRITE NOT AUTHORIZED · MIGRATION NOT AUTHORIZED · BACKFILL NOT AUTHORIZED · DEPLOYMENT NOT AUTHORIZED · BODY REGION ANSWERED BLOCKED · SUPPORT DEFERRED
