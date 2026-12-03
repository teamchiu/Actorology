---
name: linear-raycast-aesthetic-design
description: Linear, Raycast, and Stripe caliber dark mode design engineering skill focused on quiet luxury, sub-pixel borders, dark glassmorphism, and atmospheric lighting.
---

# Linear & Raycast Aesthetic Design Skill

## 1. Aesthetic Thesis: "Quiet Precision"
The interface must evoke the calm, hyper-focused feeling of elite professional tools (Linear, Raycast, Cron, Stripe Dashboard). It avoids flashy gimmicks and delivers value through typographic restraint, intentional negative space, and deep surface layering.

---

## 2. Surface & Depth Architecture

### Multi-Tier Obsidian Palette
- **Base Void (`#07090E`)**: True deep backdrop.
- **Surface Level 1 (`#0D1117`)**: Primary containers, side navigation, major cards.
- **Surface Level 2 (`#161B22`)**: Elevated active items, hovered list elements, control buttons.
- **Surface Level 3 (`#21262D`)**: Modals, floating dropdowns, command palettes.

### Atmospheric Backlighting & Glassmorphism
- **Sub-pixel Borders**: Single-pixel borders using alpha channels (`rgba(255, 255, 255, 0.08)` to `rgba(255, 255, 255, 0.15)`).
- **Radial Ambient Glows**: Soft, de-saturated radial gradient spots (`radial-gradient(circle at top, rgba(56, 189, 248, 0.08) 0%, transparent 70%)`) to create realistic light diffusion behind key widgets.
- **Frosted Blur**: `backdrop-filter: blur(16px)` on floating navigation and status sheets.

---

## 3. Visual Differentiation Rules
1. **Never Use Flat Grey**: All dark neutrals must have subtle cool slate undertones (`#0F172A`, `#1E293B`) rather than pure monochrome grey (`#222222`).
2. **Accents with Purpose**:
   - Tactical Cyan (`#38BDF8`): System navigation, data paths.
   - Bio Emerald (`#10B981`): Healthy resilience, recovery complete.
   - Warm Amber (`#F59E0B`): Fatigue warning, mild soreness.
   - Crimson Rose (`#F43F5E`): Mechanical overload, urgent rest signal.
3. **Typography**: Clean humanist sans-serif (Inter, SF Pro) paired with crisp tabular monospace (JetBrains Mono) for all measurements.
