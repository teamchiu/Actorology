# Endpoint Ordering Re-Audit

## Static control-flow result

`PASS`

The `/me/daily-check` request is authenticated by the global middleware before the router. The route then checks approved actor role and project membership, reads and validates required service consent, resolves the Legacy document, and follows one of two paths.

### New Legacy write path

1. `normalizeDailyAnswers` performs Legacy validation.
2. History and health reads complete.
3. Metrics are computed.
4. `await db().runTransaction(...)` reads the Legacy target and stages `tx.create` when absent.
5. The awaited transaction must resolve.
6. Any transaction-returned existing record is checked for valid Legacy metrics.
7. `await runCanonicalAfterLegacySuccess()` invokes the Candidate.
8. The pre-existing Legacy public response contract is returned.

An exception from validation, prerequisite reads, metrics construction or the awaited transaction is caught only by the route's outer catch and forwarded to error middleware. It cannot advance to the Canonical call.

### Previously committed Legacy path

The initial Legacy read must return an existing record and `assertExistingCheckinValid` must confirm its metrics before Canonical invocation. This path relies on a previously successful Legacy commit; it does not claim a new transaction occurred in the current request.

## Exhaustive call-site audit

- Runtime import sites for `coordinateEmulatorCanonicalWrite`: one.
- Runtime invocation sites: one, inside `runCanonicalAfterLegacySuccess`.
- Invocation is awaited.
- Both callers await the helper and are located after Legacy success evidence.
- No invocation exists in an early-return path, catch, `finally`, callback, detached promise or alternate route branch.
- Canonical client errors return before the Legacy response; internal Canonical errors preserve the committed Legacy response and emit reconciliation evidence.

Therefore no path permits Candidate invocation before accepted Legacy state.

