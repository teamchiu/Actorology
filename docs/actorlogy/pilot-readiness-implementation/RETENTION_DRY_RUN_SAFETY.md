# Retention Dry-run Safety

Raw Daily Check records may be classified only as deletion candidates after eligibility. The following remain excluded:

- consent evidence;
- security audit evidence;
- legal/contract evidence;
- de-identified aggregates;
- final report artifacts.

Unknown classification becomes `OPERATOR_REVIEW_REQUIRED`. Even when execution and an approval reference are requested, the planner returns `EXECUTION_DISABLED`. Receipts contain hashes and closed counts, never raw answers, actor identity, support notes or body data.
