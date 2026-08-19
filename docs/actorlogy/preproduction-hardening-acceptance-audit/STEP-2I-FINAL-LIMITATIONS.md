# Step 2I Final Limitations

> INDEPENDENT AUDIT ONLY
> PRODUCTION WRITE NOT AUTHORIZED
> PRODUCTION PILOT NOT AUTHORIZED
> MIGRATION NOT AUTHORIZED
> CANONICAL PRIMARY NOT AUTHORIZED
> DEPLOYMENT NOT AUTHORIZED

The following remain unresolved and must not be interpreted as Production authorization:

- Exact Production Firebase project ID
- Three external App Check Browser E2E scenarios
- `APP_CHECK_REPLAY_TOKEN_CONSUMPTION_POLICY = PRODUCT_OWNER_DECISION_REQUIRED`
- Retention policy
- Quantitative alert thresholds
- Exact Pilot size
- Applicable dependency advisory remediation review

The initial Step 2I validator run failed on the two unregistered audit-marker hashes and passed after the authorized Manifest reconciliation. Historical Step 2F/APPHR/APHIR runtime validators report pre-implementation pin drift caused solely by the authorized Step 2I Runtime paths and are classified `NOT_APPLICABLE_AFTER_AUTHORIZED_STEP_2I_IMPLEMENTATION`. Their security semantics and sources were not modified.
