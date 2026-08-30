# Dependency Remediation Scope

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

## Current Gate

- Reachable Critical/High runtime advisories: 0
- Non-reachable High runtime advisories requiring disposition: 2
- Mutation: NONE_NO_FIX_NO_UPGRADE

| id | package | severity | dependencyChain | installedVersion | affectedVersion | fixedVersion | actualImportReachability | exploitPrecondition | productionBundlePresence | functionsRuntimePresence | upgradeCandidateFiles | compatibilityRisk | requiredRegressionSuites | recommendation | acceptanceAlternative |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| GHSA-qwww-vcr4-c8h2 | react-router | HIGH | react-router-dom@7.18.1 -> react-router@7.18.1 | 7.18.1 | >=7.12.0 <7.18.2 | 7.18.2 | src/App.tsx imports BrowserRouter/Routes/Route from react-router-dom; repository has no unstable RSC API, RouterProvider data action, action route or react-server import | unstable React Router RSC action mode | true | false | package.json<br>package-lock.json | LOW_TO_MEDIUM patch upgrade; routing, auth redirects, nested routes and PWA navigation require regression | npm test<br>npm run lint<br>npm run build<br>hosted and local browser navigation/auth flows | REMEDIATE_BEFORE_PILOT_WITH_REACT_ROUTER_DOM_AT_LEAST_7.18.2 | NOT_RECOMMENDED because a patch is available even though current RSC exploit precondition is absent |
| GHSA-8r6m-32jq-jx6q | fast-xml-parser | HIGH | firebase-admin@13.10.0 -> @google-cloud/storage@7.21.0 -> fast-xml-parser@5.10.0 | 5.10.0 | >=5.9.3 <5.10.1 | 5.10.1 | functions/src imports firebase-admin Auth/Firestore/App Check only; no firebase-admin/storage, getStorage, bucket, @google-cloud/storage, XMLParser or XMLBuilder use | attacker-controlled XML reaches @google-cloud/storage XML parsing path | true | true | functions/package.json<br>functions/package-lock.json | MEDIUM transitive override; Firebase Admin storage compatibility and full emulator regression required even though storage path is unused | npm --prefix functions run build<br>Functions emulator hardening suite<br>Step 2F regression<br>npm audit read-only recheck | REMEDIATE_BEFORE_PILOT_WITH_PINNED_FAST_XML_PARSER_5.10.1_OVERRIDE_IF_INSTALL_GRAPH_AND_EMULATOR_TESTS_PASS | TEMPORARY_SECURITY_ACCEPTANCE_ONLY_IF_OVERRIDE_COMPATIBILITY_FAILS_AND_STORAGE_PATH_REMAINS_PROHIBITED |

No `npm audit fix`, install, lockfile mutation or dependency upgrade was performed.
