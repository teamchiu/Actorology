# Validation Gates v1.2

## 앱 개발 전 외부 검증

1. 배우 또는 촬영경험 종사자 5~10명 Cognitive Interview
2. 전문가 6명 이상 내용타당도 평가
3. 법률·Privacy 검토

## Cognitive Interview 확인

- 질문을 어떻게 이해하는지
- 0, 5, 10을 어떻게 해석하는지
- Production 열람을 어떻게 이해하는지
- 질문이 부담스러운지
- 실제 소요시간
- 준비감 제거가 정보손실을 만드는지

## 전문가 평가

- 관련성
- 명확성
- 행동가능성
- 응답부담
- 의료적 오해 위험

권장기준:

- I-CVI 0.78 이상
- S-CVI/Ave 0.90 이상

## 단계별 Gate

1. 문서와 질문지 동결
2. Synthetic Data 계약 테스트
3. Runtime Shadow Replay
4. Security Test
5. Real-device Accessibility
6. Backup and Deletion Drill
7. 법률·Privacy 승인
8. 제한된 실제 배우 Pilot

Synthetic Alpha 이후에도 모든 P0 Gate를 통과하기 전에는 실제 배우 Pilot을 시작하지 않는다.

각 Gate는 담당자, 수행일, 증적 링크, 결과와 잔여위험을 기록한다.
