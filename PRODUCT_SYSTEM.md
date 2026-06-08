# Actorology Product Operating System

## 1. Product Definition

Actorology is not a daily readiness score app.

Actorology is a production health intelligence system that helps actors protect their bodies, detect risk signals early, and sustain long careers through longitudinal health records.

The product must answer four questions every day:

1. Which actor needs attention today?
2. Which body area or health signal is changing?
3. Is today's production load compatible with that actor's current state?
4. What care action should be taken before risk becomes injury?

## 2. Product Positioning

### What Actorology Is

- A longitudinal body history system for actors.
- A daily health signal and care priority tool.
- A production-side decision support system for trainers, staff, and managers.
- A privacy-conscious record of pain, fatigue, recovery, rehab, treatment, and production load.

### What Actorology Is Not

- Not a medical diagnosis tool.
- Not a replacement for doctors, physical therapists, athletic trainers, or medical staff.
- Not a generic wellness tracker.
- Not a simple "can shoot / cannot shoot" gate.

Preferred language:

- "Risk signal detected"
- "Care review recommended"
- "Load adjustment recommended"
- "Trainer or staff confirmation needed"
- "Monitor recurrence pattern"

Avoid:

- "Injured"
- "Diagnosed"
- "Do not shoot"
- "Treatment required"

## 3. Primary Users

### Actor

The actor should spend less than 60 seconds on a normal day.

Primary needs:

- Log today's condition quickly.
- Know what to manage before or during production.
- Feel protected, not judged.
- Build a personal body history across projects.

Primary screens:

- Today
- My Day Fast Check
- Trends
- Settings / Privacy

### Staff / Trainer

The staff user should know who needs attention first.

Primary needs:

- See today's risk priority.
- Find new pain, recurring pain, fatigue, illness, and emotional load signals.
- Connect daily reports with injury history and care plans.
- Record treatment, rehab, restrictions, and action notes.

Primary screens:

- Monitor
- Actor Health Profile
- Production Summary
- Care Plan

### Admin / Production Owner

The admin controls access, production membership, and governance.

Primary needs:

- Approve members.
- Assign roles and productions.
- See system-level adoption and missing check-ins.
- Maintain privacy and access boundaries.

Primary screens:

- Admin Dashboard
- Members
- Production Settings

## 4. Product Architecture

Actorology has five core product modules.

### 4.1 My Day Fast Check

Purpose:

Capture the minimum daily health signal needed to power the dashboard.

Normal day:

- 6 to 8 questions.
- Under 60 seconds.
- No long text unless needed.

Adaptive branches:

- Sleep branch appears only when sleep is poor.
- Body branch appears only when fatigue, recovery, or soreness is concerning.
- Pain branch appears only when pain or stiffness is meaningful.
- Mind branch appears only when tension or focus risk is present.
- Reserve branch appears only when illness, under-fueling, dehydration, or high production load appears.
- Scene branch appears only when today's scene load is high.

Principle:

Ask less by default. Ask deeper only when risk appears.

### 4.2 Today

Purpose:

Help the actor understand today's care priority.

Information hierarchy:

1. Today's health signal
2. Action level
3. Care priority
4. Health axes
5. Risk signals
6. 14-day trend

The actor screen should never feel like a penalty board.
It should feel calm, private, and protective.

### 4.3 Monitor

Purpose:

Help staff decide who needs attention first.

Information hierarchy:

1. Priority actors
2. High risk / watch list counts
3. Health axes for the production
4. Longitudinal care counts
5. Load flags
6. Attention zones
7. Production summary

The Monitor first screen must not be a pretty analytics page.
It must be an operations board.

### 4.4 Actor Health Profile

Purpose:

Turn daily signals into long-term body history.

Data areas:

- Injury history
- Active care plans
- Treatment log
- Rehab progress
- Risk areas
- Recurrence risk
- Return-to-work criteria
- Restrictions and daily actions

This is the product's long-term moat.
Wearables can show recovery, but Actorology remembers the actor's body in the context of production work.

### 4.5 Production Report

Purpose:

Summarize health operations across a project.

Outputs:

- Check-in compliance
- High-risk days
- Recurring body areas
- Load spikes
- Treatment and rehab volume
- Production-level care actions
- Post-project actor health handoff

This module turns Actorology into a B2B product.

## 5. Daily Operating Workflow

### Morning / Call Time

1. Actor completes My Day Fast Check.
2. Actor receives Today Health Signal and Care Priority.
3. Staff Monitor updates priority actors.
4. Staff checks orange/red actors before high-load scenes.

### During Production

1. Staff records care action when needed.
2. Trainer updates Health Profile if pain, treatment, or restriction changes.
3. Actor can update check-in if condition changes.

### End of Day

1. Staff reviews unresolved risk signals.
2. Treatment or rehab notes are saved.
3. Tomorrow's watch list is prepared.

### End of Production

1. Actor receives longitudinal summary.
2. Management or trainer receives production health report, if permitted.
3. Actor Health Profile remains available for future projects.

