# Daily Check Scoped Identity Reconciliation

Uncommitted, non-authoritative audit evidence. No source/Manifest pin changes; no stage, commit, deployment, migration or cloud mutation authorized by this report.

696 registered entries inspected; exactly four mismatches, zero missing registered files. All four explained; UNEXPLAINED_MISMATCH count = 0. Pins deliberately unchanged; full Manifest pin integrity is NOT PASS for this working tree.

## 1. src/services/checkinSubmission.ts

- Manifest ID: STEP-2L-SRC-SERVICES-CHECKINSUBMISSION-TS
- Expected SHA-256: `6ba72bdf634a8cdb164558604d3ac506cb5d88380a0c7a5e7d489056a7842040`
- HEAD SHA-256: `6ba72bdf634a8cdb164558604d3ac506cb5d88380a0c7a5e7d489056a7842040`
- Working-tree SHA-256: `3a111f395392650b10d2862d885b32ad78f6cc925cea6551510c556b98efdbf2`
- Git diff: present. Expected equals HEAD; this is not stale committed-code provenance.
- Classification: CURRENT_DAILY_CHECK_INTENDED_CHANGE.
- Evidence: C:/Users/강민균/.codex/sessions/2026/08/30/rollout-2026-08-30T15-34-19-01a05160-460b-7a31-8a73-931d023c1c79.jsonl, line 7757, 2026-09-20T01:24:34.379Z.
- Finding: Daily Check response identity / capability boundary; not App Check mutation.

## 2. src/stores/useOfflineQueueStore.ts

- Manifest ID: STEP-2L-SRC-STORES-USEOFFLINEQUEUESTORE-TS
- Expected SHA-256: `636db3a3c96a6ca0afc14dbf98a85f3ba41297ec54205a239968ee9a79000dcc`
- HEAD SHA-256: `636db3a3c96a6ca0afc14dbf98a85f3ba41297ec54205a239968ee9a79000dcc`
- Working-tree SHA-256: `09fa567a6e3168ad43f46b4a2be2891eca6692b6bc2ada01723ac5c45ac01e02`
- Git diff: present. Expected equals HEAD; this is not stale committed-code provenance.
- Classification: CURRENT_DAILY_CHECK_INTENDED_CHANGE.
- Evidence: C:/Users/강민균/.codex/sessions/2026/08/30/rollout-2026-08-30T15-34-19-01a05160-460b-7a31-8a73-931d023c1c79.jsonl, line 7757, 2026-09-20T01:24:34.379Z.
- Finding: Daily Check revision-bound offline acknowledgement, session checks and authoritative response identity.

## 3. functions/src/middleware.ts

- Manifest ID: STEP-2L-FUNCTIONS-SRC-MIDDLEWARE-TS
- Expected SHA-256: `712179d369b64f4b76884a568a404cd6b92c1d4a36f4a44c94791e500cbc55f9`
- HEAD SHA-256: `712179d369b64f4b76884a568a404cd6b92c1d4a36f4a44c94791e500cbc55f9`
- Working-tree SHA-256: `f22021c4281f5165661df1c57e70bf868bbb1eee1f61b24c74d7b833d4e2dbb2`
- Git diff: present. Expected equals HEAD; this is not stale committed-code provenance.
- Classification: CURRENT_DAILY_CHECK_INTENDED_CHANGE.
- Evidence: C:/Users/강민균/.codex/sessions/2026/08/30/rollout-2026-08-30T15-34-19-01a05160-460b-7a31-8a73-931d023c1c79.jsonl, line 8951, 2026-09-25T10:25:01.458Z.
- Finding: Daily Check conflict/upgrade error mapping only (422 / 503); no auth or App Check middleware change.

## 4. src/firebase/config.ts

- Manifest ID: GATE-C0-IMPLEMENTATION-SRC-FIREBASE-CONFIG-TS
- Expected SHA-256: `727a36df84a826bedf4e189d37c4f2dd15a6aee66294b3f834eee1300a5f3ba5`
- HEAD SHA-256: `727a36df84a826bedf4e189d37c4f2dd15a6aee66294b3f834eee1300a5f3ba5`
- Working-tree SHA-256: `f0525985ca5228e74f444da4a1bf233aa668a96a1fa8d0b70920cb4efd8379c5`
- Git diff: present. Expected equals HEAD; this is not stale committed-code provenance.
- Classification: CURRENT_DAILY_CHECK_INTENDED_CHANGE.
- Evidence: C:/Users/강민균/.codex/sessions/2026/08/30/rollout-2026-08-30T15-34-19-01a05160-460b-7a31-8a73-931d023c1c79.jsonl, line 8990, 2026-09-25T10:26:30.547Z.
- Finding: Daily Check browser-emulator configurable localhost ports only, guarded by !PROD and VITE_USE_EMULATOR. No provider, site key, enforcement or registration change.

Firebase config attribution corrects the earlier unrelated-dirty hypothesis: the exact patch is recorded under the Daily Check Zero-Downtime/Browser E2E request (attachment b08b1fa6-29e1-4b5f-ab75-0e47f8d6ac69). It is local emulator support, not C1C registration. Rehashing is neither required nor authorized here.

