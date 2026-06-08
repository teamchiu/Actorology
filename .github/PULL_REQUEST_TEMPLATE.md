# TEAM CHIU OS — Frontend PR Gate Pack (SSOT, Full)
> 이 파일은 SSOT(Frontend v1.1) + QA Deck을 PR 단계에서 강제합니다.  
> **증거(Evidence) 누락 시: 리뷰 시작 불가 / 머지 불가.**

---

# TEMPLATE 1 — T-06 ~ T-09 (Check-in Ritual / Wet-Glove)
> QA Track: C1 / C2 / C3  
> 목적: 30초 Ritual, 64dp, Layout Shift 0, CTA reveal + 대화면 예외

---

## 0) 연결 티켓 / QA 링크 (필수)
- Ticket ID: ☐ T-06 ☐ T-07 ☐ T-08 ☐ T-09 (해당만 체크)
- QA Links: ☐ C1 ☐ C2 ☐ C3 (해당만 체크)

---

## 1) 변경 요약 (1~3줄)
- 무엇을 바꿨는지:
- 왜 필요한지:
- 범위(스코프) 밖(하지 않은 것):

---

## 2) SSOT 준수 선언 (필수 체크)
- [ ] BlockScale5는 `<input type="range">`를 사용하지 않습니다. (SSOT Hard Ban)
- [ ] Haptics는 `onClick`이 아니라 `onPointerDown/touchstart`에서 즉시 트리거합니다. (지연 0)
- [ ] Pain Branch는 **placeholder 공간 예약 + opacity/pointer-events**로만 제어합니다. (Layout Shift 0)
- [ ] CTA는 IntersectionObserver + “스크롤 없음(대화면/폴더블)” 예외를 모두 커버합니다. (CTA 미노출 0)

---

## 3) Ticket별 DoD & Evidence (해당되는 섹션만 작성)

---

## T-06 — BlockScale5 (5단 블록 세로 스택, 64dp) ✅
### DoD (PASS 기준)
- [ ] 모든 블록 hitbox 높이 **최소 64px 이상**입니다. (`min-h-[64px]` 또는 동등)
- [ ] 5단 값은 0/25/50/75/100만 선택 가능합니다.
- [ ] 오터치 방지(Prefer): 선택 직후 200ms debounce가 적용되어 있습니다.

### 코드 위치 (필수)
- 파일: `src/ui/BlockScale5.tsx` (또는 실제 경로)
  - 64dp 관련 라인:
  - debounce 관련 라인(있다면):

### Evidence Required (필수 증거)
- [ ] **Inspector 캡처 1장**: 각 블록 버튼의 computed height(>=64px) 확인
- [ ] **추가 캡처 1장(선택)**: active 상태 ring 표시

**Evidence Links**
- Inspector 캡처 링크:
- (선택) active 상태 캡처 링크:

---

## T-07 — Haptics 즉시 트리거(pointerdown/touchstart) ✅
### DoD (PASS 기준)
- [ ] 입력 발생 시점의 첫 이벤트(`pointerdown` 또는 `touchstart`)에서 햅틱이 실행됩니다.
- [ ] `onClick`에만 의존하지 않습니다.
- [ ] (Prefer) `useHaptics()`로 단일화되어 있어, 향후 네이티브 브릿지로 교체 가능 구조입니다.

### 코드 위치 (필수)
- 파일: `src/hooks/useHaptics.ts`
  - tap/strong 구현 라인:
- 사용처(하나 이상 명시):
  - 예: `src/ui/BlockScale5.tsx` onPointerDown 라인:
  - 예: `src/ui/SubmitRevealCTA.tsx` onPointerDown 라인:

### Evidence Required (필수 증거)
- [ ] **실기기 시연 영상 1개(짧게, 5~10초)**  
  - 입력 터치 → 즉시 햅틱 반응(지연 체감 불가)
- [ ] **코드 캡처 1장**: onPointerDown에서 haptics 호출 라인

