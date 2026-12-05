# TEAM CHIU Protocol OS | Actorology 코드베이스 연구

**역할과 목적.** 기술 아키텍처 검토 관점에서 현재 앱의 진입점, 권한, 저장소, 상태 전이와 설문을 추적하고 재구축 시 보존할 계약을 확인했다.

**검토 기준.** 2026-12-03, `fix/daily-check-encryption-key-init-race-v0.1`, 기준 커밋 `f39312e`. 이 문서는 추적·미추적 소스를 포함한 **현재 작업 트리**를 설명한다. 커밋본만으로 현재 UI를 재현할 수 있다고 가정하면 안 된다. 루트 앱과 `functions/src`, `shared`, Rules 및 인덱스, 별도 프로토타입, 테스트·문서 인벤토리를 살폈으며 런타임 주장마다 실제 호출 경로를 우선했다. 생성 번들, 종속성, 과거 로그 및 실제 계정·데이터 내보내기는 동작 근거에서 제외했다. Firebase 실시간 상태, 배포본, 기기 성능은 확인하지 않았다. 본문의 리렌더 및 읽기 비용은 정적 추적 결과이며 프로파일링이나 청구 측정값은 아니다.

## 1. 폴더와 실행 경계

| 위치 | 역할과 근거 |
| --- | --- |
| `index.html`, `src/main.tsx`, `src/App.tsx` | 루트 Vite 앱. `createRoot`가 `StrictMode`와 `MotionConfig`로 감싸고 `App`이 `BrowserRouter`와 `AppShell`을 올린다. 개발에서만 기존 서비스워커와 Cache Storage 정리 경로가 동작한다. |
| `src/routes/{me,staff,admin}` | 역할별 화면의 진입점. 페이지는 `src/App.tsx`의 lazy imports와 `Routes`에서 연결된다. |
| `src/components/{auth,actor,dashboard,bodymap,report,ui}` | 로그인, 배우 입력 및 공통 화면, 운영 화면과 내보내기 컴포넌트. 여기에 남은 과거 스코어 UI의 존재만으로 현재 라우트 연결을 추정할 수 없다. |
| `src/stores`, `src/i18n.ts`, `src/hooks`, `src/utils` | 세션·설정·초안·큐, 전역 생명주기, 암호화와 세션 캐시 및 과거 계산 유틸리티. |
| `src/services`, `src/api`, `src/firebase` | Firebase SDK 직접 호출과 HTTP 게이트웨이를 병행. `firebaseService`는 데이터 조회, 가입, 권한 관리 호출, 응답 변환, 레거시 유틸리티를 한 객체에 모아둔다. |
| `src/{measurement,questionnaires,contracts,schema,types}` | 생성 레지스트리, 타입 및 호환 모델. 활성 Morning 화면에서는 `src/services/morningCheck.ts`가 `shared`의 JSON을 직접 읽는다. |
| `functions/src/{routes,writePath,pilotReadiness,admin}` | Express HTTP 라우트, 에뮬레이터 Canonical 후보 경로, 별도 Pilot 통제 및 관리 도구. 운영 진입점은 `functions/src/index.ts`의 `api`. `functions/lib`는 컴파일 산출물이다. |
| `shared/measurement-registry`, `shared/questionnaire-definition`, `shared/runtime-data-contract`, `shared/runtime-read-adapter` | 측정 정의, 설문 표현 정의, Canonical 전송 계약, 읽기 전용 어댑터. 테스트나 생성기에서 경로가 사용되는 것과 운영 UI에서 호출되는 것은 별개다. |
| `firebase.json`, `firestore.rules`, `firestore.indexes.json`, `storage.rules`, `vite.config.ts` | Hosting의 `/api/**` Functions 전달과 나머지 SPA fallback, Firestore/Storage SDK 허용 범위 및 인덱스, 브라우저/PWA 구성. |
| `tests`, `e2e`, `src/__tests__`, `functions/src/**/__tests__`, `scripts` | UI, 계약, 보존·권한, 에뮬레이터 및 별도 Hosted 검증 자산. `artifacts`, `docs`, `plans`에는 과거 검증과 설계 기록이 혼재한다. |
| `chiu-scene-ready/` | 독립 Vite 프로젝트. `src/App.tsx`의 `AppShell`은 `mockProjects`, `createSeedCheckins`, `useState` 중심의 화면 전환을 사용한다. 이 앱의 샘플 점수와 화면은 루트 Firebase 앱의 동작 근거가 아니다. |

### 1.1 클라이언트 부팅과 라우트

`src/firebase/config.ts`는 Auth·Firestore를 초기화한다. 에뮬레이터 연결은 개발에서 `VITE_USE_EMULATOR=true`일 때 선택된다. 웹 App Check는 키가 있고 에뮬레이터를 쓰지 않는 브라우저에서 초기화되며 공급자 선택은 코드상 설정에 따라 달라진다. 활성 공급자와 실제 서버 강제 여부는 런타임 환경 확인이 필요하다. `src/main.tsx`는 MSW를 정상 부팅에 연결하지 않는다. `vite.config.ts`는 PWA 앱 셸과 해시된 코드/스타일을 precache하고, API 경로를 SPA fallback에서 제외하며 런타임 캐시 규칙은 글꼴을 대상으로 한다. 업데이트 UI는 `src/components/ui/AppUpdatePrompt.tsx`의 `useRegisterSW`를 사용한다.

| 경로 | 기본 컴포넌트 | 통과하는 역할 |
| --- | --- | --- |
| `/me/today` | `RitualFlow` → `TodayDashboard` | actor |
| `/me/checkin` | `routes/me/checkin.tsx`의 default → `MorningCheckPage` | actor |
| `/me/consent`, `/me/trends`, `/me/health` | `ConsentScreen`, `TrendsPage`, `MyHealthProfilePage` | actor |
| `/me/settings` | `SettingsPage` | actor, staff, trainer, admin |
| `/staff`, `/staff/report`, `/staff/actor/:actorId` | `StaffDashboard`, `StaffReportPage`, `StaffActorDetailPage` | staff, trainer, admin |
| `/staff/members` | `AdminMembersPage` | staff, trainer, admin. 조작별 서버 권한 상이 |
| `/staff/actor/:actorId/health` | `StaffActorHealthProfile` | admin |
| `/admin`, `/admin/members` | `/staff` 리다이렉트, `AdminMembersPage` | admin |
| `/admin/control-center`, `/admin/settings` | `AdminControlCenterPage`, `SettingsPage` | admin |

`AppShell`은 부팅, `SessionLockScreen`, 오프라인 초기 설정·차단, 로그인 UI, `AwaitingApproval`, 작품 없는 승인 배우 분기를 라우트보다 앞에서 처리한다. `routeForRole`은 actor 기본 `/me/today`, 운영 역할 기본 `/staff`를 결정한다. `/me`는 배우 홈으로, `/login`과 미지 경로는 `/`로 이동한다. `AuthGuard`는 역할과 로그인 여부를 보고, `OFFLINE_VERIFIED_CONTEXT`의 허용 경로는 `/me/today`, `/me/checkin` 두 개다. `profile?.role || 'actor'`의 기본값, `pending` 특수 처리, 운영 역할에 대한 셸 수준 작품 통과는 UX 조건이다. 데이터 권한은 API와 Rules에서 다시 판정된다. 클라이언트 셸의 승인 상태 분기는 모든 비승인 상태에 대한 단일 명시적 allowlist로 작성되어 있지 않다.

### 1.2 인증, 역할, 작품 권한

