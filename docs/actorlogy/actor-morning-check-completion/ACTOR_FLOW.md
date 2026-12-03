# Actor Morning flow

Home → Sleep (2) → Condition (4) → Support (4 conditional fields) → Review →
existing verified submission → completed Home. `/me/checkin` now renders the
Morning component; the legacy component remains a named regression-only export.

Sleep records exact minutes: slider, 6/7/8/9-hour shortcuts and ±1 minute buttons;
quality is 1–5. Condition buttons preserve each question's own 0–10 direction and
registry anchors. No required keyboard or default fabricated answer.

YES reveals optional body/timing/note; NO/UNSURE hide answered details. Body region
selection is not invented: dictionary-empty notice and approved missing choices
only. Review shows sleep, count of condition responses and support status, not
codes, raw JSON, medical findings or readiness.

Home uses NOT_STARTED, PARTIAL_DRAFT, OFFLINE_COMPLETED_PENDING, SYNCING,
SUBMITTED and RETRY/unknown presentations. Pending retry triggers the existing
queue, not just a read refresh. Confirmed server absence cannot become submitted
because of a stale local-date cache. History is same actor + production, newest
28 submission dates through the existing approved index/read boundary, no scores.

Server window resolves current KST date. Old or unresolved context requires explicit
review; reconnection never sends partial answers automatically. Existing immutable
same-day records are reused without overwriting, and newly entered changes are not
advertised as recorded support.

Design target: standard NO-support path is 7 answer taps + 3 Next taps + Submit
(plus Home start), with scrolling and optional review as needed. No measured human
completion claim: **HUMAN TIMING NOT YET FIELD VERIFIED**.

Support request capture is implemented in the existing record. There is no
authorized connected staff receipt/acknowledgement contract for these new fields.
**SUPPORT DELIVERY = FOLLOW-UP RELEASE BLOCKER**. No push/email/Slack was added.
