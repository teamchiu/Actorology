# TEAM CHIU Workspace Rule: Architecture

## 1. Strict TypeScript Standards
- **Strict Mode Enforced**: `strict: true`, `noImplicitAny: true`, and `strictNullChecks: true` must always pass.
- **No `any` Policy**: Disallow `any` across domain and UI code. If third-party boundaries require untyped input, use `unknown` with runtime parsing via Zod schemas.

## 2. Feature & Domain Boundaries
- Organize code by domain contexts (`crew`, `health`, `projects`, `auth`, `audit`).
- Presentation components must NOT call Firebase SDK (`firebase/firestore`, `firebase/auth`) directly.
- All data access must pass through typed domain services, API clients, or custom hooks (`src/lib/api/*`, `src/lib/server/*`).

## 3. Reusable Domain DTOs
- All network and persistence payloads must map to explicit TypeScript DTO interfaces (`src/types/index.ts`).
- Never pass raw Firestore DocumentData directly into deep component trees. Convert Firestore Timestamps and document references at the service boundary into serializable DTOs.

## 4. No Giant Page Components
- Break down monolithic pages (`page.tsx`) into modular, single-responsibility components under `src/components/<domain>/`.
- Maximum file size target: < 250 lines per component. Complex logic must be extracted to domain hooks (e.g., `useCrewDirectory`, `useBodyMapSelection`).

## 5. Explicit State Lifecycle
- Every view and interactive component must handle and render 4 explicit states:
  1. `LoadingState` (skeleton or pulse loader matching content shape, no layout shifts)
  2. `EmptyState` (purposeful guidance, operational call to action)
  3. `ErrorState` (actionable recovery options, masked error details)
  4. `SuccessState` (clean operational surface)
- Never leave blank screens or perpetual unhandled loading states.

## 6. Zero Duplicated Business Logic
- Centralize status calculations, triage severity scoring, and role checks in domain utilities (`src/lib/domain/*`).
- Client logic must never attempt to replicate backend security decisions as authority.
