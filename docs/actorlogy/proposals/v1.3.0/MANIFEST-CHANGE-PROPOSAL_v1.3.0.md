# Manifest Change Proposal v1.3.0

Status: `NOT APPLIED`

## Decision

`docs/actorlogy/spec-manifest.json`은 수정하지 않았다. Candidate 문서를 Allowlist에 추가하면
현재 상위 규칙이 금지한 composite와 Prediction 제안이 구현 근거로 승격될 수 있기 때문이다.

## Current manifest remains

- `manifest_version`: `1.2.0`
- `status`: `ACTIVE_IMPLEMENTATION_BASELINE`

## Candidate package

`docs/actorlogy/proposals/v1.3.0/**`는 implementation allowlist 밖에 둔다.

## Future manifest requirements

향후 새 Manifest 체계를 승인한다면 다음이 먼저 정의돼야 한다.

- `manifest_id`
- semantic `manifest_version`
- `effective_date`
- precedence
- document ID와 version
- SHA-256 hash
- approval status와 approver
- supersedes/superseded_by
- allowlist file existence validation
- duplicate document ID validation
- excluded pattern validation

이 문서는 Manifest 변경 승인이 아니다.

