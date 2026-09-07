# Service Account Residual Limitation

`UNBOUND_SERVICE_ACCOUNT_SIDE_EFFECT = UNVERIFIED` because the dedicated IAM
service-account list returned HTTP 403. Absence or presence is not inferred.

Non-blocking disposition is limited to this review because C1A directly proved:
project IAM policy unchanged, bound Google-managed identities unchanged, no
Product Owner IAM mutation, both APIs restored DISABLED, and key/config/
enforcement mutation zero. Any future contradictory evidence reopens the gate.
