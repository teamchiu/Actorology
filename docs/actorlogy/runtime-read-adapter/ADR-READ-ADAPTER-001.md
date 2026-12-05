# ADR-READ-ADAPTER-001: Pure Questionnaire Read Adapter

> **Development Read Adapter Draft.** Runtime import: **NO**. Runtime render: **NO**. Firebase read/write: **NO**. Submission: **NO**. Production deployment: **NO**. Body Region answered input remains blocked. Composite, risk, and prediction are unauthorized. No real-user data is used. A write path cannot begin before separately authorized Step 2D.

- Adapter: `ARRA-001` / `ARRA-0.1-DRAFT`
- AMR: `AMR-001` / `AMR-1.0-DRAFT`
- ACRDC: `ACRDC-001` / `ACRDC-0.1-DRAFT`
- AQD: `AQD-001` / `AQD-0.1-DRAFT`

## Decision

ARRA is a pure deterministic AQD-to-ViewModel transformation. Frozen sources and explicit input are its only dependencies. The generated client output is type-only, and no existing runtime consumer may import the adapter.