1. **Firebase 세션.** `src/components/auth/AuthScreen.tsx#handleSubmit` → `src/stores/useAuthStore.ts#signIn` 또는 `signUp`. 가입 요청 역할이 staff여도 초기 Firestore 사용자 상태는 actor/pending이며 승인 전에 운영 역할로 승격되지 않는다. `resolveUserProfile`, 모듈의 `onAuthStateChanged`가 프로필과 초기 상태를 조립한다. Auth 비밀번호 재설정과 비등록 주소 확인 흐름은 `AuthScreen#handlePasswordReset`, `functions/src/routes/auth.ts#handleCheckEmail`에 있다. 이메일 확인은 Auth 와 rate-limit 경로를 사용하며 Firestore의 일반 사용자 목록 읽기와 별개다.
2. **HTTP 신뢰 경계.** `functions/src/index.ts`는 `setupMiddleware` → 공개 `authRouter` → `setupAppCheckMiddleware` → `setupAuthMiddleware` → me/staff/admin 라우터 → `setupErrorHandler` 순으로 결합한다. `middleware.ts#setupAuthMiddleware`가 Firebase 토큰 검증 후 `res.locals`에 UID 및 요청자 프로필을 넣는다. `helpers.ts#loadRequesterProfile`은 유효한 Firestore 역할을 우선하고 역할 값이 없거나 계약 밖이면 claim을 보조로 사용한다. `approved` 여부와 `productionIds`는 문서 값이다. `src/api/apiClient.ts#apiClient`는 잠금 중 HTTP를 막고 ID 토큰 및 SDK에서 얻은 App Check 토큰을 붙인다. 서버 App Check 요구값과 제한 사용 토큰 분기는 설정 및 Pilot 조건에 의존한다. 브라우저 상태나 클라이언트 주장만으로 권한을 부여하지 않는다.
3. **작품.** `helpers.ts#canAccessProduction`은 승인 운영 역할, 일반 운영 역할의 작품 포함 여부, 실제 작품 존재와 비보관 여부를 결합한다. `canAccessActor`는 비관리자에 대해 작품의 교집합을 확인하고, `canAccessActorInProduction`은 선택 작품에 대한 요청자·대상 소속을 확인한다. `routes/me.ts`의 `POST /me/active-production`은 승인 상태, 작품 권한·가용성 확인 후 프로필과 전환 감사 이벤트를 기록한다. actor 체크인 POST 자체는 요청 작품의 프로필 소속을 확인하며 `verifyActorContext`의 작품 active 검사와 같은 조건을 핸들러 내에서 다시 수행하는 구조는 아니다.
4. **운영.** `routes/staff.ts`의 roster, production list, production checkins, actor detail/history와 공유 기록 경로가 별도 인가를 적용한다. `POST /staff/users/:uid/status`는 staff/trainer의 대상을 같은 작품 소속의 승인 대기 actor 요청으로 제한한다. admin의 승인·역할 변경은 `requestedRole`, 작품 상태를 사용하고 승인 사용자를 거절로 전환하는 경로에 최근 인증을 요구한다. `routes/admin.ts`의 control center, 작품 생성, 멤버십 조정은 승인 admin용이며 멤버십 제거는 `hasRecentAuthentication`을 거친다. `AdminMembersPage` 한 컴포넌트가 역할을 공유하므로 URL 접근, 버튼 표시와 서버 조작 인가를 각각 점검해야 한다.
5. **프라이버시.** `firestore.rules`의 `isAdmin`, `isStaff`, `hasProductionAccess`, `sharesProduction`은 사용자 문서를 근거로 한다. 사용자 원본 문서는 자기 것만 직접 읽으며, 자기 업데이트는 `validSelfProfileUpdate` 필드 목록으로 제한된다. 체크인 원본 직접 조회는 본인·소속 작품만, 쓰기는 Functions만 가능하다. 운영 API의 Admin SDK는 동일 Rules를 통과하지 않으므로 `staff.ts`의 반환 필드와 접근 제어를 별도로 검토해야 한다. `storage.rules`의 아바타 경로는 UID로 구획된다. `firebaseService#createProfilePhotoDataUrl`과 프로필 사진 저장 경로는 이미지 데이터/참조의 소유자 범위를 별도 유지해야 하는 이유다. 운영 roster는 원본 프로필 직접 읽기의 대체 경로다.

## 2. Firestore, 조회와 쓰기

### 2.1 컬렉션 지도

| 경로 | 주요 데이터·키 | 실제 접근 경로와 운영상 의미 |
| --- | --- | --- |
| `users/{uid}` | 계정 ID, 표시 이름·이메일, `role`, `requestedRole`, `status`, `activeProductionId`, `productionIds`, 동의 버전 요약 및 공유 설정 | `firebaseService`의 회원가입 관련 저장 및 프로필 조회, `useAuthStore`의 실시간 프로필 구독, `actorBootstrap#verifyActorContext`의 server-only GET, HTTP마다 `loadRequesterProfile`. 관리 작업은 서버에서 상태·멤버십과 감사 로그를 갱신한다. |
| `users/{uid}/consents/{version}` | `v1`, 동의 종류, 승인·시각, 공지/개인정보 버전, 로케일, 데이터·공유 범위 및 앱 버전 | `ConsentScreen` → `firebaseService#saveConsentRecord`: 동의 레코드와 사용자 요약을 batch로 기록. `serviceConsent#validateRequiredServiceConsent`는 원본으로 종류·버전·승인·시각·철회를 확인. Rules는 자기 create와 자기/admin read를 허용하고 update를 금지한다. 이미 존재하는 버전을 동일 경로에 다시 쓰는 처리와 프로필 미존재 fallback은 Rules와 함께 확인해야 한다. |
| `productions/{productionId}` | 작품 제목과 상태, 생성일 등 | 배우 부트스트랩 및 접근 확인에서 문서 조회. staff 목록은 admin의 최근 생성 목록 혹은 소속 ID별 GET. 작품 생성을 포함한 쓰기는 `routes/admin.ts` 경유. |
| `checkins/{id}` | `${uid}_${KST date}` 또는 `dc2:${encodeURIComponent(uid)}:${encodeURIComponent(productionId)}:${date}`. `userId`, `productionId`, `date`, `answers`, `metrics`, `computedBy`, 서버 `createdAt`·`updatedAt`, 버전 메타데이터 | `routes/me.ts`의 `/me/daily-check`에서 생성. 배우 오늘/기록은 SDK 조회. 운영은 `/staff/production/:productionId/checkins` 또는 배우별 이력 API. Morning `metrics`는 날짜와 설문 버전만 있고 레거시 문서에는 계산 결과가 있다. |
| `actors/{uid}/day_windows/{id}` | `timestamp`, 구식 상태·점수/윈도우 | `routes/me.ts`의 `/me/today`, `/me/trends`, `routes/staff.ts`의 `/staff/actor/:id/today`에서 1/7개 시간 역순 조회. 현재 `/me/daily-check`는 여기에 쓰지 않는다. 브라우저 동일 이름 페이지는 루트 API 동명 경로와 다르다. |
| `actor_health_records/{uid}` | 과거 상세 프로필/기록 배열, `productionIds`, `sharingConsent`, 갱신 정보 | 배우 본인 SDK `getActorHealthRecord` 및 서버 `/me/health-record` 조회. 배우 PUT과 제한된 관리자 편집은 private/shared/admin 세 문서를 배치로 갱신. `healthRecord.ts#sanitizeHealthRecordBody`의 공유·입력 경계를 적용한다. |
| `actor_health_shared_views/{uid}`, `actor_health_admin_views/{uid}` | 동의에 따라 축소한 업무 공유 요약과 상세 보기 | `healthRecord.ts#buildSharedHealthRecord`, `buildAdminHealthRecord`. shared는 본인, 승인 admin, 작품 교집합이 있는 승인 운영 역할에 Rules 읽기를 허용. staff API는 이벤트를 요청 작품으로 추가 제한한다. admin view는 Rules 직접 접근을 막고 API에서만 제공한다. |
| `actor_growth/{uid}/events/{KST date}` 및 상위 `actor_growth/{uid}` | 주간 목표·완료 상태와 일별 미션 이벤트 | me 성장 GET/PUT/POST, `scienceEngine.ts#loadGrowthMissionHistory`/`pruneGrowthMissionHistory`. POST는 같은 제출 범위의 오늘 체크인 슬롯을 확인하고 상위/하위 문서를 트랜잭션에 넣는다. 앱에 남은 `GrowthLoopCard`와 이 API의 활성 브라우저 사용은 별도로 판단해야 한다. |
| `admin_audit_logs/{id}`, `operational_access_logs/{id}` | 수행자·작업·대상·시각 및 상태 변경 증거 | `middleware.ts#auditLogData`와 admin/staff/active-production 핸들러. 일반 SDK 접근 차단. 관리자 control center는 전자의 최신 일부를 읽는다. |
| `_rate_limits/{scope_key}` | 해시 키별 요청 카운트 및 윈도우·만료 정보 | `rateLimit.ts#assertRateLimit`의 트랜잭션, `pruneExpiredRateLimits`의 만료 정리. Auth 이메일 확인, 레거시 Daily Check 및 그 외 정책의 서버 전용 보조 상태. |
| `projects/{projectId}/scenes/{sceneId}` | 씬 ID·제목·날짜 형태의 `SceneSummary` | `firebaseService#getScenes`의 직접 목록. Rules는 작품 멤버의 읽기 및 admin 쓰기 허용. 상위 `projects`를 검색하는 `getProjectsForActor`에는 대응하는 상위 문서 Rules 허용이 없다. 루트 활성 라우트에 씬 편집/측정 연결을 찾지 못했다. |
| `invitations/{id}` | 구형 초대 레코드 | Rules에서 read/write 모두 차단. 현재 가입 대기와 승인 경로가 별도로 동작한다. |
| `__emulator_canonical_daily_checks/{id}`, `__emulator_canonical_idempotency/{id}` | Canonical 후보 레코드와 범위별 멱등성 상태 | `writePath/canonicalIdempotency.ts`, `canonicalWriteCoordinator.ts`. 브라우저 직접 Rules 기본 거부. 플래그·서버 검증·에뮬레이터 자격을 갖춘 후보 경로이며 현재 Morning의 일반 저장소는 `checkins`다. |

