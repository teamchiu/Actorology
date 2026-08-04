# Access Matrix

> Status: **Development Master Draft**. This registry records candidate contracts only. It does not establish actual validation, runtime migration, composite or prediction authority, production individual access, or Firebase record changes. Scale statuses remain explicit. Service processing and research use require separate authorization and consent. Legacy aliases do not authorize migration.

| Role | Scope | Own raw | Assigned individual | Research pseudonymized | Derived | Audit | Cross-user | Individual access | Conditions |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ACTOR | OWN_RECORDS_ONLY | true | false | false | false | false | false | true | Authenticated actor identity must match the record owner. |
| TEAM_CHIU_STAFF | ASSIGNED_PROJECT_ONLY | false | true | false | false | false | false | true | Active staff role and current project assignment are required. |
| TEAM_CHIU_LEAD | APPROVED_PROJECT_ONLY | false | true | false | true | true | false | true | Lead access is limited to explicitly approved projects and auditable purpose. |
| RESEARCHER | SEPARATE_RESEARCH_DATASET_ONLY | false | false | true | true | false | false | false | Separate research consent, pseudonymization, minimization, and protocol approval are required. |
| SYSTEM_SERVICE | APPROVED_SERVICE_PURPOSE_ONLY | false | false | false | true | true | false | false | Only approved derived processing and audit operations; no independent human viewing authority. |
| PRODUCTION | NO_INDIVIDUAL_MEASUREMENT_ACCESS | false | false | false | false | false | false | false | No individual Morning, Body, Support, Intervention, Outcome, Follow-up, or Trend access. |

Production has no individual Morning, Body, Support, Intervention, Outcome, Follow-up, or Trend access.
