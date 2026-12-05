# IAM SIDE EFFECT AUDIT

HUMAN-APPROVAL-049; target commit e09f1ff196d241cdf42b871b0a342afb242ea542.

Captured 2026-09-11T12:21:40.845Z to 2026-09-11T12:21:52.843Z. Artifact: artifacts/firebase-pilot-gate-c1b-independent-audit/gate-c1b-independent-external-state-audit.v0.1.json.

```json
{
  "bindings": [
    {
      "role": "roles/firebase.managementServiceAgent",
      "conditionHash": null,
      "members": [
        "2b4cdad61790257dde1d3c8516deeb6185caf7de070845dac82cb4d7b94c4b35"
      ]
    },
    {
      "role": "roles/firebase.sdkAdminServiceAgent",
      "conditionHash": null,
      "members": [
        "5340926e659ddd81356f476fde773c8e1b88be92b7d159aab6b57a351d965e2c"
      ]
    },
    {
      "role": "roles/iam.serviceAccountTokenCreator",
      "conditionHash": null,
      "members": [
        "5340926e659ddd81356f476fde773c8e1b88be92b7d159aab6b57a351d965e2c"
      ]
    },
    {
      "role": "roles/firebaserules.system",
      "conditionHash": null,
      "members": [
        "753ad2b21f186c58afa160a91aeb093f26e90caecb40c26fde233bb25f267c6a"
      ]
    },
    {
      "role": "roles/firestore.serviceAgent",
      "conditionHash": null,
      "members": [
        "83d0fc6c8c4448388a1a68501c064cde9e53cde127af6f38f0812209582f686c"
      ]
    },
    {
      "role": "roles/owner",
      "conditionHash": null,
      "members": [
        "913ee2694a5c0ed1dd24482fe878df97d151f78fa37b77cbd85973310c787ab9"
      ]
    }
  ],
  "policyHash": "bbf673e5e8f8604f05e436a5e6ee210e83c874ed193736c9e93047f28e25bf1d",
  "fullPolicyHash": "45ec2731e3d1ecba7224538659b72eea0f57d77268b0c91e292fd10bba8cfdcf",
  "boundGoogleManagedIdentitySetHash": "a8fb742f3e518fea2fa04578ba7ecd575e52085ecff7109f603085e619bc0f5b",
  "boundCount": 2,
  "owner": true,
  "unboundServiceAccounts": "UNVERIFIED"
}
```

Cloud mutation, CreateKey/DeleteKey, API enable/disable, App Check update/enforcement, IAM change, local site-key integration, Hosted E2E, Functions deployment, Hosting deployment and Production Pilot authorization: FALSE.
