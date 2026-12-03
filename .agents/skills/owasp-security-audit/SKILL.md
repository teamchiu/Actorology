---
name: owasp-security-audit
description: OWASP Top 10 web application security evaluation and vulnerability auditing skill for healthcare & operations platforms.
---

# OWASP Top 10 Security Audit Skill

## Overview
This skill implements the authoritative Open Web Application Security Project (OWASP) Top 10 standard for evaluating server and client resilience against unauthorized data access, privilege escalation, and injection attacks.

## Core Checklist (OWASP Top 10 Mapped)
1. **A01: Broken Access Control**:
   - Firestore Security Rules enforce role-based access control (RBAC): `OWNER`, `ADMIN`, `TRAINER`, `CREW`.
   - On-set crew members cannot query other members' sensitive health baselines.
   - Project scope isolation: Data cannot leak across different `projectId` scopes.
2. **A02: Cryptographic Failures**:
   - TLS 1.3 Strict Ingress with HSTS.
   - RS256 signed JSON Web Tokens for authentication.
   - High-entropy invite tokens (`tc_inv_...` 32-byte hex) with expiration timestamps.
3. **A03: Injection & XSS**:
   - Strict TypeScript schemas with Zod validation.
   - React 19 / Next.js 16 automatic DOM encoding (no raw `dangerouslySetInnerHTML`).
4. **A04: Insecure Design**:
   - Dual-tier privacy architecture isolating Tier 1 (operational metadata) from Tier 2 (clinical records).
5. **A05: Security Misconfiguration**:
   - Firebase App Check attestation active.
   - Strict Content Security Policy (CSP) and CORS origin gating.
6. **A09: Security Logging & Monitoring Failures**:
   - Immutable audit logs for all role escalations, access approvals, and export actions.
   - Monitored `/api/health` RTT probes.

## Verification Command
```bash
npm run test:attack-matrix
npm run test:rules
npm run test:privacy-gate-1.3
```
Zero tolerance for any privilege bypass or unauthenticated read attempt.
