---
name: athlete-workload-injury-prediction
description: Elite sports science engine for Acute:Chronic Workload Ratio (ACWR), training monotony, strain modeling, and predictive injury prevention forecasting for performers.
---

# Athlete Workload & Injury Prediction Expert Skill

## 1. Overview
This skill implements industry-standard sports science and athlete load monitoring architectures derived from high-performance athletic frameworks (English Premier League, Olympic S&C, and IOC consensus models). It specializes in turning daily longitudinal check-in data into actionable fatigue forecasting and non-contact injury prevention signals.

---

## 2. Core Workload & Predictive Metrics

### 1) Acute:Chronic Workload Ratio (ACWR)
- **Acute Load ($L_{acute}$)**: Rolling 7-day cumulative physical demand and perceived fatigue ($sRPE = \text{Session Intensity} \times \text{Duration}$).
- **Chronic Load ($L_{chronic}$)**: Rolling 28-day exponential/rolling moving average representing physiological fitness and tissue tolerance.
- **ACWR Calculation**:
  $$\text{ACWR} = \frac{L_{acute}}{L_{chronic}}$$
- **Forecasting Zones**:
  - `0.8 - 1.3`: **Optimal Conditioning & Recovery Window (Sweet Spot)** — tissue capacity matches demand; lowest risk profile.
  - `1.3 - 1.5`: **Elevated Load Warning (Watch Zone)** — rapid load acceleration; active tissue recovery required.
  - `> 1.5`: **Injury Spike Danger Zone (Red Alert)** — critical hazard of soft-tissue strains, joint inflammation, or mechanical breakdown.
  - `< 0.8`: **Under-conditioning / Detraining Hazard** — rapid deconditioning, making sudden physical shoots risky.

### 2) Training Monotony & Strain (Foster Model)
- **Daily Mean Load ($\mu$)** and **Standard Deviation ($\sigma$)** over 7 days.
- **Monotony**:
  $$\text{Monotony} = \frac{\mu}{\sigma}$$
  *(A score $> 2.0$ indicates dangerously uniform daily fatigue without restorative deload days).*
- **Daily Strain**:
  $$\text{Strain} = L_{acute} \times \text{Monotony}$$
  *(Exponential predictor of neuromuscular exhaustion and illness susceptibility).*

---

## 3. Longitudinal Predictive Modeling

### Feature Engineering for Cumulative Actor Data:
1. **Hooper Composite Trend**: 3-day and 7-day derivative slopes for Sleep Quality, DOMS, Fatigue, and Psychological Tension.
2. **Kinetic Chain Imbalance Index**: Asymmetry ratios between upper extremity, core/spine, and lower limb loads.
3. **Recovery Deficit Delta**: Difference between required restorative sleep (hours/quality) and actual accumulated sleep over 72 hours.

### Predictive Model Guidance:
- Use ensemble algorithms (e.g., Random Forest, XGBoost, or Time-Series LSTM/TCN) to detect multi-day fatigue convergence.
- **Never claim deterministic medical diagnosis**: Frame all predictions as **"사전 예방적 피지컬 부하 관리 (Preventive Physical Load Management)"** and **"생체 회복 최적화 신호 (Bio-Recovery Optimization Signal)"**.

---

## 4. Operational Action Pathways
- When ACWR $> 1.4$ or Strain $> 3000$: Automatically recommend acute deload routines, pre-shoot therapeutic warming, and targeted AT physical support.
- Present predictions visually using sparklines, ACWR gauge meters, and fatigue trajectory forecast curves.
