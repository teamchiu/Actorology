# Dedicated Pilot Project Implementation Scope

> Status: PILOT_READINESS_IMPLEMENTATION_AUTHORIZATION_REVIEW · APRIR-0.1-DRAFT · REVIEW ONLY
>
> PILOT READINESS IMPLEMENTATION AUTHORIZATION = NOT ACTIVE
> PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
> PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
> DEPLOYMENT AUTHORIZATION = NOT ACTIVE
> MIGRATION AUTHORIZATION = NOT ACTIVE
> CANONICAL PRIMARY AUTHORIZATION = NOT ACTIVE

## Decision

The initial Pilot requires a dedicated Firebase project. Development/emulator reuse is not accepted. The actual project ID, project number and Web App ID remain `PRODUCT_OWNER_CONFIGURATION_REQUIRED`.

## Repository Identity Loading

| filePath | symbol | source | hardcoded |
| --- | --- | --- | --- |
| src/firebase/config.ts | firebaseConfig | VITE_FIREBASE_PROJECT_ID and other VITE_FIREBASE_* build-time values | false |
| functions/src/writePath/featureGates.ts | projectIdFrom | GCLOUD_PROJECT, GOOGLE_CLOUD_PROJECT, then FIREBASE_CONFIG.projectId | false |
| firebase.json | functions[0] and hosting | deployment topology only; contains no project ID | false |
| .firebaserc | projects | current local CLI alias points to team-chiu-os and must not be treated as Pilot authority | true |

## External Requirements

- dedicated Firebase/Google Cloud project and billing decision
- project ID and immutable project number
- Web App registration and Web App ID
- Hosting site/target and rollback release
- Authentication providers and authorized domains
- Firestore database in asia-northeast3 with preserved deny rules
- Gen2 Functions region asia-northeast3
- App Check Web registration with reCAPTCHA v3 initial candidate
- runtime environment marker set to preproduction/pilot only after implementation authorization
- non-secret build configuration and secret/config mechanism review
- service account and least-privilege IAM binding
- decommission export/deletion evidence and owner

## Rollback and Decommission

- disable Pilot gate
- stop new authorization
- retain audit and consent evidence by class
- operator-reviewed data disposition
- remove hosted aliases only after evidence capture
- revoke temporary IAM bindings
