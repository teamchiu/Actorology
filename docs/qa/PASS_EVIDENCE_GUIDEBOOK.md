# 📚 [TEAM CHIU OS] PASS Evidence Guidebook v1 (SSOT, Frozen)

> **✅ 원칙: 증거가 없으면 구현이 맞아도 FAIL.**
> **🎯 목표:** 리뷰어가 60초 안에 PASS/FAIL을 확정할 수 있도록 증거의 “형태/품질/정리”를 표준화한다.

---

## ✅ 0) Global Rules (공통 원칙)

### 🔗 0.1 링크/권한
> **⚠️ BLOCKED 즉시 조건:** 링크 열었을 때 “권한 요청” 뜨면 그 즉시 리뷰 중단 및 반려.

* **Must**
    * 증거 링크는 **‘링크가 있는 모든 사용자에게 보기’**로 설정.
    * 리뷰어가 별도의 로그인이나 승인 요청 없이 바로 열 수 있어야 함.
* **Prefer**
    * PR 본문에 핵심 증거(이미지/GIF) 1~2개를 **“Quick View”**로 직접 첨부.
    * 원본 전체 데이터는 폴더 링크로 제공.

### 🏷️ 0.2 파일명 표준 (절대 고정)
> **✅ 파일명만 보고 티켓/QA/플랫폼/타입이 바로 식별되어야 한다.**

* **Format**
  `T-XX__QA-YY__<platform>__<type>__v1.ext`

* **Examples**
  `T-01__QA-A8__iOS__video__v1.mov`
  `T-10__QA-A3__Chrome__json__v1.txt`
  `T-08__QA-C3__iPhone__60fps__v1.mp4`

### 🤳 0.3 UX 영상 규칙 (손가락 + 화면)
> **✅ UX/UI 증명 영상은 소프트웨어 스크린 녹화만으로 인정하지 않는다.**

* **Must**
    * **“손가락 + 기기 화면”**이 동시에 보여야 함.
* **Why**
    * 실제 1탭인지, 오터치인지, 무반응인지, 혹은 햅틱이 즉시 반응하는지를 물리적으로 증명하기 위함.

---

## ✅ 1) 증거 타입별 표준 (촬영/캡처 규격)

### 🌐 1.1 Network/API (Allow-list / Error 무균화)
> **🎯 A3/A7의 핵심: “금지 키 0” + “표준 에러 포맷만”.**

* **Must**
    * `DevTools` → `Network` → `Response` 캡처.
    * 응답 전문을 `.txt` 파일로 제출 (리뷰어의 `Ctrl+F` 키워드 검색 용도).
    * 금지 키워드(participants, rank 등) 검색 결과 **0 hits** 캡처 포함.
* **패키징 (권장 2개 세트)**
    1. `…__json__v1.txt` (응답 전문)
    2. `…__search0hits__v1.png` (0 hits 증명)

### 📐 1.2 Inspector (64dp 터치 타겟)
> **🎯 C2의 핵심: 숫자(64px 이상)가 명확히 보일 것.**

* **Must**
    * `Elements` → `Computed` 탭에서 `height/width` 값이 보이게 캡처.
    * **64px 이상**임이 숫자로 확인되어야 함.

### 🎥 1.3 60fps 영상 (Layout Shift 0)
> **🎯 C3의 핵심: “pain >= 40 전환 순간”에 덜컹임 0.**

* **Must**
    * 가능한 한 **60fps**로 촬영.
    * “스크롤 중간 상태”에서 pain을 40 이상으로 바꾸는 장면이 반드시 포함되어야 함.
* **즉시 FAIL 조건**
    * 0.1mm라도 화면이 위아래로 **“덜컹(Jump)”**이면 즉시 FAIL.

### 🔒 1.4 App Switcher (0초 실드)
> **🎯 A8의 핵심: 외부 카메라 노컷 촬영본만 인정.**

* **Must**
    * 다른 폰이나 카메라로 노컷(No-cut) 촬영.
    * 스와이프 제스처 시작 시점부터 실드가 이미 화면을 덮고 있음을 증명.
    * iOS 1개 + Android 1개 (기기별 각 1개 영상 필수).

---

## ✅ 2) Ticket별 PASS 증거 체크리스트 (요약)

| Ticket | QA | Required Evidence | 핵심 포인트 |
| :--- | :--- | :--- | :--- |
| **T-06** | **C2** | Inspector 캡처 | height ≥ 64px 수치 확인 |
| **T-07** | **C1** | 실기기 영상 + 코드 캡처 | pointerdown 즉시 햅틱 체감 |
| **T-08** | **C3** | 60fps 영상 + 코드 캡처 | placeholder + opacity 사용, shift 0 |
| **T-09** | **C1/C2** | 폰 영상 + 대화면 캡처 + 코드 | reveal 로직 + no-scroll 예외 처리 |
| **T-10** | **A3/C6** | Today 응답 txt + 0hits + 금지어 0 | 금지 키 및 금지어(RED 등) 검색 결과 0 |
| **T-11** | **A5/C4** | 1탭 영상 + override 캡처 + Bleed 0 | 배우 A/B 전후 Strain 변동 비교 |
| **T-12** | **C5** | 볼륨 MAX 영상 + 캡처 + 코드 | Muted + CC 기본 활성화 확인 |
| **T-13** | **C6** | 무반응 영상 + 코드 | scrubbing/tooltip 발생 0 |
| **T-14** | **A6** | Trends JSON + B팀 0hits + schema/mock | 서버 필터링(본인 참여 씬만) 증명 |

---

## ✅ 3) PR 본문 “증거 제출” 표준 템플릿 (복붙용)

```markdown
## 📁 Evidence (Quick View)
- [영상] T-08__QA-C3__iPhone__60fps__v1.mp4
- [캡처] T-10__QA-A3__Chrome__search0hits__v1.png

## 🔗 Evidence (Full Folder)
- [전체 증거 폴더 링크](여기에_링크_삽입)

## 🔗 Code Permalinks (라인 고정)
- [핵심 로직 1 (Privacy Shield)](링크)
- [핵심 로직 2 (API Allow-list)](링크)
```
