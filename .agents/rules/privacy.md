# TEAM CHIU Workspace Rule: Privacy & Health Data Boundary

## 1. Data Minimization & DTO Scoping
- Sensitive health baseline information (pre-existing medical conditions, surgical history, allergy specifics, emergency contact details) must NEVER be exposed in high-level crew lists or search queries.
- Directory DTOs (`CrewDirectoryDTO`) must only contain non-sensitive operational data: name, department, role, status, presence flags, and aggregated issue count.
- Detailed health profiles (`CrewHealthDetailDTO`) are retrieved strictly via audited, authenticated Cloud Function `getCrewHealthDetail` on explicit user action (opening the detail drawer/modal).

## 2. Zero Health Data in Secondary Streams
- **Audit & Access Logs**: Log metadata ONLY (timestamp, caller UID, target crew ID, project ID, action type, IP hash). NEVER log sensitive symptoms, medical notes, or clinical assessments in `auditLogs`, `accessLogs`, or `accessControlLogs`.
- **Analytics & Observability**: Disallow sending health attributes, injury details, or personal identifiable information (PII) to Google Analytics, Crashlytics, or external APM telemetry.
- **Client Error Boundaries**: Mask raw exceptions to prevent clinical details from leaking to browser consoles or Sentry-like error trackers.

## 3. Client Storage & Memory Cache Discipline
- Use in-memory React state/cache (`TanStack Query` or memory cache) for sensitive Firestore data by default.
- DO NOT enable persistent offline Firestore disk persistence globally without explicit encryption and consent safeguards.
- DO NOT register Service Worker caching for private operational or health API routes.
- Clear sensitive in-memory state on project switch or user logout immediately.
