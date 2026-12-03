# Future implementation contract — NOT FROZEN

No concrete V2 collections, document schema, helper symbols, version flag, migration or cleanup plan can be frozen while selected architecture is NONE. A future separately authorized correction gate must first approve: retry charging policy and stable authenticated request identity; exact versus observable count compatibility; server clock/linearization; lock-event election and unknown-outcome recovery; actor-anchored generation election; V1 residual-state quiescence/transfer; old-instance fencing and rollback; retention/cost bounds; 20/100 emulator and HTTP tests including historical timeout monitoring.

Expected runtime review area **if later authorized**: `functions/src/rateLimit.ts`, `functions/src/routes/me.ts`, relevant middleware/config and focused synthetic tests. No current file change or file allowlist follows from this research document. Safe activation default remains V1. No new Rules or client authority implied.
