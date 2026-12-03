---
name: team-chiu-responsive
description: Multi-breakpoint responsive layout, high-density widescreen adaptation, and mobile/tablet ergonomics for TEAM CHIU on-set platform.
---

# TEAM CHIU Responsive Layout Skill

## 1. Breakpoint Tier Architecture
- **Ultra-Wide (>= 1600px)**:
  - High-density 12-column operations grid.
  - Multi-pane side-by-side view: Body overview, priority queue, and live telemetry displayed simultaneously without horizontal scrolling.
  - No narrow centered container trapping the content.
- **Desktop (1280px – 1599px)**:
  - Standard operations console layout.
  - Collapsible sidebar navigation, balanced multi-column cards.
- **Laptop / Tablet Landscape (1024px – 1279px)**:
  - Compact operational shell.
  - Auto-collapsed icon sidebar or drawer.
  - Responsive reflow: Body map stacks above or toggles with priority queue.
- **Compact Tablet (< 1024px)**:
  - Adapted field view for on-set floor trainers.
  - Large tap targets (min 44x44px).
  - Bottom sheet or slide-over drawer for crew detail and body region examination.

## 2. Horizontal Space Utilization
- Eliminate arbitrary `max-w-4xl` or `max-w-5xl` constraints on primary operational dashboards.
- Use fluid containers with responsive margins (`px-4 sm:px-6 lg:px-8 2xl:px-12`).
- Ensure high-density data tables utilize full viewport width with sticky headers and pinned primary columns.
