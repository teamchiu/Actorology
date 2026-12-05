# Temporary API Enablement Evidence

HAP-043-authorized transitions, each exact-project scoped and read back:

| API | Enable | Restore |
| --- | --- | --- |
| firebaseappcheck.googleapis.com | ENABLED verified | DISABLED verified |
| recaptchaenterprise.googleapis.com | ENABLED verified | DISABLED verified |

Only these four Service Usage mutations occurred. A first transport-allowlist
attempt briefly called enable and then disable but could not poll its operation;
both APIs were independently read back DISABLED before the successful run. Its
restored-attempt hash and transition summary remain in the artifact.
