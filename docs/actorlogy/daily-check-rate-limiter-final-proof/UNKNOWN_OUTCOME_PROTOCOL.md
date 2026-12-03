# Unknown outcome protocol

Maintain per-invocation `pendingSlot`, stable serverAttemptId and immutable attemptTime. After uncertain create, block further slot probing until the same slot is reconciled. Own owner record means acquired; confirmed other owner means this invocation's create cannot later overwrite immutable ownership and next probing may proceed. A safely absent result permits bounded retry of the SAME slot, never a different slot. Still unknown or read failure yields sanitized 500. No refund.

A negative read alone must not be treated as proof that an in-flight create can never commit. Retrying the same deterministic create is safe against duplicate ownership; changing slots is not. The model tests both committed/lost-ACK and not-committed/lost-ACK outcomes with one owned slot. A process dying after a permit leaves it consumed; a new HTTP invocation gets a new serverAttemptId and may consume another. Existing Daily Check authority after process death instead bypasses limiter.

Generation-bootstrap and lock unknown outcomes must likewise reconcile their exact immutable lifecycle IDs before further elections. The complete lifecycle ID/fencing protocol is unproved, so narrow permit recovery PASS cannot promote full architecture acceptance.
