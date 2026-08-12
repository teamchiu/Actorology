# Shadow Compatibility Overview

> Synthetic-only compatibility assessment. No real-user or production data was accessed. Migration, writes, deployment, push, and production use are unauthorized. Legacy composites must not be migrated into the canonical contract.

ASCG-001 compares the active legacy six-field daily-check contract with frozen AMR, ACRDC, AQD and ARRA sources. It is a pure, deterministic assessment. It creates only shadow candidates with `shadowOnly=true` and `writeAuthorized=false`. READY_FOR_EXPLICIT_MAPPING is not migration approval.

## Frozen sources

- AMR: shared/measurement-registry/master-registry.json (e6746dc3530a8d13574f1b5a98c893de08618cf3577d077b774e55a79501cbfa)
- ACRDC: shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json (89d265207b695bc042feab43fc60bdac43ce855d7ff1dd94a2dae742e969d581)
- AQD: shared/questionnaire-definition/questionnaire-definition.v0.1.json (7836cfd27c6a6674acb18dc19e98b44d15b2f31ee196e020c9a78c6717751193)
- ARRA: shared/runtime-read-adapter/runtime-read-adapter.v0.1.json (585e750eb0182f9950770bc8bdf57c9e0615430bbc0a0afd9a6be9b0e4abbdd8)
