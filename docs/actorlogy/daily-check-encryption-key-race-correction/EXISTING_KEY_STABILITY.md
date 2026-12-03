# Existing key stability
Seed a valid persisted key and encrypted draft, then two same-origin pages save concurrently. Native generation/add/put counts were 0 during the concurrent saves. Existing seed plus both new records recovered (3), persisted key count 1. No replacement or rotation occurred.
Missing key with existing ciphertext is separately tested: KEY_UNAVAILABLE, no generation/add/replacement, both records preserved.
