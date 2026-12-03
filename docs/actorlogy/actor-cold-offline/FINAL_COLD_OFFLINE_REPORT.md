# Actor Cold-Offline Startup — final local report

Authority: the Product Owner's current Cold-Offline Startup Completion Sprint attachment. Branch `fix/daily-check-encryption-key-init-race-v0.1`; HEAD remains `f39312e9487a78bc9e785c6dd564a31731c585d2`. No stage, commit, Manifest update or external mutation.

1. **Existing PWA Stack** — Existing Vite/VitePWA/Workbox generated worker reused; no package/dependency change.
2. **App Shell Cache Strategy** — Static shell/actor chunks/shared JS/CSS/icons, navigation fallback; staff/admin-only chunks excluded. Production build precache: 25 manifest entries, approximately 1297 KiB. No API or POST cache.
3. **Offline Bootstrap Contract** — `ACTOR_OFFLINE_BOOTSTRAP_V1`, encrypted minimal metadata using the existing actor key. See OFFLINE_BOOTSTRAP_CONTRACT.md.
4. **Offline Authorization Boundary** — Prior verified continuity only, never current/new server authority. Source explicitly distinguishes OFFLINE_VERIFIED_CONTEXT and ONLINE_SERVER_VERIFIED_NOW.
5. **Cached Actor Identity** — Exact persisted Firebase UID plus matching decrypted envelope; no synthetic User created by application code.
6. **Cached Production Context** — One previously server-verified production, optional authorized label. No arbitrary offline switching.
7. **Cached Consent Capability** — Verified v1 capability only; current server consent is re-read before sync, including revoked/invalid flags.
8. **First-Time Offline Device** — No verified envelope: intake blocked and first-setup copy shown on a cached unauthenticated shell. A completely empty offline device has no website assets and receives the browser's offline page, not fabricated access.
9. **Cold-Offline Home** — PASS: actual Edge persistent profile closed/reopened offline; actor Home and verified production render without network deadlock.
10. **Cold-Offline New Morning** — PASS: new local intake starts offline; local UX date is not server identity.
11. **Cold-Offline Draft Resume** — PASS: separately created online partial cold-restores exact synthetic answer offline.
12. **Cold-Offline Completion** — PASS: encrypted pending only, no submitted claim before server ACK.
13. **Pending Restore After Browser Restart** — PASS: separate cold-pending journey; queue and partial survive full persistent-context restart while still offline.
14. **Reconnect Authorization** — PASS: token refresh and server-only actor approval, membership, consent, active-production checks before the normal POST. Backend authorization remains in force.
15. **Server Date Reconciliation** — Existing window endpoint resolves authoritative KST date; successful response must match that date, actor, production, metrics.date and Morning version. Server still ignores queued local date for identity.
16. **Real Emulator Sync** — Three REAL_BROWSER_REAL_EMULATOR positive journeys: each exactly 1 authoritative record + 1 candidate, authoritative-first timestamps, one HTTP 200, matching partial/queue cleared, Home submitted. Explicit demo-only Canonical fixture attached to real POST; final HTTP response not mocked.
17. **Membership Revocation Test** — REAL_BROWSER_REAL_EMULATOR PASS: membership revoked while actor remains offline before local completion; fresh preflight rejects, POST/write/candidate 0; encrypted answers retained.
18. **Consent Revocation Test** — REAL_BROWSER_REAL_EMULATOR PASS: same timing/boundary, consent revoked; POST/write/candidate 0, answers retained.
19. **429 Reconnect Behavior** — SYNTHETIC_MOCK PASS: pending and partial retained, no false completion, no downstream records.
20. **503 Reconnect Behavior** — SYNTHETIC_MOCK PASS: same safety result.
21. **500 Reconnect Behavior** — SYNTHETIC_MOCK PASS: same safety result.
22. **Identity Mismatch Behavior** — SYNTHETIC_MOCK PASS: wrong-production success response is rejected; no cache/ACK as another production.
23. **Service Worker Update Safety** — PASS: synthetic local static-update 503 retains old shell/partial; actual new generated shell waits while old form is active, then cold restart activates version 2 and restores partial. No forced actor reload or local wipe.
24. **Cache Storage Privacy** — Actual URL/content inspection PASS: static-only, no API/Auth/Firestore health responses or synthetic actor/production values; admin-only chunks absent.
25. **IndexedDB Privacy** — Actual browser inspection PASS: nonextractable AES-GCM key; envelope decrypts to only the seven approved metadata fields; partial/queue health payload remains encrypted. No new custom ID/refresh/App Check token copy. Firebase SDK persistence remains separate.
26. **Mobile Rendering** — PASS at 360/390/393/430 px for cold Home and blocked states; no horizontal overflow, primary controls at least 44 px. Existing Actor Pilot visual system preserved.
27. **Real Browser Cold Start** — PASS: browser context/process closed and relaunched; network blocked before opening Actorlogy. Final measured Home render 585–1123 ms, navigation 80–189 ms; diagnostics, not SLA.
28. **Real Browser Offline Reload** — PASS: exact partial after offline reload; failed worker update also retains the partial.
29. **Real Browser Reconnect** — PASS: same logical journeys reconnect to real local emulators and show submitted only after verified response. Mocked probes are explicitly separate.
30. **Focused Tests** — 126 PASS / 10 files, UNIT/DOM synthetic tests covering bootstrap, Morning intake/draft/client, identity/response, storage mode, key safety, actor UX and existing security contract. No SKIP in this focused run.
31. **Full Unit Tests** — 463 PASS / 76 SKIP, 52 passing + 10 skipped files, 539 total. SKIP is not PASS; dedicated emulator/Playwright cases are not claimed from this unit run.
32. **Lint** — PASS, final run zero errors/warnings.
33. **Build** — PASS: TypeScript build + production Vite/PWA build. Existing Browserslist-age advisory remains; dependencies were not changed to silence it.
34. **Functions TypeScript** — PASS: `--noEmit`; disposable emulator builds also passed. Existing functions/lib outputs not overwritten.
35. **git diff --check** — PASS. Windows LF/CRLF notices are informational; no whitespace errors.
36. **Protected File Drift** — PASS: 440 pre-sprint files hashed; 425 unchanged and exactly 15 authorized existing-file edits. Limiter, identity/storage mode, science, service-consent contract, Rules, App Check config, crypto key primitive, Manifest, dependencies and Firebase config unchanged. Preexisting .env.example matches the prior/current pin. Full before/after ledger: artifacts/actor-cold-offline/local-hash-audit.json.
37. **Files Changed** — 15 existing + 6 new implementation/test/harness paths, 6 documents, 4 screenshots and 2 evidence JSON files. Exact implementation list below. Existing unrelated dirty files retained; staged files=0; HEAD unchanged.
38. **Remaining Offline Limitations** — Requires a previously downloaded app shell, persisted Firebase identity, readable key/envelope and one previously verified production. Empty devices, cleared/evicted storage, missing key or incompatible/corrupt envelope require online/policy-approved recovery. No fabricated registration, guessed migration, current offline authorization, or new expiry/recovery policy. Browser-native process restart/offline simulation is local Edge acceptance, not every mobile OS's installed-PWA lifecycle certification.
39. **Remaining Actor Product Limitations** — TEAM CHIU notification/delivery/acknowledgement remains unimplemented; recording support is not delivery. Body-region ANSWERED input and unvalidated scores/predictions remain governed/blocked.
40. **Remaining Pilot Release Blockers** — Rate-limiter contention remains separate and unchanged; support delivery remains follow-up. Hosted App Check, production data/activation and deployment need their separate governed review/authorization and acceptance. Local PASS does not grant them.
41. **Cold-Offline Verdict** — PASS for the authorized local/synthetic boundary. No stage/commit/deploy/cloud mutation. This does not assert full production or Hosted E2E readiness.

