# Future implementation acceptance plan — not executed

Target **local demo-project Auth/Firestore/Functions emulators only** with disposable synthetic actors/projects, no real names/emails, copied records, health comments, credentials or Production access. Each scenario records precondition, synthetic role/state, action, expected allow/deny, authority/candidate/limiter state, safe logs, teardown and rollback. Unit/model checks, emulator integration, browser/offline E2E and cloud checks are distinct; none is claimed PASS here.

| Test | Preconditions/action | Required result and evidence |
| --- | --- | --- |
| A limiter-only | Fresh synthetic actor, 20 simultaneous same-actor attempts ×≥10 fresh runs | Exactly 12 admitted/8 policy-429 if V1 clarified; 0 500/timeout, no authority/candidate; per-run permit+lock state |
| B different actors | 20 distinct synthetic actors concurrently | 20 independently admitted; no cross-actor state influence |
| C 100-way | Fresh actor, 100 concurrent if locally practical | Exactly 12 admitted/88 policy-429; 0 infrastructure 500/timeout within 30s Function budget; record host limits separately |
| D full HTTP | Authenticated approved actor, verified synthetic production, valid consent; 20 concurrent ×≥10 fresh runs | 0 500/timeout/unexpected 4xx; exactly 1 scoped authority, 1 Canonical candidate, 0 same-identity dual write; 200/429 split may vary due existing-record short circuit |
| E existing HTTP | Seed one immutable scoped authority record, then 20 retries | All match identity and reuse record; no additional limiter permit; no record mutation |
| F unknown outcome | Commit permit, drop response before authority; then resend | One logical permit if idempotency approved; otherwise exact documented V1 behavior; no silent duplicate/candidate-only |
| G threshold | 11→12→13→14 | 12th admitted, 13th 429 with lock, 14th locked 429; count semantics as approved |
| H lock boundary | Last request just before/at/after 15m expiry | no extension while locked; next same-window reject renews; late lock crossing hour respected |
| I window boundary | First-request anchor ±1ms and active/inactive lock | no premature new-window admission; clock source/linearization per approved contract |
| J multi-instance | At least two emulated Function workers where representable; otherwise explicit limitation | same strict global cap; no process-local-only lock assumption |
| K Canonical ordering | Limiter deny/fault, authority success/fault | candidate never precedes accepted authority; CANDIDATE_ONLY 0 |
| L privacy/Rules | Actor A/B, cross-project actor, assigned staff, Production role, malicious capability/request key | server-only limiter access; no actor-to-actor or Production individual-data exposure; no health payload in limiter/logs |
| M full regression | Existing Daily Check scoped/rolling/legacy suites, Rules, unit/lint/TS/build/diff, 32-file baseline review | no unrelated identity/storage/UI/Rules drift; all required suites separately reported |

Applicable synthetic flow inventory: actor login, project selection, Daily Check, offline draft/reconnect and retry, two productions same actor/date, logout/account switch isolation, actor-to-actor and cross-project denial, staff assignment and Production denial, rollback/recovery from unknown outcome. Independent support, intervention/outcome and unrelated UI workflows are out of this limiter correction scope; no E2E claim for them. Every emulator run uses fresh synthetic identities and disposable state, and teardown must verify no residual emulator process or production endpoint.
