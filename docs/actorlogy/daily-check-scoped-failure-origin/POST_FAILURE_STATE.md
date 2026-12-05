# Failure state and delayed-state gap

Earlier failed fresh run: immediate read and a second pre-teardown read both returned scoped authoritative 0, legacy 0, Canonical candidate 0, limiter count 13 with lock. Candidate-without-authority was not observed. No duplicate was observed. Both reads occurred promptly after client outcomes; a distinct bounded 10-second delayed read was **not captured** then.

Seven new instrumented fresh runs passed and each had authority 1, candidate 1, legacy 0 both immediately and after 10 seconds. These passing postconditions cannot fill the missing delayed postcondition of the earlier failure. No cloud or real user state was queried.
