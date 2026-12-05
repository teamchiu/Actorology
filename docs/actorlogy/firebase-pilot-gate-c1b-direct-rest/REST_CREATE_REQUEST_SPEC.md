# REST Create Request Specification

The in-memory JSON contained only:

- displayName: `Actorlogy Pilot Web App Check`
- webSettings integration: `SCORE`
- exact Firebase Hosting domains
- allowAllDomains: `false`
- allowAmpTraffic: `false`

allowedDomains was validated as a JSON array. localhost, custom domains,
challengeSecurityPreference, challengeSettings, testingOptions, and wafSettings
were absent. The body hash is retained in the artifact.
