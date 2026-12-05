# Generation election and first-admission anchor

Conceptual generation: actor scope, immutable sequence/ID, policy version, windowStart, windowExpiresAt=windowStart+3,600,000. No production or health fields. Generation election linearizes at the atomic create of generation plus the winning attempt's first permit. Losers observe ALREADY_EXISTS, read winner and converge; that expected conflict is not HTTP 500.

Same-time healthy model separates missing-generation reads from election attempts: 20 contenders produce 19 losing elections; 100 produce 99. Exactly one generation is created, and results are 12/8 and 12/88 respectively.

Counterexample `REORDERED_INITIAL_ELECTION`: attemptTime values 1000..1019, highest-time request wins first. The winner anchors at 1019. Every earlier captured attempt is before this windowStart. Admitting them violates the half-open window test; re-capturing violates PO-RL-003; another independent window violates election. The tested pre-election-capture variant reports 19 healthy protocol failures (99 for 100 contenders) and is rejected. This is not UNAVAILABLE or an infrastructure flake.

Deferring capture until generation observation could address some initial-election schedules only if no earlier protocol decision captured time; any proposal must specify that point precisely. It does not automatically solve rollover, where an existing window's eligibility has already been evaluated using immutable attemptTime. The policy is frozen; a complete representation is still needed.
