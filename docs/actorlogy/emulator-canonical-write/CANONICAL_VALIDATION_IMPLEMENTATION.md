# Canonical validation implementation

The candidate accepts only `CLIENT_SUBMISSION` with closed top-level and response objects. It validates frozen contract/version constants, AMR question–field/version pairs, response states, ranges, enum anchors, and explicit missing codes. Unknown, server-owned, clinical, composite, readiness, risk, prediction, or staff-processing properties are rejected. The legacy request parser is unchanged.

Affected question/field matrix:

| Questionnaire | Question | Field | Candidate behavior |
| --- | --- | --- | --- |
| ASDC-Q-0.1 | ASDC-SLP-01 | sleep_duration_min | validated |
| ASDC-Q-0.1 | ASDC-SLP-02 | sleep_quality | validated |
| ASDC-Q-0.1 | ASDC-FAT-01 | fatigue_current | validated |
| ASDC-Q-0.1 | ASDC-PHY-01 | physical_discomfort_current | validated |
| ASDC-Q-0.1 | ASDC-PSY-01 | shooting_related_burden | validated |
| ASDC-Q-0.1 | ASDC-GLB-01 | global_condition_anchor | validated |
| ASDC-Q-0.1 | ASDC-PHY-02 | body_region_events | MISSING only; ANSWERED blocked |
| ASDC-Q-0.1 | ASDC-SUP-01/02/03 | support fields | deferred/rejected |
| APEX-Q-0.1 | APEX-LOAD-01 | perceived_production_load | validated as separate APEX |

EMULATOR ONLY · FEATURE DEFAULT OFF · LEGACY AUTHORITY UNCHANGED · PRODUCTION WRITE NOT AUTHORIZED · MIGRATION NOT AUTHORIZED · BACKFILL NOT AUTHORIZED · DEPLOYMENT NOT AUTHORIZED · BODY REGION ANSWERED BLOCKED · SUPPORT DEFERRED
