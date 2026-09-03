# HUMAN-APPROVAL-029 v1.0.0

## Actorlogy Gate A1 — Pilot Cloud Identity Discovery Authorization

**승인자:** 강민균
**역할:** TEAM CHIU 대표 / Actorlogy Product Owner
**승인일:** 2026-09-02 KST
**상태:** ACTIVE

## 1. Product Owner Decisions

Pilot project display name:

Actorlogy Pilot KR 01

Exact Pilot project ID:

actorlogy-pilot-kr-01

Environment:

PILOT

Initial Pilot:

- 1 project
- maximum 20 authorized users
- Web/PWA only

Functions region baseline:

asia-northeast3

Codex 또는 CLI는 다른 Project ID를 자동 선택하거나 생성하면 안 된다.

Project ID conflict 발생 시:

STOP
PRODUCT_OWNER_NEW_ID_DECISION_REQUIRED

## 2. 목적

Gate A project creation 전에 실제 Google/Firebase account context,
organization, billing account 및 creation principal 후보를
READ-ONLY로 확인한다.

이번 단계에서는 Cloud Resource를 생성하거나 변경하지 않는다.

## 3. 활성화되는 권한

EXTERNAL CLOUD IDENTITY DISCOVERY AUTHORIZATION = ACTIVE

READ_ONLY GOOGLE CLOUD ACCOUNT DISCOVERY = ACTIVE

READ_ONLY FIREBASE ACCOUNT DISCOVERY = ACTIVE

## 4. 계속 비활성인 권한

FIREBASE PROJECT CREATION AUTHORIZATION = NOT ACTIVE
FIREBASE RESOURCE MUTATION AUTHORIZATION = NOT ACTIVE
BILLING LINK AUTHORIZATION = NOT ACTIVE
IAM CHANGE AUTHORIZATION = NOT ACTIVE
APP CHECK EXTERNAL CHANGE AUTHORIZATION = NOT ACTIVE
HOSTED APP CHECK E2E AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE
PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE

## 5. 허용되는 외부 조회

다음 목적의 read-only command만 허용한다.

- authenticated Google Cloud accounts 확인
- active account 확인
- Firebase CLI login account 확인
- accessible organizations 확인
- accessible billing accounts 확인
- accessible projects 확인
- candidate project ID가 현재 계정에서 보이는지 확인
- Google Cloud/Firebase CLI version 확인

허용 예:

gcloud auth list
gcloud config list account
gcloud organizations list
gcloud billing accounts list
gcloud projects list
gcloud projects describe actorlogy-pilot-kr-01
firebase login:list
firebase projects:list
gcloud version
firebase --version

command availability에 따라 equivalent read-only command 사용 가능.

## 6. 금지 명령/행위

금지:

gcloud projects create
gcloud projects delete
gcloud billing projects link
gcloud projects add-iam-policy-binding
gcloud iam service-accounts create
firebase projects:create
firebase use --add
firebase deploy
firebase init
firebase apps:create
firebase appcheck 관련 mutation
Firestore database create
Hosting setup mutation
Functions deployment
secret/config mutation

어떠한 create/update/delete/bind/enable/deploy도 금지한다.

## 7. Project ID Availability

`actorlogy-pilot-kr-01`이 현재 accessible project list에 없다는 사실만으로
global availability를 확정하지 않는다.

상태는 실제 creation 전까지:

PROJECT_ID_AVAILABILITY = UNVERIFIED

실제 Gate A2 create operation이 authoritative availability check가 된다.

## 8. Organization Decision

조회 결과를 다음 중 하나로 분류한다.

ORGANIZATION_AVAILABLE

MULTIPLE_ORGANIZATIONS_REQUIRE_PRODUCT_OWNER_DECISION

NO_ORGANIZATION_VISIBLE

ACCESS_UNRESOLVED

여러 organization이 존재하면 임의 선택 금지.

## 9. Billing Decision

각 accessible billing account에 대해:

- account ID
- display name
- open/enabled status if available
- account visibility

만 기록한다.

Secret/payment instrument 정보 기록 금지.

분류:

ONE_USABLE_BILLING_ACCOUNT
MULTIPLE_BILLING_ACCOUNTS_REQUIRE_PRODUCT_OWNER_DECISION
NO_USABLE_BILLING_ACCOUNT
BILLING_ACCESS_UNRESOLVED

Billing account를 실제 project에 link하지 않는다.

## 10. Creation Principal

실제 authenticated account를 확인하고:

email
active status
CLI source

를 기록한다.

해당 account가 project creation 권한을 실제 보유한다고 추측하지 않는다.

상태:

CREATION_PRINCIPAL_CANDIDATE

Actual project creation permission은 Gate A2 실행 시 검증한다.

## 11. Credential Safety

다음은 보고/로그/문서에 기록 금지:

access token
refresh token
credential file contents
private keys
API secrets
billing payment information

Email address는 Cloud account identification evidence에 한해서
governance document에서 최소한으로 사용할 수 있다.

일반 application logs에는 사용하지 않는다.

## 12. Repository 변경 허용 범위

- docs/actorlogy/firebase-pilot-gate-a/**
- artifacts/firebase-pilot-gate-a/**
- scripts/firebase-pilot-gate-a-*.mjs
- docs/actorlogy/spec-manifest.json
- AGENTS.override.md
- docs/actorlogy/CODEX_HANDOFF.md
- HUMAN-APPROVAL-029

Runtime/Rules/UI/Firebase configuration 수정 금지.

## 13. Gate A1 완료조건

다음을 정확히 판정한다.

1. Active Google account
2. Firebase CLI account
3. Organization state
4. Billing account state
5. Candidate creation principal
6. Candidate project ID = actorlogy-pilot-kr-01
7. Project ID availability remains UNVERIFIED unless creation occurs
8. No cloud mutation
9. No IAM mutation
10. No billing link
11. No Firebase resource creation
12. Runtime/Rules/UI diff 0
13. Manifest PASS

## 14. Gate A1 Final Status

정상 완료 시:

GATE A1 CLOUD IDENTITY DISCOVERY PASS

다음 중 하나를 판정:

ELIGIBLE FOR GATE-A2 PROJECT-CREATION AUTHORIZATION

또는

PRODUCT_OWNER_CONFIGURATION_REQUIRED

또는

NOT ELIGIBLE FOR GATE-A2

Gate A1 PASS는 프로젝트 생성 권한이 아니다.

## 15. 권한 유지

FIREBASE PROJECT CREATION AUTHORIZATION = NOT ACTIVE
FIREBASE EXTERNAL CHANGE AUTHORIZATION = NOT ACTIVE
IAM CHANGE AUTHORIZATION = NOT ACTIVE
HOSTED APP CHECK E2E AUTHORIZATION = NOT ACTIVE
PRODUCTION WRITE AUTHORIZATION = NOT ACTIVE
PRODUCTION PILOT AUTHORIZATION = NOT ACTIVE
DEPLOYMENT AUTHORIZATION = NOT ACTIVE

**승인자:** 강민균
**상태:** APPROVED