[TEAM CHIU OS] HANDOFF PACKET v1

Private · Zero-Trust · Luxury Ritual · Wearable-free · SSOT Frozen

0. 프로젝트 최종 목표(Goal)

TEAM CHIU OS는 촬영 현장에서 배우가 1일 1회(콜타임/대기시간) 30초 안에 체크인(설문)하고, Team CHIU만 그 데이터를 확인/분석해 **오늘 상태 신호(OK/Watch/Focus)**와 개인화 인사이트/루틴을 제공하는 웨어러블 없이도 WHOOP/Oura 감성을 최대한 근접 구현한 앱/웹(PWA)이다.

핵심 운영 조건
	•	배우-배우 간 0% 열람(절대 격리)
	•	제작진 대시보드 제외(= Team CHIU + 배우만)
	•	의료 진단/치료/예측 문구 금지(법적/운영 안전성)
	•	Nocebo 방지: 배우 UI에서 “RED/위험/부상/경고” 직접 표현 금지
	•	배우 UI 라벨: OK / Watch / Focus만 허용

⸻

1. SSOT(단일 진실 공급원) — 절대 준수

1.1 프라이버시/보안(Non-negotiables)
	•	Actor-to-Actor 0% Visibility
	•	배우는 다른 배우의 존재/이름/목록/검색/집계(평균, 총원)/랭킹/퍼센타일/participants를 어떤 방식으로도 알 수 없다.
	•	허용 라우트: /me/checkin, /me/today, /me/trends, /me/settings만.
	•	응답 DTO Allow-list 강제: 허용된 키 외 1개라도 존재하면 FAIL(null도 금지)
	•	금지 키: participants, headcount, project_avg, rank, scene_id 등
	•	에러 무균화(Sterile Error): 모든 4xx/5xx는 오직 {error_code, message, request_id}

1.2 시간축(Dynamic Day Window)
	•	하루는 자정 기준이 아니라 콜타임 기준 롤링 윈도우
	•	기본: [calltime-12h, calltime+12h]
	•	클라이언트 시간이 아닌 서버 권위로 window_id 생성

1.3 프론트 보안(Zero-trust UX)
	•	0초 Privacy Shield: OS 앱 스위처/탭 전환 시 즉시 화면 가리기
	•	index.html에 root 이전 DOM으로 존재해야 함(React state 금지)
	•	Auto-lock 5분: 백그라운드 5분 경과 시 잠금
	•	Locked = Network 0
	•	잠금 상태에서 fetch/query/mutation/flush 절대 금지
	•	오프라인 큐: 암호화 저장(진짜 암호화, 인코딩 금지) + 잠금 시 decrypt/flush 0

⸻

2. 현재까지 구현 완료 범위(바이브코딩 결과)

“프론트 SSOT-PASS”까지 통과했고, “백엔드/에뮬레이터”는 Java 부족으로 VERIFY만 막힘.

2.1 프론트엔드(IMPLEMENT-4 + 4.1 완료, SSOT-PASS)

구현됨:
	•	Tailwind 적용
	•	React Router 적용(허용 라우트만)
	•	MSW(DEV 토글) 적용
	•	Vitest + Ajv(추가 키 차단: additionalProperties:false) 계약 테스트 레일 GREEN
	•	금지어(RED/위험/부상/경고) 스캔 테스트 GREEN

보안/UX 구현(핵심):
	•	index.html에 0초 Privacy Shield DOM 선적재
	•	privacyShield.ts 바닐라 DOM 토글
	•	useAppLifecycle.ts에서 visibilitychange/blur/pagehide 처리 + Auto-lock 타이머
	•	useAuthStore.ts isLocked 상태
	•	apiClient.ts locked이면 즉시 NETWORK_SHUTDOWN_LOCKED throw
	•	오프라인 큐: WebCrypto AES-GCM 기반 “암호화 at-rest” 완료
	•	Unlock UI(최소 PIN/Bypass) 존재 → Unlock 전까지 Shield 유지

/me/checkin v0.2:
	•	슬라이더 금지, 5단 블록 세로 스택(64dp)
	•	통증 브랜치: placeholder 높이 예약(예: 220px) + opacity/pointer-events fade-in → Layout shift 0
	•	CTA Reveal: IntersectionObserver + 대화면(no-scroll) 예외 + safe zone
	•	입력은 onPointerDown에서 햅틱 트리거(지연 0)

/me/today, /me/trends는 최소 스켈레톤/렌더 레일 기반(추후 고급화 대상)

2.2 SSOT 운영 레일(문서/게이트)
	•	docs/ops/DEV_OPERATING_POLICY_v1.md (팀 운영 헌법) 작성/동결
	•	docs/qa/PASS_EVIDENCE_GUIDEBOOK.md (증거 촬영/캡처 규정) 작성/동결
	•	.github/PULL_REQUEST_TEMPLATE.md (T-06~T-14 PR Gate Pack) 작성/동결
	•	README.md 최상단 Frozen Copy 삽입:
	•	“No Evidence → No Review / No Merge”

2.3 백엔드(IMPLEMENT-5/6 코드 생성 완료, VERIFY만 BLOCKED)

