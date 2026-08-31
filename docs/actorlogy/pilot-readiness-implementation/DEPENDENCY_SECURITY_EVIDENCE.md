# Dependency Security Evidence

Dependency and lockfile versions changed by Step 2L: `0`.

APRIR Pilot-path High advisories remain:

- `react-router-dom@7.18.1 -> react-router@7.18.1`; fixed `7.18.2`; current BrowserRouter path has no RSC action mode.
- `firebase-admin@13.10.0 -> @google-cloud/storage@7.21.0 -> fast-xml-parser@5.10.0`; fixed `5.10.1`; Functions source imports no Storage/XML path.

Read-only audit on 2026-09-01 reported root 24 total/10 high and Functions 10 total/1 high. These totals include tool/development and transitive findings beyond the two APRIR Pilot-path dispositions. No `audit fix`, `update`, install, override or version bump was performed.
