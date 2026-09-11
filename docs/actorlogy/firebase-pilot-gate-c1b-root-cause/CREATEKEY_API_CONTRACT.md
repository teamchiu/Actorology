# CreateKey API Contract

Official REST contract:

- `POST /v1/projects/{project}/keys`
- request body: `Key`
- success response: newly created `Key`
- long-running operation: **no**
- required permission: `recaptchaenterprise.keys.create`

Sources:

- https://docs.cloud.google.com/recaptcha/docs/reference/rest/v1/projects.keys/create
- https://docs.cloud.google.com/recaptcha/docs/reference/rpc/google.cloud.recaptchaenterprise.v1

Service Usage LRO handling must not be applied to CreateKey.
