# Encrypted partial draft contract

`ACTOR_DAILY_CHECK_PARTIAL_V1` is separate from the completed encrypted queue.
One current slot per actor + production + format/version contains an encrypted
instance/revision, Morning version, scope, entered answers, current step,
created/edited timestamps and a non-authoritative local UX date. No tokens,
server-authoritative date claim, score or auth/permission snapshot is stored.

IndexedDB `actorology-morning-partials`, store `drafts`: metadata only identifies
actor/production/revision; payload is AES-GCM ciphertext. Shared actor key in
`actorology-secure-queue/keys` uses the existing non-extractable, existing-key-wins,
transactional re-read/add convergence mechanism. The mechanism itself is unchanged.
No plaintext localStorage/sessionStorage fallback.

Edits and step transitions save asynchronously; visibility/pagehide flush attempts
are supplemental, not the sole persistence mechanism. Storage failure retains
memory and warns; offline completion cannot claim safe storage if flush/enqueue fails.
Per-scope serialization and actor cleanup epochs reject stale logout writes.

Loads verify decrypted format, version, scope and revision. Decryption/key failure
does not delete ciphertext; saving over unreadable ciphertext is rejected. Normal
saves reuse the actor key. Existing partial records require an existing key.
External key loss followed by an unrelated empty-queue hydration is not covered by
the frozen queue primitive's partial-store awareness; no recovery/rotation/migration
claim is made for that exceptional case. Ciphertext remains, but explicit recovery
design is a follow-up constraint, not an excuse to regenerate/decrypt falsely.

Verified new submission clears ONLY its matching revision. Sending a request,
429/422/503/500, network failure or response mismatch never clears the partial.
An idempotent already-submitted record retains newly entered changes and explains
that they were not appended. Failed device cleanup does not turn verified server
success into false network failure; a notice retains the partial.

Logout/account switch explicitly clears that actor's partials before existing key
cleanup. Production changes never apply another production's partial.

Old/unknown server day requires actor review before submitting; partials never
auto-submit on reconnection. Completed queue sync still uses the server-owned date
and its existing policy. No timeout, queue TTL, retry policy or limiter change.

Evidence: real Edge reload + process restart restore; real IndexedDB/non-extractable
key stability; actor/production isolation; stale ACK rejection; corrupt ciphertext
remains after both failed decrypt and replacement attempt. See browser evidence.
