---
name: team-chiu-design-system
description: Design System specifications and token architecture for TEAM CHIU on-set operations platform. Treats existing dark HUD screenshots and tokens as core project context.
---

# TEAM CHIU Design System Skill

This skill defines the token hierarchy, component styling rules, and visual aesthetics for TEAM CHIU ON-SET SYSTEM.

## 1. Visual Foundation
- **Theme**: Premium Military/Tactical Sports Medicine Console (Dark Mode First).
- **Core Palette**:
  - `Surface 0` (#090D14): App background, viewport container.
  - `Surface 1` (#0F172A): Primary dashboard cards, table containers, navigation shell.
  - `Surface 2` (#1E293B): Interactive item backgrounds, raised cards, hovered list items.
  - `Surface 3` (#334155): Modals, floating popovers, command palette, drawers.
- **Accents**:
  - `Primary / Brand` (#38BDF8 / Amber #F59E0B): Tactical cyan/amber highlights for active states.
  - `Status Normal / Good` (#10B981): Stable crew health, active status.
  - `Status Attention / Moderate` (#F59E0B): Mild discomfort, scheduled checkup.
  - `Status Critical / Urgent` (#EF4444): Severe symptom, restricted activity, triage alert.

## 2. Typography & Density
- Primary Font: Inter / JetBrains Mono (for metrics, timestamps, IDs).
- Scale: 11px (micro tags), 12px (captions/labels), 13-14px (body/table text), 16px (card titles), 20-24px (page headers).
- High Density: Tight padding (`py-2 px-3`), crisp single-pixel borders (`border-slate-800`), tabular numerals (`tabular-nums`).

## 3. Anti-Patterns
- NO purple/pink gradients, no generic AI glowing neon boxes.
- NO nested borders with identical background colors.
- Always use semantic tokens defined in `src/styles/globals.css` and `tailwind.config.js`.
