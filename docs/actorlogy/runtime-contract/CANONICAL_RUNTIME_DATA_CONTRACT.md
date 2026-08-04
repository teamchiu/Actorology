# Canonical Runtime Data Contract ARDC-0.1-DRAFT

> Status: **Static Contract Only**. No Runtime UI, Firestore, Rules, endpoint, migration, deployment, production access, or real-user data use is authorized.

## Source

- Single authoritative source: `shared/runtime-data-contract/canonical-runtime-data-contract.v0.1.schema.json`
- Registry: `AMR-1.0-DRAFT`
- JSON Schema: Draft 2020-12
- Client and server records are separate schemas.
- Response state is an explicit `ANSWERED | MISSING` union.
- Unknown properties are rejected.

## Document kinds

- `CLIENT_SUBMISSION`
- `DIRECT_SUPPORT_REQUEST_DRAFT`
- `BODY_REGION_EVENT_DRAFT`
- `SERVER_RECORD`

Support requests remain operational events independent from daily submissions. Server records wrap, but do not mutate, the validated client payload.
