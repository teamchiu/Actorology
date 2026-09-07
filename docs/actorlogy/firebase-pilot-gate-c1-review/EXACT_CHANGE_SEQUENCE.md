# Exact Future Change Sequence

Status: **BLOCKED PROPOSAL; EVERY MUTATION REQUIRES SEPARATE EXPLICIT AUTHORITY**

The commands and API calls below are a specification, not an authorization.
Run only from an authenticated execution environment after confirming the
approved account. `gcloud` was unavailable in the earlier execution snapshot;
on 2026-09-07 a `gcloud.ps1` command resolves. Its version, account, and future
execution suitability have not been validated. Do not infer readiness.
Resolve C1-B01/B02/B03 before this sequence can be frozen or authorized.

## 1. Identity and service preflight — read only

```text
gcloud projects describe actorlogy-pilot-kr-01 --project=actorlogy-pilot-kr-01 --format=json
firebase apps:list WEB --project actorlogy-pilot-kr-01 --json
GET https://serviceusage.googleapis.com/v1/projects/157749312265/services/recaptchaenterprise.googleapis.com
GET https://serviceusage.googleapis.com/v1/projects/157749312265/services/firebaseappcheck.googleapis.com
```

Require project number `157749312265`, exactly one active Web App named
`Actorlogy Pilot Web`, and App ID
`1:157749312265:web:4a1035e9f5fb5dda9c31d8`. Any mismatch means STOP.

## 2. Enable reCAPTCHA Enterprise API and discover before create

```text
gcloud services enable recaptchaenterprise.googleapis.com --project=actorlogy-pilot-kr-01
GET https://serviceusage.googleapis.com/v1/projects/157749312265/services/recaptchaenterprise.googleapis.com
gcloud recaptcha keys list --project=actorlogy-pilot-kr-01 --format=json
```

Require `ENABLED`, a complete non-paginated key inventory, and no existing key
requiring reconciliation. Any existing/conflicting key means STOP before
creation; do not guess whether it can be reused.

## 3. Create and read back one key

```text
gcloud recaptcha keys create --web --display-name='Actorlogy Pilot Web App Check' --integration-type=score --domains=actorlogy-pilot-kr-01.web.app,actorlogy-pilot-kr-01.firebaseapp.com --project=actorlogy-pilot-kr-01 --format=json
gcloud recaptcha keys describe FUTURE_KEY_ID_FROM_CREATE_RESULT --project=actorlogy-pilot-kr-01 --format=json
```

Do not add `--allow-all-domains`. Capture the generated key identifier from the
create response without printing it into repository evidence. Read-back must
show WEB, SCORE, exact two-domain set, `allowAllDomains=false`, no localhost,
and no challenge/testing configuration. Otherwise STOP before App Check.

## 4. Enable App Check API and inspect before registration

```text
gcloud services enable firebaseappcheck.googleapis.com --project=actorlogy-pilot-kr-01
GET https://serviceusage.googleapis.com/v1/projects/157749312265/services/firebaseappcheck.googleapis.com
```

Then perform these authenticated read-only API calls:

```text
GET https://firebaseappcheck.googleapis.com/v1/projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig
GET https://firebaseappcheck.googleapis.com/v1/projects/157749312265/services
```

Require no conflicting site key and every returned service enforcement mode to
be OFF/UNENFORCED. Otherwise STOP. Do not patch a service resource.
Follow all service pagination; missing/unspecified mode is UNVERIFIED, not OFF.
A config GET failure is not evidence of absence. Enabling an API before reading
hidden enforcement is an unresolved risk, not a way around C1-B01.

## 5. Register exact app config

```text
PATCH https://firebaseappcheck.googleapis.com/v1/projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig?updateMask=siteKey,tokenTtl,riskAnalysis.minValidScore
```

Exact JSON body:

```json
{
  "name": "projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig",
  "siteKey": "FUTURE_VERIFIED_SITE_KEY_FROM_STEP_3",
  "tokenTtl": "3600s",
  "riskAnalysis": { "minValidScore": 0.5 }
}
```

Immediately repeat both GET calls. Require exact site key, `3600s`, `0.5`, and
all enforcement OFF.

## 6. Local ignored integration and stop

Only after successful external read-back, set the public site key in ignored
`.env.pilot` as `VITE_FIREBASE_APP_CHECK_SITE_KEY`, verify it remains ignored,
run `tsc -b` and `vite build --mode pilot`, and scan the build identity. Do not
modify other env files. Do not deploy. Return for independent external-state
audit.

API read-back and PATCH syntax rechecked 2026-09-07:
[Service Usage GET](https://docs.cloud.google.com/service-usage/docs/reference/rest/v1/services/get),
[App Check PATCH](https://firebase.google.com/docs/reference/appcheck/rest/v1/projects.apps.recaptchaEnterpriseConfig/patch).

## HAP-044 correction — superseding sequence

The combined sequence above remains historical and must not be executed as one
gate. The corrected sequence is: C1B key-only preparation and independent audit;
then, only under separate C1C authority accepting one-way metadata risk, exact
config PATCH. C1B must stop before Step 5 and never modify `.env.pilot`.
