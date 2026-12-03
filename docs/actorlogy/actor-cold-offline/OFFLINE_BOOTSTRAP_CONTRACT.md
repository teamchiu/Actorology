# Offline bootstrap contract

Authority: Product Owner's Actor Cold-Offline Startup Completion Sprint (2026-09-30 attachment). Local implementation and synthetic acceptance only. No Manifest/stage/commit/deploy authority.

## Inspected gaps and bounded correction

| Gap observed before edits | Correction boundary |
|---|---|
| Auth startup calls network profile resolution | Persisted Firebase UID + encrypted previously verified actor envelope; never a fabricated User |
| No minimal operational bootstrap | `ACTOR_OFFLINE_BOOTSTRAP_V1`, one exact verified production |
| Workbox `skipWaiting=true` | Existing prompt strategy, waiting worker and partial/pending protection |
| Queue has no fresh Morning preflight | Server-only self-profile/consent/production reads before date and POST |
| Consent profile listener destroys encrypted queue/key | Invalidate bootstrap only; retain Morning ciphertext on revocation |
| Initial production alignment can clear answers | Do not treat bootstrap alignment as an actor-initiated scope switch |

## Envelope

Encrypted fields: `schemaVersion`, `actorUid`, `productionId`, optional previously authorized `productionLabel` (120 characters maximum), `membershipVerified=true`, `consentVersion=v1`, `lastVerifiedAt`.

IndexedDB `actorology-offline-bootstrap/bootstrap` stores only routing UID, IV, ciphertext. AES-GCM uses the existing nonextractable actor key in `actorology-secure-queue/keys`; no second key system. Existing unreadable/unsupported bootstrap or Morning ciphertext prevents silent key replacement/overwrite. Decryption/version failure preserves ciphertext and blocks cold intake.

No answers, metrics, support notes, email, ID/refresh/App Check tokens or credential copies. Firebase SDK's own persisted identity is separate and unchanged.

## Trust and lifecycle

`OFFLINE_VERIFIED_CONTEXT` means prior online verification only; `ONLINE_SERVER_VERIFIED_NOW` requires successful current server reads. Cached consent cannot override revocation. One bound production; offline routes are restricted to Home/Morning. No new-device registration/intake. Unsupported versions are not guessed or destructively migrated.

Explicit logout/account switch clears that actor's envelope before existing key cleanup. Proven current revocation invalidates the operational envelope only, not encrypted health answers. Startup network reads have a 5-second presentation boundary; a valid prior context can provide temporary continuity on network failure, never on explicit permission/auth denial. This does not change Daily Check transaction, retry or server deadlines.

No new offline-context expiry policy is inferred. Browser storage deletion/eviction and loss of the existing key require online/policy-approved recovery; recovery cannot be fabricated.
