# Provider Matrix Independent Evidence

Status: **PASS**

The auditor inspected the target-commit source and independently reran the
focused Vitest files: 2 files, 9 tests, all passed.

| Probe | Condition | Verified result |
| --- | --- | --- |
| C0-AUD-01 | Pilot + key + non-emulator | `ReCaptchaEnterpriseProvider` |
| C0-AUD-02 | Non-Pilot + key + non-emulator | `ReCaptchaV3Provider` |
| C0-AUD-03 | No key | App Check initialization 0 |
| C0-AUD-04 | Emulator | Production provider initialization 0 |
| C0-AUD-05 | Pilot production | Debug token 0 |

Both providers are imported. Selection remains inside the existing
`typeof window !== 'undefined' && appCheckSiteKey && !useEmulator` boundary,
and `isTokenAutoRefreshEnabled: true` remains set.

The provider test mocks Firebase constructors and token calls but imports and
executes the real `src/firebase/config.ts` module, so its mode/key/emulator/debug
branches and call arguments are not reimplemented in the mock. The API test
mock's added `auth.currentUser` shape is test-only and is required only to load
the unchanged API client. These mocks do not prove a hosted SDK exchange; that
network behavior is explicitly outside this audit and does not create a false
claim of external readiness.
