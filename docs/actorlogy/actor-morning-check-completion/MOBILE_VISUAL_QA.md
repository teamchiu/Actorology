# Mobile visual and browser QA

Actual Edge: 360, 390, 393 and 430 CSS-pixel widths; no horizontal document overflow.
Shared Actor PageShell/TopBar/StatusCard/buttons and spacing, typography, muted
green palette replace the old route's separate legacy checkin appearance. Existing
navigation remains; long condition/support pages scroll with bottom safe spacing.

Real browser choice targets measured at least 48px tall. Selected state uses
aria-pressed plus outline/background; focus-visible outlines, fieldsets/legends,
range/textarea labels, h1 step focus, progressbar semantics, error alerts and reduced
motion remain. These checks are not a complete WCAG/screen-reader certification.

Screenshots (synthetic data only): sleep-390.png, condition-390.png, support-390.png,
online-support-review-390.png, offline-sync-review-390.png, error-429-390.png.
Full-page captures include a fixed navigation overlay at the viewport position;
scrolling is required on long steps. Do not mistake a screenshot's composite
fixed overlay for proof that every state fits a single screen or takes 30 seconds.

Browser matrix:

| Case | Evidence | Status |
| --- | --- | --- |
| Fresh user NO / YES optional support | REAL_EMULATOR | PASS |
| Partial save / page reload / browser restart | REAL_EMULATOR | PASS |
| Completed offline queue / actual sync | REAL_EMULATOR | PASS |
| Offline cold reload/start | REAL diagnostic | BLOCKED, navigation failed; ciphertext retained |
| 429 / 422 / 503 / 500 answer retention | SYNTHETIC_MOCK HTTP, real IndexedDB | PASS |
| Wrong response identity | SYNTHETIC_MOCK HTTP | PASS, no successful cache |
| Actor/production draft isolation / revision ACK | Actual browser crypto with synthetic session | PASS |
| Non-extractable stable key / corrupt cipher preservation | Actual browser crypto with synthetic session | PASS |
| Body codes and unsupported free text | UI_ONLY + server validation | ANSWERED selection blocked by frozen dictionary |
| NO hides optional detail | UI_ONLY | PASS |
| Date crossover / rapid duplicate submit | SYNTHETIC_MOCK unit | PASS |
| Physical-device human timing / assistive-tech audit | Not executed | NOT FIELD VERIFIED |

Final browser suite: 9 PASS, 0 retries. Of these, 2 are real emulator journeys,
6 are isolated synthetic-session probes and 1 is UI-only; offline cold start is
an explicitly failed diagnostic boundary within the otherwise passing sync journey.
