# Observability Contract

> DESIGN ONLY. WRITE EXECUTION NOT AUTHORIZED. MIGRATION NOT AUTHORIZED. BACKFILL NOT AUTHORIZED. DEPLOYMENT NOT AUTHORIZED. PRODUCTION DATA ACCESS NOT AUTHORIZED.

No telemetry is implemented. Events may contain only privacy-safe operational codes.

## Allowed

- contractVersion
- questionnaireVersion
- migrationPhase
- resultCode
- failureCode
- mappingDisposition
- latencyBucket
- retryCount
- idempotencyOutcome

## Prohibited

- name
- email
- phone
- raw support note
- raw questionnaire answer
- body region raw actor data
- auth token
