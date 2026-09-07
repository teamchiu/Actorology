# C1A Findings Integration

C1A commit `e0de19d139287717555255e7f7765750f667fc4a` was independently read from the repository artifact and validator evidence.

- keys: 0
- exact Enterprise config: siteKey absent; default TTL `3600s`; default threshold `0.5`
- App Check service/enforcement/resource-policy records: 0
- both APIs final: DISABLED
- IAM project policy and bound Google-managed identity set: unchanged
- unbound service-account side effect: `UNVERIFIED` (HTTP 403 inventory)

Thus hidden App Check state and permission blockers are resolved. The unbound
identity limitation remains disclosed and is non-blocking only because policy,
bound identities, API state, and all forbidden mutation counts satisfy HAP-044.