### 2.2 실시간과 중복 읽기

`src/stores/useAuthStore.ts`의 `onSnapshot(doc(db, 'users', user.uid), …)`가 앱 소스에서 찾은 Firestore 실시간 구독이다. Firebase Auth `onAuthStateChanged`와 구분한다. UID 전환에서 기존 listener를 해제하고 캐시 스냅샷, 오프라인, 다른 UID의 결과를 배제한다. 배우 홈·기록·운영 모니터에는 `onSnapshot`이나 브라우저 백그라운드 구독을 찾지 못했다. 조회 후 local state로 렌더링하며 배우 홈은 focus/online 및 상태 변화에 따라 다시 읽는다.

| 중복·비용 지점 | 코드 근거 | 결과 및 재구축 기준 |
| --- | --- | --- |
| 초기/재검증 프로필 겹침 | `useAuthStore#resolveUserProfile`, `onAuthStateChanged`, 프로필 `onSnapshot`, `actorBootstrap#verifyActorContext`, `helpers#loadRequesterProfile` | 초기 SDK 조회, 강제 서버 조회, listener 초기 스냅샷, HTTP별 별도 서버 신원 읽기가 이어질 수 있다. 초기 UI 데이터와 신규 서버 권한 증거는 수명과 신뢰도를 구분하고, 동일 상호작용 안의 중복만 줄인다. |
| 체크인 오늘 조회와 날짜 | `RitualFlow`의 `/me/window` → `getTodayCheckin`, `MorningCheckPage`의 mount/submit `getMorningServerDate` 및 submit `getTodayCheckin`, `useOfflineQueueStore#flushQueue` | 화면 진입 직후와 제출/재접속의 중복이 가능하다. 초안 복원·정합성 검사·저장 ACK를 구분하고 정상 시 재사용할 데이터와 제출 직전 강제 재검증의 경계를 정의한다. |
| 최근 기록 | `RitualFlow`와 `TrendsPage`가 각각 `firebaseService#getRecentSubmissionDates` 호출. `TrendsPage` 효과는 `lang`도 사용 | 작품과 배우가 같아도 라우트 이동이나 언어 변경에 다시 읽는다. 기본 질의는 `userId+productionId`, date 내림차순 28개. 실패하면 정렬 없는 최대 50건을 읽고 브라우저 정렬 후 28건을 남긴다. 두 번 실패 시 `[]`가 되어 실제 기록 없음과 장애를 구분하기 어렵다. fallback은 최신 28건을 보장하지 않고 날짜 중복을 제거하지 않는다. |
| 운영 모니터/상세/리포트 | `StaffDashboard`, `StaffActorDetailPage`, `StaffReportPage`; `firebaseService#getProductionLatestCheckins` | 상세 화면도 목록을 받은 뒤 배우를 찾는다. 기간을 바꾸면 `getWeeklyCheckins`가 같은 API를 다시 요청해 필터링한다. 서버는 최신 150건의 제한된 작품 창을 읽고 사용자별 한 행만 보낸다. 클라이언트 limit 120/500은 통신·서버 읽기의 limit가 아니다. |
| 운영 목록 조립 | `staff.ts`의 작품 체크인 GET | 권한 확인 작품 문서 GET, 최대 150 체크인, approved actor 쿼리, 최대 200 공유 뷰를 읽는다. 후자의 요약과 이력 집계는 날짜/등록 상태 화면에 필요한 데이터량보다 크다. 역사 데이터가 많은 작품은 최근 제출이 150건에 밀릴 수 있고 단일 작품 건강 요약도 제한에 걸릴 수 있다. |
| 운영 작품 목록 | `StaffDashboard` 작품 목록 effect의 `[activeProductionId, setActiveProductionId]`, `staff.ts` roster/production list | 작품을 바꿀 때 ID 목록까지 다시 읽으며 기본 작품 보정은 추가 전환 API를 동반한다. roster와 작품 선택기가 작품 정보를 별도로 읽고, 비관리 roster는 작품별 사용자 쿼리 후 `Map` 중복 제거를 수행한다. 작품이 여러 개면 같은 사용자가 여러 쿼리에서 읽힐 수 있다. |
| 서버 체크인 멱등 조회 | `routes/me.ts`, `dailyCheckStorageMode#decideDailyCheckStorage`, `dailyCheckContention#reconcileDailyCheckContention` | scoped/legacy 두 문서를 먼저 병렬 조회한다. 신규 기본 트랜잭션은 다시 두 슬롯을 읽는다. 기존값 빠른 응답과 쓰기 시점 경쟁 방지 목적이 서로 다르다. 검증을 제거하면 중복 저장·동시성 회귀가 생긴다. Pilot create-once는 다른 전제에서 동작한다. |
| 구버전 기준선 | `routes/me.ts#legacyMetrics`, `scienceEngine#applyPersonalHistory` | 과거 28건 및 개인 상세 문서를 병렬 조회. 기존 Morning 레코드는 읽은 뒤 구형 기준선에서 제외한다. 전처리에서 `normalizeDailyAnswers`도 반복된다. Morning 신규 제출은 이 두 읽기를 실행하지 않는다. |