## Commands actually run

- `node scripts/daily-check-emulator-run.mjs --cold-browser` — final 17 PASS / 0 FAIL / 0 SKIP; retries 0. Earlier failures and their exact harness corrections are retained in COLD_START_E2E.md.
- `npm.cmd test -- --maxWorkers=2` — final 463 PASS / 76 SKIP, exit 0.
- `npm.cmd test -- --maxWorkers=2 src/__tests__/actorOfflineBootstrap.test.ts src/__tests__/morningCheckClient.test.tsx src/__tests__/morningDraftState.test.ts src/__tests__/morningIntake.test.ts src/__tests__/dailyCheckResponseIdentity.test.ts src/__tests__/dailyCheckIdentity.test.ts src/__tests__/dailyCheckStorageMode.test.ts src/__tests__/encryptedQueueKeySafety.test.ts src/__tests__/actorPilotUx.test.tsx src/__tests__/secure.test.ts` — final 126 PASS, exit 0.
- `npm.cmd run lint` — final exit 0, no warnings/errors.
- `npm.cmd run build` — final exit 0, generated PWA inspected.
- `node node_modules/typescript/bin/tsc --project functions/tsconfig.json --noEmit` — exit 0.
- `git diff --check`, `git diff --cached --name-only`, `git rev-parse HEAD`, SHA-256 readbacks — PASS, zero staged paths, expected HEAD.

