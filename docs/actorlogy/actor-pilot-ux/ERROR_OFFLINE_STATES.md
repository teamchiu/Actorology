# Error and offline states

Verified server response → submitted. Completed input in the existing encrypted queue → pending on this device, not submitted. A pending item takes precedence over cached completion. Current partial draft survives navigation only, not browser reload; no durable-draft promise is made.

429: explicit retry message, retain answers. 422 identity conflict and 409 already-exists error: retain answers, no success inference. 503 client upgrade required: update message. Response identity mismatch: explicit failure and no successful cache. Existing transient-500/offline queue behavior is preserved, not redesigned. No request deadlines, transaction policy or limiter behavior changed.

Home read failure offers retry and does not report absence as known. A presentation-only read deadline shows unknown status; it neither cancels nor changes backend requests. Cross-actor/project stale results are discarded. Queue mutation, token lifecycle and AES-GCM/key initialization are unchanged.
