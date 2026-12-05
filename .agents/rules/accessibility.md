# TEAM CHIU Workspace Rule: Accessibility & Ergonomics

## 1. Full Keyboard Navigability
- All interactive controls, table rows, drawer triggers, and modal actions must be reachable via `Tab` and `Shift+Tab`.
- Actionable elements must respond to standard keybindings (`Enter`, `Space`, `Escape` for dismissal).
- Provide global keyboard shortcuts (`Cmd/Ctrl+K` for command palette, `Esc` to close drawers/modals, `Arrow` keys for list navigation) using `react-hotkeys-hook`.

## 2. Visible & High-Contrast Focus Rings
- Never use `outline: none` without a custom visible replacement.
- Use explicit focus rings: `focus-visible:ring-2 focus-visible:ring-accent-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-0`.

## 3. Accessible Names & Semantic HTML
- Every icon button (e.g. search clear, drawer close, refresh, quick actions) MUST have an accessible name via `aria-label` or visually-hidden screen reader text (`sr-only`).
- Use proper semantic elements: `<nav>`, `<main>`, `<header>`, `<section>`, `<aside>`, `<table>`, `<th>`, `<button>`. Avoid `div` clickable hacks.

## 4. Body Map Non-Visual / List Alternative
- The visual anatomy body map MUST provide a fully accessible list/table alternative.
- Screen reader users and keyboard users must be able to view, sort, and select body regions via a structured list (e.g., "Left Shoulder - 3 reports, Moderate") without interacting with the SVG/canvas visual map.

## 5. Reduced Motion & Sensory Support
- Respect `prefers-reduced-motion: reduce`. Use Framer Motion/Motion with conditional animations or instant transitions when reduced motion is requested.
- Ensure color contrast ratios meet WCAG 2.1 AA standards: minimum 4.5:1 for normal body text, 3:1 for large headers and essential UI controls.
