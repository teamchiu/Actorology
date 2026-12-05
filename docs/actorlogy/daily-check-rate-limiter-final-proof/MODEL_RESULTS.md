# Executed model results

Commands:

```text
node --check scripts/daily-check-rate-limiter-final-proof-model.mjs
node scripts/daily-check-rate-limiter-final-proof-model.mjs
node scripts/daily-check-rate-limiter-final-proof-model.mjs --require-pass
```

Execution harness: exit 0 when its expected assertions/counterexample checks succeed. Architecture acceptance mode: exit **1** because not all RL2 properties pass. This intentional nonzero acceptance result is not hidden as a passing test.

Results: 49,152 occupancy transitions; 49,152 probe reachability cases; 70 same-time interleaved schedules (35 each for 20/100, including hash-collision probing and 32 seeded schedules). Each healthy same-time run gives exactly 12/8 or 12/88, zero infrastructure/protocol failures. Round-robin first elections generate 19/99 expected conflicts and converge.

Reversed distinct captured-time runs: 20 gives 1 admitted, 0 justified quota rejections, 19 protocol dead ends; 100 gives 1/0/99. Four counterexample traces, nine failure injection cases and exact lock/window boundaries are recorded. No exhaustive enumeration of every 100-request schedule is claimed. No Firebase emulator, network, real HTTP, full build or deployment was executed in this proof gate.
