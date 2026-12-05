# Deterministic model execution

Command: `node scripts/daily-check-rate-limiter-semantics-model.mjs` (exit 0). Design-only script; no runtime import or Firestore access. It exhausts a bounded 180-state grid (count 0..14 × lock inactive/active × six exact boundary times) and asserts V1 sequential 1/11/12/13/14/20/100 transitions, active/exact-expiry lock behavior, exact window reset, existing-authority bypass, no-authority retry second charge, fixed-generation create-only 20/100 contention, actor isolation and infrastructure-error distinction. See generated artifact for exact property classifications.

These are abstract atomic transitions. They do not model Firestore transaction lock deadlines, ambiguous commit acknowledgements, timing inversion, concrete lock-election protocol, generation election, mixed rollout or 55s HTTP timeout. Hence 20/100 **MODEL-ONLY PARTIAL**, not a passing architecture stress test. The requested exhaustive full-system interleaving proof is blocked by missing policy/operation contracts; it is not claimed complete.

## Follow-up finite proof completed

Command: `node scripts/daily-check-rate-limiter-semantics-proof.mjs` (exit 0). The new model enumerates all 4,096 occupancy masks × 12 possible atomic slot creates = **49,152 transitions**, and all masks × 12 probe starts = **49,152 reachability cases**. This proves the isolated generation's cap inductively under atomic create-only and one-per-invocation assumptions, independent of the order of atomic creates.

It additionally runs **70 deterministic schedules** (20/100 contenders; round-robin, reverse, all-first-slot probing and 32 seeded schedules per size). Slot creation, lost acknowledgement and owner read-back are separate steps. Every schedule yields exactly 12 confirmed admissions; no schedule is called an exhaustive enumeration of all 100-request histories. Six failure injection points, 16 abstract propagation predicates and eight recorded witnesses are exercised. Full lock-cycle election/renewal and epoch rollover remain absent and cannot receive a full-architecture PASS. Exact machine results are in `formal-proof-results.v0.1.json`.
