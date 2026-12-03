# Daily Check Scoped Identity Reconciliation

Uncommitted, non-authoritative audit evidence. No source/Manifest pin changes; no stage, commit, deployment, migration or cloud mutation authorized by this report.

functions/src/dailyCheckStorageMode.ts resolves only explicit SCOPED_DC2 or ROLLING_COMPAT; missing/invalid ACTOROLOGY_DAILY_CHECK_STORAGE_MODE resolves LEGACY_COMPAT.

Direct code expression:

```ts
return value === 'SCOPED_DC2' || value === 'ROLLING_COMPAT' ? value : 'LEGACY_COMPAT';
```

Storage mode is selected server-side. daily_check_scoped_identity_v1 is capability only, not authority to select storage mode. Runtime stale-client guard exists. Unit and real local emulator tests confirm missing/invalid mode, capability spoof boundary and rolling compatibility.

firebaseService.saveCheckin production callers/references = 0; static direct-write guard PASS. Classification: DEPRECATE / REMOVE_IN_SEPARATE_GATE. Helper not removed.

No production environment changes, migration or deployment occurred. Safe default is not a claim of zero runtime differences from HEAD and does not establish uninterrupted stale-client UX.

