# Actorology 작업 이어받기 핸드오프

작성일: 2026-07-11  
프로젝트: Actorology / TEAM CHIU Scene-Ready OS  
목적: 어떤 IDE, 에이전트, 개발자가 열어도 지금까지의 작업 의도와 현재 상태를 바로 이해하고 이어갈 수 있게 정리한다.

## 1. 제품 방향

Actorology는 영화/드라마 촬영 현장에서 배우가 30초 안에 오늘의 컨디션을 기록하고, 승인된 TEAM CHIU 운영진이 현장 운영에 필요한 신호만 확인하는 앱/웹 PWA다.

핵심 원칙:

- 배우 화면은 평가, 비교, 랭킹, 위험 판정처럼 느껴지면 안 된다.
- 배우에게는 “보호받고 정리한다”는 감각이 우선이다.
- 관리자/스태프 화면은 예쁜 차트보다 “오늘 누구를 먼저 확인해야 하는가”가 먼저 보여야 한다.
- 배우 간 정보 노출은 0%여야 한다.
- 배우 화면에는 내부 점수, Focus/Watch 판정, RED/위험/부상/경고 같은 자극적 표현을 크게 노출하지 않는다.
- TEAM CHIU 내부 화면에서는 미체크, 우선 확인, 반복 불편 부위, 회복 저하, 피로 상승 등 운영 신호를 명확히 보여준다.
- 디자인 톤은 조너선 아이브식 Scientific Minimalism으로 정리했다. 얇은 경계, 절제된 카드, 정확한 숫자, 조용한 대비, 불필요한 장식 제거가 기준이다.

관련 기준 문서:

- `DESIGN.md`
- `DEVELOPMENT_SUMMARY.md`
- `docs/qa/ACTOROLOGY_DEMO_QA.md`
- `docs/ssot/FRONTEND_v1.1_SSOT.md`
- `docs/SCIENTIFIC_EVIDENCE_REVIEW.md`

## 2. 현재 기술 스택과 실행 명령

주요 스택:

- React 19
- Vite 8
- TypeScript
- Firebase / Firestore / Cloud Functions
- Zustand
- TanStack Query
- Framer Motion
- Lucide React
- Vitest

자주 쓰는 명령:

```powershell
npm run dev
npm run dev:demo
npm run build
npm run lint
npm test -- --run
npm run qa:pilot
```

현재 확인된 로컬 서버:

- `http://127.0.0.1:5173/` 응답 200
- `http://127.0.0.1:5174/` 응답 200

데모 계정은 `docs/qa/ACTOROLOGY_DEMO_QA.md`를 따른다. 공통 비밀번호는 해당 문서 기준 `ActorologyDemo123!`다.

## 3. 최근 작업 요약

### 랜딩 페이지

초기 문제:

- 캐릭터 이미지 하단이 잘려 보였다.
- 랜딩 문구가 너무 크거나 줄바꿈이 어색했다.
- 제품 첫인상이 앱/웹으로 이어지는 톤과 맞지 않았다.

수정 방향:

- 캐릭터가 첫 화면의 핵심 신호가 되도록 크롭과 배치를 조정했다.
- `오늘의 컨디션을 조용히 기록합니다` 문구는 더 작고 한 줄에 가깝게 보이도록 정리했다.
- CTA는 `본인 확인`, 보조 CTA는 `PIN 코드로 시작하기`로 정리했다.
- 랜딩은 마케팅 페이지가 아니라 실제 앱 진입 화면처럼 보이게 유지했다.

주요 파일:

- `src/components/auth/AuthScreen.tsx`
- `src/index.css`
- `public/trainer-character.gif`

### 로그인 페이지

초기 문제:

- 로그인/접근 요청 화면의 문구 일부가 깨져 보였고, 이전 CTA 문구와 테스트 기대값이 맞지 않았다.

수정 방향:

- 로그인 CTA를 `본인 확인` 중심으로 통일했다.
- 접근 요청, PIN 진입, 에러 메시지의 한국어 UX를 정리했다.
- `authTransitions` 테스트를 현재 문구에 맞췄다.

주요 파일:

- `src/components/auth/AuthScreen.tsx`
- `src/__tests__/authTransitions.test.tsx`

### 배우 화면

수정한 영역:

- 오늘 화면
- 데일리 체크 진입 흐름
- 변화 화면의 빈 상태
- 건강 메모/기준 정보 화면
- 하단 탭
- 앱 프레임과 라우팅

중요한 판단:

