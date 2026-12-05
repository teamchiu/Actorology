# TEAM CHIU Protocol OS | 재구축 구현 계획

**역할과 목표.** 기술 아키텍처 및 구현 계획 관점에서 배우용 PWA, 체크인 규칙, Firestore 접근을 분리하고 현장 오프라인 동작과 기존 데이터의 권한·정합성 계약을 보존한다.

**기준.** 루트 `research.md`와 `f39312e`를 가리키는 현재 `fix/daily-check-encryption-key-init-race-v0.1` 작업 트리. `MorningCheckPage`, `normalizeMorningAnswers`, `decideDailyCheckStorage`, `submitDailyCheck`, `verifyActorContext`, `useOfflineQueueStore`, `firestore.rules`, 운영 API를 재대조했다. React, TypeScript, Vite, Tailwind CSS, Zustand, Firebase Auth/Firestore/Functions 및 PWA 유지. 파일 목록과 코드는 향후 승인 범위를 판단하기 위한 예시다. 기존 미커밋 변경을 전제로 기능별 작은 변경을 적용한다.

**초기 범위.** 기존 루트 앱에서 배우 홈, Morning 체크인, 날짜 기록 및 운영 제출 현황을 개선한다. 관리자 승인과 작품 배정, 현재 체크인 키와 저장 계약은 유지한다. 신규 화면에는 이전 스코어·색·순위·판정을 적용하지 않는다. 씬 관측·스트레인 연구와 행동 기반 점수는 이번 범위에서 제외하며, 관련 연구는 별도 요청이 있을 때 후속 문서로 다룬다.

## 1. 목표 구조와 의존 방향

```text
shared/protocol/
  contracts.ts                         # 순수 타입·상수, 기존 설문 버전과 DTO
  validation.ts                        # 순수 입력/응답 검증
  serviceConsent.ts                    # 순수 서비스 동의 검증
src/
  routes/                              # 현재 URL 및 역할 진입점 유지
  features/
    checkin/
      checkinRules.ts                  # 1. 순수 상태·규칙과 온·오프라인 공통 직렬화
      checkinGateway.ts                # 2. HTTP 호출과 응답 검증
      draftPersistence.ts              # 2. 암호화 저장 예약·직렬화
      useCheckin.ts                    # 3. 훅과 입력/제출 이벤트
      CheckinWizard.tsx                # 3. 문항·검토 화면
    records/
      recordRules.ts                   # 1. 날짜 범위와 캐시 키 규칙
      recordsGateway.ts                # 2. HTTP 조회, 취소 가능한 요청
      useScopedRecords.ts              # 3. 훅과 범위별 상태·캐시 폐기
  styles/protocol.css                  # 공용 다크모드 토큰과 화면 스타일
functions/src/
  routes/                              # 기존 HTTP 진입점과 에러 DTO
  protocol/
    _shared/                            # 동일한 공용 TS 3개, 배포 패키지 내부 사본
    dailyCheckService.ts               # 권한·동의·날짜·저장 호출
    firestoreCheckins.ts               # scoped/legacy 조회·쓰기와 기록 조회
```

| 레이어 | 소유하는 결정 | 넘기지 않는 책임 |
| --- | --- | --- |
| 순수 상태·규칙 | 체크인 분기, 입력·결측, 날짜·식별자 규칙, 캐시 키, 상태 전이 | SDK, DOM, 실시간 시계, Zustand |
| 영속성·게이트웨이 | HTTP 요청·취소, 입력/응답 변환, 암호화 저장, 서버 Firestore 조회·트랜잭션 | 화면과 탐색, 임의 점수나 날짜 보정 |
| 훅·UI | 폼 로컬 상태, 필요한 전역 selector, UX 이벤트와 포커스, 제출·보류·오류 표시 | 원격 권한, Firestore 직접 접근, 독자적인 설문 규칙 |

라우트는 훅·UI를 호출하고 훅은 순수 규칙과 게이트웨이를 직접 사용한다. 테스트는 `function run(input, deps = defaultDeps)`처럼 호출 단위로 필요한 함수만 교체한다. 서버는 기존 라우터에서 순수 검증과 Firestore 함수를 호출한다. `shared/protocol/`은 위 세 TS 파일만 두며 AMR/AQD 원천과 기존 Canonical 생성 자산을 유지한다. 공유 검증기에 레지스트리 규칙을 전달하여 브라우저와 서버가 같은 테스트 벡터를 통과시킨다.

Functions 배포 소스는 `functions/`다. `functions/tsconfig.json`의 `rootDir` 범위와 `functions/package.json`의 `main: "lib/index.js"`를 유지한다. 1단계에서는 브라우저의 동의 검증기 import를 바꾸고, 2단계에서는 Functions가 패키지 안의 `functions/src/protocol/_shared/`만 참조하게 한다.

`functions/scripts/sync-protocol-shared.cjs`에서 `contracts.ts`, `validation.ts`, `serviceConsent.ts` 세 파일을 allowlist로 지정한다. 전체 저장소에서는 `npm --prefix functions run prebuild`가 원본을 같은 이름으로 복사하고 바이트 비교를 실행한다. `_shared/`의 세 사본은 패키지에 포함한다. 전체 저장소 CI는 자동 복사 **전에** `node functions/scripts/sync-protocol-shared.cjs --check`로 원본과 사본의 diff를 검사하고, 파일 누락·내용 불일치·목록 밖 파일이 있으면 실패한다. `functions/`만 있는 배포 빌드에서는 prebuild가 포함된 세 사본의 파일 목록과 존재 여부를 검사한다. 이 환경에서는 상위 원본이 없어 비교할 수 없으므로, 원본 대조는 전체 저장소 CI에서 통과한 패키지로 보증한다. 분리한 `functions/` 복사본에서 `npm run build`, `lib/index.js` 로딩, 패키지 내부 import 해석을 확인한 뒤 서버 import를 전환한다.

## 2. Firestore와 권한

### 2.1 컬렉션 설계와 이행

| 경로 | 식별자·핵심 필드 | 읽기/쓰기, 상태와 전환 조건 |
| --- | --- | --- |
| `users/{uid}` | 기존 `role`, `status`, `productionIds`, `activeProductionId`, 표시용 프로필 및 동의 요약 | 기존 owner SDK GET/구독과 제한된 자기 프로필 수정 유지. 승인/역할/작품 쓰기는 기존 Functions와 감사 기록에서 통제. |
| `users/{uid}/consents/{version}` | 기존 `v1` 동의 기록과 정책 버전 | 제출 시 원본을 읽어 검사. 초기 동의 UI 경로를 보존하며 공유·지원 목적의 다른 동의로 유추하지 않는다. 동일 버전 재수집에 필요하면 별도 정책을 설계한다. |
| `productions/{productionId}` | `status`, 제목, 기존 생성 시각. 구현 1차의 운영일은 KST | 작품 가용성과 멤버십을 서버에서 확인. 작품별 타임존이나 콜타임 경계를 추가하는 경우 이전 KST 기록을 다시 라벨링하지 않고 정책 버전을 새로 만든다. |
| `checkins/{id}` | 기존 `userId`, `productionId`, `date`(신뢰 KST), `answers`, `createdAt`, `updatedAt`, `computedBy`, `questionnaireVersion`, `registryVersion`, 최소 `metrics` | 1차에는 기존 LEGACY_COMPAT/ROLLING_COMPAT/SCOPED_DC2 설정 및 문서 포맷을 보존. 권위 쓰기는 항상 서버. 새 HTTP 조회를 검증할 때까지 기존 자기 읽기 Rules를 유지한다. staged 이후 권한 축소를 별도 리뷰한다. |
| `checkins/${uid}_${date}`와 `checkins/dc2:${encodeURIComponent(uid)}:${encodeURIComponent(productionId)}:${date}` | **별도 컬렉션이 아닌 같은 컬렉션의 기존 키 두 개.** 기존 `dailyCheckId`, `selectDailyCheck` 이용 | 콜라이더·중복 권위를 감지하고 후보를 조용히 재정렬하거나 덮어쓰지 않는다. 새 앱으로 교체해도 기존 환경 값과 storage mode를 바꾸지 않는다. scoped 전환에는 실사용 클라이언트 호환 및 롤백 판단이 별도로 필요하다. |
| `admin_audit_logs/{logId}`, `operational_access_logs/{logId}` | 기존 역할·작품 전환 감사 이벤트 | 기존 승인된 게이트웨이·서버 전용. 새 감사 시 원본 답변, 노트, 토큰을 포함하지 않는다. |
| `actor_health_*`, `actor_growth`, `actors/*/day_windows`, `invitations`, `__emulator_canonical_*` | 역사·호환·실험 데이터 | 초기 계획에서 신규 복제, 이관, 삭제, 서명 해석, 실데이터 재계산을 실행하지 않는다. 활성 사용자 화면과 과거 소비 경로를 먼저 추적한다. |

**색인과 조회 계약.** 최초 단일 배우 날짜 이력은 `userId==uid`, `productionId==id`, `orderBy(date, desc)`, cursor 및 안정적인 `documentId` tie-breaker. 최신 범위 실패를 빈 결과로 바꾸지 않고 오류로 분리한다. 호환 키가 동시에 발견되면 보고하고 기존 권위와 동일한 선택·검증 정책을 사용한다. 운영 당일 조회는 `productionId==id`, `date==operationalDate`로 시작하고 승인 actor roster와 조합한다. 짧은 기간 이력은 작품·KST 날짜 범위에서 페이지 단위로 조회하며 단일 actor 최신 행으로 접지 않는다. 필요한 새 `productionId ASC / date DESC` 인덱스와 cursor 호환을 emulator 및 규칙 테스트로 먼저 확인한다. 화면의 필터를 바꿔도 roster/권한이 같으면 인가된 좁은 응답만 재사용한다. 조회 실패가 전원 미제출이 되는 UI는 금지한다.

**배우 홈 조회 계약.** `GET /me/protocol/today?productionId=…`는 `{ operationalDate, state }`만 반환한다. 운영일은 `localDateStr()`로 한 번 확정한다. 인증 미들웨어가 읽은 요청자 프로필을 재사용해 승인된 배우와 요청 작품 소속을 확인하고, 서버 UID·작품·운영일로 오늘의 scoped/legacy 슬롯만 읽는다. 권위 충돌이나 조회 실패는 오류로 반환하고, 정상 조회에서 기록이 없을 때만 `not_submitted`를 반환한다. 작품·동의 재검증이 필요한 초기 부트스트랩과 제출 전 검사에는 기존 검증 절차를 적용한다. 28일 날짜 이력은 `/me/trends` 전용 `GET /me/protocol/checkins`에서 조회한다.

