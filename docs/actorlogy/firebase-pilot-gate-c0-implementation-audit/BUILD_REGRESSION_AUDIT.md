# Build and Regression Audit

Status: **PASS**

| Command / suite | Result |
| --- | --- |
| Focused provider + API client | 2 files, 9 passed |
| Local replay/security group | 6 files, 61 passed, 33 skipped |
| Official Pilot readiness local | 3 files, 30 passed |
| Preproduction Functions emulator | 1 file, 14 passed |
| Preproduction Rules emulator | 1 file, 7 passed |
| Canonical-write emulator | 1 file, 38 passed |
| `npm test` | 38 files passed, 1 skipped; 338 passed, 40 skipped |
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm --prefix functions run build` | PASS |
| `tsc -b` | PASS |
| `vite build --mode pilot` | PASS |

The full test count exactly matches the expected 338 passed / 40 skipped
baseline. The only build notice was the non-blocking stale Browserslist data
notice; no dependency update was authorized or performed.

The emulator runs also reported an outdated `firebase-functions` dependency,
a metadata lookup fetch warning, and Firestore emulator SIGKILL messages during
shutdown. Each script completed successfully with exit code 0 before shutdown;
functional assertion failures were zero. No dependency change was authorized.

Pilot artifacts contain `actorlogy-pilot-kr-01` and the approved App ID,
exclude `team-chiu-os`, and contain no Enterprise site key literal. The default
build also passes and the v3 source path remains present for non-Pilot modes.