- 배우 화면에는 내부 운영용 판단이 전면에 나오면 안 된다.
- “데이터 부족”, “오늘 체크”, “개인 기준선”처럼 차분한 문구를 쓴다.
- 모바일 앱에서 쓰는 화면이므로 하단 내비게이션, safe area, 긴 문장 줄바꿈, 버튼 높이를 계속 우선 확인해야 한다.

주요 파일:

- `src/components/dashboard/TodayDashboard.tsx`
- `src/components/ui/BottomNav.tsx`
- `src/routes/me/checkin.tsx`
- `src/routes/me/flow.tsx`
- `src/routes/me/trends.tsx`
- `src/routes/me/healthProfile.tsx`
- `src/routes/me/settings.tsx`
- `src/routes/me/consent.tsx`
- `src/App.tsx`
- `src/index.css`

### 관리자/스태프 화면

초기 문제:

- 관리자/스태프 리포트와 설정 화면에서 텍스트가 겹치거나 표가 찌그러졌다.
- 긴 Actor Code, AI Insight, Action이 한 줄 표 안에서 화면을 깨뜨렸다.
- 일부 한국어가 mojibake 형태로 깨져 있었다.
- 관리자와 배우 화면의 정보 밀도가 서로 맞지 않았다.

수정 방향:

- 관리자/스태프 화면은 “현장 운영 신호” 중심으로 재구성했다.
- 카드형 요약, 우선 확인 배우, 신호 분포, 반복 불편 부위, 제작 참고 가이드로 나눴다.
- 긴 코드/긴 텍스트는 표 중심이 아니라 카드/행 중심으로 보여주도록 변경했다.
- 스태프 모니터는 Firebase 경로를 단순화하고, 데이터가 없어도 정상 빈 상태가 보이게 했다.
- 관리자 멤버 화면은 승인 대기, 멤버, 프로덕션 탭 구조로 정리했다.

주요 파일:

- `src/components/ui/AdminTopNav.tsx`
- `src/routes/admin/dashboard.tsx`
- `src/routes/admin/members.tsx`
- `src/routes/staff/dashboard.tsx`
- `src/routes/staff/report.tsx`
- `src/routes/staff/actorDetail.tsx`
- `src/routes/staff/healthProfile.tsx`
- `src/components/report/*`
- `src/index.css`

### 리포트 / PDF 미리보기

초기 문제:

- PDF 저장/인쇄 미리보기 영역이 페이지 안에 그대로 끼어들어 검은 화면 위에 흰 문서가 어색하게 노출됐다.
- 닫기/복사/인쇄 버튼과 본문이 분리되지 않았다.
- 리포트 내부 표가 정리되지 않았고, 모바일/웹 폭에서 쉽게 무너졌다.

수정 방향:

- 리포트 미리보기는 overlay/canvas/actionbar 구조로 분리했다.
- 인쇄용 흰 문서와 앱용 다크 UI를 분리했다.
- `ReportExportPreview`의 한국어 copy는 유니코드 escape를 사용해 인코딩 깨짐을 줄였다.
- 리포트 본문 컴포넌트는 요약, 위험 신호, 부위 빈도, 제작 참고 가이드로 나누었다.

주요 파일:

- `src/components/report/ProjectCommandSummary.tsx`
- `src/components/report/ActorRiskTable.tsx`
- `src/components/report/RiskSignalChart.tsx`
- `src/components/report/PainAreaFrequency.tsx`
- `src/components/report/ProductionGuidanceCard.tsx`
- `src/components/report/ReadinessTrendChart.tsx`
- `src/components/report/ReportExportPreview.tsx`
- `src/routes/staff/report.tsx`
- `src/index.css`

## 4. 최근 검증 결과

마지막 확인 시점 기준:

```powershell
npm run build
```

통과.

```powershell
npm run lint
```

통과.

```powershell
npm test -- --run
```

통과.

결과:

- Test Files: 12 passed
- Tests: 157 passed

깨진 한글 패턴 스캔도 수행했다. 주요 배우/관리자 경로에서 아래 계열 패턴은 더 이상 잡히지 않았다.

```powershell
rg -n "\?쒖|\?대찓|鍮꾨|濡쒓|蹂몄|紐|諛|願|竊|�" src\routes src\components src\App.tsx src\i18n.ts src\__tests__\authTransitions.test.tsx --glob "*.ts" --glob "*.tsx"
```

정상 문구로 남을 수 있는 예:

- `시작하기`
- `PIN 코드로 시작하기`

## 5. 중요한 현재 상태

작업 트리는 매우 많이 수정되어 있다. 이 프로젝트는 이미 여러 파일이 변경된 상태였고, 새 작업도 그 위에 이어서 들어갔다. 절대로 무심코 `git reset --hard`, `git checkout --`, 대량 되돌리기를 하면 안 된다.

