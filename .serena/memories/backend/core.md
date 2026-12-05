# Firebase Functions
- functions/src/index.ts exposes the Express API through Firebase Functions v2 onRequest.
- Middleware setup is imported from functions/src/middleware; router modules are functions/src/routes/auth, me, staff, and admin.
- Authentication and App Check middleware are separate components. Preserve server-side consent/access controls and existing ordering when work is authorized.
- Legacy writes remain authoritative under the emulator canonical-write design. Canonical candidate execution must follow successful Legacy validation and transaction commit; CANDIDATE_ONLY must remain impossible.
- Canonical write/read and dual-write activation are separately governed; never infer activation from generated contracts or passing local tests.
- functions/tsconfig.json compiles src to lib as CommonJS. functions/lib is generated output, excluded by root lint and the root test script.
- functions/src/writePath and functions/src/pilotReadiness have focused synthetic/emulator tests exposed by root scripts. Functions compilation and emulator tests are separate from browser build checks; use `mem:task_completion`.
