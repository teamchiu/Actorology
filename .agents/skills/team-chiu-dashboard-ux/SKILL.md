---
name: team-chiu-dashboard-ux
description: UX patterns and information hierarchy guidelines for the TEAM CHIU operations dashboard.
---

# TEAM CHIU Dashboard UX Skill

## 1. Information Hierarchy Priority
1. **Active Project State**: Title, production dates, shoot day number, active staff count.
2. **Actionable Signals**: Today's active alerts, critical checkups required, unresolved high-severity complaints.
3. **Personnel Requiring Attention**: High-risk crew list with rapid triage actions.
4. **Body-Region Distribution**: Aggregate anatomical heatmap showing cluster points.
5. **Department Distribution**: Health and fatigue breakdown across Camera, Grip, Stunt, Lighting, Art, etc.
6. **Recent Activity / Timeline**: Chronological log of checkups, assessments, and care events.
7. **Operational Actions**: Quick-add assessment, bulk presence check, filter by department.

## 2. Layout Grid Architecture
- **Row 1**: Project Header + Operational Status Badge + Quick Action Bar
- **Row 2**: KPI Metric Cards (Total Crew, Checked Today, Needing Attention, High Fatigue)
- **Row 3**: Flagship Split — Interactive Body Overview (Left 55%) + Priority Attention Queue (Right 45%)
- **Row 4**: Department Heatmap / Status Distribution + Chronological Activity Timeline
- **Row 5**: Operational Action Queue & Pending Reviews

## 3. Guiding Principle
- Every metric must answer: **"What action does this information enable?"**
- Avoid decorative metrics or vanity graphs without operational purpose.
