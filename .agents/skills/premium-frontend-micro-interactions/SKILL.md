---
name: premium-frontend-micro-interactions
description: High-fidelity micro-interactions and motion design engineering skill rejecting generic AI layouts in favor of spring physics, tactile component states, and fluid responsive craft.
---

# Premium Frontend Micro-Interactions Skill

## 1. Core Philosophy: Elimination of "AI Slop"
Generic AI-generated UI suffers from:
- Static, lifeless boxes with zero tactile response.
- Predictable purple/blue glowing shadows and centered gradients.
- Linear CSS transitions (`transition: all 0.3s ease`) that feel robotic and sluggish.

This skill enforces award-winning design engineering standards (Awwwards, Apple, Linear, Raycast caliber) across all frontend components.

---

## 2. The 5-State Component Matrix
Every interactive component (buttons, cards, sliders, body map pins) MUST explicitly define and render 5 distinct states:
1. **Default / Rest**: High-contrast, optical hierarchy, crisp 1px borders (`rgba(255, 255, 255, 0.08)` on dark surfaces).
2. **Hover**: Subtle elevation rise (`translateY(-2px)`), refined border highlight transition, sub-pixel ambient shadow expansion.
3. **Active / Pressed**: Tactile compression (`scale(0.97)` to `scale(0.98)`), instant feedback satisfying human touch intuition.
4. **Focus / Keyboard**: High-visibility focus ring (`outline: 2px solid #38BDF8; outline-offset: 2px`) ensuring zero accessibility compromises.
5. **Disabled / Loading**: Controlled opacity decay with skeleton shimmer or contextual pulse—never a sudden jump.

---

## 3. Motion & Physics Standards
- **Spring Physics over Linear**: Use Framer Motion or CSS cubic-bezier springs (`cubic-bezier(0.16, 1, 0.3, 1)` or `[0.23, 1, 0.32, 1]`).
- **Natural Stagger**: Multi-item lists or biometric metric cards must reveal with 30–50ms incremental stagger delays.
- **Hardware Acceleration**: Always constrain animations to transform properties (`translate3d`, `scale`, `rotate`) and `opacity` to maintain locked 60/120 FPS.
- **Subtle Haptics & Pulse**: Key health status indicators (e.g., severe fatigue, readiness spikes) must feature calm breathing oscillations rather than aggressive flashing.

---

## 4. Typography & Spatial Density
- Use `tabular-nums` for all dynamic numerical data (scores, minutes, dates).
- Strict typographic scale with fluid clamping (`clamp()`).
- Micro-tags: 10–11px, letter-spacing +0.06em, uppercase monospace.
