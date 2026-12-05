# Pre-Create Key Inventory

After both APIs were confirmed enabled, live REST inspection found:

- Enterprise key count: `0`
- App Check siteKey: absent
- tokenTtl: `3600s`
- minValidScore: `0.5`
- enforcement/service records: `0`

The single CreateKey POST was allowed only after this check passed.
