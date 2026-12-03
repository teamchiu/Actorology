---
name: team-chiu-quality-gate
description: Mandatory pre-completion verification protocol. Enforces zero errors across typecheck, lint, unit/rules tests, E2E, accessibility, and production build.
---

# TEAM CHIU Quality Gate Skill

No feature refactor, visual redesign, or code submission is considered complete until all 6 validation gates pass without error or unapproved warnings.

## The 6 Mandatory Verification Gates

### Gate 1: Strict Typecheck
```bash
npm run lint # (tsc --noEmit)
```
- Standard: 0 TypeScript compilation errors under strict mode.

### Gate 2: Code Quality & Lint
```bash
npm run lint:eslint
```
- Standard: 0 ESLint errors. All `@next/next/no-img-element` or unhandled rule definitions resolved or properly scoped.

### Gate 3: Unit, Security Rules & Functions Tests
```bash
npm run test:functions
npm run test:p0-01-c-closeout
npm run test:p0-02
# With Firebase Emulator active:
npm run test:rules
npm run test:attack-matrix
```
- Standard: All unit tests, Cloud Functions logic tests, and security attack matrices pass.

### Gate 4: Production Build
```bash
npm run build
npm run build:functions
```
- Standard: Next.js Turbopack production build succeeds with clean static/dynamic route generation and 0 fatal warnings.

### Gate 5: Playwright Multi-Viewport & E2E Verification
- Critical user paths verified in headless and visual mode at 1024, 1280, 1440, 1920, and 2560px.
- 0 horizontal unintended overflows.
- Correct responsive stacking and drawer/modal trigger behavior.

### Gate 6: Accessibility & Contrast
- Semantic HTML landmarks (`header`, `nav`, `main`, `table`).
- Visible focus rings on all interactive elements.
- Accessible names (`aria-label`) on all icon-only buttons.
- Minimum 4.5:1 contrast on all body text and 3:1 on controls.
- Screen-reader accessible alternative available for the anatomical body map.
