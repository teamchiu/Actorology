# Gate A1 Limitations

GATE-A1-001 / GATE-A1-0.1-DRAFT / HUMAN-APPROVAL-029

Status: **GATE_A1_CLOUD_IDENTITY_DISCOVERY_BLOCKED**

Discovery date: 2026-09-03

> EXTERNAL READ ONLY. Project/resource creation, billing link, IAM/App Check change, deployment, and Production data access remain prohibited.

## Missing Tool Boundary

- gcloud: **MISSING_TOOL**
- Active Google account: **ACCESS_UNRESOLVED**
- Organization: **ACCESS_UNRESOLVED**
- Billing: **BILLING_ACCESS_UNRESOLVED**
- Candidate describe: **NOT_RUN_MISSING_TOOL**

## Credential Safety Incident

The Firebase CLI JSON login command unexpectedly emitted a credential object to tool stdout. No credential value was copied into this repository, artifact, or report. Remediation performed in this task: **false**.

Required before Gate A2 eligibility: Revoke or rotate the exposed Firebase CLI credential outside this task, then repeat account discovery with sanitized output.

This task did not install gcloud, revoke credentials, log out, create/select a project, link billing, change IAM, configure Firebase/App Check, deploy, or access Production data.
