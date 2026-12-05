# 001 — Synchronize the production landing asset

- **Status**: TODO
- **Commit**: c932be0
- **Severity**: HIGH
- **Category**: Cohesion / release integrity
- **Estimated scope**: 3 files plus one hosting deployment, small

## Problem

The deployed landing page requests `/trainer-character.gif`, and the rendered image reports `naturalWidth: 0` and `naturalHeight: 0`. The current workspace instead references a WebP asset:

```tsx
/* src/components/auth/AuthScreen.tsx:202 — current */
<img src="/trainer-character.webp" alt="" className="auth-character-img" width="720" height="1280" />
```

`public/trainer-character.webp` exists, while `public/trainer-character.gif` is deleted in the working tree. This proves the hosted frontend and the current workspace are not the same release. Visual review is unreliable until the deployed artifact matches the source.

## Target

- The production page requests `https://team-chiu-os.web.app/trainer-character.webp`.
- The image completes with non-zero natural dimensions and no broken-image indicator.
- The deployed page contains the same landing copy and CSS bundle as the current workspace.
- No legacy GIF reference remains in source, generated output, or service-worker caches.

## Repo conventions to follow

- Static public assets are referenced from the root path, as already done in `src/components/auth/AuthScreen.tsx:202`.
- Hosting configuration remains in `firebase.json`; do not change Firebase project identity or backend services.
- Release checks use the existing `qa:predeploy` and `qa:production` scripts.

## Steps

1. Search source, `public`, PWA configuration, and generated service-worker inputs for `trainer-character.gif`; remove only live legacy references.
2. Confirm `public/trainer-character.webp` is tracked as the sole landing character asset and that its dimensions are 720×1280.
3. Build once and confirm `dist/trainer-character.webp` exists and the compiled landing bundle contains `trainer-character.webp`, not `.gif`.
4. Run the pre-deploy QA suite. Stop if any test, lint, frontend build, or Functions build fails.
5. Deploy Hosting only after explicit deployment authorization; do not deploy Functions, Firestore rules, Storage rules, or indexes as part of this plan.
6. Open production in a fresh browser context and verify the image URL, natural dimensions, Korean copy, and absence of console asset errors.
7. Verify the PWA update path serves the new release after one refresh and does not restore the old GIF reference.

## Boundaries

- Do NOT alter authentication, Firebase data, Functions, Firestore rules, or product logic.
- Do NOT redesign or replace the character artwork in this plan.
- Do NOT deploy anything except Hosting.
- Do NOT deploy until the user explicitly authorizes the external release action.
- If the production target or Firebase alias differs from `team-chiu-os`, STOP and report instead of improvising.

## Verification

- **Mechanical**: `npm run qa:predeploy` must pass; `rg -n "trainer-character\.gif" src public dist` must return no live references; `Test-Path dist\trainer-character.webp` must return `True`.
- **Feel check**: load the production landing at desktop and mobile widths and confirm the character is visible inside the framed stage without stretching, clipping, or layout shift.
- **Done when**: production uses the WebP asset, its natural dimensions are non-zero, and a fresh session cannot reproduce the broken image.