**Evidence Links**
- 실기기 시연 영상 링크:
- 코드 캡처 링크:

---

## T-08 — Pain Branch Placeholder + Fade-in (Layout Shift 0) ✅
### DoD (PASS 기준)
- [ ] Pain Branch 컨테이너는 **항상 DOM에 존재**하며, 조건에 따라 `opacity`/`pointer-events`로만 제어합니다.
- [ ] 레이아웃 시프트(Layout Shift)가 0이어야 합니다.
- [ ] placeholder 높이는 고정값(예: `height: 220`) 또는 동등한 방식으로 **공간이 사전 예약**되어야 합니다.
- [ ] (Prefer) transition은 150~250ms 내로 제한합니다.

### 코드 위치 (필수)
- 페이지:
  - `src/routes/me/checkin.tsx` Pain Branch section 라인:
- 스타일 포인트:
  - `height` 예약 라인:
  - `opacity/pointerEvents` 제어 라인:
  - `transition` 라인:

### Evidence Required (필수 증거)
- [ ] **60fps 화면 녹화(필수)**  
  - Pain 40 이상 선택 순간에 화면이 “덜컹/점프”하지 않고 fade-in만 발생해야 함
- [ ] **코드 캡처 1장(필수)**: placeholder+opacity 제어 라인

**촬영 가이드(필수 준수)**
- 화면 중간쯤 스크롤한 상태에서 Pain을 40 이상으로 바꾸세요.
- 영상은 “손가락 + 화면”이 함께 보이게 촬영하세요(오터치/점프 증명).

**Evidence Links**
- 60fps 영상 링크:
- 코드 캡처 링크:

---

## T-09 — CTA Reveal (IntersectionObserver + 대화면 예외 + Safe Zone) ✅
### DoD (PASS 기준)
- [ ] CTA는 폼 하단 도달 시에만 reveal됩니다(IntersectionObserver).
- [ ] **스크롤이 없는 대화면/폴더블**에서는 CTA가 즉시 표시됩니다.  
  - 조건 예: `document.body.scrollHeight <= window.innerHeight + ε`
- [ ] CTA는 Safe Zone을 확보하여 palm 오터치 위험이 최소화됩니다.
- [ ] 어떤 기기에서도 “CTA 미노출” 버그가 존재하면 FAIL입니다.

### 코드 위치 (필수)
- 파일: `src/ui/SubmitRevealCTA.tsx`
  - no-scroll 예외 처리 라인:
  - IntersectionObserver 라인:
  - Safe Zone padding 라인:

### Evidence Required (필수 증거)
- [ ] **일반 폰(스크롤 있음)**: 하단 도달 → CTA reveal 영상 1개
- [ ] **대화면(스크롤 없음)**: 즉시 CTA 노출 캡처/영상 1개
- [ ] **코드 캡처 1장**: no-scroll 예외 처리 부분

**촬영 가이드**
- 일반 폰: 스크롤 내려 sentinel이 보일 때 CTA가 올라오는 장면 포함
- 대화면: 초기 로딩 직후 CTA가 이미 보이는 화면 캡처

**Evidence Links**
- 일반 폰 reveal 영상 링크:
- 대화면 즉시 노출 증거 링크:
- 코드 캡처 링크:

---

## 4) Track C 통합 PASS 선언(최종)
- [ ] C1(30초): 장갑 환경에서 체크인 흐름이 30초 내 완료 가능(리뷰어가 확인 가능한 근거 제출)
- [ ] C2(64dp): Inspector 증거 첨부 완료
- [ ] C3(Layout Shift 0): 60fps 영상 증거 첨부 완료

---

## 5) 리스크/회귀(선택)
- 회귀 가능성:
- 대응(테스트/가드):

---

---

# TEMPLATE 2 — T-10 ~ T-12 (Today / Override / Video Safety)
> QA Track: A3 / A5 / C4 / C5 / C6  
> 목적: Allow-list DTO 강제, Override 1탭 + Bleed 0, 오디오 폭탄 0