**권한 흐름.** 요청에서 UID와 역할은 ID 토큰 검증 및 현재 사용자 문서로 확정하고, 클라이언트가 제출한 작품 ID는 소속·상태를 대조한 뒤 사용한다. `App Check → 인증 → 역할/작품/동의 → 구조 파싱 → 도메인 검증 → Repository → 역할별 DTO` 순서로 서버 경계를 유지한다. HTTP 미준수·오류는 기존 `error_code` 및 공개 메시지 계약에 맞추고, 로그의 요청 식별자에도 입력·이메일·지원 노트를 포함하지 않는다. 제한 사용 App Check 설정, IAM, Firebase 프로젝트 및 배포 환경은 변경 대상으로 잡지 않는다.

| 요청 역할 | 배우 입력·기록 | 운영 현황 및 집계 | 권한 관리 |
| --- | --- | --- | --- |
| actor | 자기 승인 범위, 같은 작품의 안전한 날짜 기록, 동의 후 서버 제출. 오프라인에서는 이전 검증된 작품의 초안/보류만 허용 | 자신 외 목록이나 원문 조회 없음 | 없음 |
| staff/trainer | 기존 승인된 과거 경로까지 별도 권한 평가. 새 기록 API는 Morning 원문·노트·부위 상세를 반환하지 않음 | 배정 작품의 필요한 제출 상태와 목록만. 보고용 내보내기에서 개인 컨디션 필드 제외 | 기존 동일 작품 pending actor 처리 경계 유지 |
| admin | 작품 운영 및 배정 권한은 새 원문 조회 권한으로 자동 확장되지 않음 | 관리 범위의 제출 운영 및 감사 정보 | 역할·배정 및 중요 조작의 최근 인증 경계 유지 |
| 제작 전달 대상 | 없음 | 별도 승인된 비식별 작품 집계만 고려. 작은 집단 노출, 원문·개인 점수·식별키 제외 | 없음 |

**보안 판단 예시.** 운영 API에서 스태프가 작품 P의 actor 제출 여부를 볼 수 있어도 같은 권한으로 작품 Q, 스태프 배정과 무관한 배우 원문 또는 공유되지 않은 지원 노트를 읽을 수 없다. 클라이언트에 필드를 보내고 감추는 대신 서버가 allowlist로 DTO를 조립한다. 관리 권한이 있다는 이유만으로 다른 작품의 배우 원문을 읽도록 신규 계약을 만들지 않는다. 기존 API 및 Rules 접근 축소는 호출자 인벤토리와 롤백 검증 뒤 단계별로 진행한다.

### 2.2 TypeScript 계약 예시

`shared/protocol/contracts.ts`에 직접 정의할 형태다. `validation.ts`는 입력 경계에서 `unknown`을 한 번 좁히고 날짜, 문항별 결측·정수 범위 및 enum을 확인한다. 수면시간 0과 생략을 같은 값으로 정규화하지 않는다.

```ts
type OperationalDate = string & { readonly __kind: 'OperationalDate' };
type SupportStatus = 'YES' | 'NO' | 'UNSURE';
type SupportTiming = 'AS_SOON_AS_POSSIBLE' | 'DURING_BREAK' |
  'AFTER_SHOOT' | 'DISCUSS_WITH_STAFF';
type Missing<Code extends string> = { responseState: 'MISSING'; missingCode: Code };
type Answer<Value, Code extends string> =
  | { responseState: 'ANSWERED'; value: Value }
  | Missing<Code>;

type MissingCode = string; // validation.ts가 AMR의 문항별 allowlist에서 확인
type MorningValues = {
  sleep_duration_min: number;
  sleep_quality: number;
  fatigue_current: number;
  physical_discomfort_current: number;
  shooting_related_burden: number;
  global_condition_anchor: number;
  support_request_status: SupportStatus;
  preferred_support_timing: SupportTiming;
  support_request_note: string;
};
type MorningAnswers = {
  [Field in keyof MorningValues]?: Answer<MorningValues[Field], MissingCode>;
} & { body_region_events?: Missing<MissingCode> };

interface CheckinScope {
  readonly actorUid: string;
  readonly productionId: string;
  readonly date: OperationalDate;
}
interface MorningSubmitV1 {
  readonly questionnaireVersion: 'ASDC_MORNING_V1';
  readonly productionId: string;
  readonly date: string; // 기존 wire의 UX 날짜. 권위 키로 사용하지 않음
  readonly clientCapability: 'daily_check_scoped_identity_v1';
  readonly answers: MorningAnswers;
}
interface MorningAckV1 {
  readonly success: true;
  readonly userId: string;
  readonly productionId: string;
  readonly date: OperationalDate;
  readonly existing: boolean;
  readonly questionnaireVersion: 'ASDC_MORNING_V1';
  readonly metrics: { readonly date: OperationalDate; readonly questionnaireVersion: 'ASDC_MORNING_V1' };
}
type AuthoritativeDate =
  | { kind: 'verified'; value: OperationalDate }
  | { kind: 'unavailable'; reason: 'offline' | 'service_unavailable' | 'invalid_response' };
type SubmissionState =
  | { kind: 'submitting'; revision: string }
  | { kind: 'queued'; revision: string }
  | { kind: 'date_review'; revision: string }
  | { kind: 'submitted'; ack: MorningAckV1; deviceCleanup: 'cleared' | 'retained' }
  | { kind: 'already_submitted'; ack: MorningAckV1 }
  | { kind: 'rejected'; code: string; retained: boolean };

interface OperatorSubmissionRow {
  readonly actorRef: string;
  readonly displayName: string;
  readonly operationalDate: OperationalDate;
  readonly state: 'submitted' | 'not_submitted';
}
```

서버 저장 모델은 버전 존재 여부로 Morning과 레거시를 구분하며 store나 UI에 Firestore snapshot을 전달하지 않는다. `OperatorSubmissionRow`의 화면 오류는 조회 수준 상태로 전달한다. 기존 저장 성공 응답은 유지하고, 이미 저장된 구버전 레코드와 Morning 답변이 충돌하면 입력을 보존하고 구버전 완료와 새 기록 보류를 구분한다.

## 3. 파일 작업 명세와 구현 예시

### 3.1 생성

| 경로 | 주요 변경 |
| --- | --- |
| `shared/protocol/contracts.ts`, `shared/protocol/validation.ts`, `shared/protocol/serviceConsent.ts` | 순수 TS 공용 파일 3개. 타입·상수, 요청/응답 검증, 기존 동의 검증 규칙을 각각 소유한다. 1단계에서는 동의 검증기부터 적용. |
| `functions/scripts/sync-protocol-shared.cjs`, `functions/src/protocol/_shared/contracts.ts`, `functions/src/protocol/_shared/validation.ts`, `functions/src/protocol/_shared/serviceConsent.ts` | prebuild에서 허용한 세 파일만 원본 그대로 복사한다. 사본은 직접 편집하지 않고 diff 검사 및 `functions/` 단독 빌드에 사용한다. |
| `src/features/checkin/checkinRules.ts`, `src/features/checkin/checkinGateway.ts`, `src/features/checkin/draftPersistence.ts` | 분기/공통 직렬화, 날짜·전송, 350ms 디바운스 및 암호화 쓰기 직렬화. 기존 저장소와 버전을 유지한다. |
| `src/features/checkin/useCheckin.ts`, `src/features/checkin/CheckinWizard.tsx` | 체크인 화면 이벤트, 좁은 구독, React 로컬 입력 상태, 단계·포커스·검토 UX. |
| `src/features/records/recordRules.ts`, `src/features/records/recordsGateway.ts`, `src/features/records/useScopedRecords.ts` | UID+작품+기간 복합 키, `AbortSignal` 필수 HTTP 조회. 마지막 구독자가 이탈하면 미완료 요청을 취소하고, 완료 캐시는 3.5절의 무효화 이벤트에서 폐기한다. |
| `src/styles/protocol.css` | 전역 CSS 5개를 통합한 토큰, 공용 패널·모션·게이지 스타일. |
| `functions/src/protocol/dailyCheckService.ts`, `functions/src/protocol/firestoreCheckins.ts` | 서버 권한·동의·날짜, 두 슬롯 읽기·쓰기와 역할별 최소 조회. 기존 포맷·오류 계약 유지. |
| `src/__tests__/protocolCheckinFlow.test.tsx`, `src/__tests__/protocolRecordsScope.test.tsx`, `tests/protocol-records.integration.test.ts` | 분기/0/결측, 온라인·오프라인 payload 동등성, 작품 전환 충돌, DTO 필드 허용·KST 집계·인가 회귀 검증. |

### 3.2 수정 또는 그대로 재사용

