# 003 — Make check-in transitions single-owner and interruptible

- **Status**: TODO
- **Commit**: c932be0
- **Severity**: HIGH
- **Category**: Purpose, interruptibility & performance
- **Estimated scope**: 2 files, small

## Problem

The check-in question card is animated by Framer Motion:

```tsx
/* src/routes/me/checkin.tsx:497-504 — current */
<motion.section
  key={currentId}
  initial={{ opacity: 0, x: 20 }}
  animate={{ opacity: 1, x: 0 }}
  exit={{ opacity: 0, x: -20 }}
  transition={{ type: 'spring', duration: 0.26, bounce: 0.08 }}
>
```

The same card also receives a CSS keyframe that owns `transform` and `opacity`:

```css
/* src/index.css:6187-6189 — current */
.clinical-question {
  animation: fade-slide-up 0.4s var(--ease-spring) both;
}
```

The two systems conflict on every one of the six daily questions. The Framer `x` shorthand also runs on the main thread.

## Target

Use Framer Motion as the sole owner of the question transition, with a full transform string and no CSS keyframe:

```tsx
/* target */
initial={{ opacity: 0, transform: 'translateX(12px)' }}
animate={{ opacity: 1, transform: 'translateX(0px)' }}
exit={{ opacity: 0, transform: 'translateX(-12px)' }}
transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
```

When reduced motion is requested, retain a 160ms opacity transition but use `transform: none` for all states.

## Repo conventions to follow

- Use the strong ease-out curve already represented by `--de-ease-out` in `src/design-engineering.css:18`.
- Keep `AnimatePresence mode="wait"`; only one question must be exposed at a time.
- Preserve the existing question key, draft state, save state, and navigation logic.

## Steps

1. Remove the `animation: fade-slide-up ...` declaration from the live `.clinical-question` rule; do not delete the keyframe until all other usages are checked.
2. Replace Framer `x` shorthand with explicit `transform` strings and the exact 200ms ease-out transition above.
3. Add `useReducedMotion()` in the check-in component and branch only the transform values; keep opacity feedback at 160ms.
4. Confirm rapid option changes and back/forward navigation do not restart a CSS keyframe or leave stale transforms.
5. Delete `fade-slide-up` only if `rg` confirms it has no remaining consumers.

## Boundaries

- Do NOT change question order, answer values, save timing, auto-advance rules, progress calculation, or error handling.
- Do NOT animate height, width, padding, margin, top, or left.
- Do NOT add bounce or increase travel beyond 12px.
- If `.clinical-question` is used outside the daily check-in, verify that consumer before removing the animation.

## Verification

- **Mechanical**: `npm run test -- --run`, `npm run lint`, and `npm run build` pass; `rg -n "clinical-question.*animation|initial=\{\{[^}]*x:" src` finds no conflicting question animation.
- **Feel check**: complete all six questions, navigate backward twice, and click options rapidly. Confirm the card always continues from its current state, direction remains consistent, and no double-slide occurs. At 10% playback, confirm only one transform controls the card. With reduced motion enabled, confirm only opacity changes.
- **Done when**: the question card has one motion owner, uses only transform/opacity, and reduced-motion users see no positional movement.

