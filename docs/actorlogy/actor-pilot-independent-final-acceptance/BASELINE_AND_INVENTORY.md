# Independent Actor Pilot acceptance — baseline and inventory

Authority: Product Owner audit attachment 7ba3213c-ca23-4b1b-b7f0-2c25276cf987. Audit date: 2026-10-01. READ / EXECUTE / VERIFY ONLY; no implementation, test correction, timeout, Manifest, activation, stage, commit, cloud or deployment changes.

- Branch: `fix/daily-check-encryption-key-init-race-v0.1`.
- HEAD: `f39312e9487a78bc9e785c6dd564a31731c585d2`.
- Staged: 0. No deletion/reset/checkout/clean/staging command issued.
- Baseline: 1,670 Git-listed paths, including one directory/gitlink; 517 pre-existing changed paths. Full status, name-status, stat, staged output and file SHA-256 ledger: `artifacts/actor-pilot-independent-final-acceptance/baseline.json`.

| Classification | Count |
| --- | ---: |
| INTENDED_ACTOR_PILOT_CHANGE | 74 |
| PREEXISTING_UNRELATED_DIRTY | 31 |
| GENERATED_LOCAL_OUTPUT | 74 |
| EVIDENCE_ONLY | 338 |
| UNEXPLAINED | 0 |

Complete per-file classification, implementation categories and hashes are in `complete-inventory.json` in the audit artifact directory. The 74 implementation/test/harness paths are the union of scoped identity/encryption, Actor UX, Morning intake/drafts, cold-offline and Pilot limiter inventories, checked against current Git-listed paths. Existing `.agents`, `.serena`, `agency-agents`, `.env.example`, Repomix and skills files remain unrelated, not promoted into this implementation.

Manifest: 696 entries; missing 0. Four registered runtime hashes differ: `src/services/checkinSubmission.ts`, `src/stores/useOfflineQueueStore.ts`, `functions/src/middleware.ts`, `src/firebase/config.ts`. The first two include subsequent Morning/authorization changes; the latter two match the prior explained identity/emulator differences. Manifest was NOT edited; exact frozen-registry hash agreement is NOT claimed. New unexplained differences: 0.

Independent historical comparison: cold-offline ledger 440 paths, only `functions/src/routes/me.ts` differs; this is the already authorized Pilot limiter import/conditional. All 9 limiter source/test/harness pins match. Rules, packages/lockfiles, Firebase project configuration, generated registry/contracts and Functions runtime options have no new functional audit drift.

Audit-created collectors/documents are evidence only and are excluded from functional drift. Existing Playwright output cleanup changed/removed three generated `.last-run.json` files; this is explicitly recorded, not counted as source drift. Earlier governance reports/screenshots were output-relocated and remain unchanged.

Collection limitations preserved: initial collector EISDIR on a directory/gitlink; initial output-relocation attempt ENOENT from an absolute path joined twice; initial compiler locator lacked `functions/node_modules/typescript`. No existing required harness or test was repaired. Native/read-only inventory, relative output relocation, and the actual root compiler were used separately; these failed attempts are not PASS results.
