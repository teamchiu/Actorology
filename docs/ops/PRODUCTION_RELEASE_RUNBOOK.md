# ACTOROLOGY Production Release Runbook

## Purpose

This runbook keeps the Firebase production release ordered, observable, and reversible. It must be followed for `team-chiu-os`.

## Before the first production release

- Upgrade the Firebase project to Blaze.
- Configure a Google Cloud budget alert.
- Confirm the operator has Firebase deploy permission.
- Keep App Check enforcement disabled until the production web key and token flow have been verified.
- Record the current Hosting release time and current Functions list.

## Preflight

Run from the repository root:

```powershell
npm.cmd run qa:predeploy
```

The release stops if tests, lint, the web build, or the Functions build fails.

## Safe deployment order

Deploy the server gateway first:

```powershell
npm.cmd exec firebase -- deploy --only "functions" --project team-chiu-os
npm.cmd run qa:production -- --api-only
```

Only after the API health probe and unauthenticated-write rejection pass, deploy the access rules, indexes, and web app:

```powershell
npm.cmd exec firebase -- deploy --only "firestore:rules,firestore:indexes,hosting" --project team-chiu-os
npm.cmd run qa:production
```

This order prevents the new web app from calling an API that does not exist.

## Manual acceptance check

Use an approved actor account:

1. Open Today and start Daily Check.
2. Complete all six answers.
3. Confirm the final answer only selects an option.
4. Press `체크 완료·저장`.
5. Confirm `오늘 기록이 완료되었습니다`.
6. Reopen Check and confirm the day is locked.
7. Confirm the actor appears in the assigned TEAM CHIU production.

Do not use real health details for this acceptance check.

## Installed-app update check

- Keep service-worker takeover in prompt mode.
- Confirm a new release shows `새 버전이 준비되었습니다`.
- Confirm update is disabled while Check, Consent, or Health forms are open.
- Complete or leave the form, then press `지금 업데이트`.
- Confirm the installed app reloads into the new asset version.

## Incident response

If Hosting is broken but Functions is healthy, use Firebase Hosting release history to roll back Hosting.

If the API is broken:

1. Do not deploy stricter Firestore rules or a new Hosting build.
2. Inspect the Function revision logs using the request ID returned to the client.
3. Redeploy the last verified Functions source.
4. Run `npm.cmd run qa:production -- --api-only`.

Never restore direct client writes to `checkins` as an emergency shortcut.

## Data protection follow-ups

These require Blaze or an explicit product decision and remain release-owner tasks:

- Scheduled Firestore export and restore drill.
- Account deletion and data-erasure workflow.
- Data-retention periods for check-ins, consent records, and health notes.
- Error-rate and latency alerts for the `api` Function.
