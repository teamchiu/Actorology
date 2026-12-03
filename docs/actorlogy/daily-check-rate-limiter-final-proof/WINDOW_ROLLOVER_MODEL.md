# Window/lock crossover and rollover

Window active iff windowStart <= attemptTime < windowExpiresAt. Lock active iff lockStart <= attemptTime < lockExpiresAt. An active lock dominates an expired window. Both expired allows one elected successor generation with a separate 12-slot namespace; old documents are preserved, and correctness cannot rely on cleanup or TTL.

Sequential tests: old window starts at 0, last old lock starts at 3,599,999 and ends at 4,499,999. At 3,600,000 the lock still rejects. At 4,499,999 it is expired and the next request admits/anchors a successor.

`LATE_LOCK_VS_ROLLOVER`: A captures 3,599,999 and sees full quota/no lock. B at 3,600,000 creates a successor and first permit. A then creates old lock to 4,499,999. C at 3,600,001 subsequently observes the successor and is admitted even though the old actor lock already exists and contains C's attemptTime. This is not merely a retroactive reinterpretation of B's result: C is admitted after the lock exists. Independent lifecycle creates cannot represent the required precedence; this variant fails RL2-P11/P13. A single predecessor decision could arbitrate writes, but needs a complete losing-attempt rule consistent with frozen time.

`REORDERED_ROLLOVER_ELECTION`: eligible request at 3,600,001 wins and anchors; losing request at 3,600,000 cannot move its time into the new half-open window. Initial deferral alone does not solve this. Cached old-generation slot creation also needs an atomic terminal fence; old-generation handling is not proved. No destructive cleanup or migration is proposed.