Earlier focused/unit failures are not hidden: the added preflight initially bypassed the unit date mock's exported binding (fixed call boundary), a circular partial mock captured the wrong save binding (fixed test isolation), and the first full run exposed an extra optional `undefined` argument on the legacy queue call (restored the exact one-argument legacy call; tests were not weakened). Final clean reruns supersede those failed attempts, not reclassify them as flakes. No 20-request limiter stress was rerun or claimed resolved.

## Exact implementation/test/harness paths

Existing edited paths:

- scripts/daily-check-emulator-run.mjs
- src/App.tsx
- src/components/actor/ActorPrimitives.tsx
- src/components/actor/MorningCheckPage.tsx
- src/components/dashboard/TodayDashboard.tsx
- src/components/ui/AppUpdatePrompt.tsx
- src/hooks/useOfflineSync.ts
- src/routes/me/flow.tsx
- src/services/checkinSubmission.ts
- src/services/morningCheck.ts
- src/setupTests.ts
- src/stores/useAuthStore.ts
- src/stores/useOfflineQueueStore.ts
- src/utils/encryptedMorningDraft.ts
- vite.config.ts

New paths:

- scripts/actor-cold-offline-preview.mjs
- playwright.actor-cold-offline.config.ts
- src/__tests__/actorOfflineBootstrap.test.ts
- src/services/actorBootstrap.ts
- src/utils/encryptedActorBootstrap.ts
- tests/e2e/actor-cold-offline.spec.ts

Six requested documents and four synthetic screenshots are in this directory. Browser JSON and hash ledger are in artifacts/actor-cold-offline/. Normal ignored dist/test-result outputs are generated test/build products, not source promotion. No Serena or Codex memory was written.

ACTOR COLD-OFFLINE STARTUP IMPLEMENTATION PASS

COLD OFFLINE APP SHELL = PASS

COLD OFFLINE MORNING START = PASS

ENCRYPTED PARTIAL COLD RESTORE = PASS

OFFLINE PENDING COLD RESTORE = PASS

RECONNECT REAL EMULATOR SYNC = PASS

CURRENT SERVER AUTHORIZATION RECHECK = PASS

SUPPORT DELIVERY = FOLLOW-UP RELEASE BLOCKER

RATE LIMITER CONTENTION = SEPARATE RELEASE BLOCKER

PRODUCTION DEPLOYMENT NOT AUTHORIZED BY THIS SPRINT
