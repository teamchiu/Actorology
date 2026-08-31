# Replay Activation Guard

`functions/src/pilotReadiness/pilotGate.ts::evaluatePilotOperationalGate` reads server environment only. Body, query, request headers, cookies and localStorage are not inputs.

Default state:

- `pilotReplayProtectionEnabled=false`
- `pilotProjectConfigured=false`
- `pilotExternalEnvironmentReady=false`
- `hostedAppCheckE2EPassed=false`
- `productionPilotEligible=false`

The only active seam is an explicit synthetic local test envelope requiring all replay/local-test flags, preproduction test mode, Emulator evidence and a `demo-*` project. Unknown environment, malformed values and non-demo project identity fail closed. Production activation is structurally unavailable because no approved Pilot identity is stored.
