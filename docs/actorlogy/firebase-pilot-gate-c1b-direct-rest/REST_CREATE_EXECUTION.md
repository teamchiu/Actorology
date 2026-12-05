# REST Create Execution

Exactly one POST was sent to the official project keys endpoint. The access
token and Authorization header existed only in PowerShell process memory and
were cleared after the request. The request returned a `Key` response within
the finite timeout.

Create POST count: `1`. Retry count: `0`. Delete count: `0`.
