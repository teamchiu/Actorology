# Declared and observed Functions options

`functions/src/index.ts` exports the v2 `api = onRequest({ region:'asia-northeast3', memory:'512MiB', timeoutSeconds:30, concurrency:20, maxInstances:20 }, app)`. No `setGlobalOptions` declaration was found for this function. Thus `DECLARED_TIMEOUT_SECONDS = 30`, `DECLARED_CONCURRENCY = 20`, `DECLARED_MAX_INSTANCES = 20`.

The prior failed local emulator log explicitly emitted `Your function timed out after ~30s` and `Request to function failed: Error: socket hang up`. This is consistent with the explicit function option, not an assumed Firebase default. The client `AbortSignal.timeout(55000)` and Vitest `--testTimeout=60000 --hookTimeout=60000` are distinct outer layers. The disposable runner itself declares no extra HTTP timeout; no Express/application timeout was found in the inspected middleware/route. No value was changed.
