# Security Alert Local Implementation

The local closed contract contains exactly eight events: privacy boundary violation, unauthorized read/write accepted, production escape, project isolation bypass, authority bypass, App Check bypass and unexplained canonical/Legacy data loss.

`emitSecurityCriticalEvent` accepts only closed metadata and rejects token-, answer-, comment-, body- or identity-shaped content. Every accepted critical event returns:

- `CANONICAL_GATE_OFF_REQUIRED`;
- operator review required;
- Product Owner escalation required;
- no automatic destructive action;
- `NONE_LOCAL_ONLY` external delivery.

No Cloud Logging metric, Monitoring policy, email, SMS, Slack or PagerDuty integration was created.
