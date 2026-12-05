# Direct REST Create Design

Design only; request was not sent.

```json
{
  "displayName": "Actorlogy Pilot Web App Check",
  "webSettings": {
    "allowedDomains": [
      "actorlogy-pilot-kr-01.web.app",
      "actorlogy-pilot-kr-01.firebaseapp.com"
    ],
    "allowAllDomains": false,
    "allowAmpTraffic": false,
    "integrationType": "SCORE"
  }
}
```

The schema permits this body. `allowAllDomains=false` and `allowAmpTraffic=false`
are explicit for auditability. testingOptions, wafSettings, and challengeSettings
are absent. CreateKey returns `Key`, not an operation.
