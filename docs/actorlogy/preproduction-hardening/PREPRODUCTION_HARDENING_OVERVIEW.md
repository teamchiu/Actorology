# Pre-Production Hardening Overview

> DESIGN REVIEW ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PILOT NOT AUTHORIZED
> RULES CHANGE NOT AUTHORIZED
> APP CHECK CHANGE NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

Status: **DESIGN REVIEW ONLY**. No implementation or execution authority is granted.

## Review metadata

| setting | decision |
| --- | --- |
| reviewId | APPHR-001 |
| reviewVersion | APPHR-0.1-DRAFT |
| status | PREPRODUCTION_HARDENING_DESIGN_REVIEW |
| branch | review/step2g-preproduction-hardening-v0.1 |
| baselineCommit | 82d733b1b40ada547462bab0ba89b337153f324a |
| step2fStatus | FINAL_ACCEPTED_AND_FROZEN |
| productionWriteAuthorized | false |
| productionPilotAuthorized | false |
| canonicalPrimaryAuthorized | false |
| migrationAuthorized | false |
| backfillAuthorized | false |
| deploymentAuthorized | false |
| rulesChangeAuthorized | false |
| appCheckChangeAuthorized | false |
| directReadAuthorized | false |
| productionDataAccessAuthorized | false |

## Product Owner assumptions

| setting | decision |
| --- | --- |
| pilotClient | WEB_PWA_ONLY |
| nativeClients | OUT_OF_SCOPE_SEPARATE_AUTHORIZATION |
| appCheckBaseline | WEB_RECAPTCHA_V3 |
| planningProjectCount | 1_TO_3 |
| planningAuthorizedUsers | 20_TO_50 |
| exactScale | PRODUCT_OWNER_DECISION_REQUIRED |
| multiProjectMembershipPermitted | true |
| crossProjectPermissionInheritance | false |
| networkExposure | PUBLIC_INTERNET_FIREBASE_HOSTING_AND_HTTPS_FUNCTIONS |
| vpnOrIpAllowlistAssumed | false |
| exactProductionProjectId | PRODUCT_OWNER_DECISION_REQUIRED |
| retentionPeriods | PRODUCT_OWNER_DECISION_REQUIRED |
| quantitativeAlertThresholds | PRODUCT_OWNER_DECISION_REQUIRED |
| productionIndividualRawResponseAccess | DENY_ALL_PRODUCTION_ROLES |

## Frozen pins

| name | path | sha256 |
| --- | --- | --- |
| step2fRoute | functions/src/routes/me.ts | a5735305d6dba10b69d6e320e9db0f4d73328a333632f91badc10e0d459466d7 |
| step2fTest | functions/src/writePath/__tests__/canonicalWrite.emulator.test.ts | e19a957daf2e161f912059144d024b89107501b6b891f5d4ce0dd61e1dae1456 |
| auditEvent | functions/src/writePath/auditEvent.ts | fe0af20bcee73f862a79f3bef17dfea78aabcd258106f78375d1b0bf8644fe86 |
| canonicalIdempotency | functions/src/writePath/canonicalIdempotency.ts | d307b0f73cda87ab752402f25ff334b53dbb93a7d7516317279f3ac23608637b |
| canonicalValidator | functions/src/writePath/canonicalValidator.ts | dc152dd5aa934592c578766a58175559a066522f3c150e58d364d5eb26250f8b |
| canonicalCoordinator | functions/src/writePath/canonicalWriteCoordinator.ts | f49e8b3457d0e7c7d23c93bb171b85ee3c430f4f071319a8e58d56ed3ae92373 |
| featureGates | functions/src/writePath/featureGates.ts | 63e7f10d2dee0914a08d7f68ec635b0dcc3bc727a1509819eb58e9212d49a479 |
| reconciliation | functions/src/writePath/reconciliation.ts | 627d54d8339c537afba329f92224141a4cb6691beafd08842800a249fef7bfe3 |
| serverAuthority | functions/src/writePath/serverAuthorityGate.ts | 6fa93805a6c8c436421924b5555beff9aea4c8ce22c1399e9e91bdef5e970d0b |
| writeTypes | functions/src/writePath/types.ts | c65c6baf3aaa728372958d95562d555a3c44f9d0b4c5b58b2367905e66dbd3cc |
| amr | shared/measurement-registry/master-registry.json | e6746dc3530a8d13574f1b5a98c893de08618cf3577d077b774e55a79501cbfa |
| acrdc | shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json | 89d265207b695bc042feab43fc60bdac43ce855d7ff1dd94a2dae742e969d581 |
| aqd | shared/questionnaire-definition/questionnaire-definition.v0.1.json | 7836cfd27c6a6674acb18dc19e98b44d15b2f31ee196e020c9a78c6717751193 |
| arra | shared/runtime-read-adapter/runtime-read-adapter.v0.1.json | 585e750eb0182f9950770bc8bdf57c9e0615430bbc0a0afd9a6be9b0e4abbdd8 |
| shadow | shared/shadow-compatibility/shadow-compatibility.v0.1.json | b1cb77ad91a09a08592a53c6e71bcf91eb1729fc6b095c212e4deeff8dc0684a |
| awmd | shared/write-migration-design/write-migration-design.v0.1.json | bdcf4b3b1423446674754c3639031a19496265315f14f457bf2f374fe9601b9c |
| awpir | shared/write-path-implementation-review/write-path-implementation-review.v0.1.json | ecf6db4842cf212719008f6bfa8a53d325e9df91657f4358e74ab5d757917296 |
| firestoreRules | firestore.rules | 5e25e32fc7e630b5dee9cd3fa341eb6e11b8391dce43e20b05256c31eb900f79 |
| storageRules | storage.rules | 6b50529bde3379059807d91b7ec7751f75d07107c868233f4befb8e0624a5eba |
| firebaseConfig | firebase.json | f7fbe8a45707205ac10b9d1c42c908c8dac79ada57c2f36715a3ff9edac32db6 |
| firebaseRc | .firebaserc | 90e68bd9bf5bfb36edfe15ac97bda9dcd8d5ebdf337a15249fcbd8aaac5fcb1e |

## Final review gate

| setting | decision |
| --- | --- |
| result | STEP 2G PRE-PRODUCTION HARDENING DESIGN REVIEW PASS |
| eligibility | ELIGIBLE FOR PRE-PRODUCTION HARDENING IMPLEMENTATION AUTHORIZATION REVIEW |
| productionWriteAuthorization | NOT ACTIVE |
| productionPilotAuthorization | NOT ACTIVE |
| migrationAuthorization | NOT ACTIVE |
| canonicalPrimaryAuthorization | NOT ACTIVE |
