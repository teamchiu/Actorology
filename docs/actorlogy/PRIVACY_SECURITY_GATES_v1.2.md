# Privacy and Security Gates v1.2

## 실제 배우 데이터 사용 전 필수 조건

- 개인정보 처리방침
- 민감정보 별도 처리근거 또는 동의
- Firebase Authentication 국외처리 검토
- Cloud Region 확인
- Subprocessor Register
- 개인정보 보호책임자 지정
- 동의 철회와 삭제 절차
- 침해사고 대응 절차
- 미성년 배우 정책
- 참여 자발성과 불이익 없음의 운영 보장

모든 조건이 충족되고 문서화되기 전에는 Synthetic Data만 사용한다.

## 접근 통제

- Actor는 본인 Record만 접근한다.
- Staff는 승인된 Project만 접근한다.
- Production의 개인데이터 접근은 0%다.
- Client가 `actor_id`와 `project_id`를 신뢰해서는 안 된다.
- Server에서 Firebase UID, Role, Membership을 검증한다.
- 퇴사·역할변경·프로젝트 종료 시 Staff 권한을 즉시 회수한다.
- Actor A 로그아웃 후 Actor B가 이전 Draft를 볼 수 없어야 한다.
- Signed URL은 짧게 만료되고 Scope와 Revoke 기능을 제공해야 한다.

## 기록 무결성

- Submitted Record 직접 덮어쓰기를 금지한다.
- 수정이 필요한 경우 Amendment와 Audit Log를 사용한다.
- 원본, 수정 사유, 수정자, 수정 시각을 보존한다.

## 로그에 남기지 않는 정보

- Actor Comment
- Body Map
- Access Token
- Signed URL
- 민감 응답 원문
- PII가 포함된 Exception

## 출시 전 증적

- Actor 간 접근 0% 테스트
- Project 간 접근 0% 테스트
- Production 개인데이터 접근 0% 테스트
- 권한 회수 테스트
- 오프라인 계정 전환 테스트
- 백업·복구·삭제 Drill
- 로그 민감정보 스캔
- 개인정보·민감정보·국외처리 법률 검토
