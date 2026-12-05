# Actorology design-engineering implementation plans

These plans were written against commit `c932be0` and the current dirty working tree. Before executing each plan, confirm that its cited code has not drifted.

| Number | Title | Severity | Status | Depends on |
| --- | --- | --- | --- | --- |
| 001 | Synchronize the production landing asset | HIGH | TODO | none; deployment requires explicit authorization |
| 002 | Consolidate the design foundations | HIGH | TODO | none |
| 003 | Make check-in transitions single-owner and interruptible | HIGH | TODO | 002 token layer |
| 004 | Implement a product-wide reduced-motion policy | HIGH | TODO | 002 token layer; coordinate with 003 and 005 |
| 005 | Reduce actor-home motion and paint cost | HIGH | TODO | 002 token layer; coordinate with 004 |
| 006 | Standardize admin member actions | HIGH | TODO | 002 button/dialog foundations; 004 reduced-motion policy |

## Recommended execution order

1. Execute **002** first so later changes land on one stable token and cascade foundation.
2. Execute **003**, **004**, and **005** as one motion/accessibility milestone, in that order.
3. Execute **006** after shared buttons and reduced-motion behavior are stable.
4. Execute the build and verification portion of **001** after all local changes pass. Request explicit authorization immediately before the Hosting deployment step.

## Shared release gate

After all local plans are implemented, run:

```powershell
npm run test -- --run
npm run lint
npm run build
npm --prefix functions run build
```

Then inspect the landing, actor today, six-step check-in, trends, health, settings, staff monitor, actor detail, staff health editor, members, report, and control center at mobile and desktop sizes. Do not deploy if any old CSS layer, broken asset, motion conflict, missing reduced-motion behavior, or undersized destructive action remains.
