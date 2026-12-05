---
name: actor-longevity-forecaster
description: Time-series machine learning and predictive forecasting skill analyzing longitudinal performer wellness data to predict fatigue peaks, prevent burnout, and forecast physical longevity.
---

# Actor Longevity & Condition Forecaster Skill

## 1. Overview
This skill operationalizes time-series analytics and predictive fatigue modeling for actors across extensive production cycles (3–6+ months). 

By analyzing daily self-reported bio-metrics (sleep duration, sleep quality, neuromuscular fatigue, muscle soreness, joint stiffness, and emotional load), it builds a longitudinal profile of the individual performer's stress-adaptation cycle and forecasts upcoming physical fatigue inflection points before injury or exhaustion occurs.

---

## 2. Predictive Mathematical Framework

### 1) Cumulative Fatigue Accumulation Function
$$F_{cumulative}(t) = \sum_{k=0}^{n} w_k \cdot \text{Fatigue}(t - k) \cdot e^{-\lambda k}$$
- $w_k$: Exponential decay weight prioritizing recent 72-hour stressors.
- $\lambda$: Individual metabolic dissipation rate derived from sleep quality and baseline recovery metrics.

### 2) The Early-Warning Trajectory Index (EWTI)
Detects non-linear fatigue escalation:
- **Slope Detection ($\frac{dF}{dt}$)**: Identifies 3-day continuous positive acceleration in fatigue or joint soreness.
- **Divergence Metric**: High physical demand combined with dropping sleep duration for $\ge 48$ hours triggers an automatic **"Fatigue Escalation Warning (Yellow/Red)"**.

---

## 3. Visual Forecasting UX Architecture

### 1) Visual Trajectory Curve (7-Day Ahead Projection)
- Display a clean, non-intimidating trendline showing the current condition score alongside a projected 7-day trajectory based on scheduled filming demands.
- Visual zones:
  - 🟢 **Sustainable Peak (70-100)**: Resilient performance state.
  - 🟡 **Fatigue Buffer Zone (40-69)**: Approaching threshold; recovery intervention advised.
  - 🔴 **Overuse Vulnerability Zone (<40)**: High probability of acute strain; mandatory load mitigation.

### 2) Actionable Early Intervention Prompts
Rather than giving a scary number, the UI surfaces actionable preventive nudges:
- *"최근 3일간 수면 충전율이 15% 하락하고 요추 긴장도가 누적되고 있습니다. 내일 고강도 액션 전 15분 흉추 모빌리티와 수분 충전을 권장합니다."*
- *"현재 추세라면 주말 촬영 시 피로 임계치에 도달할 수 있습니다. 오늘 저녁 온열 요법과 30분 조기 취침이 필요합니다."*

---

## 4. Privacy & Ethical Guardrails
- **Actor-Owned Data Only**: Predictive trajectories are calculated for and displayed exclusively to the performer.
- **Zero Comparative Ranking**: Never benchmark one actor's physical longevity or fatigue curve against another.
- **Empowerment Focus**: Position predictions as a private compass for personal longevity and artistic vitality, never as a fitness-for-work test.