## 6. Data Model

### Daily Check-In

Daily signal fields:

- Sleep duration
- Sleep quality
- Recovery feeling
- Fatigue
- Soreness or stiffness
- Mental tension
- Illness signal
- Scene demand

Conditional fields:

- Wake readiness
- Sleep continuity
- Energy
- Joint stiffness
- Focus clarity
- Mood stability
- Mental fatigue
- Hydration
- Fueling
- Pain area
- Pain type
- Pain intensity
- New or worsening pain
- Movement limitation
- Scene complexity
- Demanding scene note

Derived outputs:

- Readiness
- Scene risk
- Scene strain
- Action level
- Sleep and restoration
- Body capacity
- Emotional capacity
- Load reserve
- Risk flags
- Data confidence

### Health Profile

Persistent fields:

- Injury history
- Care plans
- Treatment log
- Rehab progress
- Risk areas
- Rehab phase
- Active restrictions
- Return-to-work criteria

### Production Summary

Aggregated fields:

- Average condition
- Daily logs
- High risk count
- Watch list count
- Active care count
- Rehab count
- History watch count
- Top attention zones
- Load flags

## 7. UX/UI System

### Design Principle

The interface should feel like a quiet professional instrument, not a dashboard toy.

Reference qualities:

- WHOOP: immediate signal, status clarity, dark performance feel.
- Oura: calm recovery language, soft hierarchy, personal baseline.
- Actorology: production-specific care, body history, action priority.

### Visual Tone

- Dark base, high contrast, restrained color.
- No decorative noise unless it supports focus.
- Cards only for actual tools or repeated items.
- Compact, readable, and operational.
- Use motion for state transition and confirmation, not decoration.

### Color Roles

- Green: stable / proceed
- Yellow: manage / warm-up / recovery
- Orange: review load
- Red: staff clearance / high risk signal
- Blue: restoration / sleep / record confidence
- Purple: emotional load / cognitive recovery

### Typography

- Large type only for primary signal or screen title.
- Compact labels for dashboard metrics.
- No excessive uppercase paragraphs.
- Numbers should use tabular rhythm.
- Korean copy must be plain, calm, and non-medical.

### Actor UX Rules

- The actor should always know the next useful action.
- Do not overload the actor with analytics.
- Do not shame low scores.
- Use care language, not performance judgment.
- Keep the daily check fast.

### Staff UX Rules

- Priority first, analytics second.
- Every high-risk item should have a next action.
- Health Profile should be one tap away from risk cards.
- Avoid vague averages without actor-level drilldown.
- Make missing data visible but not noisy.

## 8. Screen Blueprint

### Actor: Today

Top:

- Date
- Live condition label
- Primary health signal
- Action level

Middle:

- Care priority
- Restoration / Body / Emotional / Load Reserve
- Risk signals

Bottom:

- 14-day trend
- Update check-in

### Actor: My Day

Flow:

1. Fast check
2. Adaptive branch if needed
3. Save
4. Today result

Success state:

- "Today's health signal has been updated."
- No confetti.
- Smooth transition back to Today.

### Staff: Monitor

Top:

- Production selector
- High risk / watch list / daily logs

Primary:

- Priority actors
- Actor code
- Action level
- Risk score
- Body area
- Care status
- Health Profile button

Secondary:

- Group axes
- Longitudinal care
- Load flags
- Attention zones

### Staff: Health Profile

Top:

- Actor code
- Injury count
- Active care plans
- Rehab phase

Sections:

- Injury History
- Care Plan
- Treatment Log
- Rehab Progress
- Notes / Restrictions

### Admin: Members

Core:

- Pending approvals
- Role assignment
- Production assignment
- Access status

## 9. Operating Metrics

Track product health with these metrics:

- Daily check-in completion rate
- Median check-in duration
- Percent of check-ins completed under 60 seconds
- Number of orange/red signals reviewed
- Number of active care plans
- Recurring body area detection rate
- Staff response time to high-risk signals
- Treatment log completion rate
- Production health report completion rate

Avoid vanity metrics:

- Total app opens
- Average readiness score without context
- Number of charts viewed

## 10. MVP Release Plan

### Phase 1: Usable Core

- My Day Fast Check
- Today Health Signal
- Staff Monitor
- Member approval
- Production membership
- Offline-safe check-in

### Phase 2: Longitudinal Health

- Actor Health Profile
- Injury history
- Care plan
- Treatment log
- Rehab progress
- Staff drilldown

### Phase 3: Intelligence

- Recurring pain detection
- Load spike detection
- Baseline deviation
- Care plan adherence
- Production-level risk summary

### Phase 4: Business Product

- Production report export
- Organization accounts
- Trainer workflow
- Management handoff
- Privacy and consent controls

## 11. Product Decision Rules

When adding a feature, ask:

1. Does this help protect the actor's body?
2. Does this reduce production uncertainty?
3. Does this improve longitudinal health memory?
4. Does this create a clearer care action?
5. Can it be used under production pressure?

If the answer is no, do not build it yet.

