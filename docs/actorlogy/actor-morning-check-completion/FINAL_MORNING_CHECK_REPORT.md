# Actor Morning Check — final local report

Outcome: canonical intake, encrypted partial persistence, warm-session offline
completion and real server sync implemented and verified. **Overall end-to-end
acceptance remains BLOCKED by offline cold-start acceptance.** No deployment,
activation, Manifest reconciliation, staging or commit was performed.

Branch `fix/daily-check-encryption-key-init-race-v0.1`; HEAD unchanged:
`f39312e9487a78bc9e785c6dd564a31731c585d2`. Evidence uses only synthetic actors.

## Required 38-part report

1. **Canonical Morning 10 Questions:** exactly ASDC 10; APEX excluded; AMR/AQD frozen.
2. **Input Contract:** versioned ANSWERED/MISSING envelopes; optional fields stay absent.
3. **Server Validation:** strict field/type/range/enum/missing/note/support checks; invalid input zero downstream writes.
4. **Sleep UX:** exact integer minutes; hour shortcuts, slider and minute adjustment; quality 1–5.
5. **Condition UX:** four independent 0–10 questions with approved anchors, not legacy conversion.
6. **Support UX:** YES conditional optional detail; NO hides detail; capture only.
7. **Body Region UX:** answered selection blocked because approved dictionary is empty; no invented codes/aliases.
8. **Review UX:** sleep, condition response count, support state and edit; no medical summary or score.
9. **Partial Draft Persistence:** separate versioned IndexedDB ciphertext; immediate async saves and supplemental flush.
10. **Draft Encryption:** existing actor AES-GCM/non-extractable/convergent key primitives; no plaintext fallback.
11. **Draft Reload:** actual page reload and Edge process restart restore PASS; offline cold app reload BLOCKED.
12. **Draft Scope Isolation:** actor/production mismatch never applied; revision-matched ACK; browser crypto probes PASS.
13. **Date Crossover Safety:** old/unknown date requires review; freshly changed server day is rechecked before POST; no automatic partial submit.
14. **Offline Completion:** encrypted completed queue, explicitly pending; storage failure cannot claim success.
15. **Offline Sync:** real POST/Firestore record and queue/partial cleanup PASS, not mocked final transport.
16. **Error Retention:** 429/422/503/500, network and identity failures retain partial; existing immutable record does not discard new changes.
17. **Actor Home Integration:** start/draft/pending/syncing/submitted/retry/unknown presentations; no false completion from confirmed absence.
18. **History:** same actor/production, newest 28 dates through existing approved index; no health metrics.
19. **Mobile Visual Consistency:** shared actor primitives; 360/390/393/430 no overflow; six synthetic screenshots.
20. **Accessibility:** >=48px choice targets, labels/legends, aria-pressed, focus/error semantics, reduced motion; complete assistive-tech audit not performed.
21. **Human 30-Second Target:** low-tap design only; HUMAN TIMING NOT YET FIELD VERIFIED.
22. **Real Emulator Happy Path:** integration 6 PASS, including zero-write invalid cases and legacy historical-sample separation; real browser YES-support PASS.
23. **Real Emulator Offline Path:** warm session complete → encrypted queue → reconnect → actual server sync PASS; cold-offline app startup explicitly BLOCKED.
24. **Browser E2E:** final 9 PASS / 0 retries: 2 REAL_EMULATOR, 6 isolated SYNTHETIC_MOCK, 1 UI_ONLY. Cold-start diagnostic failure is not re-labelled PASS.
25. **Focused Tests:** 8 files / 90 PASS: intake, partial state, Morning client, identity/response/storage modes, key safety and smoke.
26. **Full Unit Tests:** final 51 files PASS, 9 files skipped; 449 tests PASS, 75 skipped, 0 FAIL. Emulator/browser skips do not prove E2E.
27. **Lint:** PASS, exit 0.
28. **Build:** PASS, exit 0; existing Browserslist freshness warning remains; no dependency update.
29. **Functions TypeScript:** noEmit PASS, exit 0; emulator builds disposable output, not frozen functions/lib.
30. **git diff --check:** PASS, exit 0; existing LF/CRLF warnings are not hidden; staged files zero.
31. **Backend Contract Drift:** explicitly authorized Morning branch and serverDate added; old six-answer contract, storage decisions, limiter and candidate ordering retained. Mixed Morning history excluded from legacy sample count without formula edits.
32. **Privacy Boundary Drift:** no Rules/App Check/IAM/env/package/config/Manifest/frozen-source drift from sprint start; no new Production access, staff exposure, alerts, migration or real actor access.
33. **Files Changed:** 15 existing files changed, 13 implementation/test/harness files added, 7 evidence docs and 6 screenshots added; exact inventory below. Unrelated dirty files retained.
34. **Remaining Actor UX Limitations:** cold-offline reload/start acceptance, physical-device/assistive-tech testing, human timing, body dictionary authorization, and exceptional lost-key recovery. Korean Morning copy; no claim that English intake is localized or that legacy analytical screens consume new fields.
35. **Support Delivery Status:** SUPPORT REQUEST CAPTURE IMPLEMENTED; SUPPORT DELIVERY = FOLLOW-UP RELEASE BLOCKER. No delivery/acknowledgement invented.
36. **Rate Limiter Blocker Status:** UNRESOLVED SEPARATE RELEASE BLOCKER; no limiter/retry/timeout/concurrency change or 20-request stress run.
37. **Remaining Pilot Release Blockers:** complete offline app-shell/approved-profile restoration, support delivery, unresolved limiter stress, and separately required governance/security/Hosted E2E/deployment authorization. This sprint does not certify full app/Pilot readiness.
38. **Morning Check Verdict:** BLOCKED for complete end-to-end acceptance, despite passing implemented intake/storage/warm-sync paths.

