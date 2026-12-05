# AUDIT LIMITATIONS

HUMAN-APPROVAL-049; target commit e09f1ff196d241cdf42b871b0a342afb242ea542.

Captured 2026-09-11T12:21:40.845Z to 2026-09-11T12:21:52.843Z. Artifact: artifacts/firebase-pilot-gate-c1b-independent-audit/gate-c1b-independent-external-state-audit.v0.1.json.

```json
{
  "limitations": [
    "UNBOUND_SERVICE_ACCOUNT_SIDE_EFFECT = UNVERIFIED; no separate service-account inventory requested. Bound identities and policy verified; historical auditConfigs/etag comparison unavailable.",
    "CreateKey Admin Activity resourceName identifies the exact parent project, not the key. Successful event timing matches HAP-048; key-level identity is independently established by current LIST/GET and frozen response. Initial strict key-hash comparison flagged this representation difference; no Cloud correction performed."
  ],
  "scope": "Point-in-time metadata read-only audit. No real actor data, Hosted E2E or deployment. Historical CreateKey exactly-one provenance uses frozen HAP-048 evidence, not replay. Unit/build not rerun: no functional code modified; audit script lint and independent validation required.",
  "localHarness": "First attempt stopped before Cloud requests due to EISDIR while hashing an unrelated nested directory. Audit-only recursive hashing corrected; no functional file changed."
}
```

Cloud mutation, CreateKey/DeleteKey, API enable/disable, App Check update/enforcement, IAM change, local site-key integration, Hosted E2E, Functions deployment, Hosting deployment and Production Pilot authorization: FALSE.
