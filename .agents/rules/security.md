# TEAM CHIU Workspace Rule: Security & Access Control

## 1. Deny-by-Default Architecture
- All Firestore paths and Cloud Functions default to DENY unless an explicit rule or condition grants access.
- Every client request must carry an authenticated user context (`request.auth.uid`).

## 2. Server-Side Authority for Roles
- Roles (`OWNER`, `ADMIN`, `TRAINER`, `STAFF`) are authorized via server-verified Firebase Custom Claims and `/adminUsers/{uid}` documents managed strictly by Cloud Functions.
- Client-controlled document fields (e.g. `role: "ADMIN"` in user profile or form payload) MUST NEVER be trusted for authorization.
- UI route guards and disabled buttons are strictly UX affordances, NEVER security controls.

## 3. Project-Scoped Authorization
- Access to crew health records, notes, and metrics must be scoped strictly to the current active project.
- A user authorized for Project A cannot read or write data in Project B unless explicitly granted membership in `/projects/{projectId}/members/{uid}` with `ACTIVE` status.

## 4. Firestore Security Rules Rigor
- Separate `create` and `update` validations.
- Validate data types, string length bounds, enum values, and field allow-lists on write operations.
- Block client direct writes to sensitive subcollections:
  - `/projects/{p}/crew/{c}/baseline`: Client direct access DENIED. Managed via Cloud Functions with audit log guarantees.
  - `/projects/{p}/crew/{c}/bodyIssues`: Client direct access DENIED. Managed via Cloud Functions.
  - `/projects/{p}/auditLogs`: Client write DENIED. Cloud Functions append-only.
  - `/projects/{p}/accessLogs`: Client write DENIED. Cloud Functions append-only.
  - `/projects/{p}/accessControlLogs`: Client write DENIED.

## 5. Defense-in-Depth
- Enforce App Check and Firebase App Check token verification on Cloud Function endpoints where configured.
- Prevent parameter tampering and IDOR attacks by cross-checking authenticated UID with resource ownership.
