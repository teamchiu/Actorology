# C1B Enterprise Key Preparation Plan

Future work requires separate explicit authorization. Frozen order:

1. Verify exact project `actorlogy-pilot-kr-01`, number `157749312265`, and app ID.
2. Verify APIs/key/config/enforcement pre-state; stop on mismatch.
3. Enable only Firebase App Check if needed and reCAPTCHA Enterprise; read back.
4. Create exactly one key: display `Actorlogy Pilot Web App Check`, WEB, SCORE,
   no challenge, `allowAllDomains=false`, exact domains
   `actorlogy-pilot-kr-01.web.app` and `actorlogy-pilot-kr-01.firebaseapp.com`;
   localhost/custom domains absent.
5. GET key; require inventory=1 and exact fields.
6. GET App Check config; require siteKey absent. Require enforcement OFF/zero records.
7. Do not PATCH App Check, modify env, deploy, or run Hosted E2E. Independent audit.

Wrong key/domain: STOP. Correction or deletion needs its own exact approved
operation; never silently patch malformed key. App Check metadata remains State A.
