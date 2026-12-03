---
name: mobile-haptic-gesture-ux
description: Mobile-first ergonomic touch UI, thumb-zone layout architecture, smooth gesture physics, and tactile feedback engineering for actors on set.
---

# Mobile Haptic & Gesture UX Skill

## 1. On-Set Mobile Ergonomics
Actors complete daily check-ins on mobile phones in varied set conditions (costume trailers, outdoor night shoots, between take resets).
The UI must be operable **one-handed**, with zero cognitive drag and zero microscopic touch targets.

---

## 2. Thumb-Zone Architecture
- **Natural Reach Zone (Bottom 40%)**: Primary actions (Check-in start button, body region selector, slider thumbs, bottom navigation tabs).
- **Secondary Zone (Middle 35%)**: Dynamic cards, anatomical overview, Hooper progress bars.
- **Viewing Zone (Top 25%)**: Date, status badges, contextual instructions.

### Touch Target Standard
- Minimum interactive target size: **48px × 48px** (WCAG AAA).
- Padding standard: minimum **8px** gap between adjacent touch targets to eliminate accidental taps.

---

## 3. Gesture & Slider Feedback Mechanics
1. **Bio-Feedback Sliders**:
   - Continuous color morphing: sliding from 1 (Green/Optimal) to 10 (Red/Severe) dynamically transitions track color and thumb aura.
   - Haptic step snapping: distinct visual snap on integer points.
2. **Bottom Sheets & Drawers**:
   - Draggable bottom sheets (`framer-motion drag="y"`) for deep symptom exploration without losing overall screen context.
   - Velocity-based dismissal (flicking down dismisses smoothly).
3. **Quick Selection Chips**:
   - Multi-select pill buttons for body areas with instant toggle response (`scale(0.95)` on tap, bright border highlight on active).
