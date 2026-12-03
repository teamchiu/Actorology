# ACTOROLOGY Demo QA

이 문서는 배우에게 보여주기 전 로컬 데모 환경에서 반드시 확인할 항목이다.

## 실행

1. 엑톨로지 폴더의 Windows PowerShell에서 Emulator를 시작하고 창을 열어둔다.

```powershell
Set-Location -LiteralPath "$env:USERPROFILE\Desktop\Actorology"
npm.cmd run emulators
```

2. 같은 폴더의 새 PowerShell에서 로컬 합성 계정용 비밀번호를 정하고 데모 데이터를 만든다.

```powershell
$env:ACTOROLOGY_DEMO_PASSWORD = Read-Host '로컬 데모 전용 비밀번호 입력 (6자 이상)'
npm.cmd run seed:demo
```

3. 같은 폴더의 별도 PowerShell에서 프런트엔드를 실행한다.

```powershell
$env:VITE_API_BASE_URL = 'http://127.0.0.1:5001/team-chiu-os/asia-northeast3/api'
npm.cmd run dev:emulator -- --host 127.0.0.1 --port 5173
```

4. 2단계에서 비밀번호를 설정한 PowerShell에서 자동 릴리즈 감사를 실행한다.

```powershell
npm.cmd run qa:release
```

5. 같은 PowerShell에서 브라우저 파일럿 리허설을 실행한다.

```powershell
npm.cmd run qa:pilot
```

브라우저 리허설은 모바일 배우 화면과 데스크톱 Staff/Admin 화면을 열고, 깨진 한글 및 배우 화면의 과도한 내부 판단 문구를 확인한다. 스크린샷은 `docs/qa/screenshots/`에 로컬 증거로 저장된다.

6. 브라우저 접속

```text
http://127.0.0.1:5173
```

### 배우 아침 체크 자동 검증

5173 포트에 실행 중인 프런트엔드가 있으면 해당 창에서 종료한 뒤, 엑톨로지 폴더의 Windows PowerShell에서 실행한다. 이 검증은 별도의 `demo-actorology-step2f` 합성 프로젝트와 로컬 에뮬레이터를 시작한다.

```powershell
node scripts/daily-check-emulator-run.mjs --morning-browser
```

## 데모 계정

아래 로컬 합성 계정에는 2단계에서 지정한 비밀번호를 사용한다. 첫 화면에서 **본인 확인**을 눌러 로그인한다.

| 역할 | 이메일 | 목적 |
| --- | --- | --- |
| 관리자 | demo.admin@actorology.local | 전체 현장 운영 화면 확인 |
| 스태프 | demo.staff@actorology.local | 스태프 현장 화면 확인 |
| 배우 | demo.actor.ready@actorology.local | 안정적인 개인 기준선 확인 |
| 배우 | demo.actor.recover@actorology.local | 회복 확인이 필요한 상태 확인 |
| 배우 | demo.actor.load@actorology.local | 촬영 부담이 큰 상태 확인 |
| 배우 | demo.actor.missing@actorology.local | 오늘 미체크 상태 확인 |

## 배우 화면 합격 기준

- Daily Check는 모바일에서 30초 안에 완료할 수 있어야 한다.
- 질문은 수면 후 회복감, 피로감, 긴장 상태, 에너지 상태, 부담 부위, 촬영 부담만 사용한다.
- 웨어러블 데이터, 심박, HRV, 수면 단계 표현이 없어야 한다.
- Today 결과는 단순 응답 요약이 아니라 오늘 상태, 부담 요인, 추천 Reset을 보여야 한다.
- 배우 화면에는 내부 점수, Focus, Watch 판단이 크게 노출되면 안 된다.
- Trends는 유효 응답 7회 이상일 때만 28일 개인 기준선 대비 변화로 보여야 한다.
- 데이터가 부족한 배우는 `데이터가 아직 충분하지 않습니다`를 표시해야 한다.
- 배우 간 비교, 랭킹, 평균 대비 표현이 없어야 한다.
- 한 화면 안에서 한국어와 영어가 섞이면 안 된다.

## TEAM CHIU 화면 합격 기준

