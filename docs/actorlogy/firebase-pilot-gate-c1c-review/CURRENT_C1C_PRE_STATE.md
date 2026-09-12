# CURRENT C1C PRE STATE

Authority: HUMAN-APPROVAL-050. Parent frozen C1B: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

Fresh read-only Cloud observations: 2026-09-12T04:08:15.918Z to 2026-09-12T04:08:44.731Z. Parent: 1034aaaa05baf56dd0a9a9549bd66ccbe973d750.

```json
{
  "target": {
    "project": "actorlogy-pilot-kr-01",
    "number": "157749312265",
    "app": "1:157749312265:web:4a1035e9f5fb5dda9c31d8"
  },
  "apiStates": {
    "recaptchaenterprise.googleapis.com": "ENABLED",
    "firebaseappcheck.googleapis.com": "ENABLED"
  },
  "keyCount": 1,
  "key": {
    "suffix": "f4ycFF",
    "keyIdHash": "3f1238a9086ccbabf696158b4cdf2a25c6ea043db520074291ec9faa27c64dd9",
    "resourceHash": "d2d037afb0453d7ee23d9ffa94cad5742365a69cf821bb2c8940e649659e1f28",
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
    "rawHash": "93293938bc12bfcab25b1d56291d3bce0a4852c720336d98a54aa262317328a7"
  },
  "config": {
    "name": "projects/157749312265/apps/1:157749312265:web:4a1035e9f5fb5dda9c31d8/recaptchaEnterpriseConfig",
    "siteKeyPresent": false,
    "tokenTtl": "3600s",
    "minValidScore": 0.5,
    "hash": "4600020d4a5a6a9d75c337ef3cdc0ca7a73f37bad0e9fc28c87630e843fd07ce"
  },
  "enforcement": {
    "count": 0,
    "hash": "4f53cda18c2baa0c0354bb5f9a3ecbe5ed12ab4d8e11ba873c2f11161202b945"
  },
  "iam": {
    "policyHash": "bbf673e5e8f8604f05e436a5e6ee210e83c874ed193736c9e93047f28e25bf1d",
    "fullPolicyHash": "45ec2731e3d1ecba7224538659b72eea0f57d77268b0c91e292fd10bba8cfdcf",
    "boundHash": "a8fb742f3e518fea2fa04578ba7ecd575e52085ecff7109f603085e619bc0f5b",
    "owner": true,
    "unboundServiceAccounts": "UNVERIFIED"
  },
  "checks": {
    "prior": true,
    "identity": true,
    "apis": true,
    "count": true,
    "key": true,
    "config": true,
    "urlEncoding": true,
    "enforcement": true,
    "iam": true,
    "permission": true,
    "local": true
  }
}
```

No actor data was accessed. Existing unrelated dirty state and env hashes are captured in the artifact; Cloud mutation=0.

## Authority boundary

- APP CHECK CONFIG UPDATE AUTHORIZATION = FALSE
- APP CHECK ENFORCEMENT AUTHORIZATION = FALSE
- IAM CHANGE AUTHORIZATION = FALSE
- LOCAL PILOT SITE KEY INTEGRATION AUTHORIZATION = FALSE
- HOSTED E2E AUTHORIZATION = FALSE
- FUNCTIONS DEPLOYMENT AUTHORIZATION = FALSE
- HOSTING DEPLOYMENT AUTHORIZATION = FALSE
- PRODUCTION PILOT AUTHORIZATION = FALSE
