# Independent Daily Check Implementation / Security Audit

Audit-only, uncommitted evidence. Synthetic/local validation only. No functional edits, Manifest pin updates, stage, commit, cloud changes, migration or deployment. Latest user audit instruction is the task-specific authority; historical approvals do not expand it.

submitDailyCheck checks success===true, exact userId/productionId, valid calendar response date, matching metrics.date and current unlocked auth session before returning. completeCheckin and flushQueue share this guard; cache uses verified server response date. Online draft/session revision prevents delayed success after scope changes; encrypted queue ack is IV-revision-bound.

503 CLIENT_UPGRADE_REQUIRED is machine-readable and not success. Online path leaves volatile draft/error, does not cache/enqueue completion; queue retains encrypted draft. apiClient performs one fetch and throws on non-OK. flushQueue iterates finite snapshot once and continues on 429/5xx; no self-rescheduling or recursive retry. useOfflineSync triggers online/unlock, not an interval; Workbox runtime caching is fonts-only, no API background-sync plugin. Event/user-triggered retries are possible, not an uncontrolled tight loop. Dedicated upgrade UX remains limited.

422 collision/identity mismatch: no success cache; queue retains draft. Online 422 displays error, no completion. 429: no completion/cache; existing encrypted draft preserved; creation path asserts limiter before tx.create. Limiter is 12 actor requests/hour, 15-min lockout; valid existing returns occur before limiter, so 200/429 distribution varies without unsafe write ordering.

Offline UI is queued/incomplete, not server-complete. Queue contains encrypted payload with plaintext routing metadata, no plaintext health-answer duplication found. Volatile draft store is memory-only. TTL/overflow can intentionally expire drafts; decryption failure deletion is harmful in DC-AUDIT-001.

## DC-AUDIT-001 — High: concurrent first-key creation loses encrypted draft

CONFIRMED, pre-existing at HEAD. `src/utils/encryptedQueueStorage.ts:getOrCreateKey` (line 63) reads a missing key in a readonly transaction, generates a new key outside it, then independently overwrites the keys store. Two writers can use different keys; only the last key is retained. `persistEncryptedQueueItem` (line 82) stores both ciphertexts. `loadEncryptedQueue` catches failed decrypt and deletes the affected row (line 132). Caller `useOfflineQueueStore/enqueue` has no per-user key-initialization serialization; concurrent calls/tabs are possible.

Independent actual Edge / native IndexedDB observations, twice: rows before load = 2; loaded = 1; rows after load = 1; surviving production = B. Expected = 2 intact readable drafts. This is not an infrastructure flake. The observation command exited 0 because it successfully observed the state; its functional acceptance verdict is FAIL. Source/crypto/IndexedDB were not mocked. Fresh isolated localhost browser context used only synthetic IDs. Reproduction command is embedded in the JSON artifact.

The key creation and failed-decryption deletion code are unchanged from HEAD (direct comparison), so this is not attributed to the new identity patch. Nevertheless current candidate uses this storage helper and the final audit request requires blocking on discovered functional defects. Existing single-draft browser E2E does not cover this race. No repair attempted.

Smallest future correction boundary: separately authorized atomic/rechecked per-user key creation plus focused concurrent encrypted-draft persistence regression. No migration, Rules or cloud change is implied. No submitted server record is lost by this probe; the lost item is an unsubmitted local draft.

