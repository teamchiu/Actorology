---
name: team-chiu-body-map
description: Anatomical body-region visualization, interactive SVG mapping, and non-visual accessible navigation for TEAM CHIU on-set platform.
---

# TEAM CHIU Body Map Skill

## 1. Flagship Anatomical Experience
- Interactive SVG-based body map supporting Anterior (front) and Posterior (back) views.
- High-contrast tactical rendering on dark background (`Surface 0/1`).
- Region hover, click, and keyboard focus states with clear visual bounds.

## 2. Supported Body Regions
- Head / Neck / Cervical Spine
- Shoulders (Left / Right)
- Upper Back / Thoracic Spine
- Lower Back / Lumbar Spine
- Elbows & Forearms (Left / Right)
- Wrists & Hands (Left / Right)
- Hips & Pelvis
- Knees (Left / Right)
- Ankles & Feet (Left / Right)

## 3. Interactive Detail Panel
- When a region is selected (via click, keypress, or list item):
  - Region Detail Drawer / Panel opens.
  - Lists personnel experiencing discomfort or injury in that region.
  - Displays severity level (Mild, Moderate, Severe), trend (improving, worsening), and timestamp of last evaluation.
  - Provides quick navigation to the crew member's detailed profile.

## 4. Mandatory Accessible Alternative
- The visual anatomy graphic MUST NEVER be the only way to inspect data.
- Provide a synchronized List / Table view (`BodyRegionListView`) showing regions ranked by issue count and severity.
- Full keyboard navigation: `Tab` to navigate between regions, `Enter`/`Space` to select, `Arrow` keys for list traversal.
