# API Enablement Evidence

The first exact gcloud command attempted only
`recaptchaenterprise.googleapis.com` with
`--project=actorlogy-pilot-kr-01`. It timed out after 180 seconds before a
verified ENABLED read-back. Firebase App Check enable was not attempted in the
successful sequence because execution stopped immediately.

Outcome is `UNVERIFIED_TIMEOUT_THEN_RESTORED`, never counted as successful
enablement. No unrelated API command was issued.
