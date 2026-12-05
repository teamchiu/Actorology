# Integrated product audit

Fresh symbolic/body review covered `MorningCheckPage`, `submitMorningCheck`, `getMorningServerDate`, `useOfflineQueueStore`, `dailyCheckId`, `decideDailyCheckStorage`; targeted route/normalizer, encryption, Home/History, PWA, App Check and auth source reads supplemented them. Prior report labels were not used as current acceptance.

Canonical Morning source selects ASDC-Q-0.1 from the frozen registry. Exactly 10 mappings match the requested contract: ASDC-SLP-01/02, FAT-01, PHY-01, PSY-01, GLB-01, SUP-01, PHY-02, SUP-02/03. APEX-LOAD-01 is excluded. Body-region ANSWERED remains rejected; no invented dictionary. All ten frozen fields have `requiredForSubmission=false`; omission must not be confused with invalid missing-code input.

Actor Home is status/date-only. Morning has four steps, selection state, focus on heading, progress, optional support details and review. Support YES records status/note; NO removes details. Completion text distinguishes local encrypted pending from verified server acknowledgement. No delivery/acknowledgement claim, score, risk, ranking or medical interpretation is added to the reviewed actor path.

Online submission: snapshot/revision guard → encrypted draft flush → fresh actor-context verification → fresh server date → crossover review → existing-record read → shared HTTP submission/identity verification → matching-revision acknowledgement for newly created records. Existing submitted record is immutable; new edits are retained with explicit notice.

Offline submission: encrypted completed queue, no server-completed claim; restart restores pending. Reconnect verifies current authorization and server date before normal HTTP submission. Membership/consent revocation prevents POST and retains encrypted answers. Mismatched successful responses are rejected before queue ACK, successful cache or draft clearing.

## Blocking / incomplete evidence

1. **HTTP-CONVERGENCE-001:** fresh 20-way run 2 returned 1×200 and 19×500. Counts remained authority=1/candidate=1, but the required zero-500 convergence condition failed. No correction or retry-to-PASS was performed.
2. **DATE-REVIEW-001:** `src/stores/useOfflineQueueStore.ts:132` gets current server date and line 135 submits directly; it never compares queued local UX date to that date or persists/checks the online `crossoverReviewed` acknowledgement. Online `MorningCheckPage.tsx:89` explicitly rechecks crossover. This is a code-proven automatic date-reassignment path; actual wrong-day historical data is NOT claimed. No dedicated delayed-date-crossing browser acceptance was available/run. The audit's no-silent-wrong-day requirement is not established; separate correction/policy gate must decide and test an informed rollover boundary without changing server date authority.
3. **FIRST-USE-001:** existing cold `first-time` scenario first downloads the unauthenticated shell online (`actor-cold-offline.spec.ts:99`), then reopens offline. It proves no prior actor bootstrap, not an entirely empty profile whose network is unavailable from the outset. Such a profile has no application assets and cannot display in-app first-setup copy. Strict requested acceptance remains unproven; specify the installed/downloaded-shell precondition separately, not fabricated actor authorization.
4. **UX-EVIDENCE-001:** all four widths are exercised for Home/blocked/Sleep/review, but complete clipping/CTA/focus/error checks across every Morning state at every width and real-emulator History navigation are not covered by the current suites. Do not promote partial UI coverage into full field/mobile acceptance.

History code queries authenticated UID+production, limits to 28, filters identity/date and renders dates only. Real-emulator Home completion passed; a real History navigation acceptance is not claimed.

Smallest future boundary: separately authorize HTTP failure-origin diagnosis/correction, queue rollover acknowledgement and focused acceptance coverage. Preserve transaction/storage modes, existing records, server KST authority, immutable records, authority-before-candidate, Rules and App Check. No fix in this audit.