| 경로 | 작업 구분 및 방법 |
| --- | --- |
| `src/App.tsx`, `src/main.tsx`, `src/routes/me/checkin.tsx` | **수정.** 기존 URL/가드/오프라인 허용 범위를 유지한 채 feature 진입 연결. `src/main.tsx`에서 tokens를 한 번 로드. named legacy export는 호출자와 검증이 남은 동안 유지. |
| `src/components/actor/MorningCheckPage.tsx` | **단계적 수정.** 온·오프라인 양쪽에서 `formatBodyConditionSummary` 자동 노트 합성을 제거한다(선택 A). 사용자가 직접 입력한 노트만 같은 직렬화 함수로 전송하고, 몸 상태 맵은 기기 초안에 보존한다. 이후 분기와 저장 규칙을 feature로 옮기고, 슬라이더·텍스트는 React 로컬 상태에 즉시 반영한 뒤 350ms 후 최신 스냅샷을 저장한다. |
| `src/routes/me/flow.tsx`, `src/routes/me/trends.tsx`, `src/routes/staff/dashboard.tsx`, `src/routes/staff/actorDetail.tsx`, `src/routes/staff/report.tsx`, `src/components/report/ReportExportPreview.tsx` | **수정.** `RitualFlow`는 홈에서 `GET /me/protocol/today` 한 번으로 서버 운영일과 오늘 상태를 받는다. `TrendsPage`는 진입 시 `GET /me/protocol/checkins`로 28일 이력을 조회한다. 원격 effect에서 `lang` 의존성을 빼고 오류 번역은 렌더에서 처리한다. 운영 화면과 보고서도 승인된 DTO 및 취소 가능한 조회를 사용한다. |
| `src/services/morningCheck.ts`, `src/services/checkinSubmission.ts`, `src/services/firebaseService.ts` | **수정.** Morning과 legacy payload의 판별 분리, `getMorningServerDate` fallback 제거, 노출 적은 전송/조회 호출로 점진 이행. 다른 역할·가입·동의·관리 호출자는 이전 동작 보존. 새 경로에서 이름과 단위가 다른 지표로 같은 mapper를 재사용하지 않는다. |
| `src/api/apiClient.ts`, `src/services/actorBootstrap.ts`, `src/components/ui/AppUpdatePrompt.tsx`, `vite.config.ts` | **수정.** HTTP는 `AbortSignal`을 `fetch`까지 전달한다. `actorBootstrap.ts`가 `shared/protocol/serviceConsent.ts`를 사용하게 바꾸고 SDK 단건 조회는 인증된 취소 가능 HTTP 경로로 단계 전환한다. PWA 대기 워커, 버전 호환, 사용자 캐시 정책을 점검한다. SDK 프로젝트·환경 설정은 유지한다. |
| `src/stores/useAuthStore.ts`, `src/stores/useSettingsStore.ts`, `src/i18n.ts`, `src/stores/useMorningDraftStore.ts`, `src/stores/useOfflineQueueStore.ts`, `src/hooks/useOfflineSync.ts` | **핵심 동작 재사용, 선택 수정.** `rg -n 'use(Auth\|Settings)Store\(\)' src`에 해당하는 활성 화면은 좁은 selector로 전환한다. `MorningCheckPage`, `RitualFlow`, `TrendsPage`, `ConsentScreen`, `SettingsPage`, `AdminMembersPage`, `AdminTopNav`, `AuthScreen`, `AwaitingApproval`, `StaffDashboard`, `StaffActorHealthProfile`, `MyHealthProfilePage`를 확인한다. 큐와 직접 제출은 같은 payload·범위·ACK 정책을 사용하고 암호문 버전을 유지한다. |
| `src/utils/encryptedActorBootstrap.ts`, `src/utils/encryptedMorningDraft.ts`, `src/utils/encryptedQueueStorage.ts`, `src/utils/storage.ts` | **재사용.** 키의 원자 초기화, actor별 보호, revision compare-and-delete 및 기존 데이터 호환을 포트로 감싼다. 일반 plaintext 저장을 추가하지 않는다. |
| `functions/src/routes/me.ts`, `functions/src/routes/staff.ts`, `functions/src/index.ts` | **수정.** `GET /me/protocol/today`에서 서버 운영일과 오늘 상태만 반환한다. 프로필 1회와 오늘 슬롯 1~2회가 읽기 경계다. `GET /me/protocol/checkins`는 `/me/trends` 진입에서만 사용한다. 작품 상태 조회 `/staff/production/:productionId/submission-status`와 운영 구버전 호환은 별도 흐름으로 둔다. |
| `functions/src/morningIntake.ts`, `functions/src/serviceConsent.ts`, `functions/src/helpers.ts`, `functions/src/middleware.ts`, `functions/src/dailyCheckIdentity.ts`, `functions/src/dailyCheckStorageMode.ts`, `functions/src/dailyCheckCreateOnce.ts`, `functions/src/dailyCheckContention.ts`, `functions/src/dailyCheckRateLimitMode.ts`, `functions/src/rateLimit.ts`, `functions/src/writePath/canonicalWriteCoordinator.ts` | **계약과 구현 재사용.** 기존 정합성·서버 판단을 서비스와 repository로 조립한다. 공용 validator로 이동하더라도 오류 코드·계산 흐름·멱등성·후보 순서를 초기 단계에서 변경하지 않는다. |
| `firestore.indexes.json`, `firestore.rules` | **조건부 수정.** 합성 검증 후 새로운 조회 인덱스를 추가. Rules 축소는 이전 PWA/호환 애플리케이션에 미치는 영향과 운영 승인 검토 뒤 적용. 포괄 읽기·쓰기 규칙을 확대하지 않는다. |
| `functions/package.json` | **2단계 수정.** `prebuild` 스크립트만 추가하고 `main`은 `lib/index.js`를 유지한다. `functions/tsconfig.json`의 `rootDir` 범위를 넓히지 않는다. |
| `src/index.css`, `src/components/actor/actor-pilot.css`, `src/design-engineering.css`, `src/product-design.css`, `src/quiet-precision.css` | **점진 통합.** 기능별 시각 회귀를 검증한 뒤 `src/styles/protocol.css` 한 파일에 전역 규칙을 합치고 `main.tsx`/`App.tsx`의 구 import를 제거한다. 배우 초기 경로가 추가 CSS를 읽으면 예산에도 포함한다. |

### 3.3 삭제 후보와 선행 조건

| 경로 또는 정확한 심볼 | 선행 조건과 조치 |
| --- | --- |
| `src/routes/me/checkin.tsx#LegacyCheckinPage` | 파일은 유지하고 named export 및 그 전용 로컬 helper를 제거. `src/__tests__/dailyCheckOnlineIdentity.test.tsx`에서 해당 named export에 의존하므로 먼저 새로운 권위 흐름에 동등한 검증을 붙인다. |
| `src/stores/useCheckinDraftStore.ts` | 실제 파일 삭제 후보. `src/routes/me/flow.tsx`, `src/stores/useAuthStore.ts`, `src/routes/me/checkin.tsx` 호출 및 `src/__tests__/checkinInitialState.test.ts`, `dailyCheckOnlineIdentity.test.tsx`를 이관한 뒤 진행. 기존 기기 데이터는 별도 호환 처리를 거쳐 검토 가능해야 한다. |
| `src/services/firebaseService.ts#saveCheckin` | 파일은 유지. 신규 서버 제출 경로와 이전 호출자가 없음을 확인한 뒤 레거시 직접 쓰기 메서드 제거를 검토한다. |
| `functions/src/routes/staff.ts`의 `/staff/actor/:id/today`, `/staff/actor/:id/checkins` 및 `functions/src/routes/me.ts`의 `/me/today`, `/me/trends`, `/me/override` | 외부 URL 및 오래된 PWA 호출과 `tests/backend.contract.test.ts`, `src/__tests__/staffClaimsProbe.test.ts`를 포함한 호환/보안 검증 뒤, 별도 승인으로 제거하거나 제한 DTO 어댑터로 유지. 새 제품 초기 단계에서 제거 금지. |
| `functions/src/scienceEngine.ts`, `src/utils/scienceEngine.ts`, `chiu-scene-ready/` | 지금은 파일 삭제 대상에서 제외한다. 과거 서버 쓰기·보고·테스트/프로토타입 연결을 유지하며 신규 제품 런타임의 import를 금지한다. |

### 3.4 분기·동기화·판별 예시

`CheckinWizard.tsx`는 의미 있는 입력 이벤트만 전달한다. `checkinRules.ts`는 순수 분기와 직렬화, `useCheckin.ts`는 이벤트와 상태 전이를 소유한다. 테스트는 의존 함수만 교체한다.

```ts
// src/features/checkin/checkinRules.ts
function applySupportAnswer(
  answers: MorningAnswers,
  support: MorningAnswers['support_request_status']
): MorningAnswers {
  const next = { ...answers };
  if (support) next.support_request_status = support;
  else delete next.support_request_status;
  if (support?.responseState === 'ANSWERED' && support.value === 'YES') return next;
  delete next.body_region_events;
  delete next.preferred_support_timing;
  delete next.support_request_note;
  return next;
}

// src/features/checkin/useCheckin.ts, 제출 이벤트의 핵심 절차 예시
const defaultDeps = { sendMorning, enqueueMorning, verifyNow, isCurrentDraft };

async function submitCheckin(draft: ScopedDraft, session: CheckinSession, deps = defaultDeps) {
  if (!deps.isCurrentDraft(draft)) return { kind: 'scope_changed' } as const;
  const payload = serializeMorning(draft); // 사용자 입력 노트만 포함, bodyCondition은 제외
  if (session.kind === 'offline_verified') {
    await deps.enqueueMorning(payload, draft.scope, draft.revision);
    return { kind: 'queued' } as const;
  }
  const day = await deps.verifyNow(draft.scope);
  if (!deps.isCurrentDraft(draft)) return { kind: 'scope_changed' } as const;
  if (day.kind !== 'verified' || !hasDateReview(draft, day.value)) {
    return { kind: 'date_review' } as const;
  }
  return deps.sendMorning(payload, day.value);
}
```

제출 이벤트는 첫 `await` 전에 `submittingRef`를 잠근다. 온라인에서는 `flushNow()` 실패를 `reportStorageError`에 전달한 뒤 `submitCheckin`을 계속한다. `offline_verified`에서는 `flushNow()`가 성공해야 큐 적재로 진행한다. 진행 중 재호출은 즉시 무시하며 잠금은 `finally`에서 해제한다. 큐 저장 트랜잭션은 잠금이나 계정 변경과 경쟁해도 이전 범위의 쓰기를 거부한다. ACK는 현재 UID·작품·revision과 일치할 때만 반영한다. 새 날짜 검토는 특정 `(UID, 작품, instance, revision, verifiedDate)`에 묶고, 기존 서버와의 날짜 불일치는 재조회가 끝날 때까지 초안을 보존한다.

`serializeMorning`은 허용된 사용자 입력 필드만 구성한다. 지원 요청이 `YES`일 때 `support_request_note`에 사용자가 입력한 텍스트만 전달한다. 온라인 제출과 오프라인 큐에 같은 함수 결과를 쓰고, 큐 재전송은 저장된 payload를 그대로 보낸다. 기존 큐의 출처를 추정해 문자열을 잘라내거나 과거 기록을 다시 쓰지 않는다.

**무결성 규칙.** `shared/protocol/validation.ts`는 구조·지원 분기 오류(422), 생략과 결측의 차이를 검사한다. 기존 저장 모드와 서버 게이트웨이는 날짜 재검토, 권위 슬롯 충돌, ACK를 판단한다. 빈 응답 계약을 유지하며 응답 없이 제출한 상태가 의미 있는 답변량으로 기록되지 않게 한다.

**초안 저장 예산과 이벤트.** `setInput(next)`는 입력 이벤트에서 즉시 실행한다. 같은 이벤트는 새 `revision`을 큐에 예약할 뿐 AES-GCM이나 IndexedDB가 완료될 때까지 입력을 기다리게 하지 않는다. 단계 전환·제출 직전은 `flushNow()`를 기다리고, `visibilitychange`에서 `document.visibilityState === 'hidden'`일 때와 `pagehide`에서는 최선 노력으로 실행한다. 두 이벤트가 잇따르면 같은 revision으로 처리하며 브라우저 종료 전 쓰기 완료를 보장하지 않는다. scope 폐기 시 타이머와 저장 예약을 폐기하고 이미 시작한 암호화는 기존 storage epoch와 commit 직전 UID·작품 확인으로 제어한다.

```ts
// src/features/checkin/draftPersistence.ts, scope당 한 인스턴스
function createDraftPersistence(deps = { saveScopedDraft, isCurrentScope, reportFailure }) {
  let latest: ScopedDraft | undefined;
  let generation = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inFlight: Promise<void> = Promise.resolve();

  function flushNow() {
    clearTimeout(timer);
    timer = undefined;
    const next = latest;
    const savingGeneration = generation;
    latest = undefined;
    if (!next) return inFlight;
    inFlight = inFlight.catch(() => undefined).then(async () => {
      if (!deps.isCurrentScope(next.scope)) return;
      try {
        await deps.saveScopedDraft(next); // 암호화 후 commit 직전에 storage epoch 재확인
      } catch (error) {
        if (savingGeneration === generation && !latest && deps.isCurrentScope(next.scope)) latest = next;
        throw error;
      }
    });
    return inFlight;
  }

  function schedule(next: ScopedDraft) {
    generation += 1;
    latest = next;
    clearTimeout(timer);
    timer = setTimeout(() => void flushNow().catch(deps.reportFailure), 350);
  }
  function dispose() {
    generation += 1;
    clearTimeout(timer);
    latest = undefined;
  }
  return { schedule, flushNow, dispose };
}
```

