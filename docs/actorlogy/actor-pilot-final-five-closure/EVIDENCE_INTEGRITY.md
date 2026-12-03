# Final Five — Evidence Integrity Reconciliation

Scope: local synthetic verification only. No Manifest update, stage, commit,
cloud mutation, migration, deployment or activation authority is issued.

## Historical incident

Five files under `docs/actorlogy/actor-morning-check-completion/` were
overwritten before this closure sprint. The original files were untracked;
the available Git history and inspected local copies did not recover bytes
matching the historical SHA-256 pins below.

| Historical filename | Historical SHA-256 |
| --- | --- |
| condition-390.png | 5bce767ad4c7e8bb155c783e274c7a540e9702f6fceb6c5f330c72533a44e212 |
| error-429-390.png | 48d13398de7c00d891ba8eb5a03e3fd4a5dcc46907643d21e96c4a7a7d17b840 |
| offline-sync-review-390.png | 83a2af0cb35338d2ea08e83833478792f80a6535fa4c54af77416c5bccee82d0 |
| online-support-review-390.png | 535a40000fcceb6e16fe3b4d8d81cc812dfa5ca5f96914c9af8c34762d82589d |
| support-390.png | 08a18dcc7ba56bb114baa6557d7fa36757d50f81641d48f4531ff204e1aefb53 |

ORIGINAL SCREENSHOT BYTES = UNRECOVERABLE / NOT AVAILABLE

This is evidence loss, not restoration. Existing historical reports and their
previous PASS statements are not rewritten or represented as reverified.
The sprint baseline preserves the currently available five replacement files
and their current hashes. Those files are not overwritten again.

## Replacement evidence

POST-CORRECTION RELEASE EVIDENCE — NOT HISTORICAL ORIGINALS.

The new `actor-final-five.spec.ts` uses `test.info().outputPath`, and the
temporary runner isolates each run's output outside the repository. The
Morning and cold-offline screenshot calls also use test-local output paths.
Exported images reside in a unique run directory below
`artifacts/actor-pilot-final-five-closure/screenshots/`; the exporter rejects
an attempt to overwrite an existing image with different bytes.

The selected successful final browser run is `five-browser-1790921064034`.
Twenty-eight images cover Home, Morning, pending, date-review, completion,
History and installed unauthenticated offline guidance at widths 360, 390,
393 and 430. Per-image hashes and source-run identifiers are recorded in
`inventory.v0.1.json`. The earlier successful run is retained separately;
it is not silently replaced.

## Verification limits

All twenty-eight screenshots from `five-browser-1790902241213` were visually
inspected. The final selected run's 28 hashes are byte-identical to those
inspected captures, verified by SHA-256 comparison. The mobile
browser checks assert no horizontal overflow and primary target sizes of at
least 44 CSS pixels. Neutral pending/review/completion text does not rely on
colour alone. Full-page captures place fixed bottom navigation over the
captured scrolling content; real browser interaction tests scroll and use
the controls. These captures are not proof of every possible scroll position
or keyboard-focus visibility.

No screen-reader certification, native iOS/Android-device validation, light
theme audit, landscape audit or enlarged-text accessibility certification is
claimed. No real actor data, actual support delivery or cloud-hosted E2E was
used.

## Data and access boundary

History renders only actor/authorized-production submission dates and
submitted status, bounded to 28 records. The existing Firestore SDK query
still receives the actor's own full documents before local projection; this
change does not claim server-side field projection or zero health bytes on
the wire. No new backend endpoint, role access or Rules expansion is added.

The date proof is encrypted client guard metadata, not a client-selected
server document date. Unknown origin days and changed days require explicit
review. Existing encryption, queue age/capacity policies, backend identity,
limiter, transaction policy and Legacy/Canonical ordering remain unchanged.

The empty-offline case means installed/cached app files plus no prior actor
authentication/setup, as explicitly confirmed by the Product Owner. A wholly
uncached browser without network cannot execute this web application.
