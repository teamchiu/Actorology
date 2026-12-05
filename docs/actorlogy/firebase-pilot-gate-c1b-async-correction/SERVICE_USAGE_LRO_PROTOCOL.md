# Service Usage LRO Protocol

The correction used Service Usage REST v1. Each API received exactly one enable
POST. Its `operations/*` name was captured, polled by a separate GET invocation,
and followed by an independent Service Usage state GET. No access token was
printed or persisted. Failure rollback used the same split protocol with
`disableDependentServices=false`.

Official references:

- https://docs.cloud.google.com/service-usage/docs/reference/rest/v1/services/enable
- https://docs.cloud.google.com/service-usage/docs/reference/rest/v1/services/disable
