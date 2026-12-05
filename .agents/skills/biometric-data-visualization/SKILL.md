---
name: biometric-data-visualization
description: Advanced biometric data visualization skill transforming complex clinical load, sleep, fatigue, and kinetic chain metrics into glanceable, emotionally resonant infographic dashboards.
---

# Biometric Data Visualization Skill

## 1. Goal: 1-Second Cognitive Grasp
Actors are busy artists, not data scientists. They should not need to decipher dense numerical spreadsheets.
Every visual widget must answer in less than 1 second:
> **"지금 내 몸 상태는 어떠하며, 오늘 촬영을 위해 무엇을 해야 하는가?"**

---

## 2. Differentiated Biometric Chart Types

### 1) The Bio-Readiness Circular Arc
- **Visual**: 270-degree radial gauge with a fluid progress arc and central score.
- **State Morphing**: Dynamic color gradient responding in real time to the composite recovery score:
  - 80–100: Bio-Emerald & Cyan (`#10B981` to `#38BDF8`) ⚡
  - 60–79: Sky Blue (`#0284C7` to `#38BDF8`) 🟢
  - 40–59: Tactical Amber (`#D97706` to `#F59E0B`) 🟡
  - < 40: Crimson Alert (`#DC2626` to `#EF4444`) 🔴

### 2) The Hooper 4-Factor Balanced Spark Bars
- Four parallel segmented progress bars (Sleep 😴, Neuromuscular Fatigue ⚡, DOMS 🩹, Stress 🎯).
- Each bar incorporates a miniature trend sparkline or indicator arrow showing 3-day trajectory (improving $\nearrow$, stable $\rightarrow$, accumulating $\searrow$).

### 3) Kinetic Chain Tri-Balance Map
- 3-column comparative biometric breakdown (Axial Spine, Upper Limbs, Lower Limbs).
- Visual load indicators with anatomical icons (🦴, 💪, 🦵).

### 4) Predictive 7-Day Fatigue Trajectory Curve
- Area chart / smooth bezier curve plotting:
  - Solid Line: Historical 7-day actual readiness score.
  - Dashed Glowing Line: Forecasted 7-day fatigue trajectory based on cumulative workload trends.
  - Shaded Recovery Threshold: Clear visual visual zone showing when physical rest or active therapy is required.

---

## 3. Visual Polish Checklist
- [x] Smooth SVG animations (`strokeDashoffset` interpolation).
- [x] High-contrast legible labels with anti-aliasing.
- [x] Contextual emojis providing instantaneous emotional recognition.
- [x] Zero clutter: hide secondary statistical details behind clean expandable drawers.
