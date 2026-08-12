# Step 2F Final Limitations

## Final disposition

`STEP 2F FINAL ACCEPTANCE BLOCKED`

`NOT ELIGIBLE FOR STEP 2G PRE-PRODUCTION HARDENING DESIGN REVIEW`

## Blocking correction required

EWAA-001 must receive separate Product Owner correction authority. The endpoint must ensure a request that fails legacy validation cannot commit a canonical candidate. Required regression evidence must include valid-canonical/invalid-legacy inputs and prove canonical and legacy counts both remain zero. The correction must preserve the default-OFF, emulator-only, server-authority, idempotency, privacy, frozen-source, UI, Rules, and Firebase boundaries.

## Runtime SHA-256 pins

| File | SHA-256 |
| --- | --- |
| `functions/src/routes/me.ts` | `242ccc0b369fb32b80979f309319e00922d293dc4cfa22fb80678bcd006b83dd` |
| `functions/src/writePath/auditEvent.ts` | `fe0af20bcee73f862a79f3bef17dfea78aabcd258106f78375d1b0bf8644fe86` |
| `functions/src/writePath/canonicalIdempotency.ts` | `d307b0f73cda87ab752402f25ff334b53dbb93a7d7516317279f3ac23608637b` |
| `functions/src/writePath/canonicalValidator.ts` | `dc152dd5aa934592c578766a58175559a066522f3c150e58d364d5eb26250f8b` |
| `functions/src/writePath/canonicalWriteCoordinator.ts` | `f49e8b3457d0e7c7d23c93bb171b85ee3c430f4f071319a8e58d56ed3ae92373` |
| `functions/src/writePath/featureGates.ts` | `63e7f10d2dee0914a08d7f68ec635b0dcc3bc727a1509819eb58e9212d49a479` |
| `functions/src/writePath/reconciliation.ts` | `627d54d8339c537afba329f92224141a4cb6691beafd08842800a249fef7bfe3` |
| `functions/src/writePath/serverAuthorityGate.ts` | `6fa93805a6c8c436421924b5555beff9aea4c8ce22c1399e9e91bdef5e970d0b` |
| `functions/src/writePath/types.ts` | `c65c6baf3aaa728372958d95562d555a3c44f9d0b4c5b58b2367905e66dbd3cc` |
| `functions/src/writePath/__tests__/canonicalWrite.emulator.test.ts` | `7fa1c886b3afa0e60ed727837fed20c8e0f3aaa3763cded2a5c1c1466069ebf1` |

No Functions Runtime file changed after implementation commit `331ac8d` or during the acceptance correction and audit branches.

## Continuing prohibitions

PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE

MIGRATION AUTHORIZATION = NOT ACTIVE

CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

Backfill, deployment, push, production data access, production authentication access, and real-user data use remain prohibited.

