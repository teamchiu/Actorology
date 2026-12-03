# App-shell cache audit

Existing stack: Vite 8 + `vite-plugin-pwa`, generated Workbox service worker, `virtual:pwa-register/react`, generated `manifest.webmanifest`. No dependency changes or second PWA framework.

Static HTML/navigation fallback `/index.html`, actor Home and Morning chunks, shared startup/vendor JS/CSS, local icons; `/api/` excluded from navigation fallback. Admin/staff-only dashboard/report/members/control-center/actor-detail/health-profile chunks excluded from precache. Shared code necessary for startup remains static application code, not cached health responses.

Runtime caches are limited to existing Google font resources. No API/POST cache or background submission loop. Offline font rendering has a system fallback. Registration occurs in the built app; the dev entry deliberately unregisters workers and is not a cold-start acceptance target.

Update behavior: `skipWaiting=false`, no force-refresh import; partial drafts and pending entries protect update activation even outside the form. New worker installation does not force an active actor tab to reload. On browser close, normal lifecycle activation is allowed because the encrypted draft is persisted and version-checked.

Reference: [Vite PWA prompt-for-update documentation](https://vite-pwa-org.netlify.app/guide/prompt-for-update.html).

Local acceptance build: `actor-cold-offline-preview.mjs` compiles the real app/PWA to a disposable temporary directory. A guarded in-memory test adapter connects the unchanged Firebase initialization to localhost demo emulators; the production source still forbids production emulator connection. This is not Hosted App Check or production acceptance. A test-only rebuild endpoint changes the generated shell's synthetic version marker, not source or external state.
