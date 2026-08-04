# Actorlogy v1.2 Gap Matrix — 2026-07-21

## 판정 기준

- `P0`: 실제 배우 Pilot 또는 v1.2 출시 전 반드시 해결
- `P1`: 현재 UI 품질·접근성·운영 안전성 개선에 필요
- `P2`: 이후 구조 정리 또는 선택 개선

| Priority | 공식 요구 | 현재 Gap | 이번 작업 | 완료 조건 |
| --- | --- | --- | --- | --- |
| P0 | Human Review 전 Actor에게 OK/WATCH/FOCUS 미노출 | 배우 홈과 i18n에 readiness/status 표현 잔존 | 수정하지 않고 Legacy Gap으로 격리 | Actor 신규 v1.2 화면에서 자동 상태·종합점수 0건 |
| P0 | 신규 v1.2에서 종합 Recovery/Wellness/건강점수 미사용 | readiness 계산·평균·추세·리포트 잔존 | 계산 변경 금지; 별도 Migration Plan 필요 | Feature Flag로 Legacy 격리, 신규 v1.2 계산 중단 |
| P0 | 질문·Scale·Runtime·Report Version 저장 | 현재 저장 경로에 모든 v1.2 필드 확인 불가 | 범위 밖 | Synthetic 계약 테스트로 저장 필드 증적 확보 |
| P0 | Actor 본인, 승인 Project, Production 개인데이터 0% | 기존 규칙·테스트 존재하나 이번 디자인 작업에서 재검증 필요 | 회귀 테스트만 수행 | 기존 보안 테스트 전부 통과 |
| P1 | 접근 가능한 모션 | Framer Motion reduced-motion 전역 정책 없음 | 구현 | OS 설정 시 위치·반복 모션 제거, 색/opacity 피드백 유지 |
| P1 | 체크인 안정성 | CSS와 Framer가 같은 질문 카드 transform/opacity 동시 제어 | 구현 | 질문당 모션 소유자 1개, 200ms 이하 |
| P1 | 현장용 빠른 정보 인식 | 배우 홈에 상시 blur·ring·bar 진입 모션 중첩 | 구현 | 일상 진입 시 반복 장식 모션 0건 |
| P1 | 안전한 관리자 작업 | 제거·차단이 작은 텍스트 액션, 확인 방식 불일치 | 구현 | 44px target, 키보드 다이얼로그, 명시적 결과 피드백 |
| P1 | 일관된 상태 색상 | readiness/status 계열 색이 직접 값과 여러 alias로 분산 | 제한 구현 | 신규 디자인 코드는 semantic token만 사용 |
| P1 | 배포본과 검토본 일치 | 배포 랜딩이 삭제된 GIF를 참조한 증적 | 로컬 검증만; 배포 보류 | Hosting 승인 후 WebP와 최신 bundle 확인 |
| P2 | CSS 단일 책임 | 네 전역 CSS와 다수 `!important` 중첩 | 단계적 기반 정리 | 계산된 스타일 유지하며 override 수 지속 감소 |
| P2 | 리포트 아이콘 일관성 | Lucide와 플랫폼 emoji 혼용 | 후속 작업 | 운영 화면에서 semantic Lucide만 사용 |
| P2 | 건강기록 편집 밀도 | 네 대형 편집 섹션이 항상 펼쳐짐 | 후속 작업 | 요약+점진적 공개, 데이터 손실 없음 |

## 이번 실행 순서

1. P1 디자인 토큰과 모션 기반을 먼저 정리한다.
2. 체크인 전환과 reduced-motion을 함께 수정한다.
3. 배우 홈에서 상시·paint/layout 모션을 제거한다.
4. 관리자 멤버 액션을 공통 컴포넌트와 확인 다이얼로그로 통일한다.
5. 기존 v1.2 경계 테스트와 전체 테스트를 수행한다.
6. Hosting 배포는 사용자 별도 승인 후 수행한다.

## 보류 항목

다음은 이번 디자인 작업에서 임의로 수행하지 않는다.

- readiness/status 계산 삭제 또는 v1.2 Shadow Runtime 변환
- 신규 Questionnaire v1.2 Field 도입
- Legacy Record Migration
- Production Report 재설계
- 실제 배우 데이터 Pilot