**시간과 집계 정확성.** `helpers#localDateStr`의 저장일은 KST지만, `firebaseService#mapOperationalCheckin`은 `last_checkin` UTC 문자열의 날짜를 잘라 화면 날짜로 쓴다. `StaffDashboard`와 `StaffReportPage`의 제출 수는 `date !== 'MISSING'`이고 작품 API는 actor별 최신 한 행을 보내므로, 최근 제출을 오늘 제출로 해석하기 쉽다. 예를 들어 KST 12월 3일 오전 00:30 기록의 UTC timestamp 날짜는 12월 2일이다. 주간 리포트도 날짜별 원본 집계 대신 actor별 최신 행의 UTC 잘라낸 날짜를 필터링한다. 재구축에서 서버 `date`와 `createdAt`을 모두 보존하고, 당일 제출률과 기간별 제출 이력의 분모와 쿼리를 명시해야 한다.

**응답 경계.** 작품 목록 API는 구형 필드를 응답 변환 전에 당겨오며 `metrics`가 최소 Morning 객체여도 레거시 점수 필드에 0, `action_level`에 `Green`, `status`에 `MISSING`을 채운다. 화면의 Governance 플래그가 표시를 막아도 응답에 들어가는 데이터의 양은 줄지 않는다. `GET /staff/actor/:id/checkins`는 `canAccessActorInProduction`을 적용한 후 `answers`와 `metrics` 원본을 함께 반환한다. 해당 역할에게 Morning 노트·세부 문항까지 필요한지 필드 수준 계약과 별도로 대조해야 한다. 상세 페이지의 현재 정보 흐름은 이 API가 아니라 작품 목록을 재사용한다. 공유 뷰 또한 직접 SDK 읽기 범위와 서버가 이벤트까지 작품으로 필터링한 응답 범위를 동일하게 보아서는 안 된다.

`GET /staff/actor/:id/today`는 과거 `day_windows` 하나를 조회하기 전에 작품 교집합을 확인하지만, 쿼리 자체는 UID 경로와 시각만 사용한다. 비관리자는 `canAccessActor`에서 배우 프로필을 읽은 뒤 반환 필터링을 위해 다시 읽을 수 있다. 또한 trainer의 코칭 문장 공개 여부는 `shareCoachingMessage !== false`여서 일부 설정만 저장된 객체와 `=== true`를 요구하는 작품 체크인 API의 결과가 다를 수 있다. 이 경로는 현재 배우 상세 화면이 사용하지 않더라도 서버에 등록돼 있다. 원본 이력 API는 요청 작품이 필수이고 범위는 기본 28, 최소 7, 최대 90건이다. `ReportExportPreview`는 `StaffReportPage`의 로컬 목록에서 데이터를 받으므로 목록이 잃어버린 기간별 정보를 복원할 수 없다.

**인덱스.** `firestore.indexes.json`에는 `checkins`의 user/production+createdAt, production+createdAt, user/production+date와 `users`의 role/status/productionIds 배열 인덱스가 선언돼 있다. 선언은 실제 외부 적용 여부를 증명하지 않는다. 오늘 문서는 비존재 direct GET의 Rules 판정 문제를 피하려고 `getTodayCheckin`이 본인·작품·날짜 세 동등 조건으로 조회한 후 scoped ID, legacy ID 순으로 선택한다. 서버의 `decideDailyCheckStorage`는 두 권한 슬롯이 같은 작품에 함께 존재하는 상황을 차단하는 반면, 브라우저 조회 선택기는 scoped를 먼저 반환한다.

## 3. Zustand와 React 상태 흐름

| 스토어 | 상태, 쓰기 지점, 수명 |
| --- | --- |
| `src/stores/useAuthStore.ts#useAuthStore` | `user`, `profile`, `loading`, `isLocked`, `contextSource`, `offlineContext`. `signIn`, `signUp`, `updateName`, `logout`, `lock` 및 모듈 수준 Firebase 관찰자가 갱신한다. 로그인 플래그만이 아니라 온라인 재인가/오프라인 봉투와 화면 잠금이 함께 들어 있다. |
| `src/stores/useSettingsStore.ts#useSettingsStore` | `lang`, `theme`, `activeProductionId`를 Zustand persist의 `actorology-settings`에 보존한다. 기본값은 `ko`, `dark`, `DEFAULT_PROD`. 설정 값은 브라우저 편의 값이다. 프로필의 활성 작품 및 실제 소속을 대신할 수 없다. |
| `src/i18n.ts#useI18nStore`, `useT` | 별도 언어·사전 스토어가 Settings 변경을 구독한다. 언어의 두 상태 출처와 Morning 화면의 고정 한국어·`lang="ko"`가 혼재한다. |
| `src/stores/useCheckinDraftStore.ts#useCheckinDraftStore` | 이전 체크인 양식의 임시 초안. `setDraft`/`clearDraft`를 제공한다. `RitualFlow`가 이 값과 Morning 초안을 함께 고려해 홈 상태를 계산한다. 레거시 보조 캐시는 `src/utils/storage.ts`의 UID/작품/날짜 기준으로 분리한다. |
| `src/stores/useMorningDraftStore.ts#useMorningDraftStore` | 하나의 현재 `draft` 및 `loading`, `storageFailed`, `restored`. `hydrate`, `edit`, `flush`, `acknowledge`가 `encryptedMorningDraft.ts`와 연결된다. hydrate 세대와 scope 검사로 늦은 응답을 걸러낸다. 여러 작품 초안의 저장 여부와 현재 활성 슬롯은 다른 개념이다. |
| `src/stores/useHealthDraftStore.ts#useHealthDraftStore` | `actorId`와 휘발성 초안. `setDraft`/`clearDraft`. 실제 폼은 `MyHealthProfilePage`의 local state에 있으며 레코드 초기 로드와 초안 복구가 분리돼 있다. |
| `src/stores/useOfflineQueueStore.ts#useOfflineQueueStore` | `pendingCount`, `hydratedUserId`, `syncingScope`, `retryScope`, `dateReviewScope`를 노출한다. payload는 상태 트리에 전부 저장하지 않고 `encryptedQueueStorage.ts`의 IndexedDB에서 읽는다. `hydrate`, `enqueue`, `flushQueue`, `hasPendingCheckin`, `hasPendingMorningCheckin`, `acknowledgeReviewedMorning`, `clearQueueForUser`가 경계다. |

### 3.1 세션, 초기 부팅, 작품 변경

`useAuthStore`의 Firebase 관찰자가 무사용자/계정 변경/복구 경로를 나눈다. `startupRead`에 부팅 표시 제한이 있고, 온라인 `actorBootstrap#verifyActorContext`는 `getDocFromServer`로 자기 프로필, `v1` 동의, 활성 작품을 검사한다. `OFFLINE_VERIFIED_CONTEXT`는 이전에 확인된 동일 UID와 작품의 최소 암호화 봉투를 복구한 상태다. `ONLINE_SERVER_VERIFIED_NOW`는 현재 서버 확인 완료다. `BLOCKED` 조건에서는 `AppShell`이 확인 화면을 열고, 첫 오프라인 기기가 저장된 답변을 복구할 수 있는 것처럼 표시하지 않는다. `encryptedActorBootstrap#validateActorBootstrap`은 형식·UID·버전·검증 정보 등을 검사하며 현재 별도의 오프라인 인증 유효기간을 확정하는 로직은 없다. 현재 철회가 확인되는 경우 이전 봉투에 권한을 부여하지 않는다.

`AppShell`은 `useAppLifecycle`의 비활성 10분·백그라운드 5분 잠금과 `useOfflineSync`를 가동한다. 잠금 후 화면은 재로그인으로 연결된다. `useOfflineSync`는 사용자/컨텍스트 변경 시 큐 hydrate, online 이벤트와 잠금 해제 시 flush 시도를 등록한다. `AppShell`의 작품 변경 효과는 이전 작품의 배우 세션 캐시를 걷어내고 조건에 따라 큐를 정리한다. 초기 부트스트랩 작품 맞춤과 사용자 선택 변경을 구분하는 분기가 있다. 이때 `activeProductionId` 후보 선택은 `RitualFlow`, `MorningCheckPage`, `TrendsPage`에서 반복되며 빈 소속일 때 최종 fallback이 서로 다르다. 공통 함수로 정리할 때 배열 첫 항목 fallback 허용 여부, 이전 작품 초안의 보존 및 운영 화면의 작품 전환 권한은 독립 정책이어야 한다.

