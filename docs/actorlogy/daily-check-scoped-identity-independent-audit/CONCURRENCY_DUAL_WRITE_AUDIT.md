# Independent Daily Check Implementation / Security Audit

Audit-only, uncommitted evidence. Synthetic/local validation only. No functional edits, Manifest pin updates, stage, commit, cloud changes, migration or deployment. Latest user audit instruction is the task-specific authority; historical approvals do not expand it.

SAME_IDENTITY_DUAL_WRITE = NOT_FOUND for authoritative server records under reviewed Functions paths. Both legacy and exact dc2 existence/production checks determining writes are repeated inside the same Firestore transaction; tx.create chooses exactly one target. If two old/new requests initially read absence, one commits; other's transaction retries on changed read version and re-decides existing or rejection. Existing fast-return does not write another authoritative record. Rejected paths do not call candidate.

20 capable requests, real 20-request transaction contention, and 20 mixed old/new requests independently pass existing emulator suites. 12 serialized mode/capability orderings independently probed. legacy P1 + dc2 P2 is permitted because logical production differs. Same-production duplicate state is rejected, not repaired. No other active checkins writer found; deprecated browser writer unreachable and Rules denied.

Scope distinction: authoritative server dual-write invariant holds; local encrypted-draft first-key concurrency is a separate confirmed failure below.

## DC-AUDIT-001 — High: concurrent first-key creation loses encrypted draft

CONFIRMED, pre-existing at HEAD. `src/utils/encryptedQueueStorage.ts:getOrCreateKey` (line 63) reads a missing key in a readonly transaction, generates a new key outside it, then independently overwrites the keys store. Two writers can use different keys; only the last key is retained. `persistEncryptedQueueItem` (line 82) stores both ciphertexts. `loadEncryptedQueue` catches failed decrypt and deletes the affected row (line 132). Caller `useOfflineQueueStore/enqueue` has no per-user key-initialization serialization; concurrent calls/tabs are possible.

Independent actual Edge / native IndexedDB observations, twice: rows before load = 2; loaded = 1; rows after load = 1; surviving production = B. Expected = 2 intact readable drafts. This is not an infrastructure flake. The observation command exited 0 because it successfully observed the state; its functional acceptance verdict is FAIL. Source/crypto/IndexedDB were not mocked. Fresh isolated localhost browser context used only synthetic IDs. Reproduction command is embedded in the JSON artifact.

The key creation and failed-decryption deletion code are unchanged from HEAD (direct comparison), so this is not attributed to the new identity patch. Nevertheless current candidate uses this storage helper and the final audit request requires blocking on discovered functional defects. Existing single-draft browser E2E does not cover this race. No repair attempted.

Smallest future correction boundary: separately authorized atomic/rechecked per-user key creation plus focused concurrent encrypted-draft persistence regression. No migration, Rules or cloud change is implied. No submitted server record is lost by this probe; the lost item is an unsubmitted local draft.

