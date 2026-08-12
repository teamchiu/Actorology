# Missingness Compatibility

> Synthetic-only compatibility assessment. No real-user or production data was accessed. Migration, writes, deployment, push, and production use are unauthorized. Legacy composites must not be migrated into the canonical contract.

Legacy patterns observed: undefined, null, 0, empty string, false, property omission, utility default. Canonical responses require the explicit ANSWERED/MISSING discriminated union. No pattern, default, falsy value or omission may be translated into a missingCode. Ambiguity is classified SEMANTIC_REVIEW_REQUIRED or BLOCKED_UNSAFE_MAPPING. Zero may be a valid canonical answer and must never be treated as missing.
