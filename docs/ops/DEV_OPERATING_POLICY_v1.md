# TEAM CHIU OS — Dev Operating Policy v1
SSOT · Frozen · Evidence-first · Zero-Trust

> **원칙:** Evidence가 없으면 구현이 맞아도 FAIL.  
> **목표:** PR 단계에서 SSOT/QA 덱을 강제해, 보안 누수·운영 사고·일정 지연을 원천 차단한다.

---

## 0. SSOT 파일 (변경 통제)

### 0.1 SSOT 목록 (필수)
아래 파일은 “단일 진실 공급원(SSOT)”이며, 팀 운영의 기준이다.

- PR 게이트: `.github/PULL_REQUEST_TEMPLATE.md` (T-06~T-14 Full Gate)
- 증거 규정: `docs/qa/PASS_EVIDENCE_GUIDEBOOK.md`
- 프론트 SSOT: `docs/ssot/FRONTEND_v1.1_SSOT.md`

### 0.2 변경 원칙 (Must)
- SSOT 파일 수정은 **반드시 전용 티켓**으로만 수행한다. (예: `T-SSOT-EDIT`)
- 일반 기능 PR에서 SSOT 파일을 “겸사겸사” 수정하면 즉시 반려한다.
- SSOT 수정 PR은 변경 사유/영향 범위/대체안/리스크를 명시해야 **한다**.

---

## 1. 브랜치 네이밍 규칙 (Must)

### 1.1 포맷
`<type>/<ticket-id>__<short-title>`

### 1.2 type 정의
- `feat` 기능
- `fix` 버그
- `chore` 설정/빌드/문서
- `sec` 보안/프라이버시 관련 (우선 리뷰 대상)
- `qa` 테스트/증거/계약검증

### 1.3 예시
- `feat/T-08__pain-branch-placeholder`
- `sec/T-11__override-bleed-zero`
- `qa/T-10__allowlist-contract-tests`
- `chore/T-PR-LOCK__freeze-pr-gates`

---

## 2. 커밋 메시지 규칙 (Must)

### 2.1 포맷 (Conventional Commits + 티켓 강제)
`<type>(<scope>): <summary> [<ticket>]`

### 2.2 scope 예시
- `checkin`, `today`, `trends`, `security`, `api`, `docs`, `qa`, `build`

### 2.3 예시
- `feat(checkin): add BlockScale5 64dp stack [T-06]`
- `fix(checkin): prevent layout shift with reserved placeholder [T-08]`
- `sec(security): lock network when isLocked=true [T-02]`
- `qa(api): enforce allow-list DTO schema tests [T-10]`
- `chore(docs): freeze PASS evidence guidebook [T-SSOT-EDIT]`

### 2.4 강제 규칙
- PR이 여러 커밋이어도 **최소 1개 커밋에 티켓 태그**가 포함되어야 한다.
- 티켓 태그가 없는 PR은 “추적 불가”로 간주하고 리뷰를 시작하지 않는다.

---

## 3. PR 제목 규칙 (Must)

### 3.1 포맷
`[T-XX] <short-title> (QA: <ids>)`

### 3.2 예시
- `[T-08] Pain branch placeholder + fade-in (QA: C3)`
- `[T-10] Today allow-list DTO rendering (QA: A3,C6)`
- `[T-14] Timeline sterility server-only (QA: A6)`

---

## 4. PR 템플릿 사용 규칙 (Must)

### 4.1 사용 강제
- PR 생성 시 `.github/PULL_REQUEST_TEMPLATE.md` 템플릿을 반드시 사용한다.
- 해당 티켓 섹션의 DoD 체크박스/코드 위치/Evidence Links가 채워지지 않으면 **리뷰를 시작하지 않는다**.

### 4.2 Evidence Links 강제
- Evidence Links가 비어 있으면 PR 상태를 `In Review`로 변경할 수 없다.
- “나중에 붙이겠다”는 금지한다. Evidence 없는 PR은 DoD 미충족이다.

### 4.3 Quick View 규칙 (Prefer)
- PR 본문 상단 Quick View는 **최대 2개**만 둔다.
- 나머지는 “Full Folder 링크”로 제공한다.

---

## 5. Evidence 저장/관리 규칙 (Must)

### 5.1 저장 위치 (팀에서 1개로 통일)
다음 중 하나로 통일한다. (혼용 금지)

- Repo 내: `/evidence/<TICKET_ID>/...` (민감정보/용량 정책 허용 시)
- 외부: Google Drive 또는 Notion 또는 Jira 첨부 (중 1개로 통일)

### 5.2 파일명 규칙 (절대)
`T-XX__QA-YY__<platform>__<type>__v1.ext`

예:
- `T-01__QA-A8__iOS__video__v1.mov`
- `T-10__QA-A3__Chrome__json__v1.txt`
- `T-08__QA-C3__iPhone__60fps__v1.mp4`

### 5.3 권한 규칙 (즉시 BLOCKED)
- 링크 클릭 시 “권한 요청”이 뜨면 즉시 `BLOCKED` 처리한다.
- PR 제출 전 **시크릿 창에서 링크를 열어** 권한 요청이 없는지 확인한다.

---

## 6. 리뷰/머지 게이트 (DoD = Merge Condition)

### 6.1 머지 조건 (Must)
다음 조건을 모두 만족해야 머지 가능하다.

- 템플릿 DoD 체크박스가 **모두 체크**
- 요구된 Evidence Links가 **모두 존재**
- (해당 시) Contract Tests(A3/A7) 통과
- (해당 시) 금지어(RED/위험/부상/경고) 0 증명

### 6.2 보안/프라이버시 PR 우선순위 (Prefer)
- `sec/*` 브랜치 또는 T-10~T-14 관련 PR은 우선 리뷰한다.
- 가능하면 **2인 리뷰**(최소 1명은 레드팀 관점)로 운영한다.

---

## 7. 릴리즈 규칙 (Release Gate)

### 7.1 릴리즈 승인 조건 (Must)
QA 덱 핵심 항목이 “증거 포함 PASS”인 빌드만 배포한다.

- 최소 필수: A3 / A5 / A6 / C1 / C2 / C3 / D1~D3
- 하나라도 FAIL/BLOCKED면 릴리즈 금지

### 7.2 태그/노트 (Must)
- 릴리즈 태그 예: `release/v0.1.0`
- 릴리즈 노트에는 다음을 반드시 포함:
  - 포함된 티켓 목록
  - PASS Evidence 폴더(또는 문서) 링크
  - 중요한 보안/동작 변경 요약

---

## 8. BLOCKED/반려 기준 (Audit-ready)

다음 중 하나라도 해당되면 리뷰어는 내용 확인 없이 즉시 `BLOCKED/반려`할 수 있다.

1) 손가락이 보이지 않아 1탭/무반응/즉시 반응 판정 불가  
2) 30fps 이하 영상으로 Layout Shift 판정 불가  
3) API 캡처만 있고 `.txt` 전문이 없어 키워드 검색 불가  
4) 링크 권한 요청 발생  
5) 파일명 규칙 불일치로 증거 추적 불가  

---

## 9. 팀 공표문 (한 문장)

> TEAM CHIU OS는 **Evidence가 없으면 구현이 맞아도 FAIL**이며, SSOT 게이트를 통과한 PR만 머지/배포한다.