### 3.2 렌더 및 결합도 검토

| 후보 | 연결과 발생 조건 | 판단 및 개선 기준 |
| --- | --- | --- |
| 전역 스토어 전체 구독 | `MorningCheckPage`는 `useAuthStore()`와 `useMorningDraftStore()` 전체를, `RitualFlow`, `TrendsPage`, `ConsentScreen`, `SettingsPage`는 Auth 또는 Settings 전체를 구독한다. `AdminMembersPage`, `StaffActorHealthProfile`, `StaffDashboard`, `AdminTopNav`, `AwaitingApproval`, `AuthScreen`에도 전체 구독이 있다. | Auth의 부트스트랩·잠금·프로필 변경 및 관련 없는 theme/lang 변경도 영향 범위를 넓힌다. `AppShell`, `AuthGuard`, `TodayDashboard`, `useOfflineSync`의 명시적 selector가 좋은 비교점이다. selector는 안정적 액션·스칼라 위주로 만들고 객체는 필요한 동등성 정책을 적용한다. |
| 배우 홈의 effect와 원격 상태 결합 | `RitualFlow#initData`: 캐시·암호화 큐 보류 확인, 서버 날짜, 부트스트랩 갱신, 오늘 레코드, 이력, focus/online 재조회와 시간 제한을 한 효과로 묶는다. | scope별로 읽기 무효화를 나누고, 페이지 내 draft/status 반영과 원격 이력 갱신을 분리한다. 5초 제한과 취소 플래그는 화면 갱신을 제어하며 원격 요청 자체를 취소하지 않는다. 실패와 미제출을 구분하는 화면 행동은 유지한다. |
| 거대한 Morning 페이지 | `MorningCheckPage#update`, `answer`, `submit`과 JSX가 폼·브랜치·확인 화면·본문 스크롤/포커스·날짜 검토·서버 검증·ACK를 결합한다. 맵 입력과 날짜 확인도 같은 트리에 있다. | 문항 표시와 제출 상태 기계를 분리하고 파생 상태를 단일 selector로 계산하는 설계가 적합하다. `serverDate`, `crossoverReviewed`, `completion`, `error` 전이가 계정·작품·revision에 그대로 묶이도록 확인한다. 초안 저장을 UI `memo`로 막거나 변경을 보류 상태와 혼동하면 안 된다. |
| 입력 빈도와 암호화 저장 | `MorningCheckPage#update`가 변경마다 객체와 새 revision을 만들고 `useMorningDraftStore#edit`가 암호화 저장을 시작한다. `visibilitychange`/`pagehide`의 `flush`는 추가 보조다. | 슬라이더나 긴 텍스트 수정에서 페이지 전체 렌더와 연속 IndexedDB 작업 후보. 성능 측정 후 마지막 확정 입력을 묶을 수 있으나 앱 종료/잠금 시 최신 revision 복구가 동일해야 한다. |
| 운영 화면의 로컬 복제 | Dashboard·Report·Detail이 같은 리스트를 각각 fetch하고 각각 `loading/error/data`를 유지한다. effect 취소 토큰은 오래된 결과 적용을 막아도 요청을 취소하지 않는다. | 가시 데이터 전환은 권한/작품/날짜 키로 격리하고 중복 목록 요청을 줄인다. 목록과 상세 DTO는 가시성을 별도로 정한다. `StrictMode` 개발 재마운트 효과는 실제 운영 중복 여부와 구분해 프로파일링한다. |
| 과거 상세 프로필과 스타일 | `MyHealthProfilePage`, `StaffActorHealthProfile`, `AdminMembersPage`가 로드·저장·편집·제어 UI를 한 트리에 묶는다. `src/main.tsx`는 여러 전역 CSS를 순차로 가져오며 새 화면은 `components/actor/actor-pilot.css`와 공존한다. | 큰 폼 상태와 리스트 전체를 재생성하는 비용을 측정한다. 새 도메인에서는 승인·작품 배정과 개인 컨디션 입력을 서로 다른 경계로 두고 명시적 디자인 토큰을 재사용한다. |

## 4. Morning Daily Check와 씬 스트레인의 실제 범위

### 4.1 문항, 화면, 조건

활성 라우트의 `MorningCheckPage`는 `src/services/morningCheck.ts#morningQuestions`로 AMR의 `ASDC-Q-0.1` 열 문항을 선택하고, AQD의 `missingOptionKeys`를 문항별로 사용한다. 네 화면은 수면, 컨디션, 지원 요청, 최종 확인이다. `LegacyCheckinPage`는 `src/routes/me/checkin.tsx`에 함께 남은 named export이며 현재 라우트 default와 다르다. 서버는 Morning의 전송 마커 `ASDC_MORNING_V1`과 버전이 없는 레거시 요청을 모두 처리한다.

| 문항 ID 및 필드 | 입력 계약·현재 분기 |
| --- | --- |
| `ASDC-SLP-01` / `sleep_duration_min` | 정수 0–1440분. 프리셋·범위 입력과 세부 조정 경로가 있다. 현재 앱에 슬라이더가 존재한다. |
| `ASDC-SLP-02` / `sleep_quality` | 정수 1–5. 주 수면 없음 등 문항별 결측 상태와 별개로 저장한다. |
| `ASDC-FAT-01` / `fatigue_current` | 정수 0–10. |
| `ASDC-PHY-01` / `physical_discomfort_current` | 정수 0–10. 양수, 이미 선택된 부위 또는 수동 열기에서 `InteractiveBodyConditionMapper`가 나타난다. 40점 기준 분기는 활성 Morning 계약에 없다. |
| `ASDC-PSY-01` / `shooting_related_burden` | 정수 0–10. 자기보고 컨디션 문항이며 씬 ID, 참여자나 씬별 타이밍이 붙지 않는다. |
| `ASDC-GLB-01` / `global_condition_anchor` | 정수 0–10. 별도 종합 스코어 대신 단일 자기보고 응답. |
| `ASDC-SUP-01` / `support_request_status` | `YES`·`NO`·`UNSURE`. `answer`는 `YES` 이외 상태로 바뀌면 상세 답변 세 필드를 제거한다. |
| `ASDC-PHY-02` / `body_region_events` | AMR `MULTI_EVENT_CANDIDATE`. 서버는 구조화된 `ANSWERED`를 허용하지 않는다. 별도 `bodyCondition` 편집 UI는 초안 보조 상태이며 이 필드와 동일하지 않다. |
| `ASDC-SUP-02` / `preferred_support_timing` | `AS_SOON_AS_POSSIBLE`, `DURING_BREAK`, `AFTER_SHOOT`, `DISCUSS_WITH_STAFF`. 응답 상세 UI는 지원 `YES`에 열리고 서버도 답변값을 같은 조건으로 검사한다. |
| `ASDC-SUP-03` / `support_request_note` | 선택 텍스트 최대 500자. 배우가 온라인 제출하는 경로에서 지원 `YES`와 bodyCondition이 있을 때 `formatBodyConditionSummary`가 라벨 요약을 노트 앞에 붙이고 자른다. |

