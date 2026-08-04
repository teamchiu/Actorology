# Actorlogy Repository Audit — 2026-07-21

## 범위와 기준

- 대상: 현재 로컬 Actorology 저장소의 디자인 시스템, 모션, 배우 홈, 데일리 체크, 관리자 멤버 화면, 배포 정합성
- 공식 근거: `spec-manifest.json`의 `implementation_allowlist` 문서만 사용
- 이번 구현 범위: 제품 계산·질문지·권한·Firebase 데이터 계약을 변경하지 않는 UI 정리
- 데이터 원칙: 실제 배우 데이터 사용 없음. Synthetic Data 원칙 유지

## 저장소 현황

| 영역 | 현재 상태 | 근거 | 판정 |
| --- | --- | --- | --- |
| 인증·백엔드 | Firebase Authentication과 Firebase Functions 구조 유지 | `src/firebase/config.ts`, `functions/src/index.ts` | 유지 |
| CSS 구조 | `index.css`, `quiet-precision.css`, `product-design.css`, `design-engineering.css` 네 전역 레이어가 순서 의존적으로 중첩 | `src/main.tsx:4-7` | 개선 필요 |
| 모션 접근성 | CSS reduced-motion은 있으나 Framer Motion 전역 정책과 컴포넌트 분기 없음 | `src/design-engineering.css:876-890`, `src/main.tsx:33-36` | 개선 필요 |
| 체크인 전환 | 질문 카드에 Framer `x/opacity`와 CSS keyframe이 동시에 적용 | `src/routes/me/checkin.tsx:496-504`, `src/index.css:6187-6189` | 충돌 |
| 배우 홈 모션 | 링·막대·blur의 반복 또는 paint/layout 애니메이션이 동시 실행 | `ReadinessHero.tsx`, `CircularScore.tsx`, `MetricPill.tsx` | 개선 필요 |
| 관리자 멤버 액션 | 추가·제거·차단이 11px 인라인 텍스트 버튼이며 위험 작업 확인 방식 불일치 | `src/routes/admin/members.tsx:255-285` | 개선 필요 |
| 랜딩 자산 | 로컬은 `/trainer-character.webp`; 기존 배포 확인 시 `.gif`가 0×0으로 깨짐 | `src/components/auth/AuthScreen.tsx:202` | 배포 정합성 필요 |
| 배우 자동 상태 | Actor-facing readiness와 OK/Watch/Focus 계열 Legacy 표현이 코드에 잔존 | `TodayDashboard.tsx`, `ReadinessHero.tsx`, `i18n.ts` | v1.2 P0 Gap |
| 종합점수 리포트 | readiness 평균·추세·상태 기반 정렬 및 종합 표시가 잔존 | `src/components/report/*`, `src/routes/staff/*` | v1.2 P0 Gap |
| Version 저장 | 일부 신규 v1.2 version/hash/runtime 필드의 실제 저장 경로가 확인되지 않음 | `src`, `functions/src` 검색 결과 | 별도 Migration 단계 필요 |

## 변경 금지 경계

이번 디자인 구현은 다음을 변경하지 않는다.

- 기존 Record 삭제·덮어쓰기·Backfill
- 질문지 Field, Scale, Threshold, Runtime 계산
- Actor/Staff/Production 권한 범위
- Firebase Authentication 또는 Firebase 프로젝트 구성
- Legacy readiness 값의 삭제나 신규 v1.2 값으로의 재해석
- Production 개인 응답, Body Map, Comment, Priority 접근
- 진단, 치료, 부상예측, 촬영 가능성 판정 기능

## 이번 구현에 허용되는 작업

- 디자인 토큰 alias 추가와 스타일 충돌 완화
- `transition: all` 제거
- 체크인 질문 전환의 단일 모션 소유권 확보
- OS reduced-motion 지원
- 배우 홈의 장식적 반복 모션 제거
- 관리자 멤버 액션의 터치 크기·피드백·확인 다이얼로그 개선
- 테스트·린트·빌드·Synthetic UI 검증

## 결론

현재 저장소는 Firebase 기반 기존 앱을 유지하면서 UI 개선을 진행할 수 있다. 다만 v1.2 제품 경계와 충돌하는 Legacy readiness/status/report 경로가 남아 있으므로, 이번 작업은 해당 계산이나 의미를 확장하지 않는 UI 안전 개선으로 한정한다. 신규 v1.2 질문지·Runtime Shadow·Report 전환은 별도 Migration Plan과 승인 Gate가 필요하다.

