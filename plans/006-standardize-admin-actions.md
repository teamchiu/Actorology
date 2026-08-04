# 006 — Standardize admin member actions

- **Status**: TODO
- **Commit**: c932be0
- **Severity**: HIGH
- **Category**: Component design, feedback & safety
- **Estimated scope**: 3 files, medium

## Problem

Member actions use small unstructured text buttons:

```tsx
/* src/routes/admin/members.tsx:260 — current */
<button disabled={saving} onClick={() => removeMember(target)} style={{ background: 'transparent', border: 'none', color: 'var(--sig-red)', fontSize: 11, cursor: 'pointer', fontWeight: 800 }}>제거</button>
```

```tsx
/* src/routes/admin/members.tsx:284-285 — current */
<button disabled={saving} onClick={() => addMember(target)} style={{ background: 'transparent', border: 'none', color: 'var(--sig-green)', fontSize: 11, cursor: 'pointer', fontWeight: 800 }}>추가</button>
<button disabled={saving} onClick={() => markUnavailable(target)} style={{ background: 'transparent', border: 'none', color: 'var(--sig-red)', fontSize: 11, cursor: 'pointer', fontWeight: 800 }}>차단</button>
```

These actions are available in a mobile-accessible admin screen but do not meet the existing 40–44px control sizing used elsewhere. Removal lacks an equally explicit confirmation interaction, and the local `ActionButton` still uses `transition: all`.

## Target

- All member actions use one shared component with at least 44px touch height, visible focus, loading/disabled state, and semantic ready/danger variants.
- Replace `transition: all` with:

```css
/* target */
transition:
  transform 160ms cubic-bezier(0.23, 1, 0.32, 1),
  background-color 180ms ease,
  border-color 180ms ease,
  color 180ms ease,
  opacity 180ms ease;
```

- Destructive remove/block actions require a branded confirmation dialog that names the member, production, consequence, and final action. The dialog enters in 200ms ease-out and exits in 160ms ease-out; reduced-motion mode uses opacity only.

## Repo conventions to follow

- Reuse `chiu-primary-btn`, `chiu-secondary-btn`, and focus-ring conventions from `src/design-engineering.css:88-123`.
- Use Lucide icons already installed; do not use emoji.
- Preserve existing re-authentication and backend authorization errors.

## Steps

1. Extract the local `ActionButton` from `src/routes/admin/members.tsx:397-435` into a reusable member action component or convert all row actions to the existing shared button classes.
2. Replace inline add/remove/block button styles with semantic variants and a minimum 44px target on touch layouts.
3. Replace the browser `window.confirm` path and direct remove action with one accessible confirmation dialog: initial focus on Cancel, focus trap, Escape closes, backdrop click does not confirm, and the destructive button repeats the exact action label.
4. Use `AnimatePresence` only for this occasional dialog. Animate overlay opacity and modal `transform: translateY(8px) scale(0.97)` to identity in 200ms with `[0.23, 1, 0.32, 1]`; exit in 160ms. Do not use `scale(0)`.
5. Add `aria-live="polite"` feedback for success and `role="alert"` for failures without shifting the roster layout.
6. Add tests for keyboard cancellation, confirmed remove/block, disabled state while saving, current-user protection, and reduced-motion transform removal.

## Boundaries

- Do NOT change who can add, remove, or block members.
- Do NOT change Firebase calls, audit logging, re-authentication, role checks, or production membership semantics.
- Do NOT confirm on press-and-hold; use a conventional accessible dialog.
- Do NOT hide actions in an ambiguous unlabeled icon-only menu.

## Verification

- **Mechanical**: targeted admin tests, full tests, lint, and build pass; `rg -n "transition:\s*all" src/routes/admin/members.tsx` returns no match.
- **Feel check**: test mouse, keyboard, and 390px touch layout. Confirm add is immediate with clear saving feedback; remove/block opens a clear dialog; Escape and Cancel are fast; rapid open/close retargets smoothly; reduced motion retains opacity but no positional movement.
- **Done when**: every member action has consistent hierarchy, at least a 44px touch target, safe destructive confirmation, and complete keyboard/reduced-motion behavior.