`functions/src/morningIntake.ts#normalizeMorningAnswers`는 낯선 필드나 응답 봉투 속성, 잘못된 enum·결측 코드, 비정수·범위 위반, 구조화 부위 답변, 지원 아닌 상세 `ANSWERED`를 422로 거절한다. 결측 구조는 `{responseState:'MISSING', missingCode}`, 값은 `{responseState:'ANSWERED', value}`, 생략은 필드 부재다. 예를 들어 불편도 `0`은 유효한 응답이고, 답변 거부 코드는 별개다. `requiredForSubmission`은 현재 열 문항 모두 false여서 `answers: {}`도 입력 스키마상 허용된다. 체크인 전 단계 이동 버튼은 제출 중 여부를 보지만 응답 완성률로 잠그지 않는다. 빈 접수와 실제 입력이 있는 접수를 동일하게 집계해도 되는지 현재 수집 계약과 리포트 의미를 대조해야 한다.

### 4.2 온라인·오프라인 저장 및 정합성

1. `MorningCheckPage#update`가 `ACTOR_DAILY_CHECK_PARTIAL_V1` 초안을 준비하고 UID+작품, instance/revision, 단계·응답·편집 시각·기기 표시일 및 관측한 서버 제출일을 보관한다. `encryptedMorningDraft`와 `encryptedActorBootstrap`은 동일 actor 암호화 키를 재사용하며 IndexedDB 키 생성 경로는 `encryptedQueueStorage#getOrCreateKey`의 트랜잭션 재확인/add 경합 보호를 사용한다. payload 암호화는 AES-GCM, 키는 추출 불가다. 초안과 완료 큐는 분리된다. 손상된 암호문이나 다른 revision을 무조건 지우지 않는다.
2. `MorningCheckPage#submit`은 in-flight 및 잠금/UID 조건을 확인하고 초안을 clone한다. `flush` 후 오프라인 또는 오프라인 검증 컨텍스트라면 `useOfflineQueueStore#enqueue`로 보내고 보류 상태를 표시한다. 온라인은 서버 프로필·작품·동의의 현재 상태 검증, 날짜 확인, 같은 날 레거시 레코드 존재 확인을 하고 `submitMorningCheck` → `submitDailyCheck`로 전송한다. 날짜가 바뀌거나 불명확하면 재검토가 필요하다. 현재 `getMorningServerDate`는 `/me/window` 호출 실패나 응답 형식 실패 시 기기 UTC 날짜를 반환하므로 명칭만 보고 신뢰된 서버 날짜라 해석할 수 없다. 실제 기록일은 서버 KST이며 검증 실패가 보존 경로로 이어져야 한다.
3. `POST /me/daily-check`가 서버 UID·승인 actor·작품 소속·동의를 검사하고 `localDateStr`로 KST 저장일을 확정한다. 저장 모드 `LEGACY_COMPAT` 기본값, `ROLLING_COMPAT`, `SCOPED_DC2`는 `dailyCheckStorageMode.ts`의 서버 설정으로 정해진다. 클라이언트 `daily_check_scoped_identity_v1`은 호환성 식별이지 활성화 권한이 아니다. `decideDailyCheckStorage`는 같은 범위의 기존 레코드를 반환하고 기존 레코드 훼손 또는 양 슬롯 권위 충돌을 감지한다. 레거시 단일 UID+날짜 슬롯은 같은 날 두 작품에 속하는 배우에 충돌할 수 있다. scoped 모델에서 요구하는 것은 UID+작품+KST 날짜별 불변 레코드다.
4. 기본 신규 제출은 사전 조회·레거시 rate-limit·두 슬롯 트랜잭션 확인·create, 경쟁 결과 재조정으로 이어진다. `dailyCheckCreateOnce#pilotScopedCreateOnceEligible`이 승인하는 별도 모드 조합에서는 scoped 문서를 한 번 `create`하고 일부 충돌/불확실 오류에서 해당 슬롯과 계약을 재조회·검증한다. `dailyCheckRateLimitMode`의 `PILOT_IDEMPOTENT_ONLY` 설정은 `SCOPED_DC2`와 결합할 때만 create-once의 조건이다. 운영 환경 설정으로 활성화됐다는 증거는 이 분석에 없다.
5. Morning 레코드는 원시 답변과 버전, 최소 `metrics: {date, questionnaireVersion}`를 저장한다. `runCanonicalAfterLegacySuccess`는 기존 권위 레코드 확인/생성 후 게이트가 일치할 때 별도 후보를 취급한다. `writePath/featureGates.ts`, `serverAuthorityGate.ts`, `preproductionHardeningGate.ts`, `canonicalWriteCoordinator.ts`는 이 경계를 정의한다. Morning 저장 자체가 Canonical Direct Read나 이중 저장의 사용 증거는 아니다.
6. `submitDailyCheck`는 응답 성공, UID, 작품, 날짜 형식·기대 날짜, `metrics.date`, Morning 버전을 검사한다. `MorningCheckPage#submit`은 새 제출 ACK에서만 맞는 revision을 정리한다. 이미 제출된 레코드는 현재 입력을 덧붙였다고 표시하지 않는다. `useOfflineQueueStore#flushQueue`는 같은 계정 여부, 잠금, 날짜와 초안 버전, 재검증을 확인한다. 429, 서버/네트워크 오류, Morning 클라이언트 오류는 재처리할 수 있게 보존하고 날짜 불일치는 `dateReviewScope`에 표시한다. flush 대상은 7일 이내이며 hydrate와 큐 잔여 수 처리의 차이는 노후 항목 UX 검증 지점이다. IndexedDB 키 분실과 브라우저 저장소 삭제를 다시 로그인만으로 복구한다는 근거는 없다.

**온라인과 오프라인의 입력 차이.** 온라인에서 노트에 합치는 `bodyCondition` 요약은 큐를 넣은 뒤 계산된다. 현재 오프라인 분기는 `submitted.answers` 및 범위/날짜/revision 메타데이터를 큐에 넣고, `flushQueue`는 그 payload를 그대로 `submitDailyCheck`에 전한다. 따라서 같은 입력이어도 맵의 요약이 온라인 노트에는 포함될 수 있고 오프라인 재전송에는 포함되지 않을 수 있다. 부위 사전 승인이 비어 있는 계약과 자유 노트로 부위 표현을 운반하는 구현의 의미 역시 명시적으로 결정할 필요가 있다. 지원 완료 UI의 표시를 독립 지원 이벤트 발송이나 스태프 알림 성공으로 해석할 근거는 없다.

### 4.3 응답 무결성 플래그와 30초 목표

| 구분 | 현재 상태 | 보존 또는 후속 설계 |
| --- | --- | --- |
| 형식 무결성 | `normalizeMorningAnswers`의 allowlist, 값·결측·생략 구분, 지원 조건, 버전 확인을 구현한다. | 입력 계약과 금지 필드를 서버에서 보존. 음수·범위 초과·결측 위조와 빈 폼 의미를 명시한다. |
| 제출 무결성 | `dailyCheckIdentity`, `dailyCheckStorageMode`, `submitDailyCheck`의 UID+작품+날짜+버전, 슬롯 충돌 처리와 revision 확인이 구현돼 있다. | 저장/응답/복원 단계마다 같은 범위를 확인. 응답의 모양과 네트워크 전달 성공을 같은 의미로 취급하지 않는다. |
| 의미·행동 품질 | 응답 속도, 반복 응답, 무성의 패턴, 교차 문항 모순을 표시·저장하는 전용 무결성 플래그를 활성 Morning UI/서버/전송 계약에서 찾지 못했다. 초안 `draftCreatedAt`·`lastEditedAt`, `storageFailed`, `dateReviewScope`는 편집·보안·복구 메타데이터다. | 향후 품질 플래그가 필요하면 수집 목적·거짓양성·비기기 환경·오프라인 이어쓰기를 정의한다. 결측, 빠른 응답이나 정상 범위의 같은 응답을 임의 분류하는 로직은 현재 설계에 넣을 근거가 없다. |
| 30초 실제 측정 | 간편 입력 구조가 있으나 네 단계·선택 사항·날짜 경계 검토가 있고 완료 시간 분포를 측정한 현행 런타임 근거를 확인하지 못했다. | 30초는 목표치로 다룬다. 일반 케이스, 지원 있음, 오프라인/복원, 재제출의 수행 시간을 별도로 측정한다. |

