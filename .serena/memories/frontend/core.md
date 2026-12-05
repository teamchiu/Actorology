# Browser application
- src/main.tsx boots the app; src/App.tsx owns BrowserRouter, lazy routes, authentication/approval gating, and app lifecycle integration.
- Routes are separated under src/routes/me, src/routes/staff, and src/routes/admin. Shared authentication screens live under src/components/auth.
- Zustand stores include useAuthStore, useSettingsStore, and useOfflineQueueStore. App-level lifecycle involves useOfflineSync, useAppLifecycle, privacyShield, and clearActorSessionCaches.
- Session cleanup and offline queue handling are security boundaries: preserve UID-scoped actor isolation and logout/account-switch cleanup.
- Vitest configuration is inside vite.config.ts: jsdom, globals, src/setupTests.ts, synthetic Firebase env values, and a virtual:pwa-register/react alias to src/mocks/pwaRegister.ts.
- src/__tests__ is excluded from tsconfig.app.json; a successful browser build alone does not validate test files.
- Default Vitest configuration excludes specific emulator-dependent probes/contracts; default test success is not emulator coverage. Select checks using `mem:task_completion`.
