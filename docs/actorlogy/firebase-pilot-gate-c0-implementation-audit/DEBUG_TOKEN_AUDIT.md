# Debug Token Audit

Status: **PASS**

The source still requires all three conditions before assigning the browser
debug token: browser context, a configured debug value, and
`!import.meta.env.PROD`. `MODE === 'pilot'` is used only for provider selection
and does not bypass this production guard.

The Pilot production matrix test verified that a supplied synthetic debug value
does not set `window.FIREBASE_APPCHECK_DEBUG_TOKEN`. The Pilot build contained
no site-key environment-name literal or synthetic site key.