### 4.4 씬 관련 요소를 세 층에서 해석

| 층 | 코드·문서 근거와 한계 |
| --- | --- |
| 활성 Morning | `shooting_related_burden`의 현재 인지 부담 응답만 수집한다. `MorningCheckPage`, `normalizeMorningAnswers`, `POST /me/daily-check`는 씬 식별자, 씬 종료, 반복 take, 시간·과업·노출 로그나 씬별 집계를 연결하지 않는다. |
| 루트 레거시 호환 | `functions/src/scienceEngine.ts#normalizeDailyAnswers`는 1–5의 `sceneDemand` 등과 제한된 `demandingScene` 문자열을 지원한다. `buildServerDailyMetrics`는 자기보고 기반 burden/tolerance·가중합과 불일치 결과에서 `sceneRisk`, 그 값에서 `21 × (sceneRisk/100)^1.35` 형태의 `sceneStrain`을 만든다. `applyPersonalHistory`는 입력값과 이력에서 레거시 플래그와 값을 수정할 수 있다. `src/utils/scienceEngine.ts#calculateReadiness`, `getAdaptiveBranches`, `computeSceneRisk`, `computeSceneStrain`은 별도의 브라우저 유틸 경로다. 같은 사람의 씬 단위 실제 노출을 저장하거나 추적하는 엔진이 아니다. `firebaseService#getSceneCheckins`는 이미 actor별로 축약된 작품 최신 응답을 읽어 `answers.demandingScene` 문자열을 클라이언트에서 비교하며 루트 활성 화면 호출 근거를 찾지 못했다. |
| 분리된 설계와 프로토타입 | `docs/actorlogy/questionnaire/EXPOSURE_QUESTIONNAIRE_DRAFT.md`, `shared/measurement-registry/master-registry.json`의 `APEX-LOAD-01`은 별도 `APEX-Q-0.1` 0–10 문항이다. `SHOOTING-EXPOSURE-001_v1.3.0.md` 및 Registry PEX는 별도 컨텍스트 연구이며 Morning의 허용 열 문항에 속하지 않는다. `shared/runtime-read-adapter/questionnaire-read-adapter.mjs`는 입력 UI 모델 후보를 검증하는 어댑터다. `chiu-scene-ready/src/lib/{sceneData,scoring}.ts`의 `computeCheckinResult`, `computeSceneReadyScore`는 프로토타입 계산으로 루트 서버의 측정값에 해당하지 않는다. |

`src/constants/governance.ts#GOVERNANCE_FLAGS`는 구형 결정 지표, 색, 순위, 예측성 인사이트 및 내보내기를 비활성화한다. 다만 화면 스타일과 API에 예외적으로 남은 흔적을 함께 검토해야 한다. `TrendsPage`는 실제로 날짜 배열을 받고 체크 기록 리듬을 만들지만 긴 설명에는 종단적 컨디션과 스트레인 해석처럼 읽히는 텍스트가 남아 있다. `docs/actorlogy/shadow-compatibility/LEGACY_COMPOSITE_ISOLATION.md` 및 `write-migration-design/FIELD_MAPPING_PLAN.md`는 legacy `sceneStrain`을 canonical 변환이나 자동 재계산의 대상에서 배제한다. 현재 이름이 비슷한 필드에 첨부해서 재활용할 근거가 없다.

## 5. 재구축에서 유지할 계약과 걷어낼 부채

### 5.1 보존할 핵심 계약

1. **신원·작품·승인 경계.** Firebase Auth UID를 기준으로 서버가 승인 역할과 소속을 다시 확인하며, 배우 간 원본 공유와 다른 작품 접근을 막는다. 배우·운영·관리 역할별 DTO를 최소화한다. `/staff/members`에서 할 수 있는 상호작용과 관리자 권한 변경 절차는 별도의 계약이다. 근거는 `helpers.ts`, `middleware.ts`, `firestore.rules`, `storage.rules`와 `staff.ts`/`admin.ts`다.
2. **동의와 서비스 목적.** `serviceConsent#validateRequiredServiceConsent`처럼 저장 시 원본 동의로 확인한다. 가입 때의 약관, 선택 공유와 민감 입력의 동의를 층별로 설계한다. 앱의 승인 범위는 퍼포먼스 컨디셔닝·바이오피드백이다. 레거시 상세 기록의 업무상 목적과 보존 의무와는 별도다.
3. **측정 정의와 원시값.** AMR/AQD의 버전, 문항 ID, 단위, 범위, 항목별 결측, 선택 지원 조건 및 사용자 답변을 유지한다. Canonical과 레거시 항목의 의미를 암묵 변환하지 않는다. `ASDC-Q-0.1` 10개와 `APEX-Q-0.1` 1개는 서로 다른 데이터 집합이다. `shared/runtime-data-contract`, `docs/actorlogy/runtime-contract/RESPONSE_AND_MISSINGNESS.md`, `docs/actorlogy/measurement/MISSING_CODE_DICTIONARY.md`와 대조한다.
4. **쓰기 불변성과 멱등성.** UID+작품+서버 운영일, 레거시 읽기 호환, 미확정 결과의 검증, scope와 버전의 ACK, 동시 요청 멱등 여부를 보존한다. 변경 가능한 시점은 제출 전 draft, 제출 이후에는 별도의 승인된 정정 모델로 정의한다. `dailyCheckStorageMode`, `dailyCheckCreateOnce`, `dailyCheckContention`, `checkinSubmission#submitDailyCheck`가 근거다.
5. **현장 오프라인.** 최소 기기 부트스트랩, 인증 여부와 동의, UID/작품별 암호화 초안과 큐, 기기·서버 날짜 구분, 가능한 오류와 전송 완료 알림을 보존한다. 기기 재시작, 다른 계정 전환, 처리 중 새 입력, 저장소 훼손 시 뒤늦게 받은 응답으로 다른 답변을 지우지 않아야 한다. `actorBootstrap`, `encryptedActorBootstrap`, `encryptedMorningDraft`, `encryptedQueueStorage`, `useOfflineQueueStore`에 걸친 계약으로 검증한다.
6. **서버 날짜와 관측 시각.** 도메인 `date`와 서버 `createdAt`의 다른 의미를 모델에 남긴다. 씬 컨텍스트를 추후 승인하면 일일 자기보고와 독립된 관측 단위·사전·접근 권한·집계를 먼저 정의한다. 컨디션과 씬 관련 미확정 데이터에서 부상 확률, 촬영 적합 판정이나 순위를 계산하는 규칙을 도입할 근거는 없다. PCI는 `OWNER-DECISION-001` 범위의 문서화·검증과 향후 출시 판단이 구분된다.

### 5.2 폐기하거나 교체할 부채

