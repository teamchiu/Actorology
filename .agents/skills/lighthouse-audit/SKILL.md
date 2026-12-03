---
name: lighthouse-audit
description: Google Lighthouse & Core Web Vitals audit protocol for production performance, accessibility, best practices, and SEO benchmarks.
---

# Google Lighthouse & Core Web Vitals Audit Skill

## Overview
This skill implements the Google Lighthouse evaluation framework and Core Web Vitals thresholds for mission-critical web applications.

## Standard Targets
| Category | Minimum Passing Threshold | Target Benchmark |
| :--- | :--- | :--- |
| **Performance** | ≥ 90 / 100 | LCP < 2.5s, CLS < 0.1, INP < 200ms |
| **Accessibility** | 100 / 100 | Zero high/critical accessibility violations |
| **Best Practices** | 100 / 100 | Modern HTTPS, zero deprecated API usage, no console exceptions |
| **SEO** | ≥ 95 / 100 | Descriptive title, viewport meta, crawlable semantics |

## Inspection Vectors
1. **Largest Contentful Paint (LCP)**:
   - Optimized loading of Hero HUD cards and SVG anatomical body maps.
   - Brotli compression and cache headers on static assets.
2. **Cumulative Layout Shift (CLS)**:
   - Aspect-ratio definitions on canvas containers and responsive modals.
   - Zero unexpected jumps during dynamic data hydration.
3. **Interaction to Next Paint (INP)**:
   - Fluid state updates (< 50ms) for modal open/close, role filter tab switching, and body map region selection.

## MCP Execution
Use the lazy-loaded `chrome-devtools` server with `lighthouse_audit` or automated headless synthetic page probes to evaluate performance metrics on production routes.