실제 구현은 예약 revision과 이미 직렬 체인에 들어간 revision을 비교한다. 실패한 예전 revision을 새 revision 뒤에 재삽입해 역순으로 덮어쓰지 않도록 한다. memory에는 항상 최신 편집값을 남기고, 저장 재시도 또는 화면 이탈 경고는 다음 이벤트에서 최신 revision만 사용한다. 단계 이동은 새 단계가 포함된 스냅샷까지 예약한 뒤 즉시 flush한다. `persistence` 인스턴스는 UID·작품 scope 동안 유지하고, scope 변경 또는 언마운트에서 effect cleanup이 `dispose()`로 예약 타이머를 제거한다. `useMorningDraftStore.edit`와 직접 `encryptedMorningDraft` 호출이 입력마다 별도 저장을 다시 실행하지 않게 연결한다.

```ts
// src/features/checkin/useCheckin.ts, 입력과 수명 이벤트 연결 예시
const submittingRef = useRef(false);

function onInput(next: ScopedDraft) {
  setInput(next);
  persistence.schedule(next);
}
async function onNextStep(next: ScopedDraft) {
  onInput(next);
  await persistence.flushNow();
}
async function onSubmit(current: ScopedDraft) {
  if (submittingRef.current) return;
  submittingRef.current = true;
  setSubmitting(true);
  try {
    if (session.kind === 'offline_verified') {
      await persistence.flushNow();
    } else {
      try {
        await persistence.flushNow();
      } catch (error) {
        reportStorageError(error);
      }
    }
    return await submitCheckin(current, session);
  } finally {
    submittingRef.current = false;
    setSubmitting(false);
  }
}
useEffect(() => {
  const onPageHide = () => void persistence.flushNow().catch(reportStorageError);
  const onVisibility = () => {
    if (document.visibilityState === 'hidden') onPageHide();
  };
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', onPageHide);
  return () => {
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', onPageHide);
    persistence.dispose();
  };
}, [persistence, reportStorageError]);
```

### 3.5 원격 조회 취소와 캐시 폐기

`recordRules.ts#scopeKey`는 검증된 UID, 작품 ID, 정규화된 운영일 기간을 사용한다. 조회 종류별 캐시 공간과 인증 세대를 함께 분리한다. 공유 요청 엔트리는 `{ controller, promise, refCount }`를 갖는다. 각 구독을 한 번만 해제하며, `refCount === 0`이고 미완료일 때만 `abort()`하고 in-flight 엔트리를 제거한다. 해당 키를 쓰는 구독자가 남으면 요청을 유지한다.

완료된 성공 응답 캐시는 구독 해제, 페이지 이동, 기간 필터 변경 시 유지한다. 폐기 이벤트는 **UID 변경, 작품 변경, 권한 세대 변경, 로그아웃, 신규 체크인의 권위 ACK 완료**다. 앞의 네 경우에는 이탈한 범위를, 신규 체크인 ACK는 해당 UID·작품의 오늘 캐시와 날짜를 포함한 이력 범위를 무효화한다. 권한이 바뀌면 화면 표시도 즉시 차단하고 관련 구독을 해제한다. key generation을 올려 늦게 도착한 응답이 폐기된 캐시를 다시 채우는 것을 막는다.

```ts
// src/features/records/recordsGateway.ts
function readActorRecords(query: RecordQuery, signal: AbortSignal, deps = { apiClient }) {
  return deps.apiClient(buildRecordUrl(query), { method: 'GET', signal });
}

// src/features/records/useScopedRecords.ts, 공유 구독 해제 예시
const key = JSON.stringify([uid, productionId, normalizedRange.start, normalizedRange.end]);
const entry = getOrStartRequest(key, signal => readActorRecords(query, signal));
entry.refCount += 1;
let released = false;
const release = () => {
  if (released) return;
  released = true;
  entry.refCount -= 1;
  if (entry.refCount === 0 && !entry.settled) {
    entry.controller.abort();
    evictInFlightIfCurrent(key, entry);
  }
};
// 완료 응답은 별도 캐시에 보관하며 release에서는 삭제하지 않는다.
```

Actor 날짜/기록, 운영 목록·상세·리포트, HTTP 부트스트랩과 날짜 확인 등 **이번 재구축이 사용하는 모든 원격 단건 조회 게이트웨이**가 필수 `AbortSignal`을 받고 `apiClient`는 토큰 준비 전후에 취소 여부를 확인해 같은 signal을 `fetch`에 전달한다. Firestore 클라이언트 `getDocFromServer`/`getDocs`에는 실제 signal 연결 방법이 없으므로 대상 조회는 취소 가능한 인증 HTTP API로 옮긴다. 기존 프로필 `onSnapshot`은 scope 변경 시 SDK 구독 해제한다. 완료된 서버 Firestore 읽기까지 되돌리거나 청구를 취소할 수는 없다. HTTP 연결이 끊기면 서버는 아직 시작하지 않은 후속 조회를 시작하지 않는다. 읽기 취소는 저장 요청에 적용해 이미 접수된 기록을 취소했다고 표시하지 않는다.

### 3.6 디자인 토큰 예시

```css
/* src/styles/protocol.css, 새 화면 범위 */
.protocol-ui {
  color-scheme: dark;
  --chiu-bg: #050506;
  --chiu-surface: rgb(26 27 31 / 84%);
  --chiu-surface-solid: #1a1b1f;
  --chiu-border: rgb(255 255 255 / 15%);
  --chiu-text: #f3f3f5;
  --chiu-muted: #aeb1bb;
  --chiu-accent: #b7d4ff;
  --chiu-critical: #ff666b;
  --chiu-radius-panel: 24px;
  --chiu-touch-min: 44px;
  --chiu-motion-short: 160ms;
}
@media (prefers-reduced-motion: reduce) {
  .protocol-ui { --chiu-motion-short: 0ms; }
}
```

Tailwind와 CSS에서 같은 변수만 사용한다. 글래스는 배경 흐림이 없는 기기에서 solid 표면으로 대체하고 명암도를 확인한다. 원형 게이지는 단계/기록 범위 표시와 함께 숫자 또는 설명 레이블을 제공한다. 일반 오류·제출 보류는 중립/강조 토큰을 사용하며 `--chiu-critical`은 지정된 중대한 경고·부상 하이라이트에만 접근하도록 표현 변형을 제한한다. Morning 레이블과 분기·동의·대기 메시지는 KR/EN에서 동일 상태를 표현한다.

## 4. 주요 결정의 트레이드오프와 리스크

| 결정 | 이점과 비용 | 실패 조건 및 대응 |
| --- | --- | --- |
| 기존 권위 저장 키와 API 호환 | 사용자 입력 유실과 이중 권위 위험을 줄인다. 전환 기간에 두 슬롯 조회와 제한적인 구형 처리 비용이 남는다. | 동일 UID·작품·날짜에 두 권위 레코드가 있거나 ACK 날짜·범위가 다르면 자동 병합 금지. 권위 확인 후 reload/review. |
| 순수 TS 공용 계약과 기본값 `deps` | 공통 검증 파일만 유지하고 화면에서 SDK를 격리한다. 서버의 컴파일 출력·진입점 호환 검증이 필요하다. | 기존 Functions 진입점이나 배포 패키지 내부 import가 깨지면 2단계 전환을 중지한다. 공통 fixture의 Morning·legacy 판별과 동의 동작을 확인한다. |
| 제출 상태 API와 PWA 메모리 공유 | 원문이 브라우저에 전달되는 경로와 목표당 읽기 수를 줄인다. 서버 요청과 추가 인덱스가 필요하다. | UID, 권한 세대, 작품, 날짜/기간의 캐시 키를 함께 사용. 로그아웃/권한 하향 시 응답을 폐기. 실패는 명시 상태로 표시. |
| 사전 검증과 복원 가능한 날짜 상태 | 날짜가 바뀔 때 자동 재라벨링을 줄인다. 오프라인 복귀 순간 입력 단계가 한 번 늘어난다. | 날짜 불명/변경 상황, 잠금 전환, 이미 저장된 legacy, 앱 업데이트와 경쟁하는 경우를 합성 브라우저 테스트로 검증. |
| active 작품 확인 강화와 운영 DTO allowlist | 권한 조건과 전송량을 일관되게 만든다. 과거 클라이언트나 일부 비표준 작품 상태 사용 앱은 결과가 바뀔 수 있다. | `active`/기존 status 부재값/archived 허용 범위를 명시하고 권한 테스트를 먼저 작성. 전환 전 older client 목록과 신규·기존 endpoint 대응을 검토. |
| PWA와 AES-GCM 기존 수명 유지 | 실 촬영지에서 재시작/열악한 연결을 지원한다. 기기 데이터 제거, 키 분실, 철회 동기화에 제한이 있다. | 신뢰되지 않은 기기에서 추측 복구 금지. 로그아웃 시 권한 상태·캐시·초안 수명 처리, 암호문 보존 정책, 대기 SW 업데이트 모두 정합성 테스트. |
| 350ms + 직렬 암호화 | 연속 입력 중 스케줄링과 저장 횟수를 줄인다. 마지막 입력 직후 브라우저 강제 종료에서는 아직 저장 전일 수 있다. | 단계 이동·제출은 즉시 flush를 기다린다. hidden/pagehide의 완료를 보장하지 않고 새 scope로의 stale commit을 막는다. |
| Quiet Luxury 공용 토큰 | 화면 일관성과 접근성 검사를 쉽게 한다. 여러 기존 스타일과 충돌 가능. | 화면 회귀와 reduced-motion, 200% 확대, 대비, 긴 영문과 모바일 키보드 상태 확인. 원형 미터 원자료 부재 시 빈 상태를 사용. |

### 4.1 PWA 성능 예산