---

## 0) 연결 티켓 / QA 링크 (필수)
- Ticket ID: ☐ T-10 ☐ T-11 ☐ T-12 (해당만 체크)
- QA Links: ☐ A3 ☐ A5 ☐ C4 ☐ C5 ☐ C6 (해당만 체크)

---

## 1) 변경 요약 (1~3줄)
- 무엇을 바꿨는지:
- 왜 필요한지:
- 범위(스코프) 밖(하지 않은 것):

---

## 2) SSOT 준수 선언 (필수 체크)
- [ ] Today 화면은 **서버 Allow-list DTO만 렌더링**하며, 클라이언트가 점수/상태를 추정 계산하지 않습니다. (Dumb Client)
- [ ] 금지 키(participants/headcount/project_avg/rank/scene_id 등)는 **키 자체가 존재하면 FAIL**입니다. (null도 금지)
- [ ] Override 진입은 **Context Fat-card 전체 1탭**입니다. 작은 링크/아이콘 의존 금지.
- [ ] Override는 **actor/day 단독**이며, 타 배우 Strain에 0% 영향(A5)을 반드시 증명합니다.
- [ ] Video 모달은 **Muted Autoplay ON + CC ON**이 기본값입니다. (오디오 폭탄 0)
- [ ] 배우 UI에 **RED/위험/부상/경고** 단어/색상 직접 노출 0입니다.

---

## 3) Ticket별 DoD & Evidence (해당되는 섹션만 작성)

---

## T-10 — Today 렌더: Ambient Glow + Allow-list DTO ✅ (QA: A3, C6)
### DoD (PASS 기준)
- [ ] Today는 `/api/me/today` 응답 **Allow-list DTO만** 사용합니다.
- [ ] 응답 JSON에 금지 키가 **단 1개라도 존재하면 FAIL**(null 포함).
- [ ] UI 텍스트에서 금지어(RED/위험/부상/경고) 노출 0.
- [ ] 상태 표현은 OK/Watch/Focus만.

### 코드 위치 (필수)
- Today 페이지/컴포넌트:
  - 파일: `src/routes/me/today.tsx` 또는 실제 경로:
  - Today 렌더 진입부 라인:
- DTO 매핑/렌더 핵심:
  - allow-list 필드 참조 라인:
- (있다면) Ambient Glow 컴포넌트:
  - 파일/라인:

### Evidence Required (필수 증거)
- [ ] **DevTools Network 캡처 1세트**  
  - `/api/me/today` 응답 JSON 전문(또는 저장 파일) + 금지 키 검색 0 hits
- [ ] **금지 키 Double-check 캡처 1장**  
  - 검색 키워드 예: `participants`, `headcount`, `project_avg`, `rank`, `scene_id`
- [ ] **금지어 정규식 검색 결과 0건 캡처 1장**  
  - 정규식 예: `/RED|위험|부상|경고/i`

**Evidence Links**
- Today 응답 JSON 전문(또는 캡처) 링크:
- 금지 키 검색 0 hits 캡처 링크:
- 금지어 검색 0건 캡처 링크:

---

## T-11 — Override 1탭(Fat-card) + Bleed 0 ✅ (QA: C4, A5)
### DoD (PASS 기준)
- [ ] Today의 Context 영역은 **카드 전체가 탭 가능**(1탭)하며, 작은 링크/텍스트 타겟을 요구하지 않습니다.
- [ ] Override 제출은 `/api/me/override`로만 전송됩니다.
- [ ] Override 적용 후 **본인 Today(Strain)**만 변경될 수 있으며,
- [ ] 동일 씬 참여 **타 배우 B의 Strain은 0% 변동**임을 증명해야 합니다(A5).

### 코드 위치 (필수)
- Fat-card 탭 영역:
  - 파일/라인: (onClick/onPointerDown 바인딩 위치)
- Override API 호출:
  - 파일/라인:
- Override 모달:
  - 파일/라인:

### Evidence Required (필수 증거)
- [ ] **1탭 진입 시연 영상 1개(5~10초)**  
  - “카드 빈 여백” 탭 → 모달 즉시 오픈
- [ ] **Override 요청/응답 Network 캡처 1장**  
  - `/api/me/override` 호출 성공 확인
- [ ] **Bleed 0 증명(필수)**  
  - A 전/후 + B 전/후 payload 캡처(또는 비교 로그)

**촬영/캡처 가이드**
- 1탭 영상은 “손가락 + 화면”이 같이 보이게 촬영
- Bleed 0은 A/B 각각 “전/후” 비교 가능하게 캡처(4장 권장)

**Evidence Links**
- 1탭 시연 영상 링크:
- override Network 캡처 링크:
- Bleed 0 (A 전/후) 링크:
- Bleed 0 (B 전/후) 링크:

---

## T-12 — Video 모달: Muted Autoplay + CC ON (오디오 폭탄 0) ✅ (QA: C5)
### DoD (PASS 기준)
- [ ] Today의 루틴/코치 영상은 썸네일 카드 기반이며 탭 시 모달로 열립니다.
- [ ] 모달 오픈 즉시:
  - **Muted autoplay = true (강제)**
  - **CC(자막) = ON (기본)**
- [ ] 기기 볼륨이 MAX여도 **소리가 절대 나면 안 됩니다**(오디오 폭탄 0).

### 코드 위치 (필수)
- Video 모달 컴포넌트:
  - 파일/라인:
- video/플레이어 설정:
  - muted/autoplay 강제 라인:
  - CC 기본 ON 로직 라인:

### Evidence Required (필수 증거)
- [ ] **볼륨 MAX 상태 시연 영상 1개(필수)**  
  - 볼륨 HUD가 영상 초반에 보이게 → 썸네일 탭 → 모달 자동 재생 → 소리 0 + CC ON 확인
- [ ] **모달 화면 캡처 1장(필수)**  
  - muted 상태 UI 표시 + CC ON 표시가 보이도록
- [ ] **코드 캡처 1장(필수)**  
  - muted/autoplay/CC 기본값 강제 라인

**촬영 가이드(필수 준수)**
- 영상 시작 1초 내 “볼륨 MAX HUD” 노출
- 모달 오픈 직후 2초 이상 유지(소리 0 증명)

**Evidence Links**
- 볼륨 MAX 시연 영상 링크:
- 모달 캡처 링크:
- 코드 캡처 링크:

---

## 4) Track A/C 통합 PASS 선언(최종)
- [ ] A3: Allow-list DTO 검증 증거 제출 완료(금지 키 0)
- [ ] A5: Override Bleed 0 증거 제출 완료
- [ ] C4: Override 1탭 진입 증거 제출 완료
- [ ] C5: 오디오 폭탄 0 증거 제출 완료
- [ ] C6: 금지어 0 증거 제출 완료

---

## 5) 리스크/회귀(선택)
- 회귀 가능성:
- 대응(테스트/가드):

---

---

# TEMPLATE 3 — T-13 ~ T-14 (Trends Read-only / Timeline Sterility)
> QA Track: A6 / C6  
> 목적: Trends 차트 read-only + 타임라인 무균화(본인 참여만, B팀 이벤트 0)

---

## 0) 연결 티켓 / QA 링크 (필수)
- Ticket ID: ☐ T-13 ☐ T-14 (해당만 체크)
- QA Links: ☐ A6 ☐ C6 (해당만 체크)

---

## 1) 변경 요약 (1~3줄)
- 무엇을 바꿨는지:
- 왜 필요한지:
- 범위(스코프) 밖(하지 않은 것):

---

## 2) SSOT 준수 선언 (필수 체크)
- [ ] Trends는 **서버 Allow-list DTO만 렌더링**하며, 클라이언트가 임의로 데이터를 가공하거나 추정하지 않습니다.
- [ ] Trends 차트는 완전한 Read-only 상태입니다. (툴팁/스크러빙/핀포인트 등 인터랙션 0)
- [ ] Timeline List는 서버가 필터링한 "본인 참여 이벤트만" 출력합니다.  
  (프론트엔드 단의 후처리 필터링 로직은 보안 결함으로 간주하여 금지합니다.)
