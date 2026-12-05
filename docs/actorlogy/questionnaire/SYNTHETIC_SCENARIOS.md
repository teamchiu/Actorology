# Synthetic Questionnaire Scenarios

> **Development Questionnaire Draft.** Runtime render: **NO**. Runtime read/write: **NO**. Firestore integration: **NO**. Body Region answered input: **BLOCKED**. Production individual access: **PROHIBITED**. Composite, risk, and prediction use: **NO**. No real-user data may be used. Runtime import cannot begin before separately authorized Step 2C, and write-path work cannot begin before separately authorized Step 2D.

- Definition: `AQD-001` / `AQD-0.1-DRAFT`
- Master Registry: `AMR-001` / `AMR-1.0-DRAFT`
- Runtime contract: `ACRDC-001` / `ACRDC-0.1-DRAFT`
- Morning questionnaire: `ASDC-Q-0.1`
- Exposure questionnaire: `APEX-Q-0.1`

The fixture package contains at least 10 valid scenarios and 25 invalid scenarios. Valid coverage includes standard Morning input, no-main-sleep missingness, optional missingness, support YES/NO/UNSURE, Korean and English localization, the blocked Body Region notice, and the AMR-zero-required completion boundary. Invalid fixtures pin an exact primary error code and rule for traceability. All identities and payloads are synthetic.