| 항목 | 상한 | 측정과 합격 기준 |
| --- | --- | --- |
| INP | **≤ 100ms** | 중급 Android 또는 고정 CPU 감속 조건, 실제 출시 빌드. 입력·슬라이더·다음·검토 상호작용을 포함한 반복 세션 p75와 최악 이벤트를 기록. 출시 후에는 같은 화면 범위 p75 관측과 대조. |
| LCP | **≤ 1.8s** | 같은 대표 모바일·망 프로필에서 배우 홈과 체크인 각각 cold/warm 실행 기록. 첫 유효 콘텐츠 기준 p75와 실패 원인을 기록. |
| 배우 라우트 초기 JS | **≤ 180KB gzip** | 루트 엔트리, 공용 종속성, 해당 배우 경로를 처음 렌더할 때 필수로 받는 lazy/vendor chunk의 중복 제거 합계. 운영 전용과 사용자 후속 액션에서만 불러오는 분리는 요청 waterfall로 확인. |
| 전역 CSS | **5개 통합 후 ≤ 25KB gzip** | `index.css`, `quiet-precision.css`, `product-design.css`, `design-engineering.css`, `actor-pilot.css` 통합 후 실제 초기 요청된 CSS의 gzip 합계. 의존 테마 CSS가 초기 로드되면 포함. |
| 배우 홈 진입 | **≤ 3 reads** | 검증된 세션에서 `/me/today`로 단독 진입할 때 `GET /me/protocol/today` 1회. 인증 미들웨어의 프로필 1 read와 오늘 권위 슬롯 1~2 reads를 합산한다. SDK 직접 조회, 별도 서버 날짜 API, 이력 조회가 홈에서 추가로 실행되지 않는지 검증한다. |

홈 API 1회의 서버 운영일로 오늘 상태를 해석한다. 28일 이력은 `/me/trends` 진입에서만 별도 조회한다. 최초 로그인·동의, 오프라인 복귀, 강제 부트스트랩 및 재인가가 붙은 경우에는 필요한 보안 확인을 수행하고 추가 읽기를 별도 기록한다. 개발 HMR, dev StrictMode 효과 및 에뮬레이터 성능을 프로덕션 사용자 지표의 대체값으로 사용하지 않는다.

**5단계 gzip 실측.** 루트에서 `npm run build`를 실행한다. 브라우저 캐시를 비운 출시 빌드에서 배우 홈과 체크인을 각각 첫 진입하고, 네트워크 기록의 첫 렌더에 필요한 `dist/assets/` JS·CSS 파일명을 모은다. 공용 chunk는 라우트별로 중복 제거하고 각 라우트를 따로 검사한다. 이후 아래 측정 명령으로 파일별 gzip 바이트와 합계·상한·판정을 출력한다. 예산 표기의 `KB`는 1,000바이트 기준이다. 앱 빌드나 자산이 누락되면 통과로 기록할 수 없다.

```powershell
# $initialAssets에 측정 중인 라우트에서 확인한 JS·CSS 파일명 배열을 지정한다.
@'
const fs = require('node:fs');
const path = require('node:path');
const { gzipSync } = require('node:zlib');
const totals = { '.js': 0, '.css': 0 };
const limits = { '.js': 180000, '.css': 25000 };
const seen = new Set();
for (const file of new Set(process.argv.slice(2))) {
  const ext = path.extname(file);
  if (!(ext in totals) || path.basename(file) !== file) throw new Error(`Invalid asset name: ${file}`);
  const bytes = gzipSync(fs.readFileSync(path.join('dist/assets', file))).length;
  totals[ext] += bytes;
  seen.add(ext);
  console.log(`${file} ${bytes} bytes gzip`);
}
for (const ext of Object.keys(limits)) {
  const pass = seen.has(ext) && totals[ext] <= limits[ext];
  console.log(`${ext}: ${totals[ext]} / ${limits[ext]} bytes gzip ${pass ? 'PASS' : 'FAIL'}`);
  if (!pass) process.exitCode = 1;
}
'@ | node - @initialAssets
```

검증 기록에는 빌드 식별자, 라우트, 측정 파일 목록, JS/CSS 바이트 합계와 각 `PASS`/`FAIL`을 남긴다. 홈·체크인 어느 쪽이든 상한을 넘으면 이 단계의 성능 검증은 미통과다.

### 4.2 Service Worker 버전 스큐와 로그아웃

1. **구버전 PWA 동시 사용.** 현재 `AppUpdatePrompt.tsx`의 waiting worker 전략을 유지한다. UI 빌드, API 계약, 암호화 초안 형식의 버전은 별도로 식별한다. `/me/daily-check`는 전환 동안 현행 요청·응답 및 기존 capability 호환을 보존하고, 알 수 없는 버전은 기존 권위 경계에서 명시적으로 거절한다. `CLIENT_UPGRADE_REQUIRED` 등 교체 필요 상태에서는 초안을 보존하고 재시도 루프를 멈춘 뒤 업데이트를 안내한다. 새 클라이언트를 배치하기 전에 구버전 SW/탭과 신버전 API, 신버전 SW/탭과 호환 가능한 API, 오프라인 복귀 후 중복 ACK의 조합을 재현한다.
2. **활성화 순서.** 변경된 chunk가 누락되지 않도록 기존 탭이 필요한 버전 자산을 호환 기간 동안 제공하도록 릴리스 구성을 검증한다. 보류 중 입력이 있으면 먼저 `flushNow()`를 기다린 뒤 사용자가 선택한 업데이트로 넘어간다. 검증되지 않은 reload, 신버전이 기존 IndexedDB를 잘못 열어 덮는 경우, 구버전 탭의 후행 쓰기를 테스트한다. 정상 배포에서는 API와 사용자 데이터에 Cache Storage 런타임 캐싱을 적용하지 않는다.
3. **명시적 로그아웃·계정 교체.** 먼저 새 읽기·쓰기 예약을 차단하고 scope 세대를 변경한다. 모든 원격 읽기를 중단하고 현재 actor의 메모리 캐시/선택 작품·세션 임시값을 초기화한다. 미전송 초안 삭제의 결과를 UI에 알린다. 현재 UID의 encrypted draft, 부트스트랩, 큐와 레거시 actor metrics 캐시를 삭제하고 그 키를 마지막에 정리한다. 기존 IndexedDB 저장 epoch로 다른 탭의 지연 commit을 거절하고 필요 시 동일 오리진 탭에 로그아웃/폐기를 전달한다. 다른 UID의 키·데이터를 전역 삭제하지 않는다. Safari 등에서 접근이 차단되면 데이터 제거 완료를 단정하지 않고 재로그인 화면에서 격리 상태를 유지한다.
4. **캐시 보존 범위.** 사용자별 API 데이터는 캐시하지 않으며, 과거 브라우저에 전용 사용자 캐시 namespace가 남은 경우 해당 UID 것만 삭제한다. 공용 버전 앱 셸과 정적 글꼴 등 비개인 precache는 로그아웃 때 지우지 않아 오프라인 설치 진입을 유지한다. 잠금·일시적인 연결 끊김은 로그아웃과 다른 상태다. 권한 철회에서 즉시 접근·동기화를 차단하되 현행 암호화 초안 보존 계약을 그대로 검토한다.

## 5. Strangler Fig 6단계 구현 순서

각 단계는 구현 승인 범위에 속하는 경우에만 실행한다. 기준 브랜치의 현재 변경은 보존한다. 기존 라우트와 저장 경로를 유지하면서 검증된 단위부터 교체하고, 각 단계 종료 시 기존 경로로 되돌릴 수 있는 단위를 남긴다.

- [x] **1. 현행 경로에서 P0 수정.** 작업 트리와 기존 실패를 기준으로 기록한 뒤 아래 다섯 결함을 먼저 수정하고 각 회귀를 확인한다.
  - 구현 전 기준 (`npm.cmd test -- --reporter=dot`): 테스트 570개 통과, 142개 건너뜀, 실패 0개. 테스트 파일 59개 통과, 16개 건너뜀.
  - [x] `getMorningServerDate`에서 UTC 기기 날짜 fallback을 없애고 불명 상태를 반환한다. 오늘 기록·초안 복구·큐 재전송은 날짜 불명확 시 성공으로 표시하지 않는다.
  - [x] 온라인 제출과 오프라인 큐에서 동일 serializer를 사용한다. `formatBodyConditionSummary` 자동 합성을 제거하고 사용자 입력 노트만 보낸다(선택 A). 큐 재전송은 기존 payload를 재사용한다. 지원 YES, 맵만 편집, 맵과 노트 동시 편집, 지원 NO에서 wire payload 동등성을 검증한다.
  - [x] `actorBootstrap.ts`의 `functions/src/serviceConsent.ts` import를 `shared/protocol/serviceConsent.ts`로 옮긴다. 기존 서버 쪽 동의 동작과 공통 벡터를 비교한다.
  - [x] 서버 작품 체크인 응답에 권위 `date`를 실어 `mapOperationalCheckin`이 이를 사용하게 한다. 날짜가 없는 구서버/기록은 불명으로 표시하고 `last_checkin` UTC 슬라이싱으로 대체하지 않는다. 구형 DTO의 timestamp는 감사·시각 표시용으로 유지한다.
  - [x] Auth/Settings 전체 구독을 필요한 selector로 교체하고 `TrendsPage`의 `lang` 변경이 원격 재조회를 일으키지 않게 한다. 체크인 입력의 로컬 렌더와 원격 상태를 독립 확인한다.
  - 구현 후 검증: 앱·Node·Functions `tsc --noEmit` 모두 통과. 전체 Vitest 587개 통과, 142개 건너뜀, 실패 0개. 테스트 파일 61개 통과, 16개 건너뜀.
- [x] **2. 공용 TS 계약과 서버 경계 확정.** `prebuild`에서 공용 TS 3개를 `_shared/`로 복사·검증하고, CI는 복사 전 diff를 확인한다. `rootDir` 범위와 `main: lib/index.js`를 유지하며, 저장소 상위 폴더 없이 `functions/` 독립 빌드 및 진입점 로딩을 검증한다. 내보내는 계약, rate-limit, scoped/legacy 슬롯, 저장 필드와 ACK를 유지하며 필요한 서버 책임만 추출한다.
  - 검증 결과: 공용 파일 바이트 일치 및 불일치·누락·추가 파일 거절, Functions 독립 빌드와 진입점 로딩, 타입 검사 3개, 단위·회귀 테스트 207개, 로컬 에뮬레이터 통합 테스트 53개 통과(Morning 6, 레거시 rollout 5, rolling 6, scoped identity/contention 14, Pilot create-once 22).
