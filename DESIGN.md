---
name: Actorology_JonyIve_Scientific_Minimalism
colors:
  # ── 무광 실버 알루미늄 & 종이 세라믹 (Light Theme) ──
  bg_canvas_light: "#F5F5F7"       # 깨끗하고 시원한 Satin Silver 알루미늄 본체 색상
  bg_card_light: "#FFFFFF"         # 순수한 백색 종이 레이어
  border_hairline_light: "#E5E5EA" # 정교하고 투명한 0.5px 그리드 구분선
  text_primary_light: "#1D1D1F"    # 깊고 맑은 차콜 블랙 타이포
  text_secondary_light: "#86868B"  # 차분한 스톤 그레이 본문
  text_muted_light: "#AEAEB2"      # 소리 없는 부가 라벨 색상

  # ── 양극산화 옵시디언 블랙 (Dark Theme) ──
  bg_canvas_dark: "#0A0A0C"        # 스튜디오 조명 아래 빛나는 무광 아노다이징 블랙
  bg_card_dark: "#121214"          # 매끄러운 카본-플레이팅 질감의 다크 패널
  border_hairline_dark: "#2C2C2E"  # 반사율이 낮은 어두운 헤어라인 경계선
  text_primary_dark: "#F5F5F7"     # 은은한 오프 화이트 타이포 (지나친 밝기 차이에 의한 눈 피로 방지)
  text_secondary_dark: "#86868B"    # 일관성 있는 스톤 그레이
  text_muted_dark: "#636366"       # 깊게 가라앉은 라벨 색상

  # ── 정밀 지표 신호 (지나친 네온 발광 배제) ──
  signal_stable: "#34D399"         # 안정 (차분한 파스텔 그린)
  signal_watch: "#F59E0B"          # 주의 (따뜻한 호박 앰버)
  signal_focus: "#EF4444"          # 우선확인 (정제된 의학 경고 레드)

  # ── 기능성 하이라이트 (iPod & Watch Accent) ──
  accent_blue: "#0071E3"           # 인터랙션 및 링크용 클린 블루 (Jony Ive의 청록색을 배제하고 스탠다드 정밀 블루)
  accent_metal: "#8E8E93"          # 알루미늄 엣지 반사광

typography:
  # ── 메인 타이포: 뉴트럴 산세리프 폰트 ──
  fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
  
  h1:
    fontSize: "2.0rem"             # 지나치게 거대한 타이틀 배제
    fontWeight: 600
    letterSpacing: "-0.022em"      # 애플 특유의 자간 긴축
    lineHeight: 1.2
  h2:
    fontSize: "1.45rem"
    fontWeight: 600
    letterSpacing: "-0.018em"
  body:
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.55
  data:
    fontSize: "1.6rem"
    fontWeight: 600
    fontVariantNumeric: "tabular-nums" # 수치 변동 시 레이아웃 흔들림 방지
  label:
    fontSize: "0.6875rem"
    fontWeight: 700
    textTransform: "uppercase"
    letterSpacing: "0.05em"

rounded:
  sm: "4px"                        # 스위스 수제 크로노그래프 휠 곡률
  md: "8px"                        # 아이브 제품 모서리의 정교한 라운딩 (r = 8px)
  lg: "12px"                       # 카드 모듈 곡률
  xl: "16px"                       # 메인 화면 모듈
  circular: "9999px"

interaction:
  # ── 물리적 기계 스프링 피드백 ──
  spring:
    stiffness: 180
    damping: 25
    mass: 1.0
  active_scale: "scale(0.98)"      # 누를 때 가볍고 단단하게 들어가는 느낌
---

## 1. 조너선 아이브(Jony Ive)의 디자인 철학 기반 Actorology 재구상

본 문서는 영화/드라마 촬영장에서 배우와 스태프의 건강을 관리하는 **Actorology(CHIU Scene-Ready)**의 사용자 경험(UX)과 시각 사양(UI)에 조너선 아이브의 디자인 제1원칙을 수혈하기 위한 설계 가이드라인입니다.

### ① 기술의 투명성과 친근함 (iMac G3)
* **철학**: "기술이 사용자를 압도하거나 위협해서는 안 된다. 내부 구조를 투명하게 비춰줌으로써 신뢰와 안정감을 제공해야 한다."
* **앱 적용**: Readiness 스코어 다이얼을 누르면 분석 로직의 내부(수면 회복도, 신체 가용도, 마음 긴장도 등의 실제 가중치 및 기여도 분석)가 가볍고 부드럽게 펼쳐지는 **'과학 분석 가중치 세부 정보 레이어'**를 내장합니다. 정보의 숨김이 없는 정직한 경험을 선사합니다.

