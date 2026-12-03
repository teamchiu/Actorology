---
name: team-chiu-firebase-security
description: Production-grade Firebase Security Rules, Cloud Functions authorization, and emulator testing methodology for TEAM CHIU platform.
---

# TEAM CHIU Firebase Security Skill

## 1. Authorization Hierarchy
- **OWNER**: Full administrative authority, project creation, member role provisioning, audit log inspection.
- **ADMIN**: Operations management within assigned active projects (`/projects/{p}/members/{uid}`).
- **TRAINER**: Health evaluation input, care logging, and read access to assigned project crew records.
- **STAFF**: Read own profile and submit initial onboarding details under project scope.

## 2. Server-Side Authority Enforcement
- No security decision relies on client-controlled state or form fields.
- Roles are verified against authenticated context:
  - Custom claims or `/adminUsers/{uid}` lookup in Firestore Rules.
  - Project membership verified via `/projects/{projectId}/members/{request.auth.uid}`.

## 3. Strict Firestore Rule Principles
- Direct writes to sensitive subcollections (`baseline`, `bodyIssues`, `auditLogs`, `accessLogs`) are rejected (`allow write: if false;`).
- Writes MUST go through Cloud Functions (`submitCrewProfile`, `correctCrewProfile`, `createSupportEvent`, `getCrewHealthDetail`).
- Field allow-listing and type checking on all permitted client writes.

## 4. Emulator Testing Before Deployment
- Never deploy security rules (`firebase deploy --only firestore:rules`) without full verification using `@firebase/rules-unit-testing` on the local Firebase Emulator.
- Verify attack matrices (unauthenticated read, IDOR, cross-tenant project leakage, direct audit write attempts).
