# HAP-045 Attempt Classification

Classification: `REQUEST_NOT_OBSERVED_IN_ADMIN_ACTIVITY`

HAP-045 timed out during the first Service Usage enable command and never
reached its CreateKey code path. The Admin Activity window contains no CreateKey
or DeleteKey event. This was not a CreateKey service timeout.
