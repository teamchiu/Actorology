# Actorology (CHIU Scene-Ready) 개발 및 아키텍처 진행 현황 요약

이 문서는 **Actorology (CHIU Scene-Ready)** 프로젝트의 기술 스택, 핵심 아키텍처 원칙, 보안 시스템, 백엔드 API 명세, 현재 구현 완료 범위 및 향후 배포 단계에서 해결해야 할 체크리스트를 종합한 개발 Summary 문서입니다. 새로운 개발자나 이해관계자가 프로젝트에 합류했을 때 빠르게 전체 현황을 파악하는 데 도움을 주기 위해 작성되었습니다.

---

## 1. 프로젝트 개요 (Project Overview)

*   **프로젝트명**: Actorology — CHIU Scene-Ready
*   **목적**: 영화 및 드라마 촬영 현장에서 배우와 스태프의 주관적 컨디션을 콜타임(Call Time) 직후 30초 이내에 빠르게 기록하고, **생체 센서(HRV/수면 단계 등) 없이도** 축적된 주관적 데이터를 분석하여 부상 리스크 신호(`OK`, `Watch`, `Focus`)와 구체적인 액션 프로토콜 및 루틴을 제시하는 현장 운영 및 헬스 인텔리전스 시스템입니다.
*   **핵심 철학**:
    *   **Zero-Trust Privacy**: 배우 상호 간에는 어떤 정보도 노출하지 않으며(0% 노출), 관리자가 인가한 프로젝트 범위 내에서만 트레이너와 스태프가 데이터를 열람할 수 있습니다.
    *   **Nocebo-Safe**: 배우가 받는 심리적 부담을 최소화하기 위해 배우가 보는 화면에는 "RED/위험/부상/경고" 등 불안을 유발하는 노시보 단어를 배제하고 `OK`, `Watch`, `Focus`의 차분한 라벨로 대체합니다.
    *   **Scientific Minimalism**: 조너선 아이브(Jony Ive)의 디자인 원칙을 수혈하여 얇은 hairline border(0.5px)와 정밀한 1.5px 서클 다이얼, tabular numbers 폰트 등으로 기계적인 차가움 대신 신뢰도 높은 정교한 보살핌을 주는 UI/UX를 지향합니다.

---

## 2. 기술 스택 (Technology Stack)

### Frontend Client
*   **Core**: React 19, TypeScript, Vite
*   **Styling**: Tailwind CSS v4, Lucide React (Icons)
*   **State Management**: Zustand v5
*   **Animations**: Framer Motion (마이크로 인터랙션 및 화면 전환 애니메이션)
*   **Charts**: Recharts (개인용 28일 트렌드 및 스태프 모니터링 분석용 커스텀 차트)
*   **PWA**: `vite-plugin-pwa`를 적용해 네트워크 연결이 지연되거나 불가능한 촬영장(음영 지역 등)에서도 오프라인 상태로 체크인 및 데이터 입력을 유지합니다.

### Backend Services
*   **Firebase Auth**: 이메일/비밀번호 가입 및 토큰 관리
*   **Cloud Firestore**: 사용자 프로필(`users`), 통합 일일 체크인(`checkins`), 배우별 역사성 데이터(`actors/{uid}/day_windows`), 종적 건강 기록(`actor_health_records`) 보관
*   **Cloud Functions v2**: Node.js 22 + Express 기반 REST API로 구동되며, 한국 리전(`asia-northeast3`)에서 동작
*   **Firebase Hosting**: 정적 웹 자산 배포 및 API 라우팅을 위한 Rewrite 규칙 설정

### Testing & Verification
*   **Vitest**: 프론트엔드 컴포넌트, 보안 로직, 백엔드 규격에 대한 약 140여 개 유닛 및 E2E 시나리오(Ritual E2E Smoke) 테스트 실행
*   **MSW (Mock Service Worker) v2**: 로컬 개발 및 테스트 실행 시 백엔드 API 계약 조건을 로컬 수준에서 완벽하게 모킹
*   **Ajv (JSON Schema Validator)**: 백엔드 API가 반환하는 DTO의 whitelist schema 검증 (엄격한 DTO Allow-list 적용으로 프라이버시 누수 방지)