## Commands actually run — final results

| Command | Result |
| --- | --- |
| `npm.cmd test -- --maxWorkers=2` | 449 PASS / 75 skipped / 0 FAIL |
| focused `npm.cmd test -- --maxWorkers=2` with the 8 named unit files below | 90 PASS |
| `npm.cmd run lint` | PASS |
| `npm.cmd run build` | PASS |
| `node node_modules/typescript/bin/tsc --project functions/tsconfig.json --noEmit` | PASS |
| `node scripts/daily-check-emulator-run.mjs --morning` | 6 PASS |
| `node scripts/daily-check-emulator-run.mjs --morning-browser` | final 9 PASS; offline cold-start boundary fails intentionally and is recorded BLOCKED |
| `node scripts/daily-check-emulator-run.mjs --compat --nonstress` | 4 PASS / 1 explicitly filtered stress test |
| `node scripts/daily-check-emulator-run.mjs --rolling --nonstress` | 5 PASS / 1 explicitly filtered stress test |
| `git diff --check` | PASS |
| `git diff --cached --name-only` | empty |
| `git branch --show-current`, `git rev-parse HEAD` | baseline unchanged |

The opt-in runner filter `--testNamePattern=^(?!.*concurrent).*$` excludes the
existing 20-request tests explicitly; it never changes their assertions/timeouts.
Default runner behavior remains unchanged. Focused unit files: morningIntake,
morningCheckClient, morningDraftState, dailyCheckResponseIdentity, dailyCheckIdentity,
dailyCheckStorageMode, encryptedQueueKeySafety and smoke.

Earlier failures retained in evidence: initial smoke did not await the step transition;
updated to await its actual progressbar. Initial default re-export failed the Fast
Refresh lint rule; replaced with a component import/default export. Early browser
CORS/boot/live-edit failures are documented in ACTUAL_EMULATOR_E2E.md. Final tests
do not excuse the cold-offline gap or historical limiter failure as infrastructure flake.

## Scope / file inventory

