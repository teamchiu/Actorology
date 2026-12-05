# TEAM CHIU Workspace Rule: Design System

## 1. Semantic Design Tokens
- Strict token usage: Never hardcode hex values (e.g., `#0f172a`, `#22c55e`) directly in components.
- Use semantic CSS variables mapped to Tailwind utilities:
  - Surface hierarchy:
    - `Surface 0`: App background (`var(--surface-0)` / `bg-surface-0`)
    - `Surface 1`: Main page panels & cards (`var(--surface-1)` / `bg-surface-1`)
    - `Surface 2`: Raised elements, table rows, interactive hover (`var(--surface-2)` / `bg-surface-2`)
    - `Surface 3`: Overlays, dialogs, popovers, drawers (`var(--surface-3)` / `bg-surface-3`)
  - Border hierarchy:
    - Subtle: `border-border-subtle`
    - Strong: `border-border-strong`
    - Focus/Active: `border-accent-primary`
  - Text hierarchy:
    - Primary: `text-text-primary` (high contrast, crisp readability)
    - Muted: `text-text-muted` (labels, secondary meta)
    - Subtle: `text-text-subtle` (timestamps, hints)

## 2. Spacing & Radius Scale
- 4px/8px modular spacing scale: `space-1 (4px)`, `space-2 (8px)`, `space-3 (12px)`, `space-4 (16px)`, `space-6 (24px)`, `space-8 (32px)`.
- Radii:
  - Chips/Badges: `rounded-full` or `rounded-sm (4px)`
  - Cards/Containers: `rounded-md (8px)` or `rounded-lg (12px)`
  - Modals/Drawers: `rounded-xl (16px)`

## 3. Typography & Density
- Minimum readable font size: 11px for micro-metadata tags; 13px-14px for body and table data; 16px-24px for headers.
- Tabular figures (`font-mono` / `tabular-nums`) for all numbers, metrics, timestamps, and IDs.
- High-density on-set operations: Tight, intentional padding without clutter. Avoid excessive white space while maintaining clear visual hierarchy.

## 4. Anti-Patterns to Avoid
- NO gratuitous glowing borders or psychedelic multi-color gradients.
- NO nested "boxes inside boxes" (avoid 3+ nested bordered containers with the same background).
- NO generic AI dashboard aesthetics (e.g., neon purple/pink accents without domain meaning).
- Preserve TEAM CHIU Identity: Dark, purposeful, military-grade on-set sports medicine HUD aesthetic with deep slate/charcoal foundations and tactical amber/emerald/crimson accents for status.
