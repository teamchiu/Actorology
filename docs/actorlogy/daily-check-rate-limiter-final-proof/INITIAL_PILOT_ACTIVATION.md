# Initial Pilot activation boundary — PO-RL-004

Required later read-only precondition: `TARGET_PILOT_LIVE_V1_LIMITER_STATE_COUNT = 0`. Current value: **NOT_CHECKED_IN_DESIGN_ONLY_GATE**, never assumed zero. This gate performs no external Firestore access and does not confirm activation eligibility.

Zero would remove a current initial-Pilot live-migration obligation, subject to a separately authorized deployment/activation gate and proven architecture. Nonzero requires STOP, no migration, and a separate V1→V2 migration governance gate. Synthetic/local V1 fixtures are not live Pilot state.

Future V2→V3, unexpected V1 state, live upgrades, mixed old instances and production rollout are outside this initial activation contract. No future migration is claimed solved. Pilot first activation is distinct from actual-actor production deployment. The earlier operational deployment objective does not expand this new design-only gate.