| 우선 | 대상과 코드 근거 | 교체 기준 |
| --- | --- | --- |
| P0 | API가 Morning 최소 객체를 구형 Green/0/상태로 투영하고 배우별 전체 answers 반환 경로도 존재. `staff.ts`, `mapOperationalCheckin`. | 필요한 역할·필드 단위 DTO를 먼저 설계하고 실제 미제출, 결측, 접근 불가 및 요청 실패를 분리한다. 사용자 언어와 CSS 숨김을 데이터 보호 경계로 쓰는 방식을 걷어낸다. |
| P0 | 같은 폼의 서로 다른 온라인/오프라인 payload 직렬화, body map의 자유 텍스트 우회, 서버 날짜 API의 기기 UTC fallback. `MorningCheckPage#submit`, `getMorningServerDate`, `flushQueue`. | 양쪽에서 사용하는 버전 고정 직렬화 계약을 하나로 두고, 부위 보조 정보의 저장 권한을 결정한다. 날짜의 출처와 미확정 상태를 타입으로 구분한다. |
| P0 | `LegacyCheckinPage`와 `calculateReadiness`, 구식 직접 `firebaseService#saveCheckin`, score/status형 `day_windows` DTO와 레거시 운영 반환부. | 기존 데이터의 읽기 호환이 필요한 경우 격리된 읽기 어댑터를 둔다. 새 앱 정상 흐름에서 새 레거시 레코드, 무의미한 기본값, 직접 SDK 쓰기 보조 경로는 제거 후보로 본다. 실제 보관 데이터의 삭제·재계산은 별도 결정이다. |
| P1 | `getWeeklyCheckins`의 최신 한 행 필터링, UTC 잘라낸 날짜, dashboard/detail/report 전체 목록의 중복 수집. | 운영일 기준 API와 짧은 작품 요약 및 승인된 개별 상세를 구분하고 페이지 범위·분모·정렬을 서버에 명시한다. |
| P1 | 전역 상태 전체 구독, 프로필/설정/부트스트랩의 작품 선택 중복, `firebaseService`의 과도한 책임, 브라우저가 `functions/src/serviceConsent.ts`를 직접 import. | 역할과 사용 사례별 경계, 공통 순수 버전 계약, 좁은 selectors를 둔다. SDK 사용과 사전 검증 책임을 분리하되 취소/동시성 안전과 서버 재검증은 유지한다. |
| P1 | `DailyCheckSubmission.answers`가 구형 타입 중심이라 `submitMorningCheck`, 큐 재전송이 `as unknown as`로 연결, `FirestoreCheckin.metrics` 소비처가 Morning 최소 형태를 구형으로 가정. | `questionnaireVersion` 판별 필드가 있는 요청·저장·응답 union, 파서의 `unknown` 1회 축소, 타입이 다른 체크인의 단순 날짜 조회 projection. 승인 후 `npx tsc --noEmit`과 실제 앱·Functions 프로젝트별 타입 검증을 통과 기준으로 삼는다. |
| P2 | 복수의 전역 CSS와 인라인 스타일, 고정 한국어 Morning, 현재 기록 이상의 해석처럼 읽히는 Trends 카피, 고정색. | Quiet Luxury 토큰을 정리하고 검증된 데이터가 있을 때만 게이지와 라벨을 구성한다. 레드는 지정 의미에만 쓰고 정보는 색 외 표현도 갖춘다. 한국어/영어가 동일한 상태·의미를 전달해야 한다. |
| P2 | `projects`/`productions` 이중 어휘, 호출 근거가 없는 씬 helper와 개발 목업, 별도 프로토타입의 점수·seed 결과. | 제품 코드 경로의 작품 식별자와 측정 단위를 하나로 합의한 뒤 씬 접근을 연결한다. 프로토타입 산출물은 디자인 참고로만 사용하고 샘플 결과가 실제 결과로 표시되는 경로를 제거한다. |

### 5.3 설계 문서 우선순위와 검증 예시

| 근거 묶음 | 이 문서에서 사용한 범위 |
| --- | --- |
| `PRODUCT_SYSTEM.md`, `PROJECT_CONTEXT.md`, `DESIGN.md`, `docs/ssot/FRONTEND_v1.1_SSOT.md`, `plans/` | 제품 목표, 과거 화면·스택·운영 구조의 배경. 과거 Score/Risk UI 설명이 활성 라우트에 있다는 근거로 삼지 않았다. |
| `docs/actorlogy/{spec-manifest.json,CODEX_HANDOFF.md}`, `HUMAN-APPROVAL-001…`, `OWNER-DECISION-001…` | 거버넌스와 승인 상태 역사. 새 라우트/연구 계약의 지원 범위를 현재 소스와 대조. 문서상의 Gate 결과는 현재 클라우드 변경을 증명하지 않는다. |
| `docs/actorlogy/measurement/`, `questionnaire/`, `runtime-contract/`, `shadow-compatibility/`, `write-migration-design/` | 문항·결측·지원 이벤트와 측정의 분리 및 과거 composite 전환 금지의 근거. |
| `docs/actorlogy/actor-morning-check-completion/{CANONICAL_INTAKE_CONTRACT,PARTIAL_DRAFT_CONTRACT,ACTOR_FLOW}.md`, `actor-cold-offline/OFFLINE_BOOTSTRAP_CONTRACT.md` | 현재 Morning의 경량 계약과 보안 수명. 문서에 없는 bodyCondition 노트 합성·기기 날짜 fallback 등은 작업 트리 코드의 관측값으로 별도 표시했다. |
| `docs/actorlogy/daily-check-scoped-identity-corrected-independent-audit/`, `daily-check-scoped-identity-corrected-reconciliation/`, `firebase-pilot-gate-c1c-review/` | 과거 동결·감사 범위와 환경 조건의 근거. 현재 작업 트리 또는 실제 클라우드 동작의 합격 주장에 사용하지 않았다. |

| 재검증 사례 | 기대 결과와 출발점 |
| --- | --- |
| 배우 A가 작품 P의 0점 입력을 저장한 뒤 배우 B로 전환 | A의 초안/큐/본인 기록은 B 화면에서 보이지 않는다. `src/__tests__/actorHistoryPrivacy.test.tsx`, `actorOfflineBootstrap.test.ts`, `encryptedQueueKeySafety.test.ts`부터 확인한다. |
| 지원을 YES에서 NO로 변경하고 제출 | 답변된 시간/노트/부위 상세가 사라지고 서버도 조건 위반 payload를 거절한다. `src/__tests__/morningIntake.test.ts`, `morningCheckClient.test.tsx`, `tests/morning-check.integration.test.ts`를 확인한다. |
| 촬영일 전환 중 오프라인에서 작성 후 복귀 | 다른 날 자동 접수 없이 재검토 상태를 보여준다. 이미 있는 KST 날짜 레코드와 충돌 시 작성 중 초안을 보존한다. `morningQueueDateTransitionAcceptance.test.ts`, `tests/e2e/actor-cold-offline.spec.ts`와 관련 브라우저 테스트를 본다. |
| 동일 배우·작품·일에 중복 네트워크 요청 | 첫 권위 레코드가 한 개만 존재하고 정합성을 가진 ACK를 반환한다. 다른 작품, 구형 슬롯, 모드 전환·오프라인 재시도를 포함한다. `tests/daily-check-identity.integration.test.ts`, `daily-check-rolling.integration.test.ts`, `daily-check-rollout.integration.test.ts`가 시작점이다. |
| 운영자가 날짜만 확인하거나 상세를 연다 | 같은 승인 범위라도 목록 날짜와 원본 답변의 접근 계약을 분리한다. 집계는 KST 날짜와 지정 기간, 실작품 활성 상태를 사용한다. `src/__tests__/staffGateway.test.ts`, `tests/backend.contract.test.ts`, `firestore.rules` 등을 확인한다. |

문서 작성 중 빌드, 테스트, 에뮬레이터, 브라우저 세션 재생, 클라우드 읽기·쓰기는 실행하지 않았다. 위 사례는 현재 테스트 자산을 이용하는 추후 검증 기준이며 이번 실행 결과가 아니다. 저장소에는 수백 개의 역사적 감사 파일이 있다. 이번 문서는 실행 경로와 연결되는 설계·계약을 중심으로 깊게 대조했으며 역사 자료 전수 인증이나 운영 환경 점검을 뜻하지 않는다.
