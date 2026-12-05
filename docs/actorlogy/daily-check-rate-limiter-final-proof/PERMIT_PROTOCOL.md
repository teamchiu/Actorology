# Permit ownership and structural bound

Each generation has 12 finite, immutable create-only slot identities. A successful slot belongs to exactly one serverAttemptId. Each invocation probes a deterministic cyclic order starting at SHA-256(serverAttemptId) mod 12 in the model. These synthetic IDs stand for server-generated cryptographic identities; clients provide no slot/generation/time/version authority.

CREATE success admits once. ALREADY_EXISTS requires owner read-back: same owner resolves the prior attempt, another owner permits the next probe. Do not return 429 from a failed read or unknown create. Exhaustion requires all 12 slots confirmed occupied by other attempts or another authoritative rejection state.

All 4,096 occupancy masks × 12 atomic creates prove the 12-slot bound inductively (49,152 transitions). All masks × 12 starting positions prove full probe reachability (49,152 cases). Hash-collision schedules make every contender start at slot 0 and still cap one generation at 12. This proves occupancy/ownership under atomic create assumptions, not complete lifecycle correctness or service performance.
