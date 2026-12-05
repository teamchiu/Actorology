# Local Test Results

| Gate | Result |
| --- | --- |
| Step 2L replay/retention/alerts | 30/30 PASS |
| Hosted harness contract | 1/1 PASS; no external execution |
| Step 2I Functions Emulator | 14/14 PASS |
| Step 2I Rules Emulator | 7/7 PASS |
| Step 2F official Emulator | 38/38 PASS on confirmatory rerun |
| Unit | 329 PASS, 40 skipped |
| Lint | PASS |
| Frontend build | PASS |
| Functions build | PASS |

Frozen validators for AMR, ACRDC, AQD, ARRA, Shadow and AWMD passed. Earlier review/implementation validators that intentionally pin pre-Step-2L runtime reject the authorized diff and are recorded as `NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2L_IMPLEMENTATION`; none was modified.
