# Canonical Morning intake — local implementation

Authority: current Product Owner Actor Morning Check end-to-end sprint request.
Baseline: `fix/daily-check-encryption-key-init-race-v0.1`, HEAD
`f39312e9487a78bc9e785c6dd564a31731c585d2`. No deployment authority.

Frozen source: AMR `master-registry.json` and AQD
`questionnaire-definition.v0.1.json`; exactly ten ASDC-Q-0.1 questions, no APEX.
AMR SHA256: `E6746DC3530A8D13574F1B5A98C893DE08618CF3577D077B774E55A79501CBFA`.
AQD SHA256: `7836CFD27C6A6674ACB18DC19E98B44D15B2F31EE196E020C9A78C6717751193`.

| Field | Answered value | Submission requirement |
| --- | --- | --- |
| sleep_duration_min | integer 0–1440 minutes, step 1 | optional |
| sleep_quality | integer 1–5 | optional |
| fatigue_current | integer 0–10 | optional |
| physical_discomfort_current | integer 0–10 | optional |
| shooting_related_burden | integer 0–10 | optional |
| global_condition_anchor | integer 0–10 | optional |
| support_request_status | YES / NO / UNSURE | optional |
| body_region_events | answered form blocked: approved dictionary empty | optional; approved missing responses only |
| preferred_support_timing | AS_SOON_AS_POSSIBLE / DURING_BREAK / AFTER_SHOOT / DISCUSS_WITH_STAFF | optional; answered detail requires YES |
| support_request_note | string up to 500 characters | optional; answered detail requires YES |

Transport: existing POST `/me/daily-check`, marker `ASDC_MORNING_V1`.
`answers` is a field-keyed map of `{responseState: 'ANSWERED', value}` or
`{responseState: 'MISSING', missingCode}`. Missing codes are checked against the
specific registry question; UI uses only AQD actor-selectable missing options.
Omitted optional fields stay absent, not zero or fabricated answers.
Unknown versions, APEX/unknown fields, extra envelope properties, bad types,
fractions/ranges/enums, unapproved body answers and invalid support details reject
with sterile HTTP 422 before existing-record reuse, authoritative writes or candidates.

Server authentication/profile, assigned production, consent and KST date remain
authoritative. Local date is ignored for authoritative identity. Existing storage
mode decisions, transaction immutability, scoped/legacy compatibility, rate limiter
and authoritative-before-candidate ordering remain in place.

Morning persists canonical answers, registry/version metadata and minimal
`metrics: {date, questionnaireVersion}` in the existing authoritative checkin
collection. It does NOT invent six legacy answers, scores or health interpretations.
Existing six-answer clients still use the old normalization/formula. Morning
envelopes are excluded from their historical baseline samples, without modifying
the frozen science engine or recalculating records.

Success identity: authenticated userId, productionId, server date, matching metrics
date and matching Morning version. Client rejects identity/version mismatch before
caching or clearing a draft. Legacy same-day submissions remain immutable; they
cannot be silently upgraded or advertised as a newly captured support request.

This is canonical intake into the existing authoritative path, NOT activation of
production Canonical Write or Canonical Direct Read. Candidate tests remain demo-only.
