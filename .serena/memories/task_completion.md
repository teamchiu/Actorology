# Completion evidence
- Establish applicable approval and allowed file matrix before choosing validation. Preserve unrelated dirty changes; inspect diff and staged paths. Avoid broad git add .; commits/push/deploy depend on explicit scope.
- For authorized general application implementation, baseline commands are npm.cmd run lint, npm.cmd run test, npm.cmd run build, and npm.cmd --prefix functions run build.
- npm.cmd run qa:predeploy bundles local test/lint/browser build/Functions build. Its name is not deployment permission.
- Use focused tests and the affected subsystem's validate/check-drift commands from `mem:suggested_commands`; add required phase-specific scope/manifest validators from the current approval and handoff.
- Default Vitest coverage excludes emulator-only probes; browser build excludes src/__tests__. Report actual executed coverage.
- Emulator integration requires explicit local synthetic scope and verified demo targets. Relevant root scripts include emulator-write:check-scope, emulator-write:test, preprod-hardening:test-rules, preprod-hardening:test-functions, and pilot-readiness:test-local; inspect definitions before running.
- Read-only review and onboarding do not require source edits, generators, or builds merely to look complete.
- Frozen validators/tests must not be weakened to turn an implementation difference into a PASS. Record scope limitations or stale historical expectations as evidence.
- Report changed files, checks run, failures/limitations, and remaining authorization boundaries. Local passing checks do not establish independent audit acceptance, Hosted E2E, Pilot, or production readiness.