- [x] **3. 체크인 화면을 평탄한 feature로 교체.** 동일 `/me/checkin`에서 규칙·게이트웨이·훅/UI를 연결한다. `flushNow()` 대기 중 연타, 실패 후 잠금 해제, 온라인 저장 실패 후 제출 1회, 오프라인 저장 실패 시 큐 적재 0회, scope 변경·언마운트 후 350ms 타이머 정리를 확인한다. 체크포인트 `79f7784`의 로컬 검증에서 타입 검사 3종 통과, 전체 Vitest 62개 파일 · 602개 테스트 통과, 142개 건너뜀, 실패 0건을 확인했다.
- [x] **4. 기록·운영 조회 교체.** `/me/today`의 HTTP 1회·Firestore 최대 3 reads와 `/me/trends` 전용 28일 조회를 검증한다. 같은 키를 쓰는 두 구독자 중 한쪽 해제, 마지막 구독자 해제에 따른 실제 AbortSignal 전달, 기간 왕복 시 완료 캐시 재사용, 권한 변경과 신규 ACK 시 캐시 폐기를 검증한다. 구버전 endpoint는 호환 검증 전까지 유지한다.
  - 로컬 PowerShell에서 타입 검사 3종(`app`, `node`, `functions`)과 공용 계약 바이트 일치 검사를 통과했다.
  - 전체 Vitest는 64개 파일에서 615건 통과, 144건 건너뜀, 실패 0건이었다.
  - `PROTOCOL_RECORDS_FIRESTORE=127.0.0.1:18128`로 실행한 로컬 Firestore 에뮬레이터 검증에서 `tests/protocol-records.integration.test.ts` 8건이 모두 통과했다. 규칙·쿼리 테스트 2건을 포함했으며, 건너뜀과 실패는 각각 0건이었다. 오늘 조회의 최대 3 reads는 Express 통합 테스트의 Firestore 대역으로 계측했다.
- [x] **5. Quiet Luxury 및 PWA 수용 검증.** CSS 5개 통합, 모바일 접근성·KR/EN, 성능 예산 전체, 버전 스큐 및 로그아웃/권한 철회·잠금의 저장 수명을 검증했다. 로컬 Windows PowerShell에서 서비스 워커를 포함한 프로덕션 빌드의 Vite Manifest 식별자 `ba99b4732dbaab4c`로 최종 성능 예산 10개를 모두 통과했다.

