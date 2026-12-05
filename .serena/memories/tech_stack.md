# Runtime and tool boundaries
- Root package is ESM; browser application uses React, TypeScript, Vite, React Router, Zustand, Firebase Web SDK, Framer Motion, and Tailwind. PWA integration lives in vite.config.ts.
- functions/ is a separate npm package, with Node 22 declared in functions/package.json. Its TypeScript emits CommonJS into functions/lib; root browser tooling uses a different compilation configuration.
- Root and Functions dependencies must be resolved from their own package manifests; do not assume Firebase Admin or TypeScript versions match between packages.
- Root build is tsc -b followed by vite build. Functions build is a separate tsc invocation.
- Vitest/jsdom and Testing Library cover local browser tests; MSW and the PWA module mock support tests. Firebase emulators and Playwright have separate scoped workflows.
- Exact dependency versions and script definitions belong to package.json and functions/package.json, not durable memory. Dependency changes require task-specific authority.
