---
name: nata-sports-med-audit
description: NATA (National Athletic Trainers' Association) & Sports Medicine certified practice and clinical evidence audit protocol for on-set physical conditioning and health systems.
---

# NATA (National Athletic Trainers' Association) & Sports Medicine Audit Skill

## Overview
This skill provides an authoritative clinical and operational evaluation protocol grounded in the **National Athletic Trainers' Association (NATA) Board of Certification (BOC) Standards of Practice**, sports biomechanics, and kinetic chain musculoskeletal medicine.

It evaluates whether an athletic/on-set health operations system adheres to evidence-based athlete care protocols, avoids unauthorized diagnostic overstepping, and maintains athlete/crew safety standards.

---

## 5 Mandatory NATA Audit Gates

### Gate 1: SOAP Medical Documentation Architecture
- **Standard**: All clinical/conditioning interactions must follow the universal **SOAP** framework:
  1. **S (Subjective)**: Crew's self-reported discomfort, symptom onset, aggravating movements (`crewConcern` / `subjectiveReport`).
  2. **O (Objective)**: Certified trainer's physical findings, anatomical location, range of motion, and applied intervention (taping, manual therapy, cryotherapy) (`supportProvided`).
  3. **A (Assessment)**: Immediate post-intervention response, tolerance, and functional status change (`response`).
  4. **P (Plan)**: Follow-up conditioning plan, on-set duty modification, or escalation (`followUp`).
- **Grading Criterion**: 100% of event models must support immutable timestamps, author identification, and append-only addendums (prohibiting retrospective overwriting).

### Gate 2: Biomechanical Kinetic Chain Anatomical Mapping
- **Standard**: Human anatomical landmarks must be segmented according to the **3 Primary Kinetic Chains**:
  1. **Axial Spine**: Cervical (neck), Thoracic (upper back), Lumbar (lower back).
  2. **Upper Extremity**: Shoulder (glenohumeral), Elbow (humero-ulnar), Wrist/Hand (carpal/phalanges).
  3. **Lower Extremity**: Pelvis/Hip (coxafemoral), Knee (tibiofemoral/patellar), Ankle/Foot/Toes (talocrural/distal phalanges).
- **Grading Criterion**: Distal lower extremity landmarks (ankles, feet, and all 10 toes) must have zero-occlusion interactive mapping to capture turf toe, plantar fasciitis, and ankle inversion sprain risks.

### Gate 3: Pre-Participation Clinical Screening & Safety Flags
- **Standard**: Athletes/crews must be pre-screened prior to acute on-set exposure:
  - **Taping Allergy / Contact Dermatitis**: Mandatory detection of adhesive allergy (`hasTapingAllergy`) to prevent chemical burns and blisters under zinc oxide or kinesiology tape.
  - **NRS (Numeric Rating Scale 0-10)**: Baseline discomfort score mapping without creating unverified daily liability records.
  - **Environmental Vulnerabilities**: Pre-existing susceptibility to extreme heat (heat exhaustion/stroke) or extreme cold (hypothermia/frostnip).

### Gate 4: Emergency Action Plan (EAP) & Medical Referral Boundary
- **Standard**: Under NATA guidelines, an Emergency Action Plan (EAP) is non-negotiable:
  - Acute severe events (fractures, concussions, spinal trauma, heat stroke, cardiac arrest) must trigger immediate emergency referral (`REFERRAL` / `ACUTE_EVENT` / `escalation: true`).
  - Clear emergency escalation pathways: Instant 119/EMS dispatch, localized trauma center coordinates, and automated on-set emergency contacts.

### Gate 5: Scope of Practice & Regulatory Non-Diagnostic Integrity
- **Standard**: Athletic trainers provide physical care, injury prevention, emergency response, and functional conditioning—**NOT physician medical diagnoses**:
  - UI labels and documentation must strictly use terms such as **"피지컬 케어 (Physical Care)"**, **"컨디셔닝 지원 (Conditioning Support)"**, **"주호소 (Chief Concern)"**, and **"상급 병원 전원 (Referral)"**.
  - Absolute prohibition of unauthorized medical diagnostic terms (e.g., "확진", "처방", "의학적 완치").

---

## Audit Execution Checklist
1. Review `src/types/index.ts` for SOAP structure and `hasTapingAllergy`.
2. Inspect `src/components/admin/BodyMapHeatmap.tsx` for kinetic chain coverage and toe landmark visibility.
3. Verify `src/components/admin/PhysicalCareLog.tsx` and `/admin/notes` for SOAP compliance.
4. Verify non-diagnostic terminology in `/admin/reports` and legal seals.
5. Confirm EAP and emergency contact availability in crew profiles.