| 배우 라우트 | 초기 JS gzip ≤ 180,000 B (런타임) | 초기 CSS gzip ≤ 25,000 B | 콜드 LCP p75 ≤ 1,800 ms | 웜 LCP p75 ≤ 1,800 ms | INP p75 ≤ 100 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/me/today` | 139,431 B (137,232 B) | 17,809 B | 1,044 ms | 440 ms | 64 ms |
| `/me/checkin` | 155,621 B (153,422 B) | 17,809 B | 1,016 ms | 300 ms | 80 ms |

  - 성능 수치는 Chrome 4회 반복의 p75다. 동일 빌드의 브라우저 수용 검증에서 레이아웃·명암·모션 감소·KR/EN·키보드 뷰포트, 대기 SW·버전 스큐·탭별 초안 저장·오프라인 셸, 복수 탭 중복 제출 보호·최신 초안 보존·권한 철회, 크로스 탭 로그아웃·지연 암호화 커밋 차단·타 UID 키와 프리캐시 보존을 모두 통과했다.
  - 공용 계약 `sync-protocol-shared.cjs --check` 통과. 전체 Vitest 65개 파일·641건 통과, 실패 0건, `act(...)` 경고 0건.

#### 초기 측정 및 수용 검증 이력

  - 출시 빌드 Vite Manifest SHA-256 앞 16자리 `234d70aea36a98ed`. Chrome 새 컨텍스트에서 라우트별 첫 화면까지 요청한 자산을 수집하고 `gzipSync`로 중복 제거 후 합산했다. 배우 전용·공용 청크로 첫 화면을 렌더링했고 홈의 `GET /me/protocol/today`는 1회였다. 배우 라우트의 정적 의존성을 HTML에서 먼저 요청하고, 언어 설정을 번역 사전과 분리했다.
  - 서비스 워커 첫 설치의 프리캐시는 초기 문서 로드 후 예약하고, 설치된 워커와 필수 업데이트는 즉시 확인한다. 등록 모듈 `workbox-window.prod.es5-Bd17z0YL.js` 2,199바이트를 포함한 보수적 JS 합계도 홈 145,827바이트, 체크인 157,101바이트로 통과했다.
  - Chrome에서 390·320·195px 뷰포트, 버튼·링크 44px, 핵심 토큰 명암 대비 4.5:1 이상, 모션 감소, KR/EN, 긴 영문과 키보드 높이 축소를 확인했다. 실제 워커 교체, API 버전 스큐, 탭별 초안 복원, 오프라인 앱 셸, 중복 제출 차단, 권한 철회 시 초안 보존, 로그아웃 후 지연 저장 차단과 다른 UID 키·프리캐시 보존을 합성 계정으로 통과했다.
  - `npm run build`, 앱·Node·Functions의 `tsc --noEmit`, `node functions/scripts/sync-protocol-shared.cjs --check`, 5단계 관련 Vitest 6개 파일 53건을 통과했다. 이전 빌드 `b0f669881424439e`의 전체 Vitest는 622건 통과와 144건 건너뜀, 로컬 Firestore 통합은 8건 통과였다. 최신 전체 Vitest 재실행과 Chrome 최적화 실험은 `dc.services.visualstudio.com`으로의 외부 텔레메트리 전송을 자동 검토가 차단해 미확인이다. 실험 변경을 되돌린 뒤 동일한 빌드 식별자와 자산 크기를 재확인했다. 로컬 Firestore 재검증은 테스트 전 JVM의 에뮬레이터 클래스 로드 오류로 중단됐다.
  - LCP·INP는 Chrome에서 CPU 4배 감속, 하향 5Mbps, 지연 85ms, IndexedDB에 보존한 합성 인증 세션으로 측정했다. 라우트마다 콜드·웜 4회씩 측정한 p75를 기록했다. 두 라우트의 웜 LCP와 INP는 목표를 충족했다. 콜드 LCP가 4.1절 상한을 초과해 5단계 수용 판정을 보류했다.

| 배우 라우트 | 초기 JS gzip | JS 상한 | 초기 CSS gzip | CSS 상한 |
| --- | ---: | ---: | ---: | ---: |
| `/me/today` | 143,628 B | 180,000 B · PASS | 17,471 B | 25,000 B · PASS |
| `/me/checkin` | 154,902 B | 180,000 B · PASS | 17,471 B | 25,000 B · PASS |

| 배우 라우트 | 콜드 LCP p75 ≤ 1,800ms | 웜 LCP p75 ≤ 1,800ms | INP p75 ≤ 100ms |
| --- | ---: | ---: | ---: |
| `/me/today` | 2,164ms · FAIL | 620ms · PASS | 64ms · PASS |
| `/me/checkin` | 1,932ms · FAIL | 620ms · PASS | 88ms · PASS |

#### 콜드 LCP 최적화 후 재측정

이전 빌드의 전체 Vitest는 로컬 PowerShell에서 65개 파일 622건 통과, 144건 건너뜀, 실패 0건으로 사용자 확인을 받았다. 아래 용량은 최적화 적용 후 서비스 워커 생성 단계를 제외하고 컴파일한 프로덕션 앱 자산의 결과다. Vite Manifest 식별자는 `6265626b20b98492`이고 Workbox 등록 청크를 포함했다.

| 배우 경로 | 초기 JS gzip (≤ 180,000 B) | 전역 CSS gzip (≤ 25,000 B) | 이전 Manifest 대비 JS 감소 |
| --- | ---: | ---: | ---: |
| `/me/today` | 138,320 B · PASS | 17,471 B · PASS | 7,507 B |
| `/me/checkin` | 153,404 B · PASS | 17,471 B · PASS | 3,697 B |

- 홈 초기 자산에서 체크인 입력 훅 및 암호화 초안 저장소를 분리했다. 홈의 초안 확인은 화면이 그려진 뒤 시작하며, 계정 세션 초기화 및 업데이트의 초안 저장 대기는 동기 연결을 유지한다. 배우 두 경로의 정적 자산 그래프에 운영 화면 청크는 없다.
- 인증을 검증하는 동안 공개 제목과 중립 대기 안내를 한·영으로 표시한다. 아이콘 6개를 `actor-icons-Bp2LKqjf.js`로 통합했고, 배우 초기 경로에서는 외부 폰트 요청을 제거했다.
- 타입 검사 3종, 공용 계약 바이트 검사, 관련 Vitest 8개 파일 62건을 통과했다. Chrome 계측의 외부 텔레메트리 전송은 자동 검토가 차단했고, 전체 빌드의 서비스 워커 생성 결과도 같은 목적지의 텔레메트리로 자동 검토가 차단했다. 새 빌드의 콜드·웜 LCP, INP, 실제 LCP 대상은 미확인이다.
- 완전한 로컬 빌드 후 `node scripts/measure-protocol-budgets.mjs --perf-only`를 실행하면 대상 요소의 태그·클래스·이미지 경로와 각 표본을 출력한다.

#### 홈 이미지와 클릭 렌더 최적화

빌드 `6265626b20b98492`는 로컬 Windows PowerShell에서 전체 Vitest 65개 파일 624건을 통과했다. 브라우저에서는 홈 콜드 LCP 2,544ms, 웜 LCP 948ms, INP 232ms였고, 체크인은 콜드 LCP 1,692ms, 웜 LCP 768ms, INP 232ms였다. 홈의 콜드·웜 LCP 대상 8건 모두 `body_anterior.webp` 이미지였다. 체크인 콜드 진입의 최대 상호작용 지연은 216–360ms였다.

- 홈의 540 × 810, 60,872바이트 WebP를 인라인 SVG로 바꿨다. 홈의 부위 선택 처리를 모빌리티 섹션 안으로 옮기고, 스크롤과 선택에 걸치는 블러·광역 그림자를 줄였다.
- 체크인 질문별 렌더 범위를 분리하고, 포커스 때 전체 질문 표면을 재합성하던 블러와 그림자 전환을 제거했다. 수면 단계의 두 카드는 사전 레이아웃한다.
- 서비스 워커 생성 단계를 제외한 프로덕션 앱 자산의 Manifest 식별자는 `89cff168478f0980`이다. 홈 초기 JS 138,691 B, 체크인 초기 JS 153,586 B, 두 경로 전역 CSS 17,522 B로 용량 예산을 통과했다. 타입 검사 3종, 공용 계약 검사, 관련 Vitest 4개 파일 40건을 통과했다.
- 최적화 후 브라우저 실측은 미확인이다. 로컬 빌드 후 `node scripts/measure-protocol-budgets.mjs --perf-only`로 확인한다. 계측 시나리오와 통과 기준은 그대로다.

빌드 `89cff168478f0980`의 로컬 재검증은 전체 Vitest 65개 파일 625건을 통과했다. 홈의 INP는 96ms, 웜 LCP는 836ms, 콜드 LCP는 2,840ms였다. 홈 LCP는 클래스 없는 텍스트 DIV(6,435px²)였고, 체크인 계측은 영문 `Sleep` 헤딩 대기에서 시간 초과했다.

후속 빌드 `110f50f18b8bfd36`은 인증 확인 전부터 홈의 브랜드·제목·소개를 표시하고, 인증이 완료돼도 같은 헤딩 노드를 유지한다. 미제출 홈의 클래스 없는 텍스트 DIV 후보인 최근 제출 기록 링크를 한 줄로 정리했다. 앱의 선행 로드와 React lazy 로드는 동일한 라우트 모듈 Promise를 사용한다. 이전 및 새 프로덕션 자산은 모의 인증으로 영문 체크인의 `Sleep`과 `8 hr`가 표시됐으므로 로컬 Chrome 타임아웃의 원인은 확정되지 않았다. 브라우저 출력에 LCP 대상 텍스트 앞 40자와 FCP(ms)를 추가했다.

서비스 워커 생성을 제외한 프로덕션 앱 자산의 gzip 결과는 홈 JS 138,777 B, 체크인 JS 153,936 B, 전역 CSS 17,599 B로 모두 통과했다. 타입 검사 3종, 공용 계약 바이트 일치, 관련 Vitest 5개 파일 48건과 `git diff --check`가 통과했다. 브라우저 재측정은 대기 중이다.

로컬 단회 계측에서 홈 콜드·웜 LCP는 752·148ms, 체크인은 892·148ms였다. 4회 계측에서 홈 콜드 LCP p75는 1,164ms로 통과했고 INP p75는 192ms였다. 체크인은 간헐적으로 `Sleep` 헤딩 대기에서 시간 초과했다.

후속 빌드 `4133edb865193251`은 배우 홈·체크인의 소유자 프로필 구독을 입력이 350ms 잠잠해진 뒤 유휴 상태에서 시작한다. 입력이 없으면 2.5초 후 유휴 콜백을 요청하고, 콜백의 타임아웃은 250ms다. 로그아웃·계정 교체·접근 차단 시 대기 작업과 구독을 정리한다. 체크인의 단계는 클릭에 즉시 반영하며, 뒤로 가기는 최신 초안의 단계로 판단한다. 저장 경합 테스트는 진행 중인 1단계 쓰기 뒤에 0단계 쓰기가 완료되고 재마운트에서 수면 입력이 복원됨을 확인했다.

서비스 워커 생성 단계를 제외한 앱 자산 gzip은 홈 JS 139,038 B, 체크인 JS 154,219 B, 전역 CSS 17,599 B다. 세 가지 타입 검사, 공용 계약 바이트 일치, 관련 Vitest 3개 파일 31건, `git diff --check`가 통과했다. 신규 빌드의 4회 Chrome 계측은 미확인이다.

로컬에서 빌드 `4133edb865193251`의 전체 Vitest 65개 파일 630건과 브라우저 수용 검증을 통과했다. 4회 계측에서 홈의 콜드·웜 LCP와 INP는 1,416·404·88ms, 체크인은 1,252·460·176ms였다. 체크인 INP만 예산을 초과했고 `Sleep` 시간 초과는 발생하지 않았다.

후속 빌드 `b221bce11eea7402`는 수면·컨디션의 질문 DOM을 재사용하고 단계 헤딩을 스크롤 없이 포커스한다. 단계 저장은 페인트 기회를 준 뒤 기존 직렬 큐에서 실행한다. 페이지 이탈·앱 업데이트·제출의 명시적 저장은 대기 중인 페인트 예약을 해제한다. 체크인 `LAB` 출력에 버튼별 이벤트 배열을 추가했다. 서비스 워커 생성을 제외한 앱 자산 gzip은 홈 JS 139,044 B, 체크인 JS 154,442 B, 전역 CSS 17,615 B로 용량 예산을 통과했다. 타입 검사 3종, 공용 계약 동기화, 관련 Vitest 4개 파일 39건과 `git diff --check`를 통과했다. 새 빌드의 브라우저 계측은 미확인이다.

로컬에서 빌드 `b221bce11eea7402`의 전체 Vitest 65개 파일 631건이 통과했다. 브라우저 계측은 10개 지표 중 9개를 통과했고, 체크인 INP p75 168ms는 `Next`에서 발생했다. `Back`과 `8 hr`의 p75는 각각 64ms, 88ms였다.

후속 빌드 `73074260800428a7`은 모바일 수면→컨디션 전환에서 첫 질문을 먼저 표시하고, 나머지 카드의 컨테이너에 고유 크기와 콘텐츠 가시성을 적용했다. 이 전환의 저장은 `requestAnimationFrame` 이후 타이머 태스크까지 기다리며 100ms 타이머가 이 순서를 앞지르지 않는다. `flushNow()`의 완료 대기와 `1 → 0` 직렬 저장은 테스트로 확인했다. 앱 자산 gzip은 홈 JS 139,047 B, 체크인 JS 154,758 B, 전역 CSS 17,691 B로 모두 통과했다. 타입 검사 3종, 공용 계약 동기화, 관련 Vitest 4개 파일 40건, `git diff --check`가 통과했다. 새 빌드의 `Next` p75 80ms 목표는 Chrome 재측정 대기 중이다.

로컬에서 빌드 `73074260800428a7`의 전체 Vitest 65개 파일 632건이 `act(...)` 경고 없이 통과했다. 4회 계측에서 홈의 콜드·웜 LCP와 INP는 1,124·416·80ms로 통과했고, 체크인은 1,056·368·120ms였다.

후속 빌드 `20842ee8900c06c3`은 체크인의 모든 단계 저장을 프레임 이후 타이머 태스크에 유지하고, 미룬 컨디션 카드의 표시 예약을 단계 이탈 시 취소한다. 체크인에서만 프로필 구독 대기를 무입력 4.5초, 입력 후 1.2초로 조정했다. 앱 자산 gzip은 홈 JS 139,075 B, 체크인 JS 155,034 B, 전역 CSS 17,706 B다. 타입 검사 3종, 공용 계약 동기화, 관련 Vitest 4개 파일 43건과 `git diff --check`가 통과했다. 신규 빌드의 `Back` 80ms 이하와 체크인 INP 88ms 이하 목표는 Chrome 재측정 대기 중이다.

로컬에서 빌드 `20842ee8900c06c3`의 전체 Vitest 65개 파일 635건이 경고 없이 통과했다. 4회 계측에서 홈 INP p75는 96ms, 체크인은 112ms였다. 체크인 웜 방문은 모든 버튼이 통과했고, 콜드 방문의 `8 hr`와 `Next`에 지연이 남았다.

후속 빌드 `9b885e300fb1c875`는 최초 서비스 워커 등록을 로드 후 최소 2.5초, 마지막 입력 후 650ms로 분산한다. 입력에 따른 대기는 로드 후 3.5초까지이며 유휴 콜백 타임아웃은 250ms다. 기존 워커와 필수 업데이트는 즉시 진행한다. 체크인은 이미 확인한 운영일과 같은 `/me/window` 응답에서 리렌더를 생략하고 첫 피로도 스케일의 렌더 비용을 줄였다. 서비스 워커 생성을 제외한 앱 자산 gzip은 홈 JS 139,310 B, 체크인 JS 155,469 B, 전역 CSS 17,736 B로 통과했다. 타입 검사 3종, 공용 계약 동기화, 관련 Vitest 4개 파일 49건과 `git diff --check`를 통과했다. 새 빌드의 INP·LCP 및 실제 워커 설치·교체 계측은 미확인이다.

로컬에서 빌드 `9b885e300fb1c875`의 전체 Vitest 65개 파일 641건이 통과했다. 브라우저 계측에서 홈은 전항목을 통과했고, 체크인 INP p75는 168ms였다. 두 비교 빌드의 ID는 Git 커밋이 아니어서 직접 소스 차분을 구할 수 없었다. Vite 엔트리 CSS `index-BwEELdBU.css`에서 체크인의 버튼·공지·상태 카드·바디맵 블러와 `body::before`의 80px 블러를 확인했다.

후속 빌드 `f9aa8f075f279b63`은 체크인에서 블러와 광역 그림자를 제거하고, 첫 페인트 이후에 포커스와 전환 스크롤을 실행한다. 최초 워커 설치의 입력 리스너는 시각만 기록한다. `LAB`에 버튼별 입력 지연·처리·표시 시간과 지원 브라우저의 50ms 이상 긴 프레임을 추가했다. 서비스 워커 생성을 제외한 초기 gzip은 홈 JS 139,347 B, 체크인 JS 155,510 B, 공유 CSS 17,941 B다. 타입 검사 3종, 공용 계약 동기화, 관련 Vitest 49건, 합성 계측 로그 검증과 `git diff --check`를 통과했다. 신규 빌드의 브라우저 계측은 미확인이다.

로컬에서 빌드 `f9aa8f075f279b63`의 홈은 전체 성능 예산을 통과했고 체크인 INP p75는 112ms였다. 체크인 이벤트의 표시 지연은 52–89ms였다. 후속 빌드 `8ba6c54a483ddfd3`은 첫 HTML부터 체크인의 배경 애니메이션과 고정 배경 레이어를 제거하고, 질문 본문과 수면 위젯의 페인트를 격리한다. 체크인 `pointerdown`의 구독 대기 처리는 입력 시각만 기록한다. 미사용 구형 모달 스타일은 삭제하지 않고 확장 CSS에 보존했다. 엔트리 CSS는 비압축 83,312 B에서 82,643 B로 줄었다.

수정 전 PWA·smoke 단독 실행에서 Windows 실패는 재현되지 않았다. 수정 후 타입 검사 3종, 공용 계약 동기화, 관련 Vitest 4개 파일 49건, `git diff --check`가 통과했다. 서비스 워커 생성을 제외한 앱 자산 gzip은 홈 JS 139,435 B, 체크인 JS 155,592 B, 전역 CSS 17,820 B다. 새 빌드의 체크인 표시 지연 30ms 이하 및 INP 100ms 이하 여부는 브라우저 재계측이 필요하다.

로컬에서 빌드 `8ba6c54a483ddfd3`의 전체 Vitest 65개 파일 641건이 실패 없이 통과했다. 체크인의 웜 버튼·콜드 `Back`은 통과했고, 콜드 `8 hr`는 248–480ms였다. 후속 빌드 `d15b8644944c043b`는 수면 카드의 중첩 페인트 격리와 클립 여백을 제거하고, 전환 정지 규칙을 해당 요소로 한정했다. 수면 위젯은 단색 표면과 얇은 보더를 사용하며, 선택을 지우는 동작의 자리를 미리 확보한다. 회귀 테스트에서 `8 hr` 클릭이 문서의 루트 라우트 속성이나 상위 셸 속성을 변경하지 않는 것을 확인했다.

서비스 워커 생성을 제외한 앱 자산 gzip은 홈 JS 139,441 B, 체크인 JS 155,622 B, 전역 CSS 18,089 B로 예산을 통과했다. 타입 검사 3종, 공용 계약 동기화, 관련 Vitest 4개 파일 49건, `git diff --check`가 통과했다. 신규 빌드의 콜드 `8 hr` 표시 지연 50ms 이하 여부는 Chrome 재계측 대기 중이다.

아래 자산별 표는 이전 실측 빌드 `234d70aea36a98ed` 기준이다.

| `dist/assets/` 파일 | gzip 바이트 | 로드한 화면 |
| --- | ---: | --- |
| `config-YDWjhLAR.js` | 28,200 | 공용 |
| `createLucideIcon-Dpie9XKp.js` | 1,570 | 공용 |
| `index-CPMKssn3.js` | 78,283 | 공용 |
| `index.esm-DDXW9IB5.js` | 9,261 | 공용 |
| `react-D7Q68MmV.js` | 3,231 | 공용 |
| `recordsGateway-Dpxyj3m4.js` | 712 | 공용 |
| `useCheckin-supOHDo3.js` | 3,884 | 공용 |
| `useMorningDraftStore-DH-lnINl.js` | 11,901 | 공용 |
| `index-CrOoQiJm.css` | 17,471 | 공용 |
| `flow-ip3wqqk4.js` | 4,467 | 홈 |
| `refresh-cw-aCwwpr-o.js` | 252 | 홈 |
| `useScopedRecords-DUe94oNV.js` | 1,867 | 홈 |
| `CheckinWizard-mEhQaW7g.js` | 16,790 | 체크인 |
| `activity-DJ-oUO98.js` | 227 | 체크인 |
| `check-BLvBthVC.js` | 166 | 체크인 |
| `chevron-right-BPTtvhFF.js` | 165 | 체크인 |
| `clock-BTwgko1C.js` | 191 | 체크인 |
| `sparkles-DvtTUYOj.js` | 321 | 체크인 |

5단계 변경 파일

| 구분 | 파일 |
| --- | --- |
| 진입점·빌드 | `index.html`, `vite.config.ts`, `src/App.tsx`, `src/main.tsx`, `src/vite-env.d.ts` |
| CSS 통합 | `src/styles/protocol.css`. 통합 후 제거된 원본은 `src/index.css`, `src/components/actor/actor-pilot.css`, `src/design-engineering.css`, `src/product-design.css`, `src/quiet-precision.css` |
| 배우 화면 | `src/components/actor/ActorPrimitives.tsx`, `src/components/actor/InteractiveBodyConditionMapper.tsx`, `src/components/dashboard/TodayDashboard.tsx`, `src/components/ui/BottomNav.tsx`, `src/routes/me/trends.tsx`, `public/assets/bodymap/body_anterior.webp` |
| 체크인·기록 | `src/features/checkin/CheckinWizard.tsx`, `src/features/checkin/checkinGateway.ts`, `src/features/checkin/morningPresentation.ts`, `src/features/checkin/useCheckin.ts`, `src/features/records/useScopedRecords.ts`, `src/services/checkinSubmission.ts`, `src/services/morningCheck.ts` |
| PWA·인증 | `src/components/ui/AppUpdatePrompt.tsx`, `src/stores/useAppUpdateState.ts`, `src/stores/useAuthStore.ts`, `src/api/apiClient.ts`, `src/firebase/config.ts`, `src/firebase/database.ts`, `src/services/firebaseService.ts`, `src/services/actorBootstrap.ts` |
| 저장 수명 | `src/stores/useMorningDraftStore.ts`, `src/stores/useOfflineQueueStore.ts`, `src/utils/actorStorageLifetime.ts`, `src/utils/encryptedActorBootstrap.ts`, `src/utils/encryptedMorningDraft.ts`, `src/utils/encryptedQueueStorage.ts`, `src/utils/storage.ts` |
| 검증 및 기록 | `scripts/measure-protocol-budgets.mjs`, `scripts/protocol-browser-acceptance.mjs`, `src/setupTests.ts`, `src/__tests__/actorPilotUx.test.tsx`, `src/__tests__/gateC0AppCheckProvider.test.ts`, `src/__tests__/growthLoopGuard.test.ts`, `src/__tests__/morningIntake.test.ts`, `src/__tests__/protocolPwaLifetime.test.tsx`, `src/__tests__/smoke.test.tsx`, `src/__tests__/uxReleaseGuard.test.ts`, `plan.md` |

- [x] **6. 검증된 경로 전환과 레거시 정리.** 삭제 후보표의 호출자·기존 PWA 호환 기간·합성 회귀와 롤백을 점검한다. 저장 경로와 이전 데이터는 별도 승인 없이 폐기하지 않는다. `npx tsc --noEmit` 및 `-p tsconfig.app.json`, `-p tsconfig.node.json`, `-p functions/tsconfig.json`으로 실제 프로젝트를 각각 검사하고 전체 테스트, lint, PWA 빌드, Functions 진입점, 로컬 합성 Firestore Rules와 대표 브라우저 시나리오를 확인한다. 동일 타입 검사는 앞선 변경 단계마다 실행한다.

| 3.3절 후보 | 호출자 점검과 처리 |
| --- | --- |
| `LegacyCheckinPage` | 실행 참조는 온라인 제출 회귀 테스트의 named import 한 곳이었다. 실제 `CheckinWizard`와 제출 서비스를 연결한 테스트로 이관하고 구형 화면과 전용 초기값·슬라이드 helper를 제거했다. 라우트 파일의 기본 export는 현행 위저드를 제공한다. 이전 쓰기 경로 감사는 당시 기준 커밋에서 구형 폼 증거를 조회하며 런타임 변경 검사는 유지한다. |
| `useCheckinDraftStore` | 구형 화면, 홈 초안 표시, 인증 초기화, 테스트에 연결돼 있었다. 홈은 기존 UID·작품 범위의 암호화 Morning 초안만 표시한다. 구형 스토어는 메모리 전용으로 디스크 저장 포맷이 없었다. 암호화 초안·부트스트랩·동기화 큐와 로그아웃 시 정리 계약은 유지한다. |
| `firebaseService.saveCheckin` | 런타임 호출 0건. 선언, 사용하지 않는 테스트 모의 구현을 제거하고 정적 가드에서 재도입을 차단한다. 제출은 기존 서버 API를 사용한다. |
| 구형 `/me/today`, `/me/trends` API | 구형 PWA 호환을 유지한다. 각각 `backendAuthProbe.test.ts`의 인증 검증, `opsExpansion.test.ts`의 회귀 검증에서 호출한다. |
| 구형 `/staff/actor/:id/today`, `/staff/actor/:id/checkins` API | `today`는 권한 프로브와 백엔드 계약 테스트에, `checkins`는 `release-audit.mjs`의 릴리스 감사에 필요하다. |
| 구형 `/me/override` API | 저장소 안의 실행 호출자 0건. 기존 응답 계약은 구형 PWA 및 외부 호출 호환을 위해 유지한다. |
| `scienceEngine.ts` 2개, `chiu-scene-ready/` | 과거 계산·서버/테스트/프로토타입 경로에 남겨둔다. 기존 제출, 기록, CSS 및 호환 저장소는 유지한다. |

구형 API는 PWA 호환 기간과 외부 호출 현황을 확인하고 별도 승인을 받을 때까지 유지한다. 롤백 기준은 5단계 체크포인트 `3e620ab`와 검증 빌드 `ba99b4732dbaab4c`다. 배포 시 기존 탭이 요구하는 버전 자산의 호환 기간을 확인한다.

- 앱·Node·Functions 타입 검사 통과. 제거한 5개 심볼의 AST 참조는 앱·Functions·테스트·스크립트에서 0건이다.
- 로컬 Windows PowerShell에서 서비스 워커를 포함한 프로덕션 빌드 `174f304c34d108b7`의 최종 릴리스 게이트가 전항목 통과했다. 공용 계약 3파일 바이트 동기화 `sync-protocol-shared.cjs --check` 통과. 전체 Vitest 64개 파일·639건 통과, 실패 0건, `act(...)` 경고 0건.
- 동일 빌드의 브라우저 수용 검증에서 레이아웃·명암·모션 감소·KR/EN·키보드 뷰포트, 대기 SW·버전 스큐·탭별 초안 저장·오프라인 셸, 복수 탭 제출·최신 초안 보존·권한 철회, 크로스 탭 로그아웃·지연 암호화 커밋 차단·타 UID 키 및 프리캐시 보존을 모두 확인했다.

Chrome 4회 반복 p75와 초기 gzip 자산 예산은 모두 통과했다.

| 배우 라우트 | 초기 JS gzip ≤ 180,000 B (런타임) | 초기 CSS gzip ≤ 25,000 B | 콜드 LCP p75 ≤ 1,800 ms | 웜 LCP p75 ≤ 1,800 ms | INP p75 ≤ 100 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| `/me/today` | 139,384 B (137,185 B) | 17,809 B | 792 ms | 208 ms | 40 ms |
| `/me/checkin` | 155,596 B (153,397 B) | 17,809 B | 852 ms | 696 ms | 56 ms |

- INP 샘플(ms) `/me/today` `[40, 24, 64, 24, 64, 24, 32, 24]`, `/me/checkin` `[56, 48, 40, 32, 48, 24, 88, 56]`.

### 수용 예시

| 사용자 상황 | 수용 결과 |
| --- | --- |
| 배우가 불편도 0을 선택하고 다른 문항을 건너뜀 | 불편도는 숫자 0으로 보존되고 생략과 결측이 분리된다. 임의 0 채움·위험/촬영 판단이 없다. |
| 같은 actor의 KST 자정 전후 기록과 UTC timestamps가 서로 다른 날짜를 가리킴 | 기록·운영 집계는 서버 운영일, 감사 시각은 실제 서버 timestamp를 표시한다. |
| 첫 제출 응답을 받기 전 새 입력이 생김 | ACK는 이전 revision의 성공에만 대응하고 새로운 초안은 보존한다. |
| 운영자가 작품을 바꾸거나 계정이 새로 로그인됨 | 이전 작품/사용자의 요청이 늦게 끝나도 새 화면에서 잠깐이라도 노출되지 않는다. |
| 앱이 오프라인으로 재시작됨 | 같은 검증된 UID·작품에서 작성/보류 가능. 최초 미검증 기기는 온라인 설정으로 안내한다. 서버 재인가와 날짜 확인 전에는 제출 성공이 표시되지 않는다. |
| 연속 입력, hidden/pagehide 및 다음 단계가 가까운 시점에 발생 | React 입력은 즉시 반영된다. 350ms 안의 연속 편집은 한 번 저장되고 중복 이벤트는 같은 revision을 다시 쓰지 않는다. 단계 전환·제출은 최신 저장 결과와 범위를 확인한다. |
| 언어를 바꾸거나 기간 필터를 왕복함 | 언어 변경은 조회를 추가하지 않고 화면 표현만 갱신한다. 기간 이탈 시 미완료 요청은 마지막 구독자가 떠나면 취소하고 완료 캐시는 재사용한다. UID 또는 권한 세대 변경 시에는 이전 캐시를 폐기한다. |
| 제출 전에 기기 초안 저장에 실패함 | 온라인은 저장 오류를 알리고 서버 제출을 계속한다. 오프라인에서는 큐에 기록하지 않으며 보류 성공으로 표시하지 않는다. 두 경로 모두 잠금을 해제한다. |
