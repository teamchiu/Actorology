# 002 — Consolidate the design foundations

- **Status**: TODO
- **Commit**: c932be0
- **Severity**: HIGH
- **Category**: Cohesion & tokens
- **Estimated scope**: 5 CSS/entry files, large staged refactor

## Problem

Four global CSS files are imported in sequence and redefine the same colors, surfaces, radii, typography, and motion rules:

```tsx
/* src/main.tsx:4-7 — current */
import './index.css';
import './quiet-precision.css';
import './product-design.css';
import './design-engineering.css';
```

Together they contain about 9,506 lines and 656 `!important` occurrences. The newest file often repairs earlier declarations instead of replacing them. The result depends on import order and selector specificity, so small changes can regress unrelated actor, staff, or admin screens.

## Target

Create one explicit cascade with three responsibilities:

```css
/* target structure */
@layer reset, tokens, base, components, utilities, overrides;

:root {
  --de-ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --de-ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --de-ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --signal-ready: #72dfb2;
  --signal-watch: #e7b66b;
  --signal-focus: #ee7d87;
  --series-recovery: var(--signal-ready);
  --series-burden: var(--signal-focus);
}
```

The final runtime must have one authoritative definition for each semantic token and component state. `!important` remains only where required to beat browser defaults or third-party inline styles, not to arbitrate between internal stylesheets.

## Repo conventions to follow

- Preserve current class names during migration so React markup and tests remain stable.
- Treat `src/design-engineering.css:9-55` as the semantic token reference and `src/design-engineering.css:88-123` as the interaction reference.
- Preserve the dark, calm operational personality; do not introduce new colors, gradients, or radii.

## Steps

1. Add named cascade layers to the four CSS files without changing computed styles; assign tokens/base/components/overrides explicitly.
2. Establish the semantic signal and chart-series tokens in the canonical token layer. Map legacy `--sig-green`, `--c-watch`, `--sig-red`, and related aliases to them temporarily.
3. Replace direct signal colors in `src/routes/staff/actorDetail.tsx:575-584`, `src/routes/me/trends.tsx:35-38`, `src/components/dashboard/MetricPill.tsx:15-18`, `src/components/dashboard/ReadinessHero.tsx:43-47`, and `src/components/ui/CircularScore.tsx:23-25` with the canonical tokens.
4. For each selector in `src/design-engineering.css`, find the earlier declaration it overrides. Move the winning declaration into the component layer, then delete the obsolete earlier declaration and remove the no-longer-needed `!important`.
5. Migrate one surface family at a time in this order: navigation/buttons, actor dashboard, check-in, staff dashboard/detail, admin, reports, auth.
6. After each family, compare desktop and mobile computed styles before proceeding. Do not perform a blind bulk delete.
7. When no live selector depends on `quiet-precision.css` or `product-design.css`, remove their imports and then remove the empty files. Keep `index.css` as the entry stylesheet unless a separate styles entry is introduced deliberately.
8. Record the final token map in `DESIGN.md` and add a release guard that rejects new `transition: all` declarations.

## Boundaries

- Do NOT change product wording, routing, data flow, permissions, Firebase behavior, or component markup unless a step explicitly requires a class hook.
- Do NOT replace the entire UI or introduce a CSS framework.
- Do NOT delete a rule until browser comparison confirms its computed replacement.
- Do NOT increase visual effects; this is consolidation, not redesign.
- If a selector's ownership is ambiguous, STOP that family and report it instead of guessing.

## Verification

- **Mechanical**: `npm run test`, `npm run lint`, and `npm run build` all pass. `rg -n "transition:\s*all" src` returns no live UI declarations. Count and report total CSS lines and `!important` occurrences before and after.
- **Feel check**: compare landing, actor today, all six check-in steps, trends, health, settings, staff monitor, actor detail, staff health editor, members, report, and control center at 390px, 768px, and 1440px. Confirm no color, spacing, focus-ring, or fixed-navigation regressions.
- **Done when**: one semantic token source controls every signal color, obsolete override layers are removed or materially reduced, and the screenshots match the approved visual baseline.

