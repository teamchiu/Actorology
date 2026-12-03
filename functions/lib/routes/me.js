"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.meRouter = void 0;
const express_1 = require("express");
const firestore_1 = require("firebase-admin/firestore");
const helpers_1 = require("../helpers");
const rateLimit_1 = require("../rateLimit");
const scienceEngine_1 = require("../scienceEngine");
const healthRecord_1 = require("../healthRecord");
const serviceConsent_1 = require("../serviceConsent");
const auditEvent_1 = require("../writePath/auditEvent");
const reconciliation_1 = require("../writePath/reconciliation");
const serverAuthorityGate_1 = require("../writePath/serverAuthorityGate");
const canonicalWriteCoordinator_1 = require("../writePath/canonicalWriteCoordinator");
const preproductionHardeningGate_1 = require("../writePath/preproductionHardeningGate");
const featureGates_1 = require("../writePath/featureGates");
const types_1 = require("../writePath/types");
const dailyCheckIdentity_1 = require("../dailyCheckIdentity");
const dailyCheckStorageMode_1 = require("../dailyCheckStorageMode");
const morningIntake_1 = require("../morningIntake");
const dailyCheckRateLimitMode_1 = require("../dailyCheckRateLimitMode");
const dailyCheckContention_1 = require("../dailyCheckContention");
const dailyCheckCreateOnce_1 = require("../dailyCheckCreateOnce");
exports.meRouter = (0, express_1.Router)();
// GET /me/window
exports.meRouter.get('/me/window', (_req, res) => {
    const calltime = new Date();
    const anchorTime = new Date(calltime);
    anchorTime.setUTCHours(1, 0, 0, 0); // 10:00 KST is 01:00 UTC
    const windowStart = new Date(anchorTime.getTime() - 12 * 3600 * 1000);
    const windowEnd = new Date(anchorTime.getTime() + 12 * 3600 * 1000);
    const toKSTISO = (d) => {
        const kst = new Date(d.getTime() + 9 * 3600 * 1000);
        return kst.toISOString().replace('Z', '+09:00');
    };
    res.json({
        serverDate: (0, helpers_1.localDateStr)(),
        window_id: `win_${anchorTime.getTime()}`,
        anchor_at: toKSTISO(anchorTime),
        window_start_at: toKSTISO(windowStart),
        window_end_at: toKSTISO(windowEnd),
        is_active: true
    });
});
// POST /me/checkin
exports.meRouter.post('/me/checkin', (_req, res) => {
    res.status(410).json({ error_code: 'LEGACY_CHECKIN_DISABLED', message: 'Use /me/daily-check.' });
});
// POST /me/daily-check
exports.meRouter.post('/me/daily-check', async (req, res, next) => {
    var _a;
    try {
        const requesterProfile = res.locals.requesterProfile;
        if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
            const err = new Error('FORBIDDEN');
            err.status = 403;
            next(err);
            return;
        }
        const actorId = res.locals.uid;
        const requestedProductionId = typeof req.body.productionId === 'string'
            ? req.body.productionId.trim()
            : '';
        if (!requestedProductionId || !requesterProfile.productionIds.includes(requestedProductionId)) {
            const err = new Error('FORBIDDEN');
            err.status = 403;
            next(err);
            return;
        }
        const productionId = requestedProductionId;
        const consentSnap = await (0, helpers_1.db)().doc(`users/${actorId}/consents/${serviceConsent_1.REQUIRED_SERVICE_CONSENT_VERSION}`).get();
        const consentError = (0, serviceConsent_1.validateRequiredServiceConsent)(consentSnap.exists ? consentSnap.data() : null);
        if (consentError) {
            const err = new Error(consentError);
            err.status = 403;
            next(err);
            return;
        }
        const morning = req.body.questionnaireVersion === morningIntake_1.MORNING_INTAKE_VERSION;
        if (req.body.questionnaireVersion !== undefined && !morning) {
            const error = new Error('INVALID_DAILY_CHECK_QUESTIONNAIRE_VERSION');
            error.status = 422;
            throw error;
        }
        // Reject malformed Morning input even on an existing-record retry, before
        // any authoritative write or Canonical candidate invocation.
        const morningAnswers = morning ? (0, morningIntake_1.normalizeMorningAnswers)(req.body.answers) : null;
        const date = (0, helpers_1.localDateStr)();
        const storageMode = (0, dailyCheckStorageMode_1.dailyCheckStorageMode)();
        const createOnceEligible = (0, dailyCheckCreateOnce_1.pilotScopedCreateOnceEligible)(storageMode);
        const scopedCapable = (0, dailyCheckStorageMode_1.hasScopedDailyCheckCapability)((_a = req.body) === null || _a === void 0 ? void 0 : _a.clientCapability);
        const checkinRef = (0, helpers_1.db)().doc(`checkins/${(0, dailyCheckIdentity_1.dailyCheckId)(actorId, productionId, date)}`);
        const legacyRef = (0, helpers_1.db)().doc(`checkins/${actorId}_${date}`);
        const assertExistingCheckinValid = (existing) => {
            if (!(existing === null || existing === void 0 ? void 0 : existing.metrics)) {
                throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
            }
        };
        const respondWithExistingCheckin = (existing) => {
            var _a;
            assertExistingCheckinValid(existing);
            res.json({
                success: true,
                existing: true,
                userId: actorId,
                date: existing.date || date,
                productionId: existing.productionId || productionId,
                metrics: existing.metrics,
                questionnaireVersion: (_a = existing.questionnaireVersion) !== null && _a !== void 0 ? _a : null,
            });
        };
        const runCanonicalAfterLegacySuccess = async () => {
            var _a;
            try {
                const canonicalAuthority = (0, serverAuthorityGate_1.buildVerifiedCanonicalAuthority)({
                    authenticatedUid: actorId,
                    requestedProjectId: productionId,
                    requesterProfile,
                    serviceConsentVerified: true,
                    serviceConsentVersion: serviceConsent_1.REQUIRED_SERVICE_CONSENT_VERSION,
                });
                const gates = (0, featureGates_1.getCanonicalWriteFeatureGates)();
                const rawCanonicalSubmission = req.body.canonicalSubmission;
                if (gates.canonicalWriteEnabled && rawCanonicalSubmission !== undefined) {
                    const rawContractVersion = typeof rawCanonicalSubmission === 'object' && rawCanonicalSubmission !== null &&
                        'contractVersion' in rawCanonicalSubmission
                        ? rawCanonicalSubmission.contractVersion
                        : undefined;
                    const hardening = (0, preproductionHardeningGate_1.evaluatePreproductionHardeningGate)({
                        appCheckOutcome: (_a = res.locals.appCheckOutcome) !== null && _a !== void 0 ? _a : 'CONFIG_MISSING',
                        authorityVerified: canonicalAuthority.authenticationVerified &&
                            canonicalAuthority.actorRoleVerified &&
                            canonicalAuthority.approvalStatusVerified &&
                            canonicalAuthority.projectMembershipVerified &&
                            canonicalAuthority.serviceConsentVerified,
                        versionMatches: rawContractVersion === 'ACRDC-0.1-DRAFT',
                    });
                    if (!hardening.canonicalCandidateEligible) {
                        (0, auditEvent_1.emitPrivacySafeWriteAudit)((0, auditEvent_1.buildPrivacySafeWriteAuditEvent)({
                            resultCode: 'HARDENING_GATE_BLOCKED',
                            failureCode: hardening.failureCode,
                            appCheckOutcome: hardening.appCheckOutcome,
                            environmentGuardOutcome: hardening.environmentGuardOutcome,
                            projectGuardOutcome: hardening.projectGuardOutcome,
                            featureGateOutcome: hardening.featureGateOutcome,
                        }));
                        if (hardening.failureCode !== 'VERSION_MISMATCH')
                            return true;
                    }
                    else {
                        (0, auditEvent_1.emitPrivacySafeWriteAudit)((0, auditEvent_1.buildPrivacySafeWriteAuditEvent)({
                            resultCode: 'HARDENING_GATE_ALLOWED',
                            appCheckOutcome: hardening.appCheckOutcome,
                            environmentGuardOutcome: hardening.environmentGuardOutcome,
                            projectGuardOutcome: hardening.projectGuardOutcome,
                            featureGateOutcome: hardening.featureGateOutcome,
                        }));
                    }
                }
                await (0, canonicalWriteCoordinator_1.coordinateEmulatorCanonicalWrite)({
                    firestore: (0, helpers_1.db)(),
                    rawSubmission: rawCanonicalSubmission,
                    authority: canonicalAuthority,
                });
                return true;
            }
            catch (error) {
                if (error instanceof types_1.CanonicalWriteError && error.status < 500) {
                    res.status(error.status).json({
                        error_code: error.code,
                        message: error.code,
                        request_id: res.locals.requestId || 'unknown',
                    });
                    return false;
                }
                const reconciliation = (0, reconciliation_1.classifyCanonicalReconciliation)({
                    legacyCommitted: true,
                    candidateCommitted: false,
                });
                (0, auditEvent_1.emitPrivacySafeWriteAudit)((0, auditEvent_1.buildPrivacySafeWriteAuditEvent)({
                    resultCode: reconciliation.operatorReviewRequired
                        ? `${reconciliation.state}_OPERATOR_REVIEW_REQUIRED`
                        : reconciliation.state,
                    failureCode: error instanceof types_1.CanonicalWriteError
                        ? error.code
                        : 'CANONICAL_INTERNAL_FAILURE',
                    idempotencyOutcome: 'FAILED_AFTER_LEGACY_SUCCESS',
                }));
                return true;
            }
        };
        const [scopedBeforeRateLimit, legacyBeforeRateLimit] = await Promise.all([
            checkinRef.get(), legacyRef.get(),
        ]);
        const beforeRateLimit = (0, dailyCheckStorageMode_1.decideDailyCheckStorage)(storageMode, scopedCapable, scopedBeforeRateLimit.data(), legacyBeforeRateLimit.data(), actorId, productionId, date);
        if (beforeRateLimit.kind === 'reject')
            throw new Error(beforeRateLimit.code);
        if (beforeRateLimit.kind === 'existing') {
            const existing = beforeRateLimit.record;
            assertExistingCheckinValid(existing);
            if (createOnceEligible)
                (0, dailyCheckCreateOnce_1.assertExactDailyCheckAuthority)(existing, actorId, productionId, date);
            if (!await runCanonicalAfterLegacySuccess())
                return;
            respondWithExistingCheckin(existing);
            return;
        }
        if ((0, dailyCheckRateLimitMode_1.dailyCheckRateLimitMode)() === 'LEGACY_TRANSACTIONAL') {
            await (0, rateLimit_1.assertRateLimit)('daily_check_actor', actorId, rateLimit_1.DAILY_CHECK_RATE_LIMIT);
        }
        const answers = morningAnswers !== null && morningAnswers !== void 0 ? morningAnswers : (0, scienceEngine_1.normalizeDailyAnswers)(req.body.answers || {});
        const legacyMetrics = async () => {
            const [historySnap, healthSnap] = await Promise.all([
                (0, helpers_1.db)().collection('checkins')
                    .where('userId', '==', actorId)
                    .where('productionId', '==', productionId)
                    .orderBy('date', 'desc')
                    .limit(28)
                    .get(),
                (0, helpers_1.db)().doc(`actor_health_records/${actorId}`).get(),
            ]);
            const healthSummary = (0, scienceEngine_1.summarizeHealthRecord)(healthSnap.exists ? healthSnap.data() : null);
            const metrics = (0, scienceEngine_1.applyPersonalHistory)((0, scienceEngine_1.buildServerDailyMetrics)((0, scienceEngine_1.normalizeDailyAnswers)(req.body.answers || {}), date), historySnap.docs.map((doc) => doc.data()).filter((item) => item.date !== date && item.questionnaireVersion !== morningIntake_1.MORNING_INTAKE_VERSION), healthSummary);
            return metrics;
        };
        const metrics = morning ? { date, questionnaireVersion: morningIntake_1.MORNING_INTAKE_VERSION } : await legacyMetrics();
        const readAuthority = async () => {
            const [scoped, legacy] = await Promise.all([checkinRef.get(), legacyRef.get()]);
            return [scoped.data(), legacy.data()];
        };
        const transactionResult = createOnceEligible
            ? await (0, dailyCheckCreateOnce_1.createScopedDailyCheckOnce)(() => checkinRef.create(Object.assign(Object.assign({ userId: actorId, date, answers, metrics, productionId }, (morning ? { questionnaireVersion: morningIntake_1.MORNING_INTAKE_VERSION, registryVersion: 'AMR-1.0-DRAFT' } : scienceEngine_1.LEGACY_DAILY_CHECK_CONTRACT)), { createdAt: firestore_1.FieldValue.serverTimestamp(), computedBy: 'server', updatedAt: firestore_1.FieldValue.serverTimestamp() })), readAuthority, scopedCapable, actorId, productionId, date)
            : await (0, dailyCheckContention_1.reconcileDailyCheckContention)(() => (0, helpers_1.db)().runTransaction(async (tx) => {
                const [scoped, legacy] = await Promise.all([tx.get(checkinRef), tx.get(legacyRef)]);
                const decision = (0, dailyCheckStorageMode_1.decideDailyCheckStorage)(storageMode, scopedCapable, scoped.data(), legacy.data(), actorId, productionId, date);
                if (decision.kind === 'reject')
                    throw new Error(decision.code);
                if (decision.kind === 'existing')
                    return { existing: decision.record };
                tx.create(decision.target === 'scoped' ? checkinRef : legacyRef, Object.assign(Object.assign({ userId: actorId, date,
                    answers,
                    metrics,
                    productionId }, (morning ? { questionnaireVersion: morningIntake_1.MORNING_INTAKE_VERSION, registryVersion: 'AMR-1.0-DRAFT' } : scienceEngine_1.LEGACY_DAILY_CHECK_CONTRACT)), { createdAt: firestore_1.FieldValue.serverTimestamp(), computedBy: 'server', updatedAt: firestore_1.FieldValue.serverTimestamp() }));
                return {};
            }), readAuthority, storageMode, scopedCapable, actorId, productionId, date);
        if ('existing' in transactionResult) {
            assertExistingCheckinValid(transactionResult.existing || {});
        }
        if (!await runCanonicalAfterLegacySuccess())
            return;
        if ('existing' in transactionResult) {
            respondWithExistingCheckin(transactionResult.existing || {});
            return;
        }
        res.json({
            success: true,
            existing: false,
            userId: actorId,
            date,
            productionId,
            metrics,
            questionnaireVersion: morning ? morningIntake_1.MORNING_INTAKE_VERSION : null,
        });
    }
    catch (e) {
        next(e instanceof Error ? e : new Error('DAILY_CHECK_FAILED'));
    }
});
// GET /me/growth
exports.meRouter.get('/me/growth', async (_req, res, next) => {
    try {
        const requesterProfile = res.locals.requesterProfile;
        if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
            const err = new Error('FORBIDDEN');
            err.status = 403;
            throw err;
        }
        const weekStart = (0, helpers_1.currentWeekStartKst)();
        const [snap, missionHistory] = await Promise.all([
            (0, helpers_1.db)().doc(`actor_growth/${requesterProfile.uid}`).get(),
            (0, scienceEngine_1.loadGrowthMissionHistory)(requesterProfile.uid),
        ]);
        const data = snap.exists ? snap.data() || {} : {};
        const isCurrentWeek = data.weekStart === weekStart;
        res.json({
            weekStart,
            goal: isCurrentWeek && (0, scienceEngine_1.isWeeklyGrowthGoal)(data.goal) ? data.goal : null,
            missionCompletions: isCurrentWeek ? (0, scienceEngine_1.normalizeMissionCompletions)(data.missionCompletions) : [],
            missionHistory,
        });
    }
    catch (error) {
        next(error instanceof Error ? error : new Error('GROWTH_LOAD_FAILED'));
    }
});
// PUT /me/growth/goal
exports.meRouter.put('/me/growth/goal', async (req, res, next) => {
    try {
        const requesterProfile = res.locals.requesterProfile;
        if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
            const err = new Error('FORBIDDEN');
            err.status = 403;
            throw err;
        }
        if (!(0, scienceEngine_1.isWeeklyGrowthGoal)(req.body.goal))
            throw new Error('INVALID_GROWTH_GOAL');
        await (0, rateLimit_1.assertRateLimit)('growth_actor', requesterProfile.uid, rateLimit_1.GROWTH_RATE_LIMIT);
        const actorId = requesterProfile.uid;
        const weekStart = (0, helpers_1.currentWeekStartKst)();
        const ref = (0, helpers_1.db)().doc(`actor_growth/${actorId}`);
        let missionCompletions = [];
        await (0, helpers_1.db)().runTransaction(async (tx) => {
            const snap = await tx.get(ref);
            const data = snap.exists ? snap.data() || {} : {};
            missionCompletions = data.weekStart === weekStart
                ? (0, scienceEngine_1.normalizeMissionCompletions)(data.missionCompletions)
                : [];
            tx.set(ref, {
                actorId,
                weekStart,
                goal: req.body.goal,
                missionCompletions,
                updatedAt: firestore_1.FieldValue.serverTimestamp(),
            }, { merge: false });
        });
        const missionHistory = await (0, scienceEngine_1.loadGrowthMissionHistory)(actorId);
        res.json({ weekStart, goal: req.body.goal, missionCompletions, missionHistory });
    }
    catch (error) {
        next(error instanceof Error ? error : new Error('GROWTH_GOAL_SAVE_FAILED'));
    }
});
// POST /me/growth/mission
exports.meRouter.post('/me/growth/mission', async (req, res, next) => {
    var _a, _b;
    try {
        const requesterProfile = res.locals.requesterProfile;
        if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
            const err = new Error('FORBIDDEN');
            err.status = 403;
            throw err;
        }
        if (!(0, scienceEngine_1.isGrowthMissionId)(req.body.missionId))
            throw new Error('INVALID_GROWTH_MISSION');
        await (0, rateLimit_1.assertRateLimit)('growth_actor', requesterProfile.uid, rateLimit_1.GROWTH_RATE_LIMIT);
        const actorId = requesterProfile.uid;
        const weekStart = (0, helpers_1.currentWeekStartKst)();
        const today = (0, helpers_1.localDateStr)();
        const suppliedProductionId = typeof ((_a = req.body) === null || _a === void 0 ? void 0 : _a.productionId) === 'string' ? req.body.productionId.trim() : '';
        const profileSnapshot = suppliedProductionId ? null : await (0, helpers_1.db)().doc(`users/${actorId}`).get();
        const activeProductionId = (_b = profileSnapshot === null || profileSnapshot === void 0 ? void 0 : profileSnapshot.data()) === null || _b === void 0 ? void 0 : _b.activeProductionId;
        const productionId = suppliedProductionId ||
            (typeof activeProductionId === 'string' ? activeProductionId : '') ||
            (requesterProfile.productionIds.length === 1 ? requesterProfile.productionIds[0] : '');
        if (!productionId || !requesterProfile.productionIds.includes(productionId)) {
            throw new Error('PRODUCTION_REQUIRED');
        }
        const ref = (0, helpers_1.db)().doc(`actor_growth/${actorId}`);
        let response = {
            weekStart,
            goal: null,
            missionCompletions: [],
        };
        await (0, helpers_1.db)().runTransaction(async (tx) => {
            // Growth state remains actor-wide, but eligibility belongs to the
            // selected, verified production rather than any same-day submission.
            const scopedCheckinRef = (0, helpers_1.db)().doc(`checkins/${(0, dailyCheckIdentity_1.dailyCheckId)(actorId, productionId, today)}`);
            const legacyCheckinRef = (0, helpers_1.db)().doc(`checkins/${actorId}_${today}`);
            const [snap, scopedCheckin, legacyCheckin] = await Promise.all([
                tx.get(ref), tx.get(scopedCheckinRef), tx.get(legacyCheckinRef),
            ]);
            const checkin = (0, dailyCheckStorageMode_1.decideDailyCheckStorage)('ROLLING_COMPAT', true, scopedCheckin.data(), legacyCheckin.data(), actorId, productionId, today);
            if (checkin.kind !== 'existing') {
                const err = new Error('GROWTH_CHECKIN_REQUIRED');
                err.status = 409;
                throw err;
            }
            const data = snap.exists ? snap.data() || {} : {};
            const goal = data.weekStart === weekStart && (0, scienceEngine_1.isWeeklyGrowthGoal)(data.goal) ? data.goal : null;
            const current = data.weekStart === weekStart ? (0, scienceEngine_1.normalizeMissionCompletions)(data.missionCompletions) : [];
            const missionCompletions = [
                ...current.filter((item) => item.date !== today),
                { date: today, missionId: req.body.missionId },
            ].slice(-14);
            tx.set(ref, {
                actorId,
                weekStart,
                goal,
                missionCompletions,
                updatedAt: firestore_1.FieldValue.serverTimestamp(),
            }, { merge: false });
            tx.set(ref.collection('events').doc(today), {
                actorId,
                date: today,
                missionId: req.body.missionId,
                goal,
                completedAt: firestore_1.FieldValue.serverTimestamp(),
            }, { merge: false });
            response = { weekStart, goal, missionCompletions };
        });
        await (0, scienceEngine_1.pruneGrowthMissionHistory)(actorId);
        const missionHistory = await (0, scienceEngine_1.loadGrowthMissionHistory)(actorId);
        res.json(Object.assign(Object.assign({}, response), { missionHistory }));
    }
    catch (error) {
        next(error instanceof Error ? error : new Error('GROWTH_MISSION_SAVE_FAILED'));
    }
});
// GET /me/today
exports.meRouter.get('/me/today', async (_req, res, next) => {
    try {
        const actorId = res.locals.uid;
        const snap = await (0, helpers_1.db)().collection(`actors/${actorId}/day_windows`)
            .orderBy('timestamp', 'desc')
            .limit(1)
            .get();
        if (snap.empty) {
            res.json({ status: 'OK', strain: 0 });
            return;
        }
        const data = snap.docs[0].data();
        res.json({
            window_id: data.window_id,
            status: data.status,
            scores: data.scores,
            context_sentence: data.context_sentence || '',
            drivers_top3: data.drivers_top3 || [],
            strain_source: 'SYSTEM'
        });
    }
    catch (_a) {
        next(new Error('Internal Server Error'));
    }
});
// GET /me/health-record
exports.meRouter.get('/me/health-record', async (_req, res, next) => {
    try {
        const actorId = res.locals.uid;
        const snap = await (0, helpers_1.db)().doc(`actor_health_records/${actorId}`).get();
        const record = snap.exists ? snap.data() || {} : null;
        res.json({
            actor_id: actorId,
            record,
            health_summary: (0, scienceEngine_1.summarizeHealthRecord)(record),
        });
    }
    catch (_a) {
        next(new Error('Internal Server Error'));
    }
});
// PUT /me/health-record
exports.meRouter.put('/me/health-record', async (req, res, next) => {
    const requesterProfile = res.locals.requesterProfile;
    if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
        const err = new Error('FORBIDDEN');
        err.status = 403;
        next(err);
        return;
    }
    try {
        const actorId = requesterProfile.uid;
        await (0, rateLimit_1.assertRateLimit)('health_record_actor', actorId, rateLimit_1.HEALTH_RECORD_RATE_LIMIT);
        const record = (0, healthRecord_1.sanitizeHealthRecordBody)(req.body && typeof req.body === 'object' ? req.body : {}, actorId, requesterProfile.productionIds);
        const privateRecord = Object.assign(Object.assign({}, record), { updatedAt: firestore_1.FieldValue.serverTimestamp(), updatedBy: actorId });
        const batch = (0, helpers_1.db)().batch();
        batch.set((0, helpers_1.db)().doc(`actor_health_records/${actorId}`), privateRecord, { merge: false });
        batch.set((0, helpers_1.db)().doc(`actor_health_shared_views/${actorId}`), (0, healthRecord_1.buildSharedHealthRecord)(privateRecord), { merge: false });
        batch.set((0, helpers_1.db)().doc(`actor_health_admin_views/${actorId}`), (0, healthRecord_1.buildAdminHealthRecord)(privateRecord), { merge: false });
        await batch.commit();
        res.json({ success: true, actor_id: actorId, health_summary: (0, scienceEngine_1.summarizeHealthRecord)(privateRecord) });
    }
    catch (error) {
        next(error instanceof Error ? error : new Error('HEALTH_RECORD_SAVE_FAILED'));
    }
});
// GET /me/trends
exports.meRouter.get('/me/trends', async (_req, res, next) => {
    try {
        const actorId = res.locals.uid;
        const snap = await (0, helpers_1.db)().collection(`actors/${actorId}/day_windows`)
            .orderBy('timestamp', 'desc')
            .limit(7)
            .get();
        const statuses = snap.docs
            .map(doc => doc.data().status)
            .reverse();
        res.json({ timeline_list: statuses });
    }
    catch (_a) {
        next(new Error('Internal Server Error'));
    }
});
// POST /me/override
exports.meRouter.post('/me/override', (req, res) => {
    res.json({ success: true, strain: req.body.strain || 10 });
});
// POST /me/active-production
exports.meRouter.post('/me/active-production', async (req, res, next) => {
    var _a, _b;
    const requesterProfile = res.locals.requesterProfile;
    const productionId = typeof ((_a = req.body) === null || _a === void 0 ? void 0 : _a.productionId) === 'string' ? req.body.productionId.trim() : '';
    if (!requesterProfile || requesterProfile.status !== 'approved') {
        const err = new Error('FORBIDDEN');
        err.status = 403;
        next(err);
        return;
    }
    const isTeamChiu = (0, helpers_1.isNonActorRole)(requesterProfile);
    const hasProductionAccess = requesterProfile.role === 'admin' || requesterProfile.productionIds.includes(productionId);
    if (!productionId || !hasProductionAccess) {
        const err = new Error('PRODUCTION_ACCESS_DENIED');
        err.status = 403;
        next(err);
        return;
    }
    try {
        const productionSnap = await (0, helpers_1.db)().doc(`productions/${productionId}`).get();
        if (!productionSnap.exists || ((_b = productionSnap.data()) === null || _b === void 0 ? void 0 : _b.status) === 'archived') {
            const err = new Error('PRODUCTION_NOT_FOUND');
            err.status = 404;
            next(err);
            return;
        }
        const batch = (0, helpers_1.db)().batch();
        batch.update((0, helpers_1.db)().doc(`users/${requesterProfile.uid}`), {
            activeProductionId: productionId,
            updatedAt: firestore_1.FieldValue.serverTimestamp(),
        });
        if (isTeamChiu) {
            const accessRef = (0, helpers_1.db)().collection('operational_access_logs').doc();
            batch.set(accessRef, {
                actorUid: requesterProfile.uid,
                actorRole: requesterProfile.role,
                action: 'production.switch',
                productionId,
                requestId: String(res.locals.requestId || ''),
                createdAt: firestore_1.FieldValue.serverTimestamp(),
            });
        }
        await batch.commit();
        res.json({ ok: true, activeProductionId: productionId });
    }
    catch (error) {
        console.error('Failed to update active production.');
        next(error);
    }
});
//# sourceMappingURL=me.js.map