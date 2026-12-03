---
name: axe-accessibility-audit
description: W3C WCAG 2.2 Level AA and axe-core certified accessibility audit protocol for TEAM CHIU on-set platform.
---

# W3C WCAG 2.2 Level AA & axe-core Certified Accessibility Audit Skill

## Overview
This skill provides an authoritative, industry-standard accessibility evaluation framework based on the W3C Web Content Accessibility Guidelines (WCAG 2.2 Level AA) and axe-core rule engine.

## Audit Principles
1. **Perceivable**:
   - Contrast ratio: Minimum 4.5:1 for normal body text, 3:1 for large text and UI components.
   - Non-text content: All icons, graphical buttons, and anatomical body diagrams must have descriptive `aria-label` or accessible text alternatives.
   - Zero color-only information transmission (color indicators must accompany text or iconic status badges).

2. **Operable**:
   - Keyboard accessibility: 100% navigable via `Tab`, `Enter`, `Space`, `Escape`.
   - Focus visible: High-contrast focus rings (`focus:ring-2 focus:ring-cyan-400 focus:outline-none`) on all interactive inputs and buttons.
   - Modal focus trap & Escape dismissal: Modals must trap focus and close cleanly with the Escape key.

3. **Understandable**:
   - Clear form labels, unambiguous error feedback (`role="alert"`), and intuitive visual feedback on action success.

4. **Robust**:
   - Valid semantic HTML5 landmarks (`<header>`, `<nav>`, `<main>`, `<footer>`, `<dialog>`, `<table>`).
   - Clean DOM hierarchy without ARIA attribute misalignments.

## Automated Verification Protocol
```bash
# Verify semantic HTML and ARIA linting
npm run lint
```
Interactive verification runs through Playwright browser inspection evaluating computed contrast and keyboard traversals across 1024px ~ 2560px viewports.
