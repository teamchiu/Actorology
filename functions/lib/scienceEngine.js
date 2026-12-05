"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LEGACY_DAILY_CHECK_CONTRACT = void 0;
exports.normalizeDailyAnswers = normalizeDailyAnswers;
exports.buildServerDailyMetrics = buildServerDailyMetrics;
exports.applyPersonalHistory = applyPersonalHistory;
exports.summarizeHealthRecord = summarizeHealthRecord;
exports.buildTrendSummary = buildTrendSummary;
exports.isWeeklyGrowthGoal = isWeeklyGrowthGoal;
exports.isGrowthMissionId = isGrowthMissionId;
exports.normalizeMissionCompletions = normalizeMissionCompletions;
exports.loadGrowthMissionHistory = loadGrowthMissionHistory;
exports.pruneGrowthMissionHistory = pruneGrowthMissionHistory;
const helpers_1 = require("./helpers");
exports.LEGACY_DAILY_CHECK_CONTRACT = {
    questionnaire_version: 'questionnaire_v1',
    scale_version: 'legacy_likert5_v1',
    body_registry_version: 'legacy_text_area_v1',
    body_registry_hash: 'legacy-not-versioned',
    runtime_bundle_version: 'subjective-readiness-v7',
    runtime_mode: 'runtime_legacy',
    report_version: 'report_legacy',
    actor_visibility_policy: 'raw_answers_only_v1_2',
};
function clamp(value, min = 0, max = 100) {
    return Math.max(min, Math.min(max, value));
}
function asScore(value) {
    return clamp((value - 1) * 25);
}
function inverseScore(value) {
    return clamp((5 - value) * 25);
}
function mean(values) {
    return values.reduce((sum, value) => sum + value, 0) / values.length;
}
function weightedScore(items) {
    const totalWeight = items.reduce((sum, [, weight]) => sum + weight, 0);
    return clamp(items.reduce((sum, [value, weight]) => sum + value * weight, 0) / totalWeight);
}
function isLikert5(value) {
    return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 5;
}
function num(value, fallback = 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
}
function avg(values) {
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}
function normalizeDailyAnswers(raw) {
    const required = ['perceivedRecovery', 'fatigue', 'mentalTension', 'energyLevel', 'sceneDemand'];
    required.forEach((field) => {
        if (!isLikert5(raw[field])) {
            throw new Error(`INVALID_DAILY_CHECK_${field}`);
        }
    });
    if (typeof raw.focusArea !== 'string' || raw.focusArea.trim().length === 0) {
        throw new Error('INVALID_DAILY_CHECK_focusArea');
    }
    const demandingScene = typeof raw.demandingScene === 'string' && raw.demandingScene.trim()
        ? raw.demandingScene.trim().slice(0, 120)
        : '';
    return Object.assign({ perceivedRecovery: raw.perceivedRecovery, fatigue: raw.fatigue, mentalTension: raw.mentalTension, energyLevel: raw.energyLevel, sceneDemand: raw.sceneDemand, focusArea: raw.focusArea.trim().slice(0, 120) }, (demandingScene ? { demandingScene } : {}));
}
function buildServerDailyMetrics(answers, date) {
    const sleepRecovery = asScore(answers.perceivedRecovery);
    const bodyReadiness = weightedScore([
        [asScore(answers.energyLevel), 0.30],
        [asScore(answers.perceivedRecovery), 0.35],
        [inverseScore(answers.fatigue), 0.35],
    ]);
    const mentalReadiness = weightedScore([
        [inverseScore(answers.mentalTension), 0.70],
        [asScore(answers.energyLevel), 0.30],
    ]);
    const strainReserve = weightedScore([
        [inverseScore(answers.fatigue), 0.40],
        [asScore(answers.perceivedRecovery), 0.35],
        [asScore(answers.energyLevel), 0.25],
    ]);
    const sceneTolerance = weightedScore([
        [bodyReadiness, 0.34],
        [mentalReadiness, 0.26],
        [strainReserve, 0.20],
        [inverseScore(answers.sceneDemand), 0.12],
        [inverseScore(answers.sceneDemand), 0.08],
    ]);
    const fatigueBurden = asScore(answers.fatigue);
    const painBurden = 0;
    const mentalBurden = asScore(answers.mentalTension);
    const illnessBurden = 0;
    const sceneBurden = asScore(answers.sceneDemand);
    const penalty = (answers.fatigue >= 5 ? 5 : 0) +
        (answers.mentalTension >= 5 ? 5 : 0) +
        (answers.sceneDemand >= 5 && strainReserve < 55 ? 5 : 0);
    const readiness = Math.round(clamp(weightedScore([
        [sleepRecovery, 0.24],
        [bodyReadiness, 0.28],
        [mentalReadiness, 0.20],
        [strainReserve, 0.18],
        [sceneTolerance, 0.10],
    ]) - penalty));
    const mismatch = Math.max(0, sceneBurden - sceneTolerance);
    const sceneRisk = Math.round(clamp(sceneBurden * 0.32 +
        painBurden * 0.20 +
        fatigueBurden * 0.18 +
        mentalBurden * 0.14 +
        illnessBurden * 0.10 +
        (100 - readiness) * 0.16 +
        mismatch * 0.12));
    const sceneStrain = Number((21 * Math.pow(sceneRisk / 100, 1.35)).toFixed(1));
    const actionLevel = sceneRisk >= 78
        ? 'Red'
        : sceneRisk >= 62 || readiness < 50
            ? 'Orange'
            : sceneRisk >= 42 || readiness < 72
                ? 'Yellow'
                : 'Green';
    const status = readiness < 55 ? 'Focus' : readiness < 75 ? 'Watch' : 'OK';
    return {
        date,
        readiness,
        sceneRisk,
        sceneStrain,
        confidence: 60,
        actionLevel,
        status,
        color: status === 'Focus' ? 'rgba(255, 94, 94, 0.4)' : status === 'Watch' ? 'rgba(255, 179, 64, 0.4)' : 'rgba(0, 255, 157, 0.4)',
        labels: {
            sleep: Math.round(sleepRecovery),
            load: Math.round(100 - bodyReadiness),
            scene: Math.round(sceneTolerance),
        },
        subscores: {
            sleepRecovery: Math.round(sleepRecovery),
            bodyReadiness: Math.round(bodyReadiness),
            mentalReadiness: Math.round(mentalReadiness),
            strainReserve: Math.round(strainReserve),
            sceneTolerance: Math.round(sceneTolerance),
        },
        burden: {
            fatigue: Math.round(fatigueBurden),
            pain: Math.round(painBurden),
            mental: Math.round(mentalBurden),
            illness: Math.round(illnessBurden),
            scene: Math.round(sceneBurden),
        },
        reportMetrics: [],
        riskFlags: [],
        inferredFields: [],
        protocol: {
            mode: 'triage',
            directFields: ['perceivedRecovery', 'fatigue', 'mentalTension', 'energyLevel', 'focusArea', 'sceneDemand'],
            inferredFields: [],
            adaptiveBranches: [],
            evidenceModel: 'subjective-readiness-v7',
            researchUse: {
                suitableForImmediateTriage: true,
                suitableForTrendDisplay: true,
                minimumDailyProfileComplete: false,
            },
        },
        coachingMessage: {
            ko: '서버에서 Daily Check 답변만 기반으로 내부 운영 신호를 계산했습니다.',
            en: 'Internal operational signals were computed server-side from Daily Check answers only.',
        },
        insight: {
            ko: '배우 화면에는 자기 기록과 개인 기준선 변화만 표시합니다.',
            en: 'Actor screens show self-records only.',
        },
        answers,
    };
}
function applyPersonalHistory(metrics, priorCheckins, healthSummary) {
    const valid = priorCheckins
        .filter((item) => (item === null || item === void 0 ? void 0 : item.answers) && (item === null || item === void 0 ? void 0 : item.metrics))
        .slice(0, 28);
    const baselineApplied = valid.length >= 7;
    const recoveryValues = valid.map((item) => Number(item.answers.perceivedRecovery)).filter(isLikert5);
    const fatigueValues = valid.map((item) => Number(item.answers.fatigue)).filter(isLikert5);
    const recoveryBaseline = baselineApplied && recoveryValues.length >= 7 ? mean(recoveryValues) : null;
    const fatigueBaseline = baselineApplied && fatigueValues.length >= 7 ? mean(fatigueValues) : null;
    const recoveryDelta = recoveryBaseline === null ? null : Number((metrics.answers.perceivedRecovery - recoveryBaseline).toFixed(1));
    const fatigueDelta = fatigueBaseline === null ? null : Number((metrics.answers.fatigue - fatigueBaseline).toFixed(1));
    const normalizedArea = metrics.answers.focusArea.trim().toLowerCase();
    const historyAreaMatched = normalizedArea !== 'general' && healthSummary.risk_areas
        .some((area) => area.trim().toLowerCase() === normalizedArea);
    if (historyAreaMatched) {
        metrics.readiness = Math.max(0, metrics.readiness - 3);
        metrics.sceneRisk = Math.round(clamp(metrics.sceneRisk + 3));
        metrics.sceneStrain = Number((21 * Math.pow(metrics.sceneRisk / 100, 1.35)).toFixed(1));
        metrics.riskFlags.push({
            id: 'history-linked-area',
            severity: 'medium',
            titleKo: '관리 이력 부위 확인',
            titleEn: 'Managed history area check',
            detailKo: '오늘 선택한 부위가 기존 관리 이력과 겹칩니다. 담당 선생님과 짧게 확인하세요.',
            detailEn: 'Today\'s selected area overlaps with the actor\'s managed history. Check briefly with staff.',
        });
    }
    if ((recoveryDelta !== null && recoveryDelta <= -1) || (fatigueDelta !== null && fatigueDelta >= 1)) {
        metrics.riskFlags.push({
            id: 'personal-baseline-change',
            severity: 'medium',
            titleKo: '평소 대비 변화',
            titleEn: 'Change from personal baseline',
            detailKo: '최근 본인 기록보다 회복감이 낮거나 피로감이 높습니다. 촬영 부담과 함께 확인하세요.',
            detailEn: 'Recovery is lower or fatigue is higher than this actor\'s recent baseline. Review with scene demand.',
        });
    }
    metrics.status = metrics.readiness < 55 ? 'Focus' : metrics.readiness < 75 ? 'Watch' : 'OK';
    metrics.actionLevel = metrics.sceneRisk >= 78
        ? 'Red'
        : metrics.sceneRisk >= 62 || metrics.readiness < 50
            ? 'Orange'
            : metrics.sceneRisk >= 42 || metrics.readiness < 72 || metrics.riskFlags.length > 0
                ? 'Yellow'
                : 'Green';
    metrics.color = metrics.status === 'Focus'
        ? 'rgba(255, 94, 94, 0.4)'
        : metrics.status === 'Watch'
            ? 'rgba(255, 179, 64, 0.4)'
            : 'rgba(0, 255, 157, 0.4)';
    metrics.personalContext = {
        sampleSize: valid.length,
        baselineApplied,
        recoveryDelta,
        fatigueDelta,
        historyAreaMatched,
    };
    metrics.coachingMessage = baselineApplied
        ? {
            ko: '오늘 답변을 최근 본인 기록과 비교해 현장 확인 신호를 정리했습니다.',
            en: 'Today\'s answers were interpreted against this actor\'s recent records.',
        }
        : {
            ko: `개인 기준선을 만드는 중입니다. 유효 기록 ${valid.length}/7`,
            en: `Building a personal baseline: ${valid.length}/7 valid records.`,
        };
    return metrics;
}
function summarizeHealthRecord(data) {
    const baseline = (data === null || data === void 0 ? void 0 : data.baseline) && typeof data.baseline === 'object'
        ? data.baseline
        : {};
    const injuryHistory = (0, helpers_1.toRecordList)(data === null || data === void 0 ? void 0 : data.injuryHistory);
    const carePlans = (0, helpers_1.toRecordList)(data === null || data === void 0 ? void 0 : data.carePlans);
    const treatmentLog = (0, helpers_1.toRecordList)(data === null || data === void 0 ? void 0 : data.treatmentLog);
    const rehabProgress = (0, helpers_1.toRecordList)(data === null || data === void 0 ? void 0 : data.rehabProgress);
    const healthEvents = (0, helpers_1.toRecordList)(data === null || data === void 0 ? void 0 : data.healthEvents);
    const activeCarePlans = carePlans.filter((plan) => plan.status === 'active');
    const activeInjuries = injuryHistory.filter((injury) => injury.status !== 'resolved');
    const baselineRiskAreas = (0, helpers_1.toStringList)(baseline.recurringPainAreas);
    const riskAreas = Array.from(new Set([
        ...baselineRiskAreas,
        ...activeInjuries.map((injury) => typeof injury.area === 'string' ? injury.area : ''),
        ...activeCarePlans.flatMap((plan) => (0, helpers_1.toStringList)(plan.focusAreas)),
    ].filter(Boolean))).slice(0, 4);
    const latestRehab = rehabProgress
        .filter((entry) => typeof entry.updatedAt === 'string')
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))[0];
    const latestTreatment = treatmentLog
        .filter((entry) => typeof entry.performedAt === 'string')
        .sort((a, b) => String(b.performedAt).localeCompare(String(a.performedAt)))[0];
    const latestHealthEvent = healthEvents
        .filter((entry) => typeof entry.date === 'string')
        .sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    const structuredBaselineComplete = Boolean(baseline.currentStatus &&
        (0, helpers_1.toStringList)(baseline.exertionalWarningSigns).length &&
        baseline.recurringPainStatus &&
        baseline.significantHistoryStatus &&
        baseline.medicalStatus &&
        baseline.workStatus &&
        (0, helpers_1.toStringList)(baseline.recoveryFactors).length);
    const baselineComplete = Boolean(structuredBaselineComplete ||
        baseline.chronicConditions ||
        baseline.medicalHistory ||
        baseline.medications ||
        baseline.allergies ||
        baseline.workLimitations ||
        baselineRiskAreas.length);
    const careStatus = latestRehab
        ? 'rehab'
        : activeCarePlans.length > 0
            ? 'active-care'
            : activeInjuries.length > 0
                ? 'history-watch'
                : 'baseline';
    return {
        injury_count: injuryHistory.length,
        active_care_plan: activeCarePlans.length > 0,
        active_care_plan_count: activeCarePlans.length,
        baseline_complete: baselineComplete,
        health_event_count: healthEvents.length,
        rehab_phase: typeof (latestRehab === null || latestRehab === void 0 ? void 0 : latestRehab.phase) === 'string' ? latestRehab.phase : undefined,
        last_treatment_at: typeof (latestTreatment === null || latestTreatment === void 0 ? void 0 : latestTreatment.performedAt) === 'string' ? latestTreatment.performedAt : undefined,
        last_health_event_at: typeof (latestHealthEvent === null || latestHealthEvent === void 0 ? void 0 : latestHealthEvent.date) === 'string' ? latestHealthEvent.date : undefined,
        risk_areas: riskAreas,
        care_status: careStatus,
    };
}
function buildTrendSummary(checkins) {
    const valid = checkins
        .filter((item) => (item === null || item === void 0 ? void 0 : item.metrics) && (item === null || item === void 0 ? void 0 : item.date))
        .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const recent = valid.slice(-3);
    const previous = valid.slice(-6, -3);
    const recoveryRecent = avg(recent.map((item) => { var _a, _b, _c, _d, _e; return num((_c = (_b = (_a = item.metrics) === null || _a === void 0 ? void 0 : _a.subscores) === null || _b === void 0 ? void 0 : _b.sleepRecovery) !== null && _c !== void 0 ? _c : (_e = (_d = item.metrics) === null || _d === void 0 ? void 0 : _d.labels) === null || _e === void 0 ? void 0 : _e.sleep); }));
    const recoveryPrevious = avg(previous.map((item) => { var _a, _b, _c, _d, _e; return num((_c = (_b = (_a = item.metrics) === null || _a === void 0 ? void 0 : _a.subscores) === null || _b === void 0 ? void 0 : _b.sleepRecovery) !== null && _c !== void 0 ? _c : (_e = (_d = item.metrics) === null || _d === void 0 ? void 0 : _d.labels) === null || _e === void 0 ? void 0 : _e.sleep); }));
    const fatigueRecent = avg(recent.map((item) => { var _a, _b; return num((_b = (_a = item.metrics) === null || _a === void 0 ? void 0 : _a.burden) === null || _b === void 0 ? void 0 : _b.fatigue); }));
    const fatiguePrevious = avg(previous.map((item) => { var _a, _b; return num((_b = (_a = item.metrics) === null || _a === void 0 ? void 0 : _a.burden) === null || _b === void 0 ? void 0 : _b.fatigue); }));
    const mentalRecent = avg(recent.map((item) => { var _a, _b; return num((_b = (_a = item.metrics) === null || _a === void 0 ? void 0 : _a.burden) === null || _b === void 0 ? void 0 : _b.mental); }));
    const mentalPrevious = avg(previous.map((item) => { var _a, _b; return num((_b = (_a = item.metrics) === null || _a === void 0 ? void 0 : _a.burden) === null || _b === void 0 ? void 0 : _b.mental); }));
    const sceneRecent = avg(recent.map((item) => { var _a, _b; return num((_b = (_a = item.metrics) === null || _a === void 0 ? void 0 : _a.burden) === null || _b === void 0 ? void 0 : _b.scene); }));
    const scenePrevious = avg(previous.map((item) => { var _a, _b; return num((_b = (_a = item.metrics) === null || _a === void 0 ? void 0 : _a.burden) === null || _b === void 0 ? void 0 : _b.scene); }));
    const recoveryDelta = Math.round(recoveryRecent - recoveryPrevious);
    const fatigueDelta = Math.round(fatigueRecent - fatiguePrevious);
    const mentalDelta = Math.round(mentalRecent - mentalPrevious);
    const sceneDelta = Math.round(sceneRecent - scenePrevious);
    const loadDelta = Math.round((fatigueDelta + mentalDelta + sceneDelta) / 3);
    let direction = 'insufficient';
    let label = '기록 부족';
    if (valid.length >= 6) {
        if (recoveryDelta <= -12) {
            direction = 'recovery-down';
            label = '회복 하락';
        }
        else if (loadDelta >= 12) {
            direction = 'load-up';
            label = '부담 상승';
        }
        else if (recoveryDelta >= 10 && loadDelta <= 4) {
            direction = 'improving';
            label = '회복 개선';
        }
        else {
            direction = 'stable';
            label = '안정';
        }
    }
    return {
        count: valid.length,
        direction,
        label,
        recovery_delta: recoveryDelta,
        fatigue_delta: fatigueDelta,
        mental_delta: mentalDelta,
        scene_delta: sceneDelta,
        load_delta: loadDelta,
    };
}
function isWeeklyGrowthGoal(value) {
    return value === 'weekly_rhythm' || value === 'pre_scene_reset' || value === 'recovery_choice';
}
function isGrowthMissionId(value) {
    return value === 'breathing' || value === 'hydrate' || value === 'warmup' || value === 'downshift';
}
function normalizeMissionCompletions(value) {
    if (!Array.isArray(value))
        return [];
    return value
        .filter((item) => !!item && typeof item === 'object' &&
        typeof item.date === 'string' && isGrowthMissionId(item.missionId))
        .map((item) => ({ date: item.date.slice(0, 10), missionId: item.missionId }))
        .slice(-14);
}
async function loadGrowthMissionHistory(actorId) {
    const snap = await (0, helpers_1.db)().collection(`actor_growth/${actorId}/events`)
        .orderBy('date', 'desc')
        .limit(90)
        .get();
    return snap.docs
        .map((doc) => doc.data())
        .filter((item) => typeof item.date === 'string' &&
        isGrowthMissionId(item.missionId) &&
        (item.goal === null || isWeeklyGrowthGoal(item.goal)))
        .map((item) => ({
        date: item.date.slice(0, 10),
        missionId: item.missionId,
        goal: item.goal,
    }))
        .sort((a, b) => a.date.localeCompare(b.date));
}
async function pruneGrowthMissionHistory(actorId) {
    const cutoff = (0, helpers_1.localDateStr)(new Date(Date.now() - 90 * 24 * 60 * 60 * 1000));
    const expired = await (0, helpers_1.db)().collection(`actor_growth/${actorId}/events`)
        .where('date', '<', cutoff)
        .limit(20)
        .get();
    if (expired.empty)
        return;
    const batch = (0, helpers_1.db)().batch();
    expired.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
}
//# sourceMappingURL=scienceEngine.js.map