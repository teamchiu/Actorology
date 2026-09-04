# Token Invariant Audit

Status: **PASS**

The implementation did not change either token helper:

- Standard token: `getToken(appCheck, false)`
- Limited-use token: `getLimitedUseToken(appCheck)`

Focused tests exercised both calls and returned only their token string. No
storage, queue, cache or persistence write was added. The provider change only
selects the SDK provider during App Check initialization.
