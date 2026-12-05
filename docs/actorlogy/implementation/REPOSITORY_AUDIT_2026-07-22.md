# Actorlogy v1.2 Repository Audit — 2026-07-22

## 범위

- 기준: `spec-manifest.json`의 implementation allowlist
- 대상: Actor Daily Check, Actor Today/Trend, Staff Monitor/Report, Functions 저장 계약, Offline Queue
- 데이터 원칙: 기존 Submitted Record와 Legacy Field를 수정하거나 삭제하지 않는다.

## 현재 구현

| 영역 | 현재 상태 | 근거 |
|---|---|---|
| Daily Required Input | `perceivedRecovery`, `fatigue`, `mentalTension`, `energyLevel`, `focusArea`, `sceneDemand` 6문항 | `src/routes/me/checkin.tsx`, `functions/src/index.ts` |
| 척도 | 대부분 1~5 Likert | `normalizeDailyAnswers` |
| 계산 | 서버가 `readiness`, `sceneRisk`, `sceneStrain`, `actionLevel`, `OK/Watch/Focus` 계산 | `buildServerDailyMetrics` |
| Actor Today | 종합 준비도 링, 상태 문구, 하위 점수 표시 | `TodayDashboard`, `ReadinessHero` |
| Actor Trend | readiness 기반 필터·평균·변화 해석 | `src/routes/me/trends.tsx`, `scienceEngine.ts` |
| Staff Monitor | 종합점수와 상태를 우선순위에 사용 | `src/routes/staff/dashboard.tsx` |
| Report | 평균 readiness와 상태·위험 표현 사용 | `src/components/report/**` |
| 저장 버전 | questionnaire/scale/runtime/report/visibility 버전 미저장 | `functions/src/index.ts` Daily Check write |
| Offline | 암호화 Queue가 있으나 서버가 제출 시점의 오늘 날짜를 다시 생성 | `useOfflineQueueStore`, Daily Check POST |
| Legacy 보존 | 기존 Record를 삭제하는 migration 없음 | 저장소 확인 |

## 출시 위험

1. Actor 화면의 종합 준비도와 자동 상태는 v1.2 금지사항이다.
2. 현재 질문은 v1.2 Required Core와 일치하지 않는다.
3. 신규 Record에 질문·척도·Runtime·표시정책 버전이 없어 해석 재현성이 없다.
4. Staff/Report가 Legacy Composite에 강하게 결합되어 질문지만 교체하면 0점 또는 잘못된 우선순위가 발생한다.
5. Offline Queue가 전날 답변을 다음 날 Record로 저장할 수 있다.
6. Conditional Body Flow, 제출 전 Summary, Human Review 상태가 구현되지 않았다.

## 보존 대상

- 기존 `answers.perceivedRecovery`, `energyLevel`, `sceneDemand`, `focusArea`
- 기존 `metrics.readiness`, `sceneRisk`, `sceneStrain`, `status`, `actionLevel`
- 기존 API 계약과 과거 리포트 표시

위 항목은 `questionnaire_v1` / `runtime_legacy` / `report_legacy`로만 읽고 신규 v1.2 계산에는 사용하지 않는다.

## 구현 결론

전면 교체는 금지한다. v1.2 신규 계약을 병렬 도입하고, Actor → Staff Shadow → Report 순서로 Synthetic Gate를 통과한 뒤 활성화한다. 실제 배우 데이터 사용은 Privacy/Security 및 Validation Gate 완료 전까지 금지한다.
