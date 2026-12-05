# 004 — Implement a product-wide reduced-motion policy

- **Status**: TODO
- **Commit**: c932be0
- **Severity**: HIGH
- **Category**: Accessibility
- **Estimated scope**: 7 files, medium

## Problem

The application renders Framer Motion without a global user preference policy:

```tsx
/* src/main.tsx:33-36 — current */
<React.StrictMode>
  <App />
</React.StrictMode>
```

CSS currently collapses all feedback, including useful color/opacity transitions:

```css
/* src/design-engineering.css:876-883 — current */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

This does not stop JavaScript-driven position changes reliably, while simultaneously removing helpful CSS feedback.

## Target

Wrap the app in Framer Motion's user-aware policy:

```tsx
/* target */
<React.StrictMode>
  <MotionConfig reducedMotion="user">
    <App />
  </MotionConfig>
</React.StrictMode>
```

Use component-level `useReducedMotion()` where a transform must be replaced with `none`. In CSS reduced-motion mode, remove movement and infinite decoration but keep 160–200ms opacity, background-color, border-color, and color transitions.

## Repo conventions to follow

- Use `useReducedMotion()` from the already-installed `framer-motion` package; add no dependency.
- Keep constant-motion loading indicators linear when they are necessary, but provide a static progress/status alternative under reduced motion.
- Follow the existing 160–200ms UI timing range and `cubic-bezier(0.23, 1, 0.32, 1)`.

## Steps

1. Add `MotionConfig reducedMotion="user"` at `src/main.tsx` around `App`.
2. Add explicit reduced-motion branches to `src/routes/me/checkin.tsx`, `src/components/auth/AuthScreen.tsx`, `src/components/auth/AwaitingApproval.tsx`, `src/routes/me/flow.tsx`, `src/components/dashboard/ReadinessHero.tsx`, and `src/components/ui/CircularScore.tsx` where movement or infinite rotation remains.
3. Replace the blanket CSS `0.01ms` rule with targeted rules: disable position/scale keyframes and decorative infinite animations; preserve opacity and color feedback at 160ms.
4. In reduced-motion mode, replace login and flow spinners with a static icon plus `aria-busy`/status text rather than invisible or frozen unexplained UI.
5. Ensure press feedback does not move under reduced motion, but focus rings and selected colors remain visible.

## Boundaries

- Do NOT remove all visual feedback.
- Do NOT change loading, saving, authentication, or routing logic.
- Do NOT add a separate in-app setting; honor the OS preference in this plan.
- Do NOT use JavaScript `matchMedia` directly when Framer's hook covers the component.

## Verification

- **Mechanical**: `npm run test -- --run`, `npm run lint`, and `npm run build` pass. `rg -n "repeat:\s*Infinity|animation:.*infinite" src` is reviewed and every remaining item documents or implements reduced-motion behavior.
- **Feel check**: toggle `prefers-reduced-motion` while viewing landing, login loading, actor today, check-in, approval waiting, and flow loading. Confirm movement and decorative loops stop, while selection, focus, saving, and error feedback remain understandable.
- **Done when**: both CSS and Framer Motion honor the OS preference consistently without making the UI feel unresponsive.

