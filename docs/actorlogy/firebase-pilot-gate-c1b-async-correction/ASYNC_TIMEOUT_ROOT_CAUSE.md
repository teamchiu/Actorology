# Async Timeout Root Cause

The HAP-045 failure was caused by treating a blocking `gcloud services enable`
process as the completion authority. Its Service Usage operation name was not
captured before timeout. HAP-046 separated submit, operation poll, and service
state read-back. Both API LROs then completed successfully. This does not explain
the later key-create timeout; that cause remains unverified.
