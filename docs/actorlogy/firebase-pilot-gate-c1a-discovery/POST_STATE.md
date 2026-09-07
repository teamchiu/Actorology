# Post-State

| State | Pre | Post |
| --- | --- | --- |
| Firebase App Check API | DISABLED | DISABLED |
| reCAPTCHA Enterprise API | DISABLED | DISABLED |
| keys | 0 | 0 across two enabled snapshots |
| Enterprise config | UNCONFIGURED/EMPTY | unchanged across two enabled snapshots |
| service enforcement | zero records | unchanged across two enabled snapshots |
| IAM bindings | SHA-256 `697f...beaf` | identical |
| bound Google-managed identities | set SHA-256 `a8fb...0f5b` | identical |
| five existing env files | pre hashes recorded | all current hashes identical |

Runtime/Rules/package functional diff from parent: zero. No IAM mutation.
