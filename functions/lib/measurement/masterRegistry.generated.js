"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.masterRegistry = void 0;
exports.masterRegistry = {
    "metadata": {
        "registryId": "AMR-001",
        "masterRegistryVersion": "AMR-1.0-DRAFT",
        "frameworkVersion": "AMSF-1.0",
        "itemManualVersion": "AISM-1.0",
        "morningQuestionnaireVersion": "ASDC-Q-0.1",
        "exposureQuestionnaireVersion": "APEX-Q-0.1",
        "interventionDictionaryVersion": "ATCI-DICT-0.1",
        "calculationVersion": "ACALC-0.3",
        "validationProtocolVersion": "AVPP-1.0",
        "traceabilityVersion": "ATM-0.2",
        "registryStatus": "DEVELOPMENT_MASTER_DRAFT",
        "compositeAuthorized": false,
        "predictionAuthorized": false,
        "productionIndividualAccessAuthorized": false,
        "runtimeMigrationAuthorized": false
    },
    "versions": [
        {
            "domain": "FRAMEWORK",
            "version": "AMSF-1.0",
            "status": "DEVELOPMENT_MASTER_DRAFT",
            "runtimeAuthorized": false
        },
        {
            "domain": "ITEM_MANUAL",
            "version": "AISM-1.0",
            "status": "DEVELOPMENT_MASTER_DRAFT",
            "runtimeAuthorized": false
        },
        {
            "domain": "MASTER_REGISTRY",
            "version": "AMR-1.0-DRAFT",
            "status": "DEVELOPMENT_MASTER_DRAFT",
            "runtimeAuthorized": false
        },
        {
            "domain": "MORNING_QUESTIONNAIRE",
            "version": "ASDC-Q-0.1",
            "status": "DEVELOPMENT_MASTER_DRAFT",
            "runtimeAuthorized": false
        },
        {
            "domain": "EXPOSURE_QUESTIONNAIRE",
            "version": "APEX-Q-0.1",
            "status": "RESEARCH_CANDIDATE",
            "runtimeAuthorized": false
        },
        {
            "domain": "BODY_REGION_DICTIONARY",
            "version": "ABR-DICT-0.1",
            "status": "DEVELOPMENT_MASTER_DRAFT",
            "runtimeAuthorized": false
        },
        {
            "domain": "INTERVENTION_DICTIONARY",
            "version": "ATCI-DICT-0.1",
            "status": "CONTRACT_REFERENCE_ONLY",
            "runtimeAuthorized": false
        },
        {
            "domain": "OUTCOME_QUESTIONNAIRE",
            "version": "AOUT-Q-0.1",
            "status": "NOT_IMPLEMENTED",
            "runtimeAuthorized": false
        },
        {
            "domain": "CALCULATION",
            "version": "ACALC-0.3",
            "status": "NOT_AUTHORIZED",
            "runtimeAuthorized": false
        },
        {
            "domain": "DASHBOARD",
            "version": "ADASH-0.1",
            "status": "NOT_IMPLEMENTED",
            "runtimeAuthorized": false
        },
        {
            "domain": "VALIDATION_PROTOCOL",
            "version": "AVPP-1.0",
            "status": "VALIDATION_REQUIRED",
            "runtimeAuthorized": false
        },
        {
            "domain": "PREDICTION_MODEL",
            "version": "PRED-NOT-AUTHORIZED",
            "status": "NOT_AUTHORIZED",
            "runtimeAuthorized": false
        },
        {
            "domain": "CONSENT",
            "version": "CONSENT-REVIEW-REQUIRED",
            "status": "NOT_AUTHORIZED",
            "runtimeAuthorized": false
        }
    ],
    "constructs": [
        {
            "constructId": "SLP-DUR",
            "canonicalName": "Sleep Duration",
            "canonicalNameKo": "수면 시간",
            "definition": "Most recent main sleep duration reported in minutes without a monotonic quality interpretation.",
            "domain": "SLEEP",
            "dataRole": "SELF_REPORT_CANDIDATE",
            "medicalDiagnosticUse": false,
            "operationalStatus": "CANDIDATE_ONLY",
            "validationStatus": "PILOT_CANDIDATE",
            "evidenceStatus": "REQUIRES_ACTORLOGY_VALIDATION",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "SLP-QLT",
            "canonicalName": "Sleep Quality",
            "canonicalNameKo": "수면의 질",
            "definition": "Subjective quality of the most recent main sleep period.",
            "domain": "SLEEP",
            "dataRole": "SELF_REPORT_CANDIDATE",
            "medicalDiagnosticUse": false,
            "operationalStatus": "CANDIDATE_ONLY",
            "validationStatus": "COGNITIVE_TEST_REQUIRED",
            "evidenceStatus": "REQUIRES_ACTORLOGY_VALIDATION",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "FAT-CUR",
            "canonicalName": "Current Fatigue",
            "canonicalNameKo": "현재 피로",
            "definition": "Self-reported current fatigue intensity at the response moment.",
            "domain": "FATIGUE",
            "dataRole": "SELF_REPORT_CANDIDATE",
            "medicalDiagnosticUse": false,
            "operationalStatus": "CANDIDATE_ONLY",
            "validationStatus": "COGNITIVE_TEST_REQUIRED",
            "evidenceStatus": "REQUIRES_ACTORLOGY_VALIDATION",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "PHY-DIS",
            "canonicalName": "Current Physical Discomfort",
            "canonicalNameKo": "현재 신체 불편감",
            "definition": "Self-reported bodily discomfort without diagnosis or injury inference.",
            "domain": "PHYSICAL_STATE",
            "dataRole": "SELF_REPORT_CANDIDATE",
            "medicalDiagnosticUse": false,
            "operationalStatus": "CANDIDATE_ONLY",
            "validationStatus": "COGNITIVE_TEST_REQUIRED",
            "evidenceStatus": "REQUIRES_ACTORLOGY_VALIDATION",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "PSY-BUR",
            "canonicalName": "Shooting-related Burden",
            "canonicalNameKo": "촬영 관련 부담",
            "definition": "Perceived burden while considering today's shooting context; not a mental-health screen.",
            "domain": "PSYCHOSOCIAL_CONTEXT",
            "dataRole": "SELF_REPORT_CANDIDATE",
            "medicalDiagnosticUse": false,
            "operationalStatus": "CANDIDATE_ONLY",
            "validationStatus": "CONTENT_REVIEW_REQUIRED",
            "evidenceStatus": "REQUIRES_CONTENT_AND_COGNITIVE_VALIDATION",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "GLB-CON",
            "canonicalName": "Global Condition Anchor",
            "canonicalNameKo": "전반적 컨디션 앵커",
            "definition": "Direct global self-report retained only as a validation anchor, not a readiness measure.",
            "domain": "GLOBAL_SELF_REPORT",
            "dataRole": "VALIDATION_ANCHOR",
            "medicalDiagnosticUse": false,
            "operationalStatus": "RESEARCH_CANDIDATE_ONLY",
            "validationStatus": "VALIDATION_ANCHOR",
            "evidenceStatus": "REQUIRES_VALIDATION",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "FUN-MOV",
            "canonicalName": "Movement Function Impact",
            "canonicalNameKo": "움직임 기능 영향",
            "definition": "Self-reported effect on ordinary movement without suitability or clearance meaning.",
            "domain": "FUNCTION",
            "dataRole": "RESEARCH_EXTENSION",
            "medicalDiagnosticUse": false,
            "operationalStatus": "NOT_IMPLEMENTED",
            "validationStatus": "RESEARCH_EXTENSION",
            "evidenceStatus": "REQUIRES_VALIDATION",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "FUN-SHT",
            "canonicalName": "Shooting Activity Impact",
            "canonicalNameKo": "촬영 활동 영향",
            "definition": "Self-reported expected activity impact without any shooting eligibility decision.",
            "domain": "FUNCTION",
            "dataRole": "RESEARCH_EXTENSION",
            "medicalDiagnosticUse": false,
            "operationalStatus": "NOT_IMPLEMENTED",
            "validationStatus": "RESEARCH_EXTENSION",
            "evidenceStatus": "REQUIRES_VALIDATION",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "SUP-REQ",
            "canonicalName": "Independent Support Request",
            "canonicalNameKo": "독립 지원 요청",
            "definition": "An operational request event independent from measurement completion and scoring.",
            "domain": "SUPPORT",
            "dataRole": "OPERATIONAL_EVENT",
            "medicalDiagnosticUse": false,
            "operationalStatus": "CONTRACT_REFERENCE_ONLY",
            "validationStatus": "OPERATIONAL_ONLY",
            "evidenceStatus": "NOT_A_MEASUREMENT_SCORE",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "PEX-LOAD",
            "canonicalName": "Perceived Production Load",
            "canonicalNameKo": "인지된 촬영 부하",
            "definition": "Perceived load across an entire production day without duration multiplication.",
            "domain": "PRODUCTION_EXPOSURE",
            "dataRole": "RESEARCH_CANDIDATE",
            "medicalDiagnosticUse": false,
            "operationalStatus": "NOT_IMPLEMENTED",
            "validationStatus": "RESEARCH_EXTENSION",
            "evidenceStatus": "REQUIRES_VALIDATION",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "PEX",
            "canonicalName": "Production Exposure",
            "canonicalNameKo": "촬영 노출",
            "definition": "Versioned contextual exposure records kept as separate observations, not a total score.",
            "domain": "PRODUCTION_EXPOSURE",
            "dataRole": "LONGITUDINAL_CONTEXT",
            "medicalDiagnosticUse": false,
            "operationalStatus": "NOT_IMPLEMENTED",
            "validationStatus": "RESEARCH_EXTENSION",
            "evidenceStatus": "REQUIRES_CONTRACT_VALIDATION",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "INT",
            "canonicalName": "Support Intervention Event",
            "canonicalNameKo": "지원 개입 이벤트",
            "definition": "Operational support action record without treatment-effect meaning.",
            "domain": "SUPPORT_WORKFLOW",
            "dataRole": "OPERATIONAL_EVENT",
            "medicalDiagnosticUse": false,
            "operationalStatus": "NOT_IMPLEMENTED",
            "validationStatus": "OPERATIONAL_ONLY",
            "evidenceStatus": "CONTRACT_REFERENCE_ONLY",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "OUT-IMM",
            "canonicalName": "Immediate Support Outcome",
            "canonicalNameKo": "즉시 지원 결과",
            "definition": "Immediate post-support observation without causal effectiveness claim.",
            "domain": "SUPPORT_WORKFLOW",
            "dataRole": "OPERATIONAL_EVENT",
            "medicalDiagnosticUse": false,
            "operationalStatus": "NOT_IMPLEMENTED",
            "validationStatus": "OPERATIONAL_ONLY",
            "evidenceStatus": "CONTRACT_REFERENCE_ONLY",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "OUT-NXT",
            "canonicalName": "Next-check Outcome",
            "canonicalNameKo": "다음 확인 결과",
            "definition": "Later follow-up observation without prediction-label status.",
            "domain": "SUPPORT_WORKFLOW",
            "dataRole": "OPERATIONAL_EVENT",
            "medicalDiagnosticUse": false,
            "operationalStatus": "NOT_IMPLEMENTED",
            "validationStatus": "OPERATIONAL_ONLY",
            "evidenceStatus": "CONTRACT_REFERENCE_ONLY",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "LNG-REG",
            "canonicalName": "Longitudinal Record Integrity",
            "canonicalNameKo": "장기 기록 무결성",
            "definition": "Version and lineage properties required for interpretable longitudinal records.",
            "domain": "DATA_GOVERNANCE",
            "dataRole": "GOVERNANCE_CONTROL",
            "medicalDiagnosticUse": false,
            "operationalStatus": "DESIGN_REFERENCE",
            "validationStatus": "DRAFT",
            "evidenceStatus": "GOVERNANCE_REQUIREMENT",
            "frameworkVersion": "AMSF-1.0"
        },
        {
            "constructId": "FEAS-TRUST",
            "canonicalName": "Feasibility and Trust",
            "canonicalNameKo": "실행 가능성과 신뢰",
            "definition": "Participant comprehension, burden, privacy understanding, and trust evidence for future validation.",
            "domain": "VALIDATION",
            "dataRole": "VALIDATION_DOMAIN",
            "medicalDiagnosticUse": false,
            "operationalStatus": "NOT_IMPLEMENTED",
            "validationStatus": "DRAFT",
            "evidenceStatus": "VALIDATION_REQUIRED",
            "frameworkVersion": "AMSF-1.0"
        }
    ],
    "questions": [
        {
            "questionId": "ASDC-SLP-01",
            "fieldName": "sleep_duration_min",
            "constructId": "SLP-DUR",
            "domain": "SLEEP",
            "wordingKo": "가장 최근의 주 수면에서 실제로 잠든 시간은 총 몇 분이었나요?",
            "wordingEn": "How many minutes did you actually sleep during your most recent main sleep?",
            "helperTextKo": "시간과 분을 합산한 분 단위로 기록합니다.",
            "helperTextEn": "Record the combined hours and minutes as total minutes.",
            "responseType": "INTEGER_MINUTES",
            "min": 0,
            "max": 1440,
            "step": 1,
            "higherMeans": "NON_MONOTONIC",
            "recallPeriod": "MOST_RECENT_MAIN_SLEEP",
            "scoreInput": false,
            "scoreCandidate": true,
            "predictionFeature": false,
            "validationAnchor": false,
            "operationalEvent": false,
            "requiredForSubmission": false,
            "requiredForScore": false,
            "missingCodes": [
                "RC_CANNOT_RECALL",
                "DC_DECLINED",
                "SL_NO_MAIN_SLEEP",
                "TE_TECHNICAL_ERROR",
                "EW_EXPIRED_WINDOW"
            ],
            "privacyClass": "SENSITIVE_SELF_REPORT",
            "actorVisible": true,
            "teamChiuVisible": true,
            "productionVisible": false,
            "calculationVersion": "NOT_AUTHORIZED",
            "questionnaireVersion": "ASDC-Q-0.1",
            "validationStatus": "PILOT_CANDIDATE",
            "evidenceStatus": "REQUIRES_ACTORLOGY_VALIDATION",
            "legacyAliases": []
        },
        {
            "questionId": "ASDC-SLP-02",
            "fieldName": "sleep_quality",
            "constructId": "SLP-QLT",
            "domain": "SLEEP",
            "wordingKo": "가장 최근의 주 수면의 질은 전반적으로 어떠했나요?",
            "wordingEn": "Overall, how was the quality of your most recent main sleep?",
            "responseType": "ORDINAL_1_5_CANDIDATE",
            "min": 1,
            "max": 5,
            "step": 1,
            "anchors": [
                {
                    "value": 1,
                    "labelKo": "매우 좋지 않음",
                    "labelEn": "Very poor"
                },
                {
                    "value": 5,
                    "labelKo": "매우 좋음",
                    "labelEn": "Very good"
                }
            ],
            "higherMeans": "BETTER",
            "recallPeriod": "MOST_RECENT_MAIN_SLEEP",
            "scoreInput": false,
            "scoreCandidate": true,
            "predictionFeature": false,
            "validationAnchor": false,
            "operationalEvent": false,
            "requiredForSubmission": false,
            "requiredForScore": false,
            "missingCodes": [
                "DK_DONT_KNOW",
                "DC_DECLINED",
                "SL_NO_MAIN_SLEEP",
                "TE_TECHNICAL_ERROR",
                "EW_EXPIRED_WINDOW"
            ],
            "privacyClass": "SENSITIVE_SELF_REPORT",
            "actorVisible": true,
            "teamChiuVisible": true,
            "productionVisible": false,
            "calculationVersion": "NOT_AUTHORIZED",
            "questionnaireVersion": "ASDC-Q-0.1",
            "validationStatus": "COGNITIVE_TEST_REQUIRED",
            "evidenceStatus": "REQUIRES_ACTORLOGY_VALIDATION",
            "legacyAliases": []
        },
        {
            "questionId": "ASDC-FAT-01",
            "fieldName": "fatigue_current",
            "constructId": "FAT-CUR",
            "domain": "FATIGUE",
            "wordingKo": "지금 느끼는 전반적인 피로는 어느 정도인가요?",
            "wordingEn": "How much overall fatigue do you feel right now?",
            "responseType": "NUMERIC_RATING_0_10",
            "min": 0,
            "max": 10,
            "step": 1,
            "anchors": [
                {
                    "value": 0,
                    "labelKo": "피로 없음",
                    "labelEn": "No fatigue"
                },
                {
                    "value": 10,
                    "labelKo": "매우 심한 피로",
                    "labelEn": "Very severe fatigue"
                }
            ],
            "higherMeans": "WORSE",
            "recallPeriod": "NOW",
            "scoreInput": false,
            "scoreCandidate": true,
            "predictionFeature": false,
            "validationAnchor": false,
            "operationalEvent": false,
            "requiredForSubmission": false,
            "requiredForScore": false,
            "missingCodes": [
                "DK_DONT_KNOW",
                "DC_DECLINED",
                "BS_BUSY_SHOOTING",
                "NT_NO_PRIVATE_TIME",
                "TE_TECHNICAL_ERROR",
                "EW_EXPIRED_WINDOW"
            ],
            "privacyClass": "SENSITIVE_SELF_REPORT",
            "actorVisible": true,
            "teamChiuVisible": true,
            "productionVisible": false,
            "calculationVersion": "NOT_AUTHORIZED",
            "questionnaireVersion": "ASDC-Q-0.1",
            "validationStatus": "COGNITIVE_TEST_REQUIRED",
            "evidenceStatus": "REQUIRES_ACTORLOGY_VALIDATION",
            "legacyAliases": [
                "fatigue"
            ]
        },
        {
            "questionId": "ASDC-PHY-01",
            "fieldName": "physical_discomfort_current",
            "constructId": "PHY-DIS",
            "domain": "PHYSICAL_STATE",
            "wordingKo": "지금 몸의 불편감은 어느 정도인가요?",
            "wordingEn": "How much physical discomfort do you feel right now?",
            "helperTextKo": "진단이나 부상 여부가 아니라 현재 느끼는 불편감을 묻습니다.",
            "helperTextEn": "This asks about current discomfort, not a diagnosis or injury status.",
            "responseType": "NUMERIC_RATING_0_10",
            "min": 0,
            "max": 10,
            "step": 1,
            "anchors": [
                {
                    "value": 0,
                    "labelKo": "불편감 없음",
                    "labelEn": "No discomfort"
                },
                {
                    "value": 10,
                    "labelKo": "매우 큰 불편감",
                    "labelEn": "Very high discomfort"
                }
            ],
            "higherMeans": "WORSE",
            "recallPeriod": "NOW",
            "scoreInput": false,
            "scoreCandidate": true,
            "predictionFeature": false,
            "validationAnchor": false,
            "operationalEvent": false,
            "requiredForSubmission": false,
            "requiredForScore": false,
            "missingCodes": [
                "DK_DONT_KNOW",
                "DC_DECLINED",
                "BS_BUSY_SHOOTING",
                "NT_NO_PRIVATE_TIME",
                "TE_TECHNICAL_ERROR",
                "EW_EXPIRED_WINDOW"
            ],
            "privacyClass": "HIGHLY_SENSITIVE_SELF_REPORT",
            "actorVisible": true,
            "teamChiuVisible": true,
            "productionVisible": false,
            "calculationVersion": "NOT_AUTHORIZED",
            "questionnaireVersion": "ASDC-Q-0.1",
            "validationStatus": "COGNITIVE_TEST_REQUIRED",
            "evidenceStatus": "REQUIRES_ACTORLOGY_VALIDATION",
            "legacyAliases": [
                "soreness"
            ]
        },
        {
            "questionId": "ASDC-PSY-01",
            "fieldName": "shooting_related_burden",
            "constructId": "PSY-BUR",
            "domain": "PSYCHOSOCIAL_CONTEXT",
            "wordingKo": "지금 오늘의 촬영을 생각했을 때, 느끼는 부담은 어느 정도인가요?",
            "wordingEn": "Considering today's shooting, how much burden do you feel right now?",
            "helperTextKo": "정신건강 선별이나 진단을 위한 질문이 아닙니다.",
            "helperTextEn": "This is not a mental-health screening or diagnostic item.",
            "responseType": "NUMERIC_RATING_0_10",
            "min": 0,
            "max": 10,
            "step": 1,
            "anchors": [
                {
                    "value": 0,
                    "labelKo": "부담 없음",
                    "labelEn": "No burden"
                },
                {
                    "value": 10,
                    "labelKo": "매우 큰 부담",
                    "labelEn": "Very high burden"
                }
            ],
            "higherMeans": "WORSE",
            "recallPeriod": "NOW_CONSIDERING_TODAYS_SHOOT",
            "scoreInput": false,
            "scoreCandidate": true,
            "predictionFeature": false,
            "validationAnchor": false,
            "operationalEvent": false,
            "requiredForSubmission": false,
            "requiredForScore": false,
            "missingCodes": [
                "DK_DONT_KNOW",
                "DC_DECLINED",
                "BS_BUSY_SHOOTING",
                "NT_NO_PRIVATE_TIME",
                "TE_TECHNICAL_ERROR",
                "EW_EXPIRED_WINDOW"
            ],
            "privacyClass": "HIGHLY_SENSITIVE_SELF_REPORT",
            "actorVisible": true,
            "teamChiuVisible": true,
            "productionVisible": false,
            "calculationVersion": "NOT_AUTHORIZED",
            "questionnaireVersion": "ASDC-Q-0.1",
            "validationStatus": "CONTENT_REVIEW_REQUIRED",
            "evidenceStatus": "REQUIRES_CONTENT_AND_COGNITIVE_VALIDATION",
            "legacyAliases": [
                "mentalTension",
                "stress"
            ]
        },
        {
            "questionId": "ASDC-GLB-01",
            "fieldName": "global_condition_anchor",
            "constructId": "GLB-CON",
            "domain": "GLOBAL_SELF_REPORT",
            "wordingKo": "지금 전반적인 컨디션은 어느 정도인가요?",
            "wordingEn": "How would you rate your overall condition right now?",
            "helperTextKo": "촬영 가능 여부나 준비도를 묻는 질문이 아닙니다.",
            "helperTextEn": "This does not ask about shooting eligibility or readiness.",
            "responseType": "NUMERIC_RATING_0_10",
            "min": 0,
            "max": 10,
            "step": 1,
            "anchors": [
                {
                    "value": 0,
                    "labelKo": "매우 좋지 않음",
                    "labelEn": "Very poor"
                },
                {
                    "value": 10,
                    "labelKo": "매우 좋음",
                    "labelEn": "Very good"
                }
            ],
            "higherMeans": "BETTER",
            "recallPeriod": "NOW",
            "scoreInput": false,
            "scoreCandidate": false,
            "predictionFeature": false,
            "validationAnchor": true,
            "operationalEvent": false,
            "requiredForSubmission": false,
            "requiredForScore": false,
            "missingCodes": [
                "DK_DONT_KNOW",
                "DC_DECLINED",
                "BS_BUSY_SHOOTING",
                "NT_NO_PRIVATE_TIME",
                "TE_TECHNICAL_ERROR",
                "EW_EXPIRED_WINDOW"
            ],
            "privacyClass": "SENSITIVE_SELF_REPORT",
            "actorVisible": true,
            "teamChiuVisible": true,
            "productionVisible": false,
            "calculationVersion": "NOT_AUTHORIZED",
            "questionnaireVersion": "ASDC-Q-0.1",
            "validationStatus": "VALIDATION_ANCHOR",
            "evidenceStatus": "REQUIRES_VALIDATION",
            "legacyAliases": [
                "perceivedRecovery",
                "energyLevel"
            ]
        },
        {
            "questionId": "ASDC-SUP-01",
            "fieldName": "support_request_status",
            "constructId": "SUP-REQ",
            "domain": "SUPPORT",
            "wordingKo": "오늘 TEAM CHIU의 확인이나 지원을 원하나요?",
            "wordingEn": "Would you like TEAM CHIU to check in or provide support today?",
            "responseType": "ENUM",
            "anchors": [
                {
                    "value": "YES",
                    "labelKo": "예",
                    "labelEn": "Yes"
                },
                {
                    "value": "NO",
                    "labelKo": "아니요",
                    "labelEn": "No"
                },
                {
                    "value": "UNSURE",
                    "labelKo": "잘 모르겠음",
                    "labelEn": "Unsure"
                }
            ],
            "higherMeans": "NOT_SCORED",
            "recallPeriod": "TODAY",
            "scoreInput": false,
            "scoreCandidate": false,
            "predictionFeature": false,
            "validationAnchor": false,
            "operationalEvent": true,
            "requiredForSubmission": false,
            "requiredForScore": false,
            "missingCodes": [
                "DC_DECLINED",
                "NT_NO_PRIVATE_TIME",
                "TE_TECHNICAL_ERROR",
                "EW_EXPIRED_WINDOW"
            ],
            "privacyClass": "HIGHLY_SENSITIVE_OPERATIONAL_EVENT",
            "actorVisible": true,
            "teamChiuVisible": true,
            "productionVisible": false,
            "calculationVersion": "NOT_APPLICABLE",
            "questionnaireVersion": "ASDC-Q-0.1",
            "validationStatus": "OPERATIONAL_ONLY",
            "evidenceStatus": "NOT_A_MEASUREMENT_SCORE",
            "legacyAliases": [
                "support_request"
            ]
        },
        {
            "questionId": "ASDC-PHY-02",
            "fieldName": "body_region_events",
            "constructId": "PHY-DIS",
            "domain": "PHYSICAL_STATE",
            "wordingKo": "확인받고 싶은 신체 부위가 있나요?",
            "wordingEn": "Are there body regions you would like checked?",
            "responseType": "MULTI_EVENT_CANDIDATE",
            "higherMeans": "NOT_SCORED",
            "recallPeriod": "NOW",
            "scoreInput": false,
            "scoreCandidate": false,
            "predictionFeature": false,
            "validationAnchor": false,
            "operationalEvent": false,
            "requiredForSubmission": false,
            "requiredForScore": false,
            "missingCodes": [
                "NA_NOT_APPLICABLE",
                "DC_DECLINED",
                "NT_NO_PRIVATE_TIME",
                "TE_TECHNICAL_ERROR",
                "EW_EXPIRED_WINDOW"
            ],
            "privacyClass": "HIGHLY_SENSITIVE_SELF_REPORT",
            "actorVisible": true,
            "teamChiuVisible": true,
            "productionVisible": false,
            "calculationVersion": "NOT_APPLICABLE",
            "questionnaireVersion": "ASDC-Q-0.1",
            "validationStatus": "CONTENT_REVIEW_REQUIRED",
            "evidenceStatus": "REQUIRES_CONTRACT_VALIDATION",
            "legacyAliases": [
                "focusArea"
            ]
        },
        {
            "questionId": "ASDC-SUP-02",
            "fieldName": "preferred_support_timing",
            "constructId": "SUP-REQ",
            "domain": "SUPPORT",
            "wordingKo": "언제 확인받거나 지원받는 것이 좋나요?",
            "wordingEn": "When would you prefer to be checked or supported?",
            "responseType": "ENUM_CANDIDATE",
            "anchors": [
                {
                    "value": "AS_SOON_AS_POSSIBLE",
                    "labelKo": "가능한 빨리",
                    "labelEn": "As soon as possible"
                },
                {
                    "value": "DURING_BREAK",
                    "labelKo": "쉬는 시간",
                    "labelEn": "During a break"
                },
                {
                    "value": "AFTER_SHOOT",
                    "labelKo": "촬영 후",
                    "labelEn": "After shooting"
                },
                {
                    "value": "DISCUSS_WITH_STAFF",
                    "labelKo": "스태프와 상의",
                    "labelEn": "Discuss with staff"
                }
            ],
            "higherMeans": "NOT_SCORED",
            "recallPeriod": "TODAY",
            "scoreInput": false,
            "scoreCandidate": false,
            "predictionFeature": false,
            "validationAnchor": false,
            "operationalEvent": true,
            "requiredForSubmission": false,
            "requiredForScore": false,
            "missingCodes": [
                "NA_NOT_APPLICABLE",
                "DK_DONT_KNOW",
                "DC_DECLINED",
                "NT_NO_PRIVATE_TIME",
                "TE_TECHNICAL_ERROR",
                "EW_EXPIRED_WINDOW"
            ],
            "privacyClass": "HIGHLY_SENSITIVE_OPERATIONAL_EVENT",
            "actorVisible": true,
            "teamChiuVisible": true,
            "productionVisible": false,
            "calculationVersion": "NOT_APPLICABLE",
            "questionnaireVersion": "ASDC-Q-0.1",
            "validationStatus": "OPERATIONAL_ONLY",
            "evidenceStatus": "NOT_A_MEASUREMENT_SCORE",
            "legacyAliases": [
                "preferred_check_time"
            ]
        },
        {
            "questionId": "ASDC-SUP-03",
            "fieldName": "support_request_note",
            "constructId": "SUP-REQ",
            "domain": "SUPPORT",
            "wordingKo": "추가로 전달하고 싶은 내용이 있나요?",
            "wordingEn": "Is there anything else you would like to share?",
            "responseType": "OPTIONAL_TEXT",
            "max": 500,
            "higherMeans": "NOT_SCORED",
            "recallPeriod": "TODAY",
            "scoreInput": false,
            "scoreCandidate": false,
            "predictionFeature": false,
            "validationAnchor": false,
            "operationalEvent": true,
            "requiredForSubmission": false,
            "requiredForScore": false,
            "missingCodes": [
                "NA_NOT_APPLICABLE",
                "DC_DECLINED",
                "NT_NO_PRIVATE_TIME",
                "TE_TECHNICAL_ERROR",
                "EW_EXPIRED_WINDOW",
                "OT_OTHER"
            ],
            "privacyClass": "HIGHLY_SENSITIVE_FREE_TEXT",
            "actorVisible": true,
            "teamChiuVisible": true,
            "productionVisible": false,
            "calculationVersion": "NOT_APPLICABLE",
            "questionnaireVersion": "ASDC-Q-0.1",
            "validationStatus": "OPERATIONAL_ONLY",
            "evidenceStatus": "NOT_A_MEASUREMENT_SCORE",
            "legacyAliases": [
                "actor_comment"
            ]
        },
        {
            "questionId": "APEX-LOAD-01",
            "fieldName": "perceived_production_load",
            "constructId": "PEX-LOAD",
            "domain": "PRODUCTION_EXPOSURE",
            "wordingKo": "해당 촬영일 전체를 기준으로 느낀 촬영 부하는 어느 정도였나요?",
            "wordingEn": "Across the entire production day, how much production load did you perceive?",
            "helperTextKo": "시간과 곱하지 않으며 단일 인지 부하 응답으로만 기록합니다.",
            "helperTextEn": "Record only the perceived load response; do not multiply it by duration.",
            "responseType": "NUMERIC_RATING_0_10",
            "min": 0,
            "max": 10,
            "step": 1,
            "anchors": [
                {
                    "value": 0,
                    "labelKo": "거의 없음",
                    "labelEn": "Almost none"
                },
                {
                    "value": 10,
                    "labelKo": "최대한 큼",
                    "labelEn": "Extremely high"
                }
            ],
            "higherMeans": "GREATER_LOAD",
            "recallPeriod": "ENTIRE_PRODUCTION_DAY",
            "scoreInput": false,
            "scoreCandidate": false,
            "predictionFeature": false,
            "validationAnchor": false,
            "operationalEvent": false,
            "requiredForSubmission": false,
            "requiredForScore": false,
            "missingCodes": [
                "NS_NOT_SCHEDULED",
                "DK_DONT_KNOW",
                "RC_CANNOT_RECALL",
                "DC_DECLINED",
                "TE_TECHNICAL_ERROR",
                "EW_EXPIRED_WINDOW",
                "PD_PRODUCTION_DAY_CHANGED"
            ],
            "privacyClass": "SENSITIVE_SELF_REPORT",
            "actorVisible": true,
            "teamChiuVisible": true,
            "productionVisible": false,
            "calculationVersion": "NOT_AUTHORIZED",
            "questionnaireVersion": "APEX-Q-0.1",
            "validationStatus": "RESEARCH_EXTENSION",
            "evidenceStatus": "REQUIRES_ACTORLOGY_VALIDATION",
            "legacyAliases": [
                "sceneDemand",
                "previous_day_perceived_load"
            ]
        }
    ],
    "missingCodes": [
        {
            "code": "NA_NOT_APPLICABLE",
            "labelKo": "해당 없음",
            "labelEn": "Not applicable",
            "actorSelectable": true,
            "systemGenerated": false,
            "countsAsValidResponse": false
        },
        {
            "code": "NS_NOT_SCHEDULED",
            "labelKo": "일정 없음",
            "labelEn": "Not scheduled",
            "actorSelectable": true,
            "systemGenerated": false,
            "countsAsValidResponse": false
        },
        {
            "code": "DK_DONT_KNOW",
            "labelKo": "잘 모르겠음",
            "labelEn": "Do not know",
            "actorSelectable": true,
            "systemGenerated": false,
            "countsAsValidResponse": false
        },
        {
            "code": "RC_CANNOT_RECALL",
            "labelKo": "기억나지 않음",
            "labelEn": "Cannot recall",
            "actorSelectable": true,
            "systemGenerated": false,
            "countsAsValidResponse": false
        },
        {
            "code": "DC_DECLINED",
            "labelKo": "응답하지 않음",
            "labelEn": "Declined",
            "actorSelectable": true,
            "systemGenerated": false,
            "countsAsValidResponse": false
        },
        {
            "code": "BS_BUSY_SHOOTING",
            "labelKo": "촬영 중이라 응답 어려움",
            "labelEn": "Busy shooting",
            "actorSelectable": true,
            "systemGenerated": false,
            "countsAsValidResponse": false
        },
        {
            "code": "NT_NO_PRIVATE_TIME",
            "labelKo": "개인적으로 응답할 시간 없음",
            "labelEn": "No private time",
            "actorSelectable": true,
            "systemGenerated": false,
            "countsAsValidResponse": false
        },
        {
            "code": "AL_ALERT_NOT_SEEN",
            "labelKo": "알림을 보지 못함",
            "labelEn": "Alert not seen",
            "actorSelectable": false,
            "systemGenerated": true,
            "countsAsValidResponse": false
        },
        {
            "code": "TE_TECHNICAL_ERROR",
            "labelKo": "기술 오류",
            "labelEn": "Technical error",
            "actorSelectable": false,
            "systemGenerated": true,
            "countsAsValidResponse": false
        },
        {
            "code": "EW_EXPIRED_WINDOW",
            "labelKo": "응답 시간 만료",
            "labelEn": "Expired window",
            "actorSelectable": false,
            "systemGenerated": true,
            "countsAsValidResponse": false
        },
        {
            "code": "PD_PRODUCTION_DAY_CHANGED",
            "labelKo": "촬영일 변경",
            "labelEn": "Production day changed",
            "actorSelectable": false,
            "systemGenerated": true,
            "countsAsValidResponse": false
        },
        {
            "code": "SL_NO_MAIN_SLEEP",
            "labelKo": "주 수면 없음",
            "labelEn": "No main sleep",
            "actorSelectable": true,
            "systemGenerated": false,
            "countsAsValidResponse": false
        },
        {
            "code": "OT_OTHER",
            "labelKo": "기타",
            "labelEn": "Other",
            "actorSelectable": true,
            "systemGenerated": false,
            "countsAsValidResponse": false
        },
        {
            "code": "UK_UNKNOWN",
            "labelKo": "알 수 없음",
            "labelEn": "Unknown",
            "actorSelectable": false,
            "systemGenerated": true,
            "countsAsValidResponse": false
        }
    ],
    "accessMatrix": [
        {
            "role": "ACTOR",
            "scope": "OWN_RECORDS_ONLY",
            "ownRawResponses": true,
            "ownTrend": true,
            "ownSupportRequest": true,
            "assignedProjectIndividualData": false,
            "pseudonymizedResearchData": false,
            "approvedDerivedData": false,
            "auditData": false,
            "crossUserAccess": false,
            "individualMeasurementAccess": true,
            "conditions": "Authenticated actor identity must match the record owner."
        },
        {
            "role": "TEAM_CHIU_STAFF",
            "scope": "ASSIGNED_PROJECT_ONLY",
            "ownRawResponses": false,
            "ownTrend": false,
            "ownSupportRequest": false,
            "assignedProjectIndividualData": true,
            "pseudonymizedResearchData": false,
            "approvedDerivedData": false,
            "auditData": false,
            "crossUserAccess": false,
            "individualMeasurementAccess": true,
            "conditions": "Active staff role and current project assignment are required."
        },
        {
            "role": "TEAM_CHIU_LEAD",
            "scope": "APPROVED_PROJECT_ONLY",
            "ownRawResponses": false,
            "ownTrend": false,
            "ownSupportRequest": false,
            "assignedProjectIndividualData": true,
            "pseudonymizedResearchData": false,
            "approvedDerivedData": true,
            "auditData": true,
            "crossUserAccess": false,
            "individualMeasurementAccess": true,
            "conditions": "Lead access is limited to explicitly approved projects and auditable purpose."
        },
        {
            "role": "RESEARCHER",
            "scope": "SEPARATE_RESEARCH_DATASET_ONLY",
            "ownRawResponses": false,
            "ownTrend": false,
            "ownSupportRequest": false,
            "assignedProjectIndividualData": false,
            "pseudonymizedResearchData": true,
            "approvedDerivedData": true,
            "auditData": false,
            "crossUserAccess": false,
            "individualMeasurementAccess": false,
            "conditions": "Separate research consent, pseudonymization, minimization, and protocol approval are required."
        },
        {
            "role": "SYSTEM_SERVICE",
            "scope": "APPROVED_SERVICE_PURPOSE_ONLY",
            "ownRawResponses": false,
            "ownTrend": false,
            "ownSupportRequest": false,
            "assignedProjectIndividualData": false,
            "pseudonymizedResearchData": false,
            "approvedDerivedData": true,
            "auditData": true,
            "crossUserAccess": false,
            "individualMeasurementAccess": false,
            "conditions": "Only approved derived processing and audit operations; no independent human viewing authority."
        },
        {
            "role": "PRODUCTION",
            "scope": "NO_INDIVIDUAL_MEASUREMENT_ACCESS",
            "ownRawResponses": false,
            "ownTrend": false,
            "ownSupportRequest": false,
            "assignedProjectIndividualData": false,
            "pseudonymizedResearchData": false,
            "approvedDerivedData": false,
            "auditData": false,
            "crossUserAccess": false,
            "individualMeasurementAccess": false,
            "conditions": "No individual Morning, Body, Support, Intervention, Outcome, Follow-up, or Trend access."
        }
    ],
    "legacyAliases": [
        {
            "legacyField": "fatigue",
            "canonicalCandidate": "fatigue_current",
            "classification": "MIGRATE_WITH_REVIEW",
            "automaticMigrationAuthorized": false,
            "rationale": "Semantic and scale equivalence must be reviewed before any separately authorized migration."
        },
        {
            "legacyField": "mentalTension",
            "canonicalCandidate": "shooting_related_burden",
            "classification": "DO_NOT_MIGRATE",
            "automaticMigrationAuthorized": false,
            "rationale": "Construct and wording equivalence have not been established."
        },
        {
            "legacyField": "sceneDemand",
            "canonicalCandidate": "perceived_production_load",
            "classification": "DO_NOT_MIGRATE",
            "automaticMigrationAuthorized": false,
            "rationale": "Context and recall period are not established as equivalent."
        },
        {
            "legacyField": "perceivedRecovery",
            "canonicalCandidate": "global_condition_anchor",
            "classification": "DO_NOT_MIGRATE",
            "automaticMigrationAuthorized": false,
            "rationale": "Recovery meaning cannot be relabeled as a global validation anchor."
        },
        {
            "legacyField": "energyLevel",
            "canonicalCandidate": "global_condition_anchor",
            "classification": "DO_NOT_MIGRATE",
            "automaticMigrationAuthorized": false,
            "rationale": "Energy meaning cannot be relabeled as a global validation anchor."
        },
        {
            "legacyField": "focusArea",
            "canonicalCandidate": "body_region_events",
            "classification": "KEEP_AND_WRAP",
            "automaticMigrationAuthorized": false,
            "rationale": "Preserve the legacy field and wrap only in a future versioned contract."
        },
        {
            "legacyField": "metrics.readiness",
            "canonicalCandidate": null,
            "classification": "DEPRECATE_LATER",
            "automaticMigrationAuthorized": false,
            "rationale": "Legacy composite remains quarantined and has no canonical field."
        },
        {
            "legacyField": "metrics.sceneRisk",
            "canonicalCandidate": null,
            "classification": "DEPRECATE_LATER",
            "automaticMigrationAuthorized": false,
            "rationale": "Legacy risk output remains quarantined and has no canonical field."
        },
        {
            "legacyField": "metrics.actionLevel",
            "canonicalCandidate": null,
            "classification": "DEPRECATE_LATER",
            "automaticMigrationAuthorized": false,
            "rationale": "Legacy decision output remains quarantined and has no canonical field."
        }
    ],
    "traceability": [
        {
            "constructId": "SLP-DUR",
            "questionId": "ASDC-SLP-01",
            "fieldName": "sleep_duration_min",
            "wordingVersion": "ASDC-Q-0.1",
            "responseScale": "INTEGER_MINUTES",
            "missingRule": "EXPLICIT_MISSING_CODES",
            "calculationRule": "NOT_AUTHORIZED",
            "dashboardRule": "NOT_IMPLEMENTED",
            "validationStudy": "VALIDATION_REQUIRED",
            "analysisVariable": "sleep_duration_min",
            "publicationOutput": "NOT_AUTHORIZED",
            "appComponent": "NOT_IMPLEMENTED",
            "implementationTest": "masterRegistry.test.ts"
        },
        {
            "constructId": "SLP-QLT",
            "questionId": "ASDC-SLP-02",
            "fieldName": "sleep_quality",
            "wordingVersion": "ASDC-Q-0.1",
            "responseScale": "ORDINAL_1_5_CANDIDATE",
            "missingRule": "EXPLICIT_MISSING_CODES",
            "calculationRule": "NOT_AUTHORIZED",
            "dashboardRule": "NOT_IMPLEMENTED",
            "validationStudy": "VALIDATION_REQUIRED",
            "analysisVariable": "sleep_quality",
            "publicationOutput": "NOT_AUTHORIZED",
            "appComponent": "NOT_IMPLEMENTED",
            "implementationTest": "masterRegistry.test.ts"
        },
        {
            "constructId": "FAT-CUR",
            "questionId": "ASDC-FAT-01",
            "fieldName": "fatigue_current",
            "wordingVersion": "ASDC-Q-0.1",
            "responseScale": "NUMERIC_RATING_0_10",
            "missingRule": "EXPLICIT_MISSING_CODES",
            "calculationRule": "NOT_AUTHORIZED",
            "dashboardRule": "NOT_IMPLEMENTED",
            "validationStudy": "VALIDATION_REQUIRED",
            "analysisVariable": "fatigue_current",
            "publicationOutput": "NOT_AUTHORIZED",
            "appComponent": "NOT_IMPLEMENTED",
            "implementationTest": "masterRegistry.test.ts"
        },
        {
            "constructId": "PHY-DIS",
            "questionId": "ASDC-PHY-01",
            "fieldName": "physical_discomfort_current",
            "wordingVersion": "ASDC-Q-0.1",
            "responseScale": "NUMERIC_RATING_0_10",
            "missingRule": "EXPLICIT_MISSING_CODES",
            "calculationRule": "NOT_AUTHORIZED",
            "dashboardRule": "NOT_IMPLEMENTED",
            "validationStudy": "VALIDATION_REQUIRED",
            "analysisVariable": "physical_discomfort_current",
            "publicationOutput": "NOT_AUTHORIZED",
            "appComponent": "NOT_IMPLEMENTED",
            "implementationTest": "masterRegistry.test.ts"
        },
        {
            "constructId": "PSY-BUR",
            "questionId": "ASDC-PSY-01",
            "fieldName": "shooting_related_burden",
            "wordingVersion": "ASDC-Q-0.1",
            "responseScale": "NUMERIC_RATING_0_10",
            "missingRule": "EXPLICIT_MISSING_CODES",
            "calculationRule": "NOT_AUTHORIZED",
            "dashboardRule": "NOT_IMPLEMENTED",
            "validationStudy": "VALIDATION_REQUIRED",
            "analysisVariable": "shooting_related_burden",
            "publicationOutput": "NOT_AUTHORIZED",
            "appComponent": "NOT_IMPLEMENTED",
            "implementationTest": "masterRegistry.test.ts"
        },
        {
            "constructId": "GLB-CON",
            "questionId": "ASDC-GLB-01",
            "fieldName": "global_condition_anchor",
            "wordingVersion": "ASDC-Q-0.1",
            "responseScale": "NUMERIC_RATING_0_10",
            "missingRule": "EXPLICIT_MISSING_CODES",
            "calculationRule": "NOT_AUTHORIZED",
            "dashboardRule": "NOT_IMPLEMENTED",
            "validationStudy": "VALIDATION_REQUIRED",
            "analysisVariable": "global_condition_anchor",
            "publicationOutput": "NOT_AUTHORIZED",
            "appComponent": "NOT_IMPLEMENTED",
            "implementationTest": "masterRegistry.test.ts"
        },
        {
            "constructId": "SUP-REQ",
            "questionId": "ASDC-SUP-01",
            "fieldName": "support_request_status",
            "wordingVersion": "ASDC-Q-0.1",
            "responseScale": "ENUM",
            "missingRule": "EXPLICIT_MISSING_CODES",
            "calculationRule": "NOT_APPLICABLE",
            "dashboardRule": "NOT_IMPLEMENTED",
            "validationStudy": "VALIDATION_REQUIRED",
            "analysisVariable": "support_request_status",
            "publicationOutput": "NOT_AUTHORIZED",
            "appComponent": "NOT_IMPLEMENTED",
            "implementationTest": "masterRegistry.test.ts"
        },
        {
            "constructId": "PHY-DIS",
            "questionId": "ASDC-PHY-02",
            "fieldName": "body_region_events",
            "wordingVersion": "ASDC-Q-0.1",
            "responseScale": "MULTI_EVENT_CANDIDATE",
            "missingRule": "EXPLICIT_MISSING_CODES",
            "calculationRule": "NOT_APPLICABLE",
            "dashboardRule": "NOT_IMPLEMENTED",
            "validationStudy": "VALIDATION_REQUIRED",
            "analysisVariable": "body_region_events",
            "publicationOutput": "NOT_AUTHORIZED",
            "appComponent": "NOT_IMPLEMENTED",
            "implementationTest": "masterRegistry.test.ts"
        },
        {
            "constructId": "SUP-REQ",
            "questionId": "ASDC-SUP-02",
            "fieldName": "preferred_support_timing",
            "wordingVersion": "ASDC-Q-0.1",
            "responseScale": "ENUM_CANDIDATE",
            "missingRule": "EXPLICIT_MISSING_CODES",
            "calculationRule": "NOT_APPLICABLE",
            "dashboardRule": "NOT_IMPLEMENTED",
            "validationStudy": "VALIDATION_REQUIRED",
            "analysisVariable": "preferred_support_timing",
            "publicationOutput": "NOT_AUTHORIZED",
            "appComponent": "NOT_IMPLEMENTED",
            "implementationTest": "masterRegistry.test.ts"
        },
        {
            "constructId": "SUP-REQ",
            "questionId": "ASDC-SUP-03",
            "fieldName": "support_request_note",
            "wordingVersion": "ASDC-Q-0.1",
            "responseScale": "OPTIONAL_TEXT",
            "missingRule": "EXPLICIT_MISSING_CODES",
            "calculationRule": "NOT_APPLICABLE",
            "dashboardRule": "NOT_IMPLEMENTED",
            "validationStudy": "VALIDATION_REQUIRED",
            "analysisVariable": "support_request_note",
            "publicationOutput": "NOT_AUTHORIZED",
            "appComponent": "NOT_IMPLEMENTED",
            "implementationTest": "masterRegistry.test.ts"
        },
        {
            "constructId": "PEX-LOAD",
            "questionId": "APEX-LOAD-01",
            "fieldName": "perceived_production_load",
            "wordingVersion": "APEX-Q-0.1",
            "responseScale": "NUMERIC_RATING_0_10",
            "missingRule": "EXPLICIT_MISSING_CODES",
            "calculationRule": "NOT_AUTHORIZED",
            "dashboardRule": "NOT_IMPLEMENTED",
            "validationStudy": "VALIDATION_REQUIRED",
            "analysisVariable": "perceived_production_load",
            "publicationOutput": "NOT_AUTHORIZED",
            "appComponent": "NOT_IMPLEMENTED",
            "implementationTest": "masterRegistry.test.ts"
        }
    ],
    "canonicalOutputs": []
};
//# sourceMappingURL=masterRegistry.generated.js.map