- [ ] 모든 시각 요소에서 RED/위험/부상/경고 단어 노출이 0임을 확인했습니다.

---

## 3) Ticket별 DoD & Evidence (해당되는 섹션만 작성)

---

## T-13 — Trends Sparkline Read-only 강제 ✅ (QA: C6)
### DoD (PASS 기준)
- [ ] 차트 영역 터치/드래그/길게누르기/문지르기 시 툴팁/값 고정/포인터 등 반응이 전혀 없습니다.
- [ ] pointer-events: none 또는 이벤트 핸들러 완전 제거로 인터랙션을 물리적으로 차단했습니다.
- [ ] 차트는 오직 추세(Sparkline) 시각물로만 기능합니다.

### 코드 위치 (필수)
- 파일/라인 (예: `src/routes/me/trends.tsx`):
- 인터랙션 차단 방식 (CSS/JS):

### Evidence Required (필수 증거)
- [ ] **스크러빙 무반응 화면 녹화 1개(5~10초)**  
  - 손가락으로 차트를 강하게 문질러도 툴팁/반응 0
- [ ] **코드 캡처 1장**  
  - pointer-events: none 또는 이벤트 핸들러 없음 증명

**촬영 가이드(필수 준수)**
- 영상은 “손가락 + 화면”이 함께 보이게 촬영
- 차트 영역을 3회 이상 문지르기(좌우 2회 + 상하 1회)

**Evidence Links**
- 시연 영상 링크:
- 코드 캡처 링크:

---

## T-14 — Timeline List 무균화(서버 의존) ✅ (QA: A6)
### DoD (PASS 기준) — Zero-Tolerance
- [ ] `/api/me/trends` 응답의 `timeline_list`를 그대로 렌더링하며, 추가 씬/참여자 데이터를 로드하지 않습니다.
- [ ] B팀 또는 타 배우의 씬 이벤트 유출이 0이어야 합니다.
- [ ] 프론트엔드 소스코드 내에 “타 팀 이벤트 필터링”을 위한 if/filter 등의 조건문이 존재하지 않습니다(서버 의존성 확인).

### 코드 위치 (필수)
- Timeline 렌더링 로직 (파일/라인):
- API 응답 바인딩 부분 (파일/라인):
- (금지) 클라이언트 필터링 로직 없음 근거(검색 결과/코드):

### Evidence Required (필수 증거) — 핵심
- [ ] **API 필터링 결과 캡처 1세트(필수)**  
  - DevTools Network에서 `/api/me/trends` 응답 JSON의 `timeline_list` 부분 캡처
- [ ] **B팀 이벤트 0건 증명(필수)**  
  - 응답 데이터에서 “B팀/B Team/내부 라벨” 키워드 검색 0 hits 캡처
- [ ] **서버 필터링 의존 증명(필수)**  
  - MSW handlers 또는 Contract Schema에서 timeline_list가 이미 필터링된 형태로 내려옴을 캡처

**촬영/캡처 가이드(필수 준수)**
- “A팀과 B팀이 동시에 촬영” 테스트 데이터(또는 mock) 사용
- 캡처는 window_id와 이벤트 문자열이 같이 보이게

**Evidence Links**
- API 응답 JSON 캡처 링크:
- B팀 이벤트 검색 0건 결과 링크:
- 서버 의존 증명(Schema/Mock) 링크:

---

## 4) Track A/E 통합 PASS 선언(최종)
- [ ] A6: Timeline Sterility(본인 참여 씬만 노출) 증거 확인 완료
- [ ] C6: Trends 인터랙션 0(Read-only) 증거 확인 완료

---

## 5) 리스크/회귀(선택)
- 특이사항:
- 대응 방안:
