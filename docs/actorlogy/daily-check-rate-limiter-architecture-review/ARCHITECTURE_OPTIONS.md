# Architecture options — design comparison

| Option | Strict limit proven? | Hot doc removed? | 20-way concurrency | Lockout exact? | Request-idempotent? | Migration | Operations | Disposition |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A. Shared transaction + retry/backoff | admission conditional on successful transaction | no | known code-10 failures; extra retries consume 30s budget | yes if transaction succeeds | no | low | low | REJECT as primary correction |
| B. Atomic increment on one doc | no post-increment admission result bound to write | no | still hot write | reset/lock race | no | low–medium | low | REJECT |
| C. Sharded counter | concurrent strict aggregate reservation unproved | yes for writes | improved throughput, aggregate cost | no | no | medium | medium | REJECT without strict reservation layer |
| D. Versioned distributed permit slots | at-most-12 within an immutable generation is plausible; full V1 **unproved** | per-slot writes, but window/lock coordination remains | needs collision/fairness and emulator proof | **unproved** at rollover and re-lock | **unproved** without stable key | high | medium | PREFERRED RESEARCH CANDIDATE; NOT SELECTED |
| E. Append-only events + count query | no: concurrent count/create race | yes | can over-admit | no | only with extra identity | medium | medium | REJECT without serialization |
| F. Dedicated strict limiter service | possible if atomic lease/counter protocol specified; not proven here | yes | potentially strong | requires exact implementation | possible | high | high/new infrastructure | DEFER; no procurement authority |

Symptom masking also rejected: increasing timeout leaves hot document; Functions concurrency 1 does not serialize across instances and penalizes unrelated requests; treating arbitrary ABORTED as 429 lies about policy; aggressive app retries amplify contention; blind increment still writes a hot document and cannot decide strict admission. [Firestore's distributed-counter guidance](https://firebase.google.com/docs/firestore/solutions/counters) explains the throughput/read tradeoff, not strict rate-limit admission. [Atomic increment documentation](https://firebase.google.com/docs/firestore/manage-data/add-data) does not supply a conditional post-increment permit decision.
