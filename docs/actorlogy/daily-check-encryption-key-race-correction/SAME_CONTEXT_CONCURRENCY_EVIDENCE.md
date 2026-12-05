# Same-context concurrency
Native Edge executed tests/e2e/daily-check-key-race.spec.mjs against the current storage module transpiled into an isolated local harness. Native Web Crypto and IndexedDB were used, not mocked results.
Two concurrent first saves repeated three times: persisted key 1, add 1, replacement 0, failure/deletion 0, recovered 2 including reload.
Twenty concurrent first saves repeated three times: key 1, ciphertext 20, recovered 20, decrypt failure/loss 0, replacement 0. Reload recovery passed. Authority convergence is proven by every ciphertext decrypting through the single persisted key, without exporting key material.
