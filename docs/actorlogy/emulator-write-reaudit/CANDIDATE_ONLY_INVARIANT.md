# CANDIDATE_ONLY Invariant

## Invariant

```text
canonicalCandidateInvocation
requires
legacyTransactionResolvedSuccessfully == true
or
validPreviouslyCommittedLegacyRecord == true
```

For a new submission, Canonical invocation is control-dependent on successful resolution of the awaited Legacy transaction. For the existing-record branch, it is control-dependent on an existing Legacy document whose `metrics` contract is valid.

## Failure-state analysis

| Legacy state | Canonical reachability | Evidence |
|---|---|---|
| Legacy validation rejects | unreachable | independent endpoint: 400, Legacy 0, Canonical 0 |
| Prerequisite Legacy read rejects | unreachable | outer catch precedes Canonical helper |
| Legacy transaction rejects | unreachable | isolated commit-failure probe: invocation 0, store access 0 |
| Transaction finds invalid existing state | unreachable | post-transaction validity assertion throws first |
| Valid committed Legacy | reachable under server emulator gate only | success probes |

Observed `CANDIDATE_ONLY`: **0**.

The reconciliation classifier can label historical input combinations, but it does not authorize deletion, Legacy overwrite, Canonical destructive rewrite, identity rewrite or missing-value inference. `destructiveCompensationAuthorized` remains `false` for every state.