### ② 기능적 효율성과 3클릭 도달 (iPod)
* **철학**: "사용자가 원하는 정보나 동작까지의 모든 마찰력을 제거해야 한다. 인터렉션 경로의 단순화가 본질이다."
* **앱 적용**: 촬영 당일 오전의 번잡한 콜 타임(Call Time)을 배려해, 데일리 체크인은 단 하나의 흐름선 위에 올라탄 **'부드러운 슬라이딩 스택'** 형식으로 완성합니다. 복잡한 모달이나 이동을 배제하고 물 흐르듯 유기적으로 30초 내에 끝내도록 설계합니다.

### ③ 소프트웨어가 하드웨어가 되는 캔버스 (iPhone & iOS 7)
* **철학**: "화면 내부의 가짜 물리 재질(스큐어모피즘, 나사 장식, 마스킹 테이프 등)은 눈속임이자 정보 전달의 노이즈일 뿐이다. 플랫한 캔버스 위에 콘텐츠(데이터)가 곧 UI가 되어 흐르게 하라."
* **앱 적용**: 기존 다크-인더스트리얼 테마의 금속 나사(`<Screw />`), 거친 인크 스탬프(`<InkStamp />`), 두꺼운 경계선들을 모두 삭제합니다. 얇고 가느다란 0.5px의 헤어라인 dividers와 극도의 뉴트럴 폰트 정렬로만 정보를 전달합니다.

### ④ 보살핌의 기계적 정교함 (Apple Watch)
* **철학**: "내 몸에 닿는 기기는 의료용 검침기처럼 기분 나쁘고 차갑게 소리쳐서는 안 된다. 스위스 시계의 정교한 크로노그래프 휠처럼 극도의 물리적 완성도와 차분한 톤으로 나를 돌보아야 한다."
* **앱 적용**: 시선을 어지럽히는 3구 속도계 다이얼과 바늘을 전면 제거합니다. **1.5px의 가느다란 헤어라인 서클 스코어링**과 기계적으로 정교하게 맞아떨어지는 숫자 레이아웃만 남겨, 건강 지표를 보살핌의 관점에서 차분하게 소화합니다.

### ⑤ 물성의 진정성 (LoveFrom Linn / Leica M)
* **철학**: "금속은 금속답게, 유리는 유리답게 표현되어야 한다. 자연광을 부드럽게 난반사하는 아노다이징 알루미늄 질감과 무광 매트 세라믹 질감을 화면에 입힌다."
* **앱 적용**: 극단적인 다크 보이드 대신, 부드러운 스튜디오 실내광을 반사하는 듯한 **실버 알루미늄 그레이**와 **서리 유리(Frosted Glass) 섀도우**를 입체 레이어로 구현합니다.

---

## 2. 컴포넌트 세부 디자인 가이드

### 1. Cards & Plates (알루미늄 유니바디)
- 다크/라이트 관계없이 카드는 한 덩어리의 알루미늄 블록에서 깎여 나온 듯한 형상을 취합니다.
- 외곽선은 `border: 0.5px solid var(--b-hairline)`으로 매우 미세하고 선명하게 연출합니다.
- 과도한 입체 그라디언트를 금하며, 은은한 서리 유리 오버레이 질감을 위해 `backdrop-filter: blur(16px)`를 사용합니다.

### 2. Score Indicator (헤어라인 링)
- `ScoreRing`은 게이지의 두께를 최소화(1.5px)하여 링 자체가 그래픽적 노이즈가 되지 않도록 만듭니다.
- 중앙의 건강 상태 텍스트(READY, WATCH, FOCUS)는 투명하게 가라앉히고, 수치의 비중을 키웁니다.
- 바늘이나 보조 눈금 마크는 완벽하게 배제합니다.

### 3. Tactile Button (기계식 알루미늄 토글)
- 누르는 행동이 즉각적이고 단단한 반응을 이끌어내도록 CSS active에 `transform: scale(0.98)`과 `transition: all 0.15s cubic-bezier(0.16, 1, 0.3, 1)`을 적용합니다.
- 토글 옵션은 알루미늄 면(Face)이 정밀하게 안쪽으로 가라앉는 미세한 `box-shadow: inset 0 1px 3px rgba(0,0,0,0.15)` 음각 섀도우를 연출합니다.