현재 변경이 많은 이유:

- 기존에 보안, 테스트, 백엔드, QA 문서, 디자인 문서 변경이 이미 있었다.
- 최근 UI 정리 작업으로 `src/index.css`, 배우/관리자/스태프 라우트, 인증 화면, 테스트가 추가로 바뀌었다.
- 일부 파일은 줄바꿈 경고가 보인다. Git이 다음에 만질 때 LF가 CRLF로 바뀔 수 있다는 경고이며, 기능 오류는 아니다.

다음 작업자는 변경 범위를 확인할 때 아래처럼 좁혀서 보는 것이 좋다.

```powershell
git diff --stat -- src\App.tsx src\index.css src\components src\routes src\__tests__
git diff -- src\routes\staff\dashboard.tsx
git diff -- src\components\auth\AuthScreen.tsx
```

## 6. 이어서 해야 할 우선순위

### 1순위: 실제 브라우저 QA

테스트와 빌드는 통과했지만, UI 작업은 실제 화면 확인이 중요하다.

반드시 확인할 화면:

- 랜딩 모바일/데스크톱
- 로그인 / 접근 요청 / PIN
- 배우 오늘 화면
- 배우 데일리 체크
- 배우 변화 화면
- 배우 건강 메모
- 배우 설정
- 스태프 모니터
- 스태프 리포트
- 관리자 대시보드
- 관리자 멤버
- 관리자 설정
- 리포트 PDF 저장/인쇄 미리보기

합격 기준:

- 깨진 한국어가 없어야 한다.
- 모바일 폭에서 텍스트가 버튼/카드 밖으로 튀어나오면 안 된다.
- 하단 탭이 콘텐츠를 가리면 안 된다.
- 상단 관리자 내비게이션이 본문을 덮으면 안 된다.
- 리포트 표는 좁은 폭에서 찌그러지지 않아야 한다.
- 미체크 배우가 관리자/스태프 화면에서 누락되면 안 된다.

### 2순위: 스크린샷 증거 갱신

기존 스크린샷:

- `docs/qa/screenshots/actor-mobile-today.png`
- `docs/qa/screenshots/actor-mobile-checkin.png`
- `docs/qa/screenshots/actor-mobile-trends.png`
- `docs/qa/screenshots/admin-desktop-dashboard.png`
- `docs/qa/screenshots/admin-desktop-members.png`
- `docs/qa/screenshots/staff-desktop-dashboard.png`
- `docs/qa/screenshots/staff-desktop-report.png`
- `docs/qa/screenshots/landing-desktop-review.png`
- `docs/qa/screenshots/landing-mobile-review.png`

최근 UI가 바뀌었으므로 이 스크린샷들은 다시 캡처하는 것이 좋다.

### 3순위: CSS 정리

`src/index.css`가 많이 커졌다. 당장 기능은 통과하지만 장기적으로는 아래처럼 분리하는 편이 좋다.

- auth.css
- app-shell.css
- actor.css
- ops.css
- report.css
- print.css

단, 지금 바로 분리하면 회귀 위험이 있으므로 브라우저 QA 이후에 하는 것이 좋다.

### 4순위: 문구 SSOT 정리

현재는 일부 화면이 `i18n.ts`를 쓰고, 일부는 화면 내부 copy 객체 또는 하드코딩 한국어를 쓴다. 깨진 한국어를 빠르게 제거하기 위해 일부 화면은 하드코딩으로 정리했다.

다음 단계에서는:

- 배우 화면 문구
- 관리자/스태프 내부 운영 문구
- 로그인/접근 요청 문구
- 리포트 문구

이 네 그룹으로 나눠 `i18n.ts` 또는 별도 copy 파일로 정리하는 것이 좋다.

## 7. 작업 시 주의사항

### 배우 화면 금지

배우 화면에 아래 표현을 크게 노출하지 않는다.

- 위험
- 경고
- 부상
- RED
- 랭킹
- 평균 대비
- 다른 배우와 비교
- 제작진 판단용 문장

배우에게 적합한 표현:

- 오늘 체크
- 나의 기준 정보
- 개인 기준선
- 데이터가 아직 충분하지 않습니다
- 회복을 위한 짧은 정리
- 촬영 전 컨디션 기록

### TEAM CHIU 내부 화면 허용

관리자/스태프 화면은 운영 신호를 보여줄 수 있다.

허용되는 표현:

- 우선 확인
- 미체크
- 회복 저하
- 피로 상승
- 긴장 상승
- 반복 불편 부위
- 제작 참고 가이드
- 내부 운영 신호