구현됨(코드/구성):
	•	.firebaserc : teamchiu-dev
	•	firebase.json : functions+firestore emulator ports
	•	firestore.rules : deny-all (클라이언트 직접 접근 차단)
	•	functions/ TypeScript scaffold + Express https function api
	•	세션 바인딩: x-demo-uid 헤더로 actorId 결정
	•	actor_id 파라미터가 와도 무시
	•	엔드포인트 설계:
	•	GET /api/me/window
	•	POST /api/me/checkin
	•	GET /api/me/today
	•	stubs: /api/me/trends, /api/me/override
	•	strict validation(5-zone), deterministic score engine(sleep/recovery/strain)
	•	error middleware: sterile 에러만 반환

BLOCKED 원인:
	•	Firestore Emulator 실행에 Java 필요
	•	firebase emulators:start --only firestore,functions 실행 시
	•	“java -version”이 없어서 중단됨

⸻

3. 로컬 실행 방법(다음 사람이 그대로 따라 하면 됨)

3.1 프론트(MSW 모드)

npm install
npm test
npm run dev

3.2 백엔드(에뮬레이터 + real 연결) — 현재 BLOCKED
	1.	Java 17 설치 후 확인:

java -version

	2.	에뮬레이터 실행:

npm run emulators

	3.	프론트를 real backend로 실행:

npm run dev:real

	4.	HTTP 검증(세션 헤더 x-demo-uid):

Invoke-RestMethod -Method GET -Uri "http://127.0.0.1:5001/teamchiu-dev/asia-northeast3/api/api/me/window" -Headers @{ "x-demo-uid" = "user123" }

Invoke-RestMethod -Method POST -Uri "http://127.0.0.1:5001/teamchiu-dev/asia-northeast3/api/api/me/checkin" -Headers @{ "x-demo-uid"="user123"; "Content-Type"="application/json" } -Body '{"window_id":"win_test2","sleep_quality":75,"sleep_duration_bucket":"H6_7","fatigue":25,"soreness":0,"pain":0,"clarity":100}'

Invoke-RestMethod -Method GET -Uri "http://127.0.0.1:5001/teamchiu-dev/asia-northeast3/api/api/me/today" -Headers @{ "x-demo-uid"="user123" }

# sterile 401 proof (no header)
Invoke-RestMethod -Method GET -Uri "http://127.0.0.1:5001/teamchiu-dev/asia-northeast3/api/api/me/today" -SkipHttpErrorCheck

⸻

4. 남은 작업(우선순위 Top)

P0 — BLOCKER 해제(필수)
	•	Windows에 Java 17 설치(Temurin 권장)
	•	java -version 정상
	•	npm run emulators 성공 → HTTP 증명 완료

P1 — “진짜 운영용”으로 확장(다음 스프린트)
	•	Auth: x-demo-uid → Firebase Auth(커스텀 클레임 role/projectId)로 전환
	•	Firestore Rules: actor는 /actors/{actorId}만, staff는 project-scope(Team CHIU)
	•	/me/today UI 고급화: Ambient Glow, Fat-card override, muted autoplay+CC
	•	/me/trends read-only + timeline sterililty server-only(프론트 필터링 금지)
	•	CI: backend contract tests(응답 DTO allow-list 회귀 방지)

P2 — 실제 현장 적용 UX(고급 디자인)
	•	Google Stitch 등으로 UI 시각 완성도 강화(Quiet Luxury)
	•	모션/햅틱/레이아웃 시프트 0 유지
	•	“증거 수집(PASS Evidence)” 운영 루틴 적용

⸻

5. 핵심 파일/폴더 맵(인수인계용)
	•	SSOT/운영
	•	docs/ops/DEV_OPERATING_POLICY_v1.md
	•	docs/qa/PASS_EVIDENCE_GUIDEBOOK.md
	•	.github/PULL_REQUEST_TEMPLATE.md
	•	docs/ssot/FRONTEND_v1.1_SSOT.md
	•	프론트(보안/UX)
	•	index.html (privacy shield)
	•	src/utils/privacyShield.ts
	•	src/hooks/useAppLifecycle.ts
	•	src/stores/useAuthStore.ts
	•	src/api/apiClient.ts
	•	src/utils/secureStorage.ts (AES-GCM)
	•	src/stores/useOfflineQueueStore.ts
	•	src/ui/BlockScale5.tsx
	•	src/ui/SubmitRevealCTA.tsx
	•	src/routes/me/checkin.tsx
	•	계약 테스트
	•	src/schema/apiContract.json
	•	src/__tests__/apiContract.test.ts
	•	src/__tests__/secure.test.ts
	•	백엔드/에뮬레이터
	•	.firebaserc, firebase.json, firestore.rules
	•	functions/src/index.ts (Express app + endpoints)

⸻

6. “PASS” 판정 기준(다음 사람이 목표로 삼아야 하는 체크리스트)
	•	Java 설치 완료 → Firestore Emulator 기동
	•	/api/me/window, /checkin, /today HTTP로 200 OK 증명
	•	헤더 없을 때 401이 sterile format만 반환
	•	응답 JSON에 금지 키 0(추가 키 0)
	•	npm test GREEN 유지
	•	잠금 상태에서 network 0 + queue decrypt/flush 0 증명
