# API Client and Replay Audit

Status: **PASS**

`src/api/apiClient.ts` has the same Git blob at the frozen parent and target.
Direct inspection confirmed that caller-supplied case-insensitive
`X-Firebase-AppCheck` headers are removed, the normal path acquires an SDK
standard token, and only the explicit local test seam can acquire a limited-use
token candidate.

`functions/src/**` diff is zero. Backend middleware still invokes
`verifyToken(token, { consume: true })` for the local replay candidate and
preserves:

- consumed token: `401 APP_CHECK_REPLAY_REJECT`
- IAM failure: `503 APP_CHECK_CONSUMPTION_PERMISSION_DENIED`
- service failure: `503 APP_CHECK_SERVICE_UNAVAILABLE`
- replay activation default: OFF

The broad no-emulator replay/security group passed 61 tests with 33
emulator-dependent tests skipped. Those skipped paths were then exercised by
the official local suites: Pilot readiness 30/30, preproduction Functions
14/14, preproduction Rules 7/7 and canonical write 38/38. Hosted E2E was not
run.
