# Key Create Reconciliation

The approved exact `gcloud recaptcha keys create` invocation was submitted once
with explicit `--project=actorlogy-pilot-kr-01`. It timed out without a usable
response. No second create was sent. Immediate read-only inventory returned
`count=0`, so the result is `BLOCKED_KEY_COUNT_ZERO_NO_RETRY`.

Key create requests: `1`. Key delete requests: `0`.
