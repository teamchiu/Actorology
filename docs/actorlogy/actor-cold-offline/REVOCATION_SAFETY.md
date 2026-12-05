# Revocation and local-data safety

REAL_BROWSER_REAL_EMULATOR membership and consent cases: successful online bootstrap → browser closed → network disabled before reopening → cached Home → synthetic admin revocation while actor remains offline → actor completes local Morning → pending browser cold restart → reconnect.

Results: current server-only preflight rejects; **Daily Check POST count=0, authoritative write=0, Canonical candidate=0**. Prior bootstrap invalidated; encrypted partial and pending rows remain. Home remains pending with a safe access/consent/connection retry notice, never completed. Client preflight does not replace the existing server POST authorization checks or remove the TOCTOU need for those checks.

REAL_BROWSER_OFFLINE_LOCAL probes: missing/foreign actor envelope blocks intake; foreign actor/production drafts are never applied; corrupt envelope retains its row; loss of the shared key retains bootstrap and partial ciphertext and creates no replacement key. Unsupported schema/extra private fields are rejected by UNIT probes. No decryption/network failure performs data deletion.

Actual IndexedDB inspection decrypts the envelope using the existing nonextractable AES-GCM key and checks only the approved seven metadata fields. Custom storage contains no credential copy. Firebase SDK's own persisted identity is explicitly excluded from that no-new-custom-copy assertion.

Actual Cache Storage URL/content inspection finds no API/Auth/Firestore response cache, no admin-only chunks, and no synthetic actor/production values in cached text resources. Partial records expose no plaintext health field names. Only static shell resources/font caches are used.

First-time test uses a freshly created browser profile that previously loaded only the unauthenticated static shell, never an approved actor bootstrap: offline intake denied with first-setup copy. A truly empty device with no downloaded app shell cannot render this website at all while offline; the browser supplies its offline page. No fake anonymous actor/bootstrap or offline registration is supplied.

No Rules or role-access expansion; no migration, historical recalculation, health-score logic change, credential duplication, support delivery, limiter correction or cloud mutation.
