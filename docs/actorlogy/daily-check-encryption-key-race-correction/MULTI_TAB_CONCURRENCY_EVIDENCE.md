# Same-origin two-page concurrency
Two pages shared one fresh browser storage context and HTTP origin. A deterministic barrier held both native generation paths until both callers arrived (2 arrivals); it did not replace native crypto or IndexedDB results.
Three iterations: one persisted key/add, zero replacement/decryption failure/deletion, two ciphertexts. Reloading both pages recovered both drafts. This is cross-page arbitration evidence, not only Promise.all in one page.
Workers/service workers, alternate browsers and cross-origin sharing were not tested. Cross-origin key sharing is not intended.
