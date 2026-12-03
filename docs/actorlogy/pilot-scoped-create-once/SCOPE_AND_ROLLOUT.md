# Pilot scoped create-once — authorized local correction

Authority: Product Owner's execution-version attachment, 2026-10-02, explicitly supersedes the previous reproduction prerequisite for this narrow correction. Synthetic local implementation/validation only; no stage, commit, Manifest update or activation/deployment/cloud authority.

| Gap | Local correction boundary |
| --- | --- |
| Same-identity authority transaction lock contention | `functions/src/dailyCheckCreateOnce.ts`, minimal `routes/me.ts` wiring |
| Deterministic error/identity/winner/order/config tests | New focused test; retain old transaction tests on non-Pilot path |
| 1,100 request acceptance | Isolated synthetic demo emulator harness, original deadlines/concurrency, disposable instrumentation only |
| Deployment/old writers/legacy live state | Document prerequisites only; no activation |

No reproduction gate is run. Existing historical contention evidence is the approved implementation basis.

Activation requires BOTH server values `ACTOROLOGY_DAILY_CHECK_RATE_LIMIT_MODE=PILOT_IDEMPOTENT_ONLY` and `ACTOROLOGY_DAILY_CHECK_STORAGE_MODE=SCOPED_DC2`. Capability only retains the existing compatibility guard; client hints cannot select the backend branch. Invalid/missing values retain the existing safe defaults. Pilot LEGACY_COMPAT/ROLLING_COMPAT and all non-Pilot configurations retain their transaction path and limiter behavior.

The frozen scoped identity is unchanged: `dc2:${encodeURIComponent(actorId)}:${encodeURIComponent(productionId)}:${serverKstDate}`. Existing exact authority is checked first. New authority uses one nontransactional `DocumentReference.create()` with the existing payload. Only structured ALREADY_EXISTS or uncertain UNAVAILABLE/DEADLINE_EXCEEDED outcomes permit exact scoped/legacy reads and strict identity/schema verification; no write retry, overwrite, migration, previous-date fallback or false success. No valid exact scoped authority means no Canonical invocation. Legacy-only authority cannot prove a scoped create outcome. Canonical ordering remains authority-first.

Future Pilot activation requires fully propagated server code, explicit server Pilot/scoped configuration, no unsupported old Pilot writer and satisfied target legacy live-state prerequisite. Create-only cannot atomically fence an unsupported concurrent legacy writer; this prerequisite is not replaced by local tests. Do not activate in this gate.

Separate SUPPORT DELIVERY release blocker remains untouched. All existing frontend/encryption/History/offline/Rules/App Check/config/package behavior remains frozen.
