# 005 — Reduce actor-home motion and paint cost

- **Status**: TODO
- **Commit**: c932be0
- **Severity**: HIGH
- **Category**: Purpose, frequency & performance
- **Estimated scope**: 5 files, medium

## Problem

The actor home animates the main ring, three mini rings, four metric widths, multiple entry wrappers, and two perpetual glow/breathe layers at the same time. One decorative layer continuously animates a large blur:

```css
/* src/index.css:119-121 — current */
@keyframes pulse-glow {
  0%, 100% { opacity: 0.5; filter: blur(20px); }
  50% { opacity: 0.8; filter: blur(28px); }
}
```

Metric bars also animate layout width, and SVG rings animate paint-heavy `strokeDashoffset`. This is the highest-frequency actor screen, so repeated decorative entrances are more distracting and costly than helpful.

## Target

- Remove perpetual blur and breathe animation from functional score areas.
- Make the actor-home header and content static on ordinary revisits.
- If a value changed after a newly completed check-in, allow one 180–220ms opacity/color acknowledgement; do not replay on tab navigation.
- Render metric bars at their final width or reveal them with a fixed-width wrapper and an inner `transform: scaleX(...)` using `transform-origin: left`.
- Do not animate SVG `strokeDashoffset` on routine page mount.

## Repo conventions to follow

- The dashboard personality is calm and operational; motion must indicate a new result, not decorate every visit.
- Keep current semantic colors and DOM accessibility labels.
- Use CSS transitions for predetermined state feedback and Framer only where React state makes it necessary.

## Steps

1. Remove `pulse-glow` and `breathe` from `src/components/ui/CircularScore.tsx`, `src/components/dashboard/ReadinessHero.tsx`, and their live CSS selectors.
2. Remove routine mount animation from `src/components/dashboard/TodayDashboard.tsx`, `ReadinessHero.tsx`, and `MetricPill.tsx`; preserve a single optional post-check-in acknowledgement keyed to an actual new result.
3. Stop animating ring `strokeDashoffset` on page mount. Render the correct dash offset immediately.
4. Replace metric `width: 0 → value%` animation with a transform-based fill or static final width. Use `transform 180ms cubic-bezier(0.23, 1, 0.32, 1)` only when the value actually updates in place.
5. Confirm reports that reuse `CircularScore` do not inherit actor-home decorative motion.
6. Remove orphaned keyframes after confirming no remaining consumers.

## Boundaries

- Do NOT change calculated scores, labels, thresholds, chart data, or status logic.
- Do NOT add new celebration effects to the home screen.
- Do NOT animate filter, width, height, margin, padding, stroke dash offset, or box-shadow.
- Do NOT remove the static visual hierarchy of the hero and metric cards.

## Verification

- **Mechanical**: tests, lint, and build pass. `rg -n "pulse-glow|animation: breathe|strokeDashoffset|width:\s*0" src/components/dashboard src/components/ui` returns no routine mount animation path.
- **Feel check**: open actor today, switch to another tab, and return repeatedly. Confirm the dashboard is immediately readable and does not replay a sequence. Complete a check-in and confirm any retained acknowledgement occurs once, stays under 220ms, and communicates the updated state without glow or bounce. Profile mobile performance while entering the page and confirm no continuous paint loop remains.
- **Done when**: routine dashboard visits are static, value changes remain understandable, and no functional score uses a perpetual paint-heavy effect.

