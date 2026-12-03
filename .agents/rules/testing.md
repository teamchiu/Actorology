# TEAM CHIU Workspace Rule: Testing & Verification

## 1. Testing Pyramid
- **Unit Tests (Vitest)**: Pure functions, Zod validation schemas, data transformations, formatters, and utility logic.
- **Component Tests (Vitest + Testing Library)**: UI components, rendering under empty/loading/error states, user interactions, keyboard shortcuts, and accessibility attributes.
- **Security & Rules Tests (@firebase/rules-unit-testing + Firebase Emulator)**: Firestore security rules, multi-tenant project isolation, role boundary enforcement, and denial of direct client access to sensitive collections.
- **Integration Tests**: Cloud Functions callables and transactional flows (`joinProject`, `submitCrewProfile`, `getCrewHealthDetail`).
- **End-to-End Tests (Playwright)**: Critical operational user journeys across desktop, laptop, and tablet viewports.

## 2. No Mock Theater for Security & Cloud Functions
- Never test Firestore Security Rules against mocked objects. Use `@firebase/rules-unit-testing` connected to the local Firebase Emulator.
- Integration tests for authentication and role changes must verify token revocation and immediate enforcement.

## 3. Playwright Multi-Viewport Verification
- Visual and interaction testing must be executed against 5 canonical viewport widths:
  - 2560px: Ultra-wide high-density command center
  - 1920px: Standard 1080p desktop dashboard
  - 1440px: High-end laptop display
  - 1280px: Standard laptop display
  - 1024px: Tablet landscape / compact laptop

## 4. Strict Quality Gate
- Before any release or completed milestone:
  1. `typecheck` (`tsc --noEmit`) passes with 0 errors.
  2. `lint` (`eslint`) passes with 0 errors.
  3. `vitest` unit, component, and security rules test suites pass.
  4. `next build` passes Turbopack production compilation.
  5. Playwright visual and interaction checks pass.
