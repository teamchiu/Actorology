# Root-cause decision

`ROOT CAUSE = RATE_LIMITER_CONTENTION` (high confidence for reproduced JSON 500; not for every historical timeout). Mode A, containing the real limiter as its only Firestore transaction, reproduces the same code-10 lock timeout/JSON 500 as PRIMARY. B removes limiter and passes 100/100; C includes limiter and fails without Canonical. This satisfies the causal-isolation rule without changing limiter policy.

Hypotheses: H1 supported; H2 possible budget interaction but not proven as actual Functions termination; H3 not primary in these probes; H4 not required; H5 NO_MATCH for captured JSON 500; H6 historical ~55s timeout server state UNKNOWN; H7 not supported; H8 multiple independent causes not proven. The deliberate 30s probe has a distinct socket/log/response signature, so a timeout-policy correction is not justified from current evidence. The first historical 4×500/9×timeout run cannot be retrospectively reclassified in full.

Actual failing exception is Firestore/gRPC `Error`, code 10, `ABORTED: Transaction lock timeout`; generic gRPC stack frames do not name the application callsite. Mode A supplies causal callsite isolation. No production fix was made.