---

## 3. 핵심 아키텍처 및 보안 시스템 (Core Architecture & Security)

### A. Zero-Trust 프라이버시 & 네트워크 격리 (Frontend Level)
*   **0초 Privacy Shield**: 디바이스 화면 전환(App Switcher) 또는 탭 비활성화 시 사용자의 민감한 정보가 캡처되는 것을 원천 차단하기 위해, [index.html](file:///c:/Users/강민균/Desktop/Actorology/index.html)에 최상위 바닐라 DOM으로 Shield 레이어를 선적재하고 [privacyShield.ts](file:///c:/Users/강민균/Desktop/Actorology/src/utils/privacyShield.ts)와 [useAppLifecycle.ts](file:///c:/Users/강민균/Desktop/Actorology/src/hooks/useAppLifecycle.ts)가 `visibilitychange`/`blur` 이벤트를 가로채 즉각 가립니다.
*   **자동 잠금 (Auto-Lock)**: 백그라운드 상태가 5분을 경과하면 즉시 계정을 잠금(`isLocked: true`) 처리합니다.
*   **네트워크 완전 차단 (Lock State Network 0)**: 잠금 상태에서는 [apiClient.ts](file:///c:/Users/강민균/Desktop/Actorology/src/api/apiClient.ts)가 API 아웃바운드 요청을 즉각 가로채 차단하며, 오프라인 큐의 자동 전송(Flush)도 함께 멈춥니다.
*   **암호화 오프라인 큐 (At-Rest Encryption)**: 네트워크가 끊긴 오프라인 상태에서 입력한 체크인 데이터는 브라우저의 WebCrypto API를 이용해 **AES-GCM 256비트 대칭키**로 암호화하여 `localStorage`에 적재됩니다. 디바이스 분실이나 평문 정보 노출 위험을 원천 예방합니다.

### B. 서버 주도형 연산 및 DTO 검증 (Server-Authoritative)
*   **Dumb Client 및 서버 주도 연산 원칙 & 오프라인 최적화**: 
    *   *원칙*: 최종 점수, 위험도 판별 등의 계산 주권은 백엔드에 있습니다.
    *   *현상 및 예외*: 오프라인 환경에서의 즉각적인 피드백(Optimistic Update)을 지원하기 위해 프론트엔드에도 [scienceEngine.ts](file:///c:/Users/강민균/Desktop/Actorology/src/utils/scienceEngine.ts) 사본이 복제되어 있습니다. 오프라인 제출 시에는 이 로직을 통해 임시 점수(`optimisticMetrics`)를 로컬 스토리지에 캐싱하며, 온라인 상태인 경우 서버 API(`POST /api/me/daily-check`)의 응답 데이터를 우선 반영합니다.
    *   *백엔드-프론트 로직 동기화 상태*: 백엔드의 `buildServerDailyMetrics`는 프론트엔드 [scienceEngine.ts](file:///c:/Users/강민균/Desktop/Actorology/src/utils/scienceEngine.ts#L665) 내 `calculateReadiness`의 V7 가중치, 장면 대응력, 부하 여유도, 비토 패널티(`sharp`/`numb` pain 등)를 반영하도록 갱신되었습니다. 다만 코드 레벨의 완전한 단일 파일 SSOT는 아직 아니므로, 향후에는 공용 science 패키지로 분리하는 것이 권장됩니다.
*   **Strict Whitelist DTO**: API 응답 필드 중 허용되지 않은 비공개 정보(다른 배우의 정보나 집계용 참가자 수 등)가 단 하나라도 존재하면 클라이언트 레벨에서 차단(Ajv Schema Test 기반)됩니다.
*   **Sterile Errors (무균화 에러)**: 인증 오류나 비인가 요청(4xx/5xx) 발생 시, 데이터베이스 필드나 서버 내부 아키텍처를 유추할 수 없도록 철저히 가공된 `{ error_code, message, request_id }` 규격만 프론트로 응답합니다.

### C. 로그인 프로세스 보안 개선 및 열거 위험 우회: 이메일 사전 검증 API (`/auth/check-email`)
*   Firebase Auth는 보안을 위해 이메일 열거 방지(Email Enumeration Protection) 정책을 취하고 있어 가입 여부에 관계없이 일관되게 `auth/invalid-credential` 에러만 반환합니다.
*   이로 인해 배우가 가입하지 않은 이메일로 로그인을 시도할 때에도 "비밀번호 오류"로 고지되는 문제를 해결하기 위해, 백엔드 최상단에 [check-email API](file:///c:/Users/강민균/Desktop/Actorology/functions/src/index.ts#L545-L589)를 구현했습니다. 이 API는 Firebase Admin SDK를 사용하여 가입 정보의 유무를 사전 검사하며, 가입되지 않은 경우 프론트에 `auth/user-not-found` 형태의 가상 코드를 발생시켜 **"등록된 계정이 없습니다"** 피드백과 **"비밀번호가 틀렸습니다"** 피드백을 깔끔히 구분하여 렌더링합니다.
*   > [!NOTE]
    > 이 API는 UX 개선(잘못된 가입 정보 피드백)을 달성했지만, 특정 이메일 주소의 가입 여부를 외부 공격자가 알아낼 수 있는 **이메일 열거 공격 표면**을 만듭니다. 현재 `/auth/check-email` 및 `/api/auth/check-email`에는 Firestore 기반 IP 단위 및 이메일 계정 단위 Rate Limiting/Lockout이 적용되어 있습니다. 추가로 Firebase App Check 클라이언트 초기화 경로가 준비되어 있으며, 상용 배포 시 Firebase 콘솔에서 App Check 키 발급 및 서버 강제 설정을 마무리해야 합니다.

---

## 4. 백엔드 Cloud Functions API 명세 요약

백엔드 서버([index.ts](file:///c:/Users/강민균/Desktop/Actorology/functions/src/index.ts))는 다음과 같은 핵심 엔드포인트를 제공하며, `Bearer ID Token`을 통한 역할 권한(Role: `actor`, `staff`, `trainer`, `admin`) 및 승인 상태(Status: `approved`)에 따라 세부적인 보안 체크를 실행합니다.

### 4.1 인증 & 관리자 API
*   `POST /auth/bootstrap-admin`: 최초 가입자(또는 에뮬레이터 초기 상태)를 시스템의 Approved Admin으로 자동 등록합니다.
*   `POST /auth/check-email` & `POST /api/auth/check-email`: (비인증 엔드포인트) 이메일이 Firebase Auth에 등록되어 있는지 검증하여 `{ exists: true | false }`를 반환합니다. IP 단위와 이메일 단위 Rate Limiting/Lockout으로 자동 열거 시도를 제한합니다.
*   `POST /auth/redeem-invitation`: 익명 로그인 직후 받은 Firebase ID Token으로 배우 초대 코드를 서버에서 검증하고, invitation 사용 처리와 pending actor 프로필 생성을 Firestore transaction으로 수행합니다. IP/UID/초대코드 단위 Rate Limiting/Lockout을 적용합니다.

### 4.2 배우 전용 (Actor-Facing) API
*   `GET /me/window`: 콜타임 기준으로 하루를 연장 및 판별하여 현재 유효한 롤링 윈도우 정보(`window_id`, `window_start_at`, `window_end_at`)를 서버 권위로 반환합니다.
*   `POST /me/checkin`: (이전 규격) 배우의 수면 질, 피로도, 통증 강도 등을 받아 Firestore 윈도우 점수를 생성합니다.
*   `POST /me/daily-check`: (신규 규격) 배우가 입력한 6개 질문(수면, 피로감, 긴장 상태, 에너지, 부담 부위, 촬영 부담)을 바탕으로 서버 `buildServerDailyMetrics`가 프론트 V7 science 공식과 동기화된 방식으로 **수면 회복(Sleep Recovery), 신체 준비도(Body Readiness), 심리 준비도(Mental Readiness), 부하 여유도(Strain Reserve), 장면 대응력(Scene Tolerance)** 점수를 산출 및 세션에 매핑하여 저장합니다. 배우 UID 단위 Rate Limiting으로 반복 제출 및 자동 Flush 남용을 제한합니다.
    *   **Veto Penalty (비토 패널티)**: 질병 신호가 있거나 특히 관절 부위에 **날카로운 통증(Sharp Pain)**이 감지되는 경우, 즉각 준비도 점수에서 **최대 -12점**의 즉시 차감 패널티를 부여해 `Focus` 리스크 신호를 활성화합니다.
*   `GET /me/today`: 최근 제출된 윈도우 체크인 정보 및 수치, 코칭 메시지를 안전하게 가져옵니다.
*   `GET /me/trends`: 배우의 개인 7일간의 상태 흐름( timelines )만 안전하게 제공합니다.
*   `GET /me/health-record`: 본인의 비공개 건강 및 동의 데이터를 조회합니다.

### 4.3 스태프 및 트레이너용 (Staff-Facing) API
*   `GET /staff/production/:productionId/checkins`: 스태프 대시보드의 **최상위 핵심 게이트웨이**입니다. 해당 작품(`productionId`)에 포함되어 있으며 승인된 스태프/트레이너만 조회가 가능합니다.
    *   오늘 체크인을 마친 배우 목록, 미체크 배우 목록, 통증 호소 및 리스크 수준이 높은 배우를 정렬해서 반환합니다.
    *   **동의 정책 제어 (Consent Check)**: 배우가 동의서 서명 시 `shareDetailedPain`(상세 통증 공유)에 비동의한 경우, 스태프 측 화면에서는 관련 상세 정보 및 통증 부위가 `비공개` 또는 `General`로 치환되어 데이터 노출을 완벽히 통제합니다.
*   `GET /staff/actor/:id/today`: 개별 배우의 오늘 리스크 지표 및 요약 정보를 가져옵니다.
*   `GET /staff/actor/:id/checkins`: 배우의 28일 이내 히스토리 체크인 리스트를 가져와 추세를 모니터링합니다. (스태프용 차트 그리기 용도)
*   `GET /staff/actor/:id/health-record`: (Admin 전용) 개별 배우의 종적 부상 이력, 트리트먼트 기록, 재활 진척 단계 등의 디테일한 프로필 데이터를 가져옵니다.
*   `PUT /staff/actor/:id/health-record`: (Admin 전용) 배우의 건강 기록(부상 이력 및 케어 플랜)을 업데이트합니다.

---

## 5. UI/UX 구현 및 디자인 아키텍처

*   **BlockScale5 ([checkin.tsx](file:///c:/Users/강민균/Desktop/Actorology/src/routes/me/checkin.tsx))**: 5개의 세로 블록으로 쌓여진 모바일 친화형 척도 입력 방식(최소 64dp 히트박스 영역)을 탑재하여 30초 내에 터치 및 햅틱 지연 없이 빠르게 입력이 진행됩니다.
*   **Layout Shift 0 ([checkin.tsx](file:///c:/Users/강민균/Desktop/Actorology/src/routes/me/checkin.tsx))**: 통증 질문 등 특정 분기에 따라 추가로 열리는 UI는 하단 요소들을 밀어내어 시각적 흔들림(Layout Shift)을 만들지 않도록, 고정 예약 높이와 opacity/pointer-events 전환을 이용해 렌더링합니다.
*   **Scientific Minimalism 디자인 톤 ([index.css](file:///c:/Users/강민균/Desktop/Actorology/src/index.css) & [TodayDashboard.tsx](file:///c:/Users/강민균/Desktop/Actorology/src/components/dashboard/TodayDashboard.tsx))**:
    *   기존의 무겁고 거친 장식용 인더스트리얼 컴포넌트(금속 나사, 스탬프 질감 등)를 모두 제거하고, Satin Silver 알루미늄과 안개 서리 유리(Frosted Glass) 효과를 지향하는 극도로 세련된 플랫 레이아웃으로 개편되었습니다.
    *   Readiness 링을 헤어라인 원형 구조(1.5px 두께)로 단순화하고, Z-index 깊이감을 둔 카드로 상태를 간결하게 표현합니다.

---

## 6. Firebase 보안 규칙 (Firestore Security Rules) 및 Functions 권한 대조

[firestore.rules](file:///c:/Users/강민균/Desktop/Actorology/firestore.rules) 파일과 백엔드 Cloud Functions의 역할 검증 미들웨어는 **동일한 접근 통제 정책을 이중으로 강제(Defense in Depth)**하여 데이터 보안 무결성을 보장합니다.

| 리소스 / 엔드포인트 | Firestore 보안 규칙 (Direct SDK) | Cloud Functions 권한 체크 (API Gateway) | 대조 및 검증 상태 |
| :--- | :--- | :--- | :---: |
| **사용자 프로필** (`/users/{userId}`) | 본인 또는 Admin만 전체 수정 가능. Staff는 승인 대기 상태(`status == 'pending'`)에서 동일 프로덕션 배우를 `approved` / `rejected`로 업데이트하는 한정 수정만 허용. | `loadRequesterProfile`를 통해 토큰을 검증하며, 스태프 가동 시 `canAccessActor`를 통해 동일 프로젝트 소속인지 엄격히 판별. | **일치** (상호 보완) |
| **체크인 제출** (`/checkins/{checkinId}` / `POST /me/daily-check`) | 승인된 배우(`isApproved() && isActor()`)이면서 생성하려는 문서가 본인 계정이고, 소속 프로덕션이 일치할 때만 생성 허용. (수정/업데이트는 영구 차단) | 요청자의 Claims에서 `role == 'actor'` 및 `status == 'approved'`인지 확인하고, payload의 `productionId`가 소속 목록에 있는지 교차 검증 후 Firestore 쓰기 실행. | **일치** (이중 보안 및 불변성 적용) |
| **건강 기록 작성/수정** (`/actor_health_records/{actorId}`) | 배우 본인(`ownHealthRecord`)이 자신의 데이터에 직접 작성하거나, `Admin` 등급인 경우에 한해 쓰기 허용. 일반 Staff/Trainer는 direct SDK 쓰기 권한이 없습니다. | `PUT /staff/actor/:id/health-record` API 호출 시 요청자의 역할이 오직 `Admin`일 때만 데이터 쓰기를 허용. | **일치** (배우 본인은 클라이언트 SDK를 통해 직접 Baseline을 수정하고, 스태프/트레이너 측의 수정은 API 상에서 어드민 권한만 허용) |
| **대시보드 리스트 조회** (`/staff/production/:productionId/checkins`) | 해당 `productionId`에 인가된 Approved Staff/Trainer/Admin 유저만 읽기 허용. | 요청자의 역할 및 프로젝트 리스트를 로드하여 소속 여부 판단 후, actor의 프라이버시 동의 여부(`shareDetailedPain`)에 맞춰 통증 정보 비공개 마스킹 처리. | **일치** (보안 규칙으로 비인가 유입을 차단하고, API 레이어에서 상세 프라이버시 마스킹 수행) |

---

## 7. 현재 검증 완료 범위 (Testing)

*   `npm run test` 실행 시, MSW와 JSDOM 테스트 레일에서 전체 154개의 테스트가 이상 없이 100% 통과합니다.
*   **응답 DTO 금지 키 스캔 테스트**: 배우 응답으로 누락되거나 숨어야 하는 필드(`participants`, `headcount`, `project_avg`, `rank` 등)가 절대 들어있지 않은지 검증하는 Ajv 계약 테스트 레일이 활성화되어 있으며 안정 통과 상태입니다.
*   **금지어(RED/위험/부상/경고) 검출 스캔**: 배우용 클라이언트 화면 렌더 경로에서 자극적인 노시보 단어(RED 등)가 없는 것을 수동/자동 테스트를 통해 이중 확보했습니다.
*   **로컬 실행 환경**:
    *   Firebase Emulator 구동: `npm run emulators` (Auth: 9099, Firestore: 8080, Functions: 5001)
    *   데모 시드 데이터 삽입: `npm run seed:demo`
    *   로컬 개발 구동: `npm run dev:demo` (Vite Proxy 설정에 의해 `/api/**` 호출은 백엔드 로컬 에뮬레이터 Functions 서버로 리다이렉트 처리)
    *   로컬 데모 계정의 비밀번호 일괄 지정: `ActorologyDemo123!` ([ACTOROLOGY_DEMO_QA.md](file:///c:/Users/강민균/Desktop/Actorology/docs/qa/ACTOROLOGY_DEMO_QA.md) 참조)

---

## 8. 보안 백로그 및 향후 과제 (Security Backlog & Next Steps)

[GEMINI.md](file:///c:/Users/강민균/Desktop/Actorology/GEMINI.md)에 도출된 보안 취약점 백로그와 릴리즈 이전에 추가로 점검 및 이행해야 할 과제들입니다.

1.  **초대 코드 무차별 대입(Brute-Force) 리스크 & Lockout 정책**:
    *   *완료*: 신규 배우 초대 코드는 6자리 숫자 PIN에서 10자리 영숫자 초대 코드로 확장되었습니다. 헷갈리는 문자를 제외한 알파벳/숫자 조합을 사용해 추측 공간을 크게 늘렸습니다.
    *   *완료*: 초대 코드 검증/사용 처리는 클라이언트 Firestore 직접 조회에서 서버 API `POST /auth/redeem-invitation`으로 이전되었습니다. 이 엔드포인트는 Firebase ID Token을 요구하며, IP/UID/초대코드 단위 Rate Limiting/Lockout을 적용하고 Firestore transaction으로 초대장 사용 처리와 사용자 프로필 생성을 원자적으로 수행합니다.
2.  **이메일 사전 검증 API (`/auth/check-email`) 정보 누수 및 남용 방지**:
    *   *문제점*: 가입 이메일 존재 여부를 피드백해주는 이메일 사전 검사 구조는 외부에 특정 이메일 가입 유무를 대량으로 열거할 수 있는 공격 표면을 제공합니다.
    *   *완료*: Firestore 기반 IP 단위 및 이메일 계정 단위 Rate Limiting/Lockout을 적용했습니다. 제한 초과 시 `{ error_code: "429", message: "TOO_MANY_REQUESTS", request_id }` 형식의 무균화 에러로 응답합니다.
    *   *남은 점검*: Firebase App Check 서버 강제 적용은 배포 환경 키 발급 이후 마무리해야 합니다.
3.  **App Check 적용**:
    *   *완료*: 프론트엔드 Firebase 초기화에 `VITE_FIREBASE_APP_CHECK_SITE_KEY` 기반 App Check 초기화 경로를 추가했습니다. 개발 환경용 `VITE_FIREBASE_APP_CHECK_DEBUG_TOKEN`도 지원합니다. 커스텀 REST API 호출에는 `X-Firebase-AppCheck` 헤더가 자동 첨부되며, Functions 서버는 `REQUIRE_APP_CHECK=true` 또는 `FUNCTIONS_REQUIRE_APP_CHECK=true` 설정 시 Admin SDK로 App Check 토큰을 검증합니다.
    *   *남은 점검*: Firebase 콘솔에서 App Check 사이트 키를 발급하고, Cloud Functions/Firestore App Check enforcement를 실제 배포 프로젝트에서 강제해야 합니다.
4.  **초대 코드 복잡도 개선**:
    *   *완료*: 신규 초대 코드는 10자리 영숫자 코드로 발급되며, 발급 시 기존 invitation 문서와 충돌하지 않는지 확인합니다.
5.  **백엔드-프론트 연산 엔진 공식 불일치(Drift) 해소**:
    *   *완료*: 백엔드 `buildServerDailyMetrics`를 프론트 V7 산식의 주요 축 가중치, pain/illness/scene burden, sceneRisk, Veto Penalty에 맞춰 갱신했습니다.
    *   *남은 점검*: 완전한 코드 SSOT를 위해 추후 공용 science 패키지로 분리하는 것이 좋습니다.
6.  **PWA 서비스 워커 및 오프라인 상태 최종 검증**:
    *   *대응책*: 실제 기기(Safari 모바일, Android 크롬 등)에서 비행기 모드로 전환한 뒤 데이터 큐 암호화 및 네트워크 정상화 후 자동 동기화(Flush)가 일체의 유실 없이 클라우드 서버에 반영되는지 기기별 엔드투엔드 최종 수동 테스트를 진행해야 합니다.
