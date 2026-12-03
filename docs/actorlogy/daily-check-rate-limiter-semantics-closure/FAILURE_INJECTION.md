# Failure-injection matrix — design outcomes

| Injection | Safe required result | Current candidate status |
|---|---|---|
| Before permit create | No permit; internal/retryable failure | Abstract model only. |
| After create before response | Read back same authenticated logical claim; no second charge | UNPROVEN: stable key absent. |
| During lock create | No false 429 unless confirmed full slots/lock | UNPROVEN: lock protocol absent. |
| After lock create before response | Reconcile lock epoch, no extension from retry | UNPROVEN. |
| During lookup | Internal failure, never quota conclusion | Model rule specified; adapter unproved. |
| During retry | Same owner/generation reconciliation or explicit unknown | UNPROVEN. |

`ALREADY_EXISTS` is a confirmed conflict, not a transient `UNAVAILABLE`. An ambiguous transport result is neither. The model deliberately does not convert ambiguous errors into 429 or silent success.

The follow-up executable covers all six named injection points. Before-create, lookup and retry failures spend no new permit and output `INTERNAL_FAILURE`. A committed create with lost response outputs `UNKNOWN` and reconciles the exact owned slot. For an already-elected immutable lock cycle, during-create failure records no lock event; after-create acknowledgement loss records one event and read-back finds that same event. The last two are narrow single-cycle proofs: election, renewal and window crossover remain UNPROVEN. No lock schema or runtime recovery algorithm is frozen.
