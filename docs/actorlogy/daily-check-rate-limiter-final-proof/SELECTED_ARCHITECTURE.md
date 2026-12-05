# Architecture selection

`RATE LIMITER SELECTED ARCHITECTURE = NONE`.

Candidate `ACTOR_WINDOW_DISTRIBUTED_PERMIT_V2` has a sound isolated-slot cap, HTTP-attempt accounting and same-invocation recovery abstraction. It does not have a complete passing generation/lock/lifecycle protocol under the frozen immutable half-open time contract. Healthy reordered timestamps produce dead ends in the tested variant; independent old lock and rollover creates conflict; old-generation claim fencing is absent.

Confidence is high that this tested protocol must not be selected. This is not a proof that all possible distributed architectures are impossible, and not rejection of Product Owner decisions. Next proof work must supply a capture/ordering mechanism and atomic lifecycle arbitration with a concrete Firestore operation/fence model, then rerun all RL2 properties. No further Product Owner policy choice is assumed necessary or solicited by this gate.
