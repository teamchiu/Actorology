# Synthetic Shadow Scenarios

> Synthetic-only compatibility assessment. No real-user or production data was accessed. Migration, writes, deployment, push, and production use are unauthorized. Legacy composites must not be migrated into the canonical contract.

1. **valid-legacy-six-field** — valid six-field legacy payload
2. **fatigue-scale-review** — fatigue 1..5 requires review
3. **mental-tension-blocked** — mentalTension semantic substitution blocked
4. **scene-demand-blocked** — sceneDemand recall-period mapping blocked
5. **recovery-blocked** — perceivedRecovery mapping blocked
6. **energy-blocked** — energyLevel mapping blocked
7. **focus-area-blocked** — focusArea requires unavailable ABR dictionary
8. **custom-focus-area-blocked** — custom free text cannot create body event
9. **sleep-duration-unit-ambiguous** — legacy sleepDuration unit ambiguous
10. **sleep-quality-default-ambiguous** — default value provenance ambiguous
11. **undefined-missingness** — undefined cannot infer missing code
12. **null-missingness** — null cannot infer missing code
13. **zero-missingness** — zero cannot be treated as missing
14. **empty-string-missingness** — empty string cannot infer missing code
15. **false-missingness** — false cannot infer missing code
16. **omitted-field-missingness** — omission cannot infer missing code
17. **utility-default-missingness** — defaulted legacy value lacks observed provenance
18. **client-user-id-blocked** — client identity copy blocked
19. **project-membership-review** — project claim requires server verification
20. **server-date-review** — production day semantics require review
21. **server-timestamp-compatible** — server timestamp structurally compatible
22. **server-consent-compatible** — server consent verification structurally compatible
23. **readiness-quarantined** — legacy readiness remains legacy-only
24. **scene-risk-quarantined** — legacy risk remains legacy-only
25. **action-level-quarantined** — legacy action level remains legacy-only
26. **support-canonical-only** — absence does not infer NO support
27. **idempotency-scope-blocked** — legacy idempotency scope is insufficient
28. **shadow-candidate-write-disabled** — shadow candidate is never writable
