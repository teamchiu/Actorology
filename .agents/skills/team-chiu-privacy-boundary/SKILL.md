---
name: team-chiu-privacy-boundary
description: Sensitive health data isolation, access log auditing, and privacy compliance boundaries for TEAM CHIU on-set platform.
---

# TEAM CHIU Privacy Boundary Skill

## 1. Dual-Tier Data Model
- **Tier 1 (Non-Sensitive Operational Directory)**:
  - Document path: `/projects/{projectId}/crew/{crewId}`
  - Fields: `name`, `department`, `role`, `status`, `presenceFlags`, `totalIssuesCount`, `lastAssessmentDate`.
  - Accessible in directory queries for authorized project members.
- **Tier 2 (Sensitive Health & Clinical Baseline)**:
  - Document paths: `/projects/{projectId}/crew/{crewId}/baseline/current`, `/bodyIssues/{issueId}`.
  - Fields: Medical conditions, allergies, surgical history, detailed symptom narrative.
  - Client direct read/write: FORBIDDEN.
  - Access mechanism: Server-side Cloud Function `getCrewHealthDetail` which logs an atomic entry in `accessLogs` before returning data.

## 2. Privacy Leakage Protections
- Do NOT serialize Tier 2 fields into Tier 1 DTOs or lists.
- Do NOT print health details in audit log records (`auditLogs` only records actor, action, timestamp, target ID).
- Do NOT cache Tier 2 data in localStorage, IndexedDB, or service worker caches.
- Memory-only caching via TanStack Query with rapid invalidation on logout or project switch.
