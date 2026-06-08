# Project Context: Actorology - CHIU Scene-Ready

Actorology는 영화/드라마 촬영 현장에서 배우와 제작 스태프의 컨디션을 관리하고 부상을 방지하기 위한 **고성능 주관적 컨디션 모니터링 시스템**입니다. 
그 중 **CHIU Scene-Ready** 모듈은 배우가 촬영장에 도착한 직후(Call Time) 약 3초 이내에 자신의 피로도, 통증, 수면, 촬영 강도 등을 빠르게 체크하고 스태프 및 트레이너 대시보드에 실시간으로 공유해 부상 예방 및 연출 조율 등의 현장 의사결정을 돕습니다.

---

## 1. Design & Aesthetic Philosophy
- **Elite Operations (정예 요원 운영 본부) 테마**: 일반적인 의료/병원 애플리케이션 느낌을 지양하고, 군사 작전이나 고급 스포츠 과학의 통제실 느낌을 구현합니다.
- **Tom Sachs & Industrial 기풍**: 크라프트 보드(Cream #F3EFE9) 색상의 플레이트, 굵고 거친 볼드 테두리(#2B2927), 황색 마스킹 테이프 레이블, 모서리의 금속 나사(Screw), 스텐실 기법 및 기계식 암호화 로그 등의 물리적 질감을 살린 프리미엄 다크-인더스트리얼 다이얼로그 디자인을 차용했습니다.
- **Action-Oriented Signal**: 단순히 지표를 시각화하는 것에 머무르지 않고, **"오늘 배우가 어떤 장면을 소화할 수 있는가?"** 및 **"지금 스태프가 무엇을 예방 조치해야 하는가?"**에 대해 구체적인 프로토콜 타일과 대처 조언을 즉시 제공합니다.

---

## 2. Technology Stack

### Frontend Client
- **Core**: React 19, TypeScript, Vite
- **Styling**: Tailwind CSS v4, Lucide React (아이콘)
- **State Management**: Zustand v5
- **Animations**: Framer Motion (부드러운 카드 전환 및 컴포넌트 마이크로 인터랙션)
- **Charts**: Recharts (7일/14일 트렌드 분석용 커스텀 차트)
- **PWA**: `vite-plugin-pwa` (인터넷이 끊긴 오프라인 환경에서도 접속 및 설문 진행 가능)

### Backend Services
- **Firebase Auth**: 이메일/비밀번호 가입 및 익명 로그인 지원
- **Cloud Firestore**: 사용자 프로필(`users`), 통합 일일 체크인(`checkins`) 데이터 및 배우별 체크인 히스토리(`actors/{uid}/day_windows`) 저장
- **Cloud Functions v2**: Node.js 22 + Express 기반 REST API로 구현, `asia-northeast3` 리전에서 구동
- **Firebase Hosting**: 빌드된 React 정적 파일 배포 및 `/api/**` 경로를 Cloud Functions 서버로 포워딩하는 Rewrite 규칙 구성

### Testing & Mocks
- **Vitest**: 유닛 테스트, 연출 시나리오(Ritual E2E Smoke) 테스트 실행
- **MSW (Mock Service Worker) v2**: 개발 및 테스트 환경에서 API 호출 모킹 지원

---

## 3. Core Directory Structure & Key Files

```text
Actorology/
├── functions/                    # Firebase Cloud Functions (백엔드)
│   ├── src/
│   │   ├── index.ts              # Express API 서버, ACWR 계산, 체크인, 트레이너용 관제 엔드포인트
│   │   └── tsconfig.json
│   ├── package.json
│   └── lib/                      # 빌드된 자바스크립트 산출물
├── src/                          # React Frontend (클라이언트)
│   ├── api/
│   │   └── apiClient.ts          # 토큰 자동 주입 및 네트워크 잠금 게이트(Decision A-01.3)가 적용된 커스텀 fetch wrapper
│   ├── components/
│   │   ├── auth/
│   │   │   └── AuthScreen.tsx    # Tom Sachs 인더스트리얼 테마의 로그인/회원가입/경고 카드 화면
│   │   ├── dashboard/
│   │   │   └── TodayDashboard.tsx# Scene-Ready Score Ring 및 부하/회복/긴장 요약 대시보드
│   │   └── ui/                   # Screws, InkStamps 등 디자인 테마용 원자적 UI 요소
│   ├── firebase/
│   │   └── config.ts             # Firebase Client SDK 초기화 및 에뮬레이터 포트 연동
│   ├── i18n/
│   │   └── ...                   # 로컬라이즈 사전 파일
│   ├── routes/                   # 페이지 라우트 컴포넌트
│   │   ├── me/
│   │   │   ├── checkin.tsx       # 배우용 멀티 스텝 모바일 도착 체크인 화면
│   │   │   └── trends.tsx        # 개인 통계 분석 및 시계열 트렌드 차트
│   │   ├── staff/
│   │   │   └── dashboard.tsx     # 트레이너/스태프 전용 전체 배우 상태 실시간 관제판 (Approved 권한 필수)
│   │   └── admin/
│   │       ├── dashboard.tsx     # 신규 가입 대기 회원 승인/반려 제어판
│   │       └── members.tsx       # 멤버 권한 변경 및 프로젝트 매핑 관리
│   ├── services/
│   │   └── firebaseService.ts    # Firestore CRUD 모듈
│   ├── stores/
│   │   ├── useAuthStore.ts       # 인증 상태, 사용자 권한 승인 상태 동기화 및 가입 이메일 사전 검증
│   │   ├── useOfflineQueueStore.ts# 오프라인 데이터 암호화 보관 및 동기화 큐 관리
│   │   └── useSettingsStore.ts   # 언어(KO/EN), 테마 등 글로벌 설정 동기화
│   ├── utils/
│   │   ├── scienceEngine.ts      # CHIU Science Engine v6.0 ( readiness 산출, ACWR 연산, 위험 판단 로직 )
│   │   ├── secureStorage.ts      # WebCrypto API 기반의 로컬 대칭키 암호화(AES-GCM) 유틸리티
│   │   └── storage.ts            # LocalStorage 헬퍼
│   ├── App.tsx                   # 권한(Role)별 라우팅 및 락 스크린 분기
│   ├── main.tsx                  # PWA 서비스 워커 및 MSW 활성화 엔트리
│   └── setupTests.ts             # 테스트 전역 모킹 정의 (Firebase, Crypto, JSDOM)
├── firestore.rules               # Firestore 보안 규칙 (개인정보 접근 및 스태프 권한 격리)
├── firebase.json                 # 에뮬레이터 포트 매핑 (Auth: 9099, Firestore: 8080, Functions: 5001)
├── package.json
└── vite.config.ts
```

---

## 4. Key Architectural Systems & Data Flows

### A. CHIU Science Engine v6.0 (준비도 및 분석 엔진)
- **주관적 다차원 지표**: 심장박동수 변동(HRV) 같은 모바일 센서 데이터 대신, 검증된 스포츠 과학 문헌에 기초하여 8개 도메인의 주관적 상태(Sleep, Wake Readiness, Perceived Recovery, Fatigue, Muscle Soreness, Joint Stiffness, Cognitive Clarity, Mental Tension)를 입력받습니다.
- **다단계 점수 계산 구조**:
  1. **Sleep Recovery (수면 회복)**: 수면 시간, 수면 질, 수면 유지도, 기상 상태의 가중치 합산.
  2. **Body Readiness (신체 준비도)**: 에너지 수준, 회복감, 피로도, 근육통, 관절 뻣뻣함, 통증 강도의 가중치 합산.
  3. **Mental Readiness (심리 준비도)**: 정신 긴장도, 감정 안정성, 집중력의 가중치 합산.
  4. **Strain Reserve (부하 여유도)**: 피로 부담, 수분/영양 상태, 질병 감지 신호를 종합하여 감내 가능한 에너지를 추정.
  5. **Scene Tolerance (장면 대응력)**: 신체/심리 준비도와 부하 여유도를 기반으로 설정된 장면 난이도를 견디는 능력.
- **Veto Penalty (비토 패널티)**: 
  - 감기/몸살 등 질병 신호가 높을 때 (-8점), 불편함 강도가 매우 높을 때 (-7점), 또는 관절 등에 **날카로운 통증(Sharp Pain)**이 감지될 때 **-12점**의 즉각적인 준비도 차감 패널티를 부여해 경고를 활성화합니다.
- **ACWR (Acute-to-Chronic Workload Ratio, 급만성 부하 비율)**:
  - 급성 부하(최근 7일간의 장면 피로도 평균)와 만성 부하(최근 28일간의 장면 피로도 평균)의 비율을 계산합니다.
  - 이 비율이 **1.5 이상**일 경우 부상 위험군(`acwrDanger: true`)으로 진단하여 주황색/빨강색 액션 레벨로 격상하고 주의 플래그를 노출합니다.

### B. 오프라인 보안 큐 시스템 (Offline Security Queue)
- **로컬 보안 암호화**: 네트워크가 단절된 촬영 현장에서 배우가 제출한 민감한 헬스/심리 답변은 그대로 저장되지 않습니다. `useOfflineQueueStore.ts`는 브라우저의 WebCrypto API를 사용하여 **AES-GCM 256비트 대칭키 암호화**를 수행한 뒤, 암호화된 바이트 스트림 형태로 `localStorage`에 임시 적재합니다.
- **자동 플러시**: 네트워크가 복구되면(온라인 상태 감지), 저장된 세션을 안전하게 복호화한 후 파이어베이스 서버로 전송하고 로컬 큐를 비웁니다.
- **게이트웨이 잠금(Multi-layer Network Gate)**: 사용자가 완전히 로그아웃했거나 잠금 상태(`isLocked: true`)일 때는 `apiClient`에서 모든 네트워크 아웃바운드 요청을 즉시 차단(`NETWORK_SHUTDOWN_LOCKED`)하여 메모리 누수 및 오프라인 상태에서의 정보 탈취를 방지합니다.

### C. 로그인 에러 세분화 검증 (이메일 미가입 vs 비밀번호 불일치)
- **도입 배경**: 구글 파이어베이스 Auth는 보안 취약점 예방을 위해 이메일 열거 방지(Email Enumeration Protection)를 기본 활성화하고 있습니다. 이로 인해 가입되지 않은 이메일로 접속을 시도해도 잘못된 비밀번호를 입력한 경우와 동일하게 `auth/invalid-credential` 에러 코드를 반환하여, 사용자에게 항상 "비밀번호가 틀렸습니다"라는 일관된 경고가 발생했었습니다.
- **해결 솔루션**:
  1. 백엔드 Functions 서버의 Express 앱 라우터 최상단(인증 미들웨어 이전)에 `/auth/check-email` POST 엔드포인트를 구현했습니다.
  2. 본 엔드포인트는 내부적으로 Firebase Admin SDK인 `admin.auth().getUserByEmail(email)`을 호출하여 해당 이메일의 가입 여부만을 안전하게 검증합니다.
  3. 프론트엔드 `useAuthStore.ts`의 `signIn` 함수는 파이어베이스의 실제 로그인을 수행하기 직전에 해당 API를 호출하여 가입되지 않은 유저(`exists: false`)로 확인되면 파이어베이스의 기존 에러 규격인 `auth/user-not-found` 코드로 가상의 에러를 즉시 발생시킵니다.
  4. 이를 통해 이메일 열거 필터를 끄지 않고도 로그인 화면에서 **"등록된 계정이 없습니다"**와 **"비밀번호가 틀렸습니다"**라는 알맞은 피드백 카드를 나누어 보여줄 수 있게 되었습니다.

---

## 5. Firebase Security Rules (Firestore)
- `/users/{userId}`: 본인 계정만 프로필 읽기 및 신규 등록 가능. 관리자(Admin) 권한 보유 시에만 다른 사람의 계정 정보 삭제 및 권한(Role/Status) 제어가 허용됩니다.
- `/checkins/{checkinId}`: 승인된 사용자(`status == 'approved'`)만 본인의 체크인 문서를 작성할 수 있으며, 소속된 프로젝트(`productionIds`)에 포함되어 있어야 리드 권한을 얻습니다. 트레이너/스태프 권한을 가진 사용자 역시 승인된 멤버만 관제 리스트를 조회할 수 있습니다.

---

## 6. How to Continue Development (Instructions for GPT Codex / Developers)

### A. 로컬 에뮬레이터 환경 구동
파이어베이스의 모든 인프라(Auth, Firestore, Cloud Functions)가 로컬 에뮬레이터에 세팅되어 있어 인터넷이 없는 환경에서도 풀 스택 테스트가 가능합니다.
1. **에뮬레이터 구동**:
   ```bash
   npm run emulators
   ```
   (Firestore는 `8080` 포트, Auth는 `9099` 포트, Functions는 `5001` 포트에서 실행됩니다.)
2. **프론트엔드 구동 (Vite 개발 서버)**:
   ```bash
   npm run dev
   ```
   (로컬 환경에서 `/api/**` 호출은 Vite Proxy 설정에 의해 `http://127.0.0.1:5001/team-chiu-os/asia-northeast3` 경로의 에뮬레이터 함수 서버로 자동 라우팅됩니다.)

### B. 테스트 실행
새로운 컴포넌트나 비즈니스 로직을 변경했을 때, 아래 명령어로 즉시 전체 유닛 테스트 및 가상 체크인 시나리오 테스트(MSW 및 JSDOM 환경)를 검증합니다.
```bash
npm run test
```
(현재 모든 140개의 테스트 스위트가 깨짐 없이 통과하는 것이 검증된 골든 마스터 상태입니다.)

### C. 주의사항 및 아키텍처 규칙
- **Elite UI 스타일 유지**: 크라프트(Kraft) 판넬 레이아웃, 모서리 나사 컴포넌트(`<Screw />`), 손으로 찍은 듯한 스탬프 요소(`<InkStamp />`) 디자인 가이드를 훼손하지 않아야 합니다.
- **SSOT(Single Source of Truth) 원칙**: 수면 회복 점수, 신체 회복도, ACWR 비율 계산 및 질병 패널티 등 모든 수학적 분석 알고리즘은 프론트엔드와 백엔드가 `src/utils/scienceEngine.ts`에 저장된 공식에 기초해 정확하게 동기화되어 있어야 합니다. 임의의 상수 변경은 지양해야 합니다.
- **네트워크 보안**: 비로그인 상태이거나 `isLocked` 플래그가 참일 때는 아웃바운드 API 요청이 철저히 제한되어야 하며, 로컬 데이터는 반드시 WebCrypto API 대칭키로 감싸 보관해야 합니다.
