# ENTERPRISE KEY SPEC AUDIT

HUMAN-APPROVAL-049; target commit e09f1ff196d241cdf42b871b0a342afb242ea542.

Captured 2026-09-11T12:21:40.845Z to 2026-09-11T12:21:52.843Z. Artifact: artifacts/firebase-pilot-gate-c1b-independent-audit/gate-c1b-independent-external-state-audit.v0.1.json.

```json
{
  "resourceHash": "d2d037afb0453d7ee23d9ffa94cad5742365a69cf821bb2c8940e649659e1f28",
  "suffix": "f4ycFF",
  "displayName": "Actorlogy Pilot Web App Check",
  "webSettings": {
    "allowAllDomains": false,
    "allowedDomains": [
      "actorlogy-pilot-kr-01.web.app",
      "actorlogy-pilot-kr-01.firebaseapp.com"
    ],
    "allowAmpTraffic": false,
    "integrationType": "SCORE",
    "challengeSecurityPreference": "CHALLENGE_SECURITY_PREFERENCE_UNSPECIFIED"
  },
  "testingOptionsPresent": false,
  "wafSettingsPresent": false,
  "androidSettingsPresent": false,
  "iosSettingsPresent": false,
  "rawHash": "93293938bc12bfcab25b1d56291d3bce0a4852c720336d98a54aa262317328a7"
}
```

Cloud mutation, CreateKey/DeleteKey, API enable/disable, App Check update/enforcement, IAM change, local site-key integration, Hosted E2E, Functions deployment, Hosting deployment and Production Pilot authorization: FALSE.
