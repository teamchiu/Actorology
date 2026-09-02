# Dependency Security Gate

AFECR-001 / AFECR-0.1-DRAFT / parent APRIR-0.1-DRAFT

Correction authority: HUMAN-APPROVAL-028 / baseline 14a1e5cb64e0c63b96214ddd14041920f5b82d7e

Status: **FIREBASE_PILOT_EXTERNAL_CHANGE_AUTHORIZATION_REVIEW**

Review date: 2026-09-02

> REVIEW ONLY. This document authorizes no Firebase/GCP access or mutation, IAM change, Hosted E2E, deployment, Production Write/Pilot, retention execution, or real token/data access.

## Current Read-only Audit

| workspace | total | critical | high | moderate | low |
| --- | --- | --- | --- | --- | --- |
| root | 24 | 0 | 10 | 13 | 1 |
| functions | 10 | 0 | 1 | 9 | 0 |

## High Advisory Disposition

| id | package | severity | installed | fixed | paths | classification | evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| GHSA-3jxr-9vmj-r5cp | brace-expansion | HIGH | 1.1.13; 2.0.3 | 1.1.16; 2.1.2 | eslint/firebase-tools/vite-plugin-pwa build tooling | NON_REACHABLE_WITH_EVIDENCE | no deployed application or Functions runtime import; affected paths execute only lint/CLI/build tooling |
| GHSA-mh99-v99m-4gvg | brace-expansion | HIGH | 1.1.13; 2.0.3; 5.0.7 | 1.1.17; 2.1.3; 5.0.8 | eslint/firebase-tools/vite-plugin-pwa build tooling | NON_REACHABLE_WITH_EVIDENCE | no deployed application or Functions runtime import; affected paths execute only lint/CLI/build tooling |
| GHSA-rgw5-rvv9-x895 | brace-expansion | HIGH | 1.1.13; 2.0.3; 5.0.7 | 1.1.18; 2.1.4; 5.0.9 | eslint/firebase-tools/vite-plugin-pwa build tooling | NON_REACHABLE_WITH_EVIDENCE | no deployed application or Functions runtime import; affected paths execute only lint/CLI/build tooling |
| GHSA-v2hh-gcrm-f6hx | fast-uri | HIGH | 3.1.3 | 3.1.4 | direct devDependency ajv | NON_REACHABLE_WITH_EVIDENCE | AJV is review/build validation tooling and is absent from src and functions/src imports |
| GHSA-7p8r-x3mc-p8w7 | fast-uri | HIGH | 3.1.3 | 3.1.5 | direct devDependency ajv | NON_REACHABLE_WITH_EVIDENCE | AJV is review/build validation tooling and is absent from src and functions/src imports |
| GHSA-8r6m-32jq-jx6q | fast-xml-parser | HIGH | 5.10.0 root and Functions | 5.10.1 | firebase-admin -> @google-cloud/storage | NON_REACHABLE_WITH_EVIDENCE | functions/src imports no firebase-admin/storage, @google-cloud/storage, XMLParser or untrusted XML path; root firebase-admin is dev-only |
| GHSA-mwp4-54f8-5fhr | ip-address | HIGH | 10.2.0 | 10.3.1 | firebase-tools -> proxy/express-rate-limit | NON_REACHABLE_WITH_EVIDENCE | firebase-tools is dev/CLI only and package is absent from application and Functions runtime imports |
| GHSA-5p4m-2wfm-xmqj | js-yaml | HIGH | 4.3.0 | 4.3.1 | eslint and firebase-tools | NON_REACHABLE_WITH_EVIDENCE | no YAML parser import or untrusted YAML runtime path; dependencies are lint/CLI only |
| GHSA-2v37-7h3g-55p8 | nanoid | HIGH | 3.3.16 | 3.3.18 | postcss build tooling | NON_REACHABLE_WITH_EVIDENCE | no custom nanoid generator runtime import; affected package is build-time PostCSS dependency |
| GHSA-qwww-vcr4-c8h2 | react-router | HIGH | 7.18.1 through react-router-dom 7.18.1 | 7.18.2 | browser application | NON_REACHABLE_WITH_EVIDENCE | advisory applies only unstable RSC APIs; src/App.tsx uses declarative BrowserRouter/Routes and no RSC, server action, loader, RouterProvider or createStaticHandler path |
| GHSA-r292-9mhp-454m | tar | HIGH | 7.5.20 | 7.5.21 | firebase-tools/node-gyp CLI tooling | NON_REACHABLE_WITH_EVIDENCE | no application or Functions tar import/upload/extraction route; dependency is dev CLI only |
| GHSA-4cwx-7wf7-3272 | undici | HIGH | 6.27.0 and 7.28.0 | 6.28.0 and 7.29.0 | firebase-tools and jsdom | NON_REACHABLE_WITH_EVIDENCE | both paths are dev CLI/test environment; application browser fetch and Functions Node runtime do not import packaged undici |

- Unknown High/Critical: **0**
- Unresolved High acceptance/remediation items: **12**
- Gate: **ADVISORY_SPECIFIC_REMEDIATION_OR_EXPLICIT_SECURITY_ACCEPTANCE_REQUIRED_BEFORE_GATE_D**
- Earliest blocking gate: **GATE_D**
- Blanket acceptance allowed: **false**

## Required Fields for Each Explicit Security Acceptance

- advisory ID
- affected version
- dependency path
- actual deployed reachability evidence
- exploit prerequisite
- compensating controls
- expiry or re-review condition
- Product Owner acceptance

No install, override, `npm audit fix`, package manifest or lockfile mutation was performed. Non-reachability is evidence, not vulnerability acceptance. Every current High advisory needs its own remediation or explicit evidence-based security acceptance before Gate D.
