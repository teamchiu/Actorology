# App Check Enforcement Inventory

Complete `projects/157749312265/services` list returned zero service configuration
records, so no baseline protection or replay protection is configured. The list
and per-record GET process was repeated and unchanged.

The v1 resource-policy surface currently supports `oauth2.googleapis.com`; its
complete policy list returned zero records. Other services are not represented
as resource-policy capable by the official schema and are not guessed.

Enforcement/service/resource-policy mutation count: **0**.
[Service fields](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.services),
[resource policies](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.services.resourcePolicies).