- 관리자와 스태프는 오늘 체크 인원, 미체크 인원, 우선 확인 배우를 볼 수 있어야 한다.
- 배우별 신호, 우선 체크 영역, 추천 Reset을 확인할 수 있어야 한다.
- 공유 동의가 없는 상세 통증 정보는 `비공개`로 보여야 한다.
- 내부 화면에서도 진단, 출연 가능 여부, 의학적 확정 표현이 없어야 한다.
- 미체크 배우는 명확히 미체크로 보여야 한다.

## 저장 경로 합격 기준

- 배우가 Daily Check를 제출하면 `checkins/dc2:{encodeURIComponent(actorId)}:{encodeURIComponent(productionId)}:{서버 KST 날짜}` 문서가 배우·제작·서버 날짜별로 하나만 생성되어야 한다. 같은 제작의 기존 `checkins/{actorId}_{date}` 문서는 그대로 재사용하고, 다른 제작의 기존 문서는 변경하지 않는다. 같은 범위 재제출은 기존 기록을 반환하며 덮어쓰지 않는다.
- `answers`에는 배우가 직접 입력한 6개 핵심 항목이 남아야 한다.
- `metrics`는 서버 또는 검증된 로컬 계산 경로에서 생성되어야 한다.
- Functions emulator가 꺼져 있으면 새 API 저장은 실패하거나 오프라인 큐에 남을 수 있다. 공식 검증은 emulator 또는 배포된 Functions에서 진행한다.
- 로컬 데모는 Firebase project id를 `team-chiu-os`로 통일한다. 다른 project id로 emulator를 띄우면 로그인 후 프로필을 찾지 못해 승인 대기 화면이 나올 수 있다.

## 제품 판단 기준

- 배우는 앱을 보고 평가받는다는 느낌보다 컨디션을 정리하고 보호받는다는 느낌을 받아야 한다.
- 현장은 점수 놀이가 아니라 오늘 어떤 배우를 먼저 확인해야 하는지 바로 알아야 한다.
- WHOOP/Oura와 경쟁하는 지점은 센서 정확도가 아니라, 촬영 현장 맥락과 주관식 컨디션 신호를 운영 가능한 언어로 바꾸는 능력이다.

## 출시 전 차단 기준

아래 항목 중 하나라도 실패하면 배우 또는 외부 현장에 공개하지 않는다.

- 배우, 스태프, 관리자 핵심 화면에 깨진 한국어가 보이면 실패.
- 한 화면에 한국어와 영어가 불필요하게 섞이면 실패.
- 관리자 또는 스태프가 배우 카드를 눌렀을 때 상세 화면으로 이동하지 못하면 실패.
- Daily Check 제출 후 Today 화면이 단순 응답 요약만 보여주면 실패.
- 배우 화면에 내부 점수, Focus, Watch가 크게 보이면 실패.
- 스태프/관리자 화면에서 미체크 배우가 누락되면 실패.
- 28일 그래프가 배우 간 비교처럼 보이면 실패.
- 그래프나 추천 Reset이 진단, 부상 예측, 촬영 가능 여부 판단처럼 읽히면 실패.
- Functions API 없이 실제 저장 검증을 완료했다고 판단하면 실패.
- 요청한 URL과 실제 URL이 다르거나 역할별 핵심 화면 선택자가 보이지 않으면 실패.

## 출시 후보 수동 QA 순서

1. `demo.actor.ready@actorology.local`로 로그인해 Daily Check, Today, 변화 화면을 확인한다.
2. `demo.actor.recover@actorology.local`로 로그인해 회복 부족 상태가 배우에게 과도한 내부 판단 없이 표현되는지 확인한다.
3. `demo.staff@actorology.local`로 로그인해 오늘 먼저 확인할 배우, 추세 배지, 배우 상세 28일 그래프를 확인한다.
4. `demo.admin@actorology.local`로 로그인해 프로덕션 브리프, 미체크 배우, 전체 배우 목록, 상세 이동을 확인한다.
5. 배우 상세에서 회복, 피로, 심리, 신체, 촬영 부담 그래프가 표시되는지 확인한다.
6. Emulator UI에서 `checkins`, `users`, `actor_health_records` 문서가 의도대로 생성되어 있는지 확인한다.
