# Replay Protection Regression Evidence

GATE-C0-ENTERPRISE-PROVIDER-IMPLEMENTATION-001 / GATE-C0-IMPL-0.1.0 / HUMAN-APPROVAL-040

Status: **PASS**

Implementation date: 2026-09-04

> LOCAL IMPLEMENTATION ONLY. Cloud App Check configuration, Enterprise key creation, IAM, Hosted E2E, deployment, Production Write and Production Pilot remain unauthorized.

| invariant | evidence | result |
| --- | --- | --- |
| standard token | getToken(appCheck,false) | UNCHANGED_PASS |
| limited-use token | getLimitedUseToken(appCheck) | UNCHANGED_PASS |
| API header | caller header removed then SDK token injected | C0-IMP-08_PASS |
| local replay candidate | test MODE + emulator + explicit flag | C0-IMP-09_PASS |
| backend consumption | verifyToken(token,{consume:true}) | UNCHANGED_PASS |
| consumed rejection | alreadyConsumed -> 401 | UNCHANGED_PASS |
| IAM/service classification | 503 permission/service outcomes | UNCHANGED_PASS |
| offline persistence | OFFLINE_QUEUE_TOKEN_PERSISTENCE_BLOCKED | UNCHANGED_PASS |

Direct App Check/replay/security regression: **21/21 PASS**. Hosted App Check execution remained local contract-only; no external network execution occurred.