Start snapshot hash audit: 545 existing files; 15 scoped existing files changed,
530 unchanged. This comparison is to the actual dirty sprint-start worktree, NOT
an inaccurate claim that the whole repository equals HEAD. Existing `.env.example`,
middleware, Firebase config, dependency/config/Rules files, Manifest and frozen
shared/generated source hashes remain at the start snapshot.

Existing files changed in THIS sprint:

- functions/src/routes/me.ts
- scripts/daily-check-emulator-run.mjs
- src/__tests__/actorPilotUx.test.tsx
- src/__tests__/dailyCheckOnlineIdentity.test.tsx
- src/__tests__/smoke.test.tsx
- src/components/actor/actor-pilot.css
- src/components/actor/ActorSubmissionState.tsx
- src/components/dashboard/TodayDashboard.tsx
- src/routes/me/checkin.tsx
- src/routes/me/flow.tsx
- src/services/checkinSubmission.ts
- src/services/firebaseService.ts
- src/setupTests.ts
- src/stores/useOfflineQueueStore.ts
- src/utils/encryptedQueueStorage.ts

New implementation / harness / tests:

- functions/src/morningIntake.ts
- src/components/actor/MorningCheckPage.tsx
- src/services/morningCheck.ts
- src/stores/useMorningDraftStore.ts
- src/utils/encryptedMorningDraft.ts
- src/__tests__/morningIntake.test.ts
- src/__tests__/morningDraftState.test.ts
- src/__tests__/morningCheckClient.test.tsx
- tests/morning-check.integration.test.ts
- tests/morning-check.vitest.config.ts
- tests/e2e/morning-check.spec.ts
- tests/e2e/morning-check-isolated.spec.ts
- playwright.morning-check.config.ts

Evidence under this directory: the seven requested Markdown reports plus six
synthetic PNGs named in MOBILE_VISUAL_QA.md. Generated `dist`, emulator logs and
test-results are local test outputs, not staged release artifacts. Disposable
emulator builds and synthetic persistent browser profiles remain temporary local
diagnostic data. No user data was deleted.

Frozen SHA256 pins, unchanged from start:

| Source | SHA256 |
| --- | --- |
| functions/src/scienceEngine.ts | 32ABA07A4E14DD2DFB39B4F9AA794C824DD1F4FD53D715949FD26C99F9B4E73D |
| functions/src/rateLimit.ts | 0C1878C99A1D9FD6420B2C6BB92A678A3F3510AE982DB0780965F7884B6DAB74 |
| functions/src/dailyCheckIdentity.ts | 3102022745F2108D3ECB08603CC4CC5E8F07ABABECB90C009EE450D3BA6F40C0 |
| functions/src/dailyCheckStorageMode.ts | 3BF6649F2FCA22A84C34E6E8B9EC142EA33399B7DFA39B2832789005740DD1EB |
| firestore.rules | 5E25E32FC7E630B5DEE9CD3FA341EB6E11B8391DCE43E20B05256C31EB900F79 |
| storage.rules | 6B50529BDE3379059807D91B7EC7751F75D07107C868233F4BEFB8E0624A5EBA |
| docs/actorlogy/spec-manifest.json | 65AF7F4387013C8AF4198FC040065DEE83A08FB9FF5456291510554089098823 |

## Final gate

ACTOR MORNING CHECK END-TO-END IMPLEMENTATION BLOCKED

CANONICAL MORNING INTAKE = IMPLEMENTED

ENCRYPTED PARTIAL DRAFT = IMPLEMENTED

REAL EMULATOR ACTOR JOURNEY = PASS (warm-session offline completion/sync only)

SUPPORT REQUEST CAPTURE = IMPLEMENTED

SUPPORT DELIVERY = FOLLOW-UP BLOCKER

RATE LIMITER CONTENTION = UNRESOLVED SEPARATE RELEASE BLOCKER

PRODUCTION DEPLOYMENT NOT AUTHORIZED BY THIS SPRINT.