단, 외부 공유용 PDF에는 배우 개인 이름, ID, 세부 코멘트를 과하게 포함하지 않는 방향을 유지한다.

### 인코딩

한글 깨짐이 반복된 파일이 있었다. 파일을 열거나 수정할 때 UTF-8 유지가 중요하다.

PowerShell에서 파일을 확인할 때 깨져 보이면 실제 파일이 깨진 것인지 출력 인코딩 문제인지 먼저 구분한다.

확인용:

```powershell
[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new()
rg -n "본인 확인|오늘의 컨디션|접근 요청" src\components\auth\AuthScreen.tsx
```

실제 깨진 패턴 검사:

```powershell
rg -n "\?쒖|\?대찓|鍮꾨|濡쒓|蹂몄|紐|諛|願|竊|�" src --glob "*.ts" --glob "*.tsx"
```

## 8. 주요 파일별 역할

`src/App.tsx`

- 앱 라우팅, AuthGuard, actor/staff/admin frame 분기.
- lazy route loading을 사용한다.
- 배우는 BottomNav, 운영진은 AdminTopNav를 사용한다.

`src/components/auth/AuthScreen.tsx`

- 랜딩, 로그인, 접근 요청, PIN 진입.
- 랜딩 캐릭터와 CTA 문구가 들어 있다.

`src/components/dashboard/TodayDashboard.tsx`

- 배우용 오늘 화면.
- 내부 판단 대신 개인 기록/상태 정리 중심.

`src/components/ui/BottomNav.tsx`

- 배우 하단 탭.
- 오늘, 체크, 변화, 건강, 설정.

`src/components/ui/AdminTopNav.tsx`

- 스태프/관리자 상단 탭.
- 모니터, 멤버, 리포트, 설정.

`src/routes/admin/dashboard.tsx`

- 관리자 프로덕션 브리프.
- 전체 운영 상태, 우선 확인, 팀 신호, 부위 확인, 현장 조치.

`src/routes/admin/members.tsx`

- 승인 대기, 멤버, 프로덕션 관리.

`src/routes/staff/dashboard.tsx`

- 스태프 모니터.
- 장면 필터, 내부 신호 요약, 준비도 흐름, 우선 확인 배우, 반복 불편 부위, 회복 추천.

`src/routes/staff/report.tsx`

- 주간/현장 리포트 화면.
- PDF 저장/인쇄 진입.

`src/components/report/ReportExportPreview.tsx`

- PDF/인쇄용 흰 문서 preview.
- overlay/actionbar/print CSS와 연결된다.

`src/index.css`

- 현재 대부분의 UI 스타일이 여기에 집중되어 있다.
- 변경 시 모바일/데스크톱, print media를 같이 확인해야 한다.

## 9. 추천 QA 순서

1. 서버 확인

```powershell
npm run dev:demo
```

2. 데모 데이터 준비가 필요하면

```powershell
npm run emulators
npm run seed:demo
```

3. 배우 계정 확인

- `demo.actor.ready@actorology.local`
- `demo.actor.recover@actorology.local`
- `demo.actor.load@actorology.local`
- `demo.actor.missing@actorology.local`

4. 운영진 계정 확인

- `demo.staff@actorology.local`
- `demo.admin@actorology.local`

5. 자동 검증

```powershell
npm run build
npm run lint
npm test -- --run
```

6. 수동 실패 기준

- 한글 깨짐이 하나라도 보이면 실패.
- 배우 화면에 비교/랭킹/내부 위험 판단이 보이면 실패.
- 관리자/스태프 리포트가 가로로 깨지면 실패.
- PDF 미리보기가 본문 흐름에 끼어들면 실패.
- 모바일에서 버튼 텍스트가 밖으로 나가면 실패.

## 10. 다음 개발자에게 남기는 판단

현재 상태는 “최소 동작”보다 한 단계 위, 즉 배우/운영진 핵심 플로우를 다시 보여줄 수 있는 수준까지 정리된 상태다. 다만 아직 출시 직전 품질은 아니다.

다음에 가장 가치 있는 작업은 새 기능 추가가 아니라:

- 실제 기기 모바일 QA
- 운영진 데스크톱 QA
- 스크린샷 증거 갱신
- `src/index.css` 정리
- copy/i18n SSOT 정리
- 리포트 PDF 출력 실제 인쇄 확인

순서다.

지금은 화면이 “왜 이래?” 수준으로 무너지는 큰 문제를 먼저 막아둔 단계다. 다음 작업자는 화면을 열어 보며 작은 간격, 텍스트 줄바꿈, 비어 있는 상태, 데모 데이터의 현실감을 다듬으면 된다.
