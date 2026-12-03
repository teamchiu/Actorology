import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { FieldValue } from 'firebase-admin/firestore';
import { db, localDateStr, currentWeekStartKst, isNonActorRole } from '../helpers';
import { assertRateLimit, DAILY_CHECK_RATE_LIMIT, HEALTH_RECORD_RATE_LIMIT, GROWTH_RATE_LIMIT } from '../rateLimit';
import {
  normalizeDailyAnswers,
  buildServerDailyMetrics,
  applyPersonalHistory,
  summarizeHealthRecord,
  LEGACY_DAILY_CHECK_CONTRACT,
  isWeeklyGrowthGoal,
  normalizeMissionCompletions,
  loadGrowthMissionHistory,
  isGrowthMissionId,
  pruneGrowthMissionHistory,
} from '../scienceEngine';
import { sanitizeHealthRecordBody, buildSharedHealthRecord, buildAdminHealthRecord } from '../healthRecord';
import type { RequesterProfile, GrowthMissionCompletion, GrowthMissionId, WeeklyGrowthGoal } from '../types';
import { REQUIRED_SERVICE_CONSENT_VERSION, validateRequiredServiceConsent } from '../serviceConsent';
import { buildPrivacySafeWriteAuditEvent, emitPrivacySafeWriteAudit } from '../writePath/auditEvent';
import { classifyCanonicalReconciliation } from '../writePath/reconciliation';
import { buildVerifiedCanonicalAuthority } from '../writePath/serverAuthorityGate';
import { coordinateEmulatorCanonicalWrite } from '../writePath/canonicalWriteCoordinator';
import { evaluatePreproductionHardeningGate } from '../writePath/preproductionHardeningGate';
import { getCanonicalWriteFeatureGates } from '../writePath/featureGates';
import type { AppCheckOutcome } from '../writePath/types';
import { CanonicalWriteError } from '../writePath/types';
import { dailyCheckId } from '../dailyCheckIdentity';
import { dailyCheckStorageMode, decideDailyCheckStorage, hasScopedDailyCheckCapability } from '../dailyCheckStorageMode';
import { MORNING_INTAKE_VERSION, normalizeMorningAnswers } from '../morningIntake';
import { dailyCheckRateLimitMode } from '../dailyCheckRateLimitMode';
import { reconcileDailyCheckContention } from '../dailyCheckContention';
import { assertExactDailyCheckAuthority, createScopedDailyCheckOnce, pilotScopedCreateOnceEligible } from '../dailyCheckCreateOnce';

export const meRouter = Router();

// GET /me/window
meRouter.get('/me/window', (_req: Request, res: Response) => {
  const calltime = new Date();
  const anchorTime = new Date(calltime);
  anchorTime.setUTCHours(1, 0, 0, 0); // 10:00 KST is 01:00 UTC
  
  const windowStart = new Date(anchorTime.getTime() - 12 * 3600 * 1000);
  const windowEnd = new Date(anchorTime.getTime() + 12 * 3600 * 1000);

  const toKSTISO = (d: Date) => {
    const kst = new Date(d.getTime() + 9 * 3600 * 1000);
    return kst.toISOString().replace('Z', '+09:00');
  };

  res.json({
    serverDate: localDateStr(),
    window_id: `win_${anchorTime.getTime()}`,
    anchor_at: toKSTISO(anchorTime),
    window_start_at: toKSTISO(windowStart),
    window_end_at: toKSTISO(windowEnd),
    is_active: true
  });
});

// POST /me/checkin
meRouter.post('/me/checkin', (_req: Request, res: Response) => {
  res.status(410).json({ error_code: 'LEGACY_CHECKIN_DISABLED', message: 'Use /me/daily-check.' });
});

// POST /me/daily-check
meRouter.post('/me/daily-check', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
    if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
      const err = new Error('FORBIDDEN');
      (err as Error & { status?: number }).status = 403;
      next(err);
      return;
    }

    const actorId = res.locals.uid;
    const requestedProductionId = typeof req.body.productionId === 'string'
      ? req.body.productionId.trim()
      : '';
    if (!requestedProductionId || !requesterProfile.productionIds.includes(requestedProductionId)) {
      const err = new Error('FORBIDDEN');
      (err as Error & { status?: number }).status = 403;
      next(err);
      return;
    }
    const productionId = requestedProductionId;

    const consentSnap = await db().doc(
      `users/${actorId}/consents/${REQUIRED_SERVICE_CONSENT_VERSION}`,
    ).get();
    const consentError = validateRequiredServiceConsent(consentSnap.exists ? consentSnap.data() : null);
    if (consentError) {
      const err = new Error(consentError);
      (err as Error & { status?: number }).status = 403;
      next(err);
      return;
    }

    const morning = req.body.questionnaireVersion === MORNING_INTAKE_VERSION;
    if (req.body.questionnaireVersion !== undefined && !morning) {
      const error = new Error('INVALID_DAILY_CHECK_QUESTIONNAIRE_VERSION');
      (error as Error & { status: number }).status = 422;
      throw error;
    }
    // Reject malformed Morning input even on an existing-record retry, before
    // any authoritative write or Canonical candidate invocation.
    const morningAnswers = morning ? normalizeMorningAnswers(req.body.answers) : null;
    const date = localDateStr();
    const storageMode = dailyCheckStorageMode();
    const createOnceEligible = pilotScopedCreateOnceEligible(storageMode);
    const scopedCapable = hasScopedDailyCheckCapability(req.body?.clientCapability);
    const checkinRef = db().doc(`checkins/${dailyCheckId(actorId, productionId, date)}`);
    const legacyRef = db().doc(`checkins/${actorId}_${date}`);
    const assertExistingCheckinValid = (existing: FirebaseFirestore.DocumentData) => {
      if (!existing?.metrics) {
        throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
      }
    };
    const respondWithExistingCheckin = (existing: FirebaseFirestore.DocumentData) => {
      assertExistingCheckinValid(existing);
      res.json({
        success: true,
        existing: true,
        userId: actorId,
        date: existing.date || date,
        productionId: existing.productionId || productionId,
        metrics: existing.metrics,
        questionnaireVersion: existing.questionnaireVersion ?? null,
      });
    };
    const runCanonicalAfterLegacySuccess = async () => {
      try {
        const canonicalAuthority = buildVerifiedCanonicalAuthority({
          authenticatedUid: actorId,
          requestedProjectId: productionId,
          requesterProfile,
          serviceConsentVerified: true,
          serviceConsentVersion: REQUIRED_SERVICE_CONSENT_VERSION,
        });
        const gates = getCanonicalWriteFeatureGates();
        const rawCanonicalSubmission = req.body.canonicalSubmission;
        if (gates.canonicalWriteEnabled && rawCanonicalSubmission !== undefined) {
          const rawContractVersion = typeof rawCanonicalSubmission === 'object' && rawCanonicalSubmission !== null &&
            'contractVersion' in rawCanonicalSubmission
            ? (rawCanonicalSubmission as { contractVersion?: unknown }).contractVersion
            : undefined;
          const hardening = evaluatePreproductionHardeningGate({
            appCheckOutcome: (res.locals.appCheckOutcome as AppCheckOutcome | undefined) ?? 'CONFIG_MISSING',
            authorityVerified: canonicalAuthority.authenticationVerified &&
              canonicalAuthority.actorRoleVerified &&
              canonicalAuthority.approvalStatusVerified &&
              canonicalAuthority.projectMembershipVerified &&
              canonicalAuthority.serviceConsentVerified,
            versionMatches: rawContractVersion === 'ACRDC-0.1-DRAFT',
          });
          if (!hardening.canonicalCandidateEligible) {
            emitPrivacySafeWriteAudit(buildPrivacySafeWriteAuditEvent({
              resultCode: 'HARDENING_GATE_BLOCKED',
              failureCode: hardening.failureCode,
              appCheckOutcome: hardening.appCheckOutcome,
              environmentGuardOutcome: hardening.environmentGuardOutcome,
              projectGuardOutcome: hardening.projectGuardOutcome,
              featureGateOutcome: hardening.featureGateOutcome,
            }));
            if (hardening.failureCode !== 'VERSION_MISMATCH') return true;
          } else {
            emitPrivacySafeWriteAudit(buildPrivacySafeWriteAuditEvent({
              resultCode: 'HARDENING_GATE_ALLOWED',
              appCheckOutcome: hardening.appCheckOutcome,
              environmentGuardOutcome: hardening.environmentGuardOutcome,
              projectGuardOutcome: hardening.projectGuardOutcome,
              featureGateOutcome: hardening.featureGateOutcome,
            }));
          }
        }
        await coordinateEmulatorCanonicalWrite({
          firestore: db(),
          rawSubmission: rawCanonicalSubmission,
          authority: canonicalAuthority,
        });
        return true;
      } catch (error) {
        if (error instanceof CanonicalWriteError && error.status < 500) {
          res.status(error.status).json({
            error_code: error.code,
            message: error.code,
            request_id: res.locals.requestId || 'unknown',
          });
          return false;
        }

        const reconciliation = classifyCanonicalReconciliation({
          legacyCommitted: true,
          candidateCommitted: false,
        });
        emitPrivacySafeWriteAudit(buildPrivacySafeWriteAuditEvent({
          resultCode: reconciliation.operatorReviewRequired
            ? `${reconciliation.state}_OPERATOR_REVIEW_REQUIRED`
            : reconciliation.state,
          failureCode: error instanceof CanonicalWriteError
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
    const beforeRateLimit = decideDailyCheckStorage(storageMode, scopedCapable,
      scopedBeforeRateLimit.data(), legacyBeforeRateLimit.data(), actorId, productionId, date);
    if (beforeRateLimit.kind === 'reject') throw new Error(beforeRateLimit.code);
    if (beforeRateLimit.kind === 'existing') {
      const existing = beforeRateLimit.record;
      assertExistingCheckinValid(existing);
      if (createOnceEligible) assertExactDailyCheckAuthority(existing, actorId, productionId, date);
      if (!await runCanonicalAfterLegacySuccess()) return;
      respondWithExistingCheckin(existing);
      return;
    }

    if (dailyCheckRateLimitMode() === 'LEGACY_TRANSACTIONAL') {
      await assertRateLimit('daily_check_actor', actorId, DAILY_CHECK_RATE_LIMIT);
    }

    const answers = morningAnswers ?? normalizeDailyAnswers(req.body.answers || {});
    const legacyMetrics = async () => {
    const [historySnap, healthSnap] = await Promise.all([
      db().collection('checkins')
        .where('userId', '==', actorId)
        .where('productionId', '==', productionId)
        .orderBy('date', 'desc')
        .limit(28)
        .get(),
      db().doc(`actor_health_records/${actorId}`).get(),
    ]);
    const healthSummary = summarizeHealthRecord(healthSnap.exists ? healthSnap.data() : null);
    const metrics = applyPersonalHistory(
      buildServerDailyMetrics(normalizeDailyAnswers(req.body.answers || {}), date),
      historySnap.docs.map((doc) => doc.data()).filter((item) =>
        item.date !== date && item.questionnaireVersion !== MORNING_INTAKE_VERSION),
      healthSummary,
    );
    return metrics;
    };
    const metrics = morning ? { date, questionnaireVersion: MORNING_INTAKE_VERSION } : await legacyMetrics();
    const readAuthority = async (): Promise<[FirebaseFirestore.DocumentData | undefined, FirebaseFirestore.DocumentData | undefined]> => {
      const [scoped, legacy] = await Promise.all([checkinRef.get(), legacyRef.get()]);
      return [scoped.data(), legacy.data()];
    };
    const transactionResult = createOnceEligible
      ? await createScopedDailyCheckOnce(() => checkinRef.create({
        userId: actorId, date, answers, metrics, productionId,
        ...(morning ? { questionnaireVersion: MORNING_INTAKE_VERSION, registryVersion: 'AMR-1.0-DRAFT' } : LEGACY_DAILY_CHECK_CONTRACT),
        createdAt: FieldValue.serverTimestamp(), computedBy: 'server', updatedAt: FieldValue.serverTimestamp(),
      }), readAuthority, scopedCapable, actorId, productionId, date)
      : await reconcileDailyCheckContention(() => db().runTransaction(async (tx) => {
      const [scoped, legacy] = await Promise.all([tx.get(checkinRef), tx.get(legacyRef)]);
      const decision = decideDailyCheckStorage(storageMode, scopedCapable,
        scoped.data(), legacy.data(), actorId, productionId, date);
      if (decision.kind === 'reject') throw new Error(decision.code);
      if (decision.kind === 'existing') return { existing: decision.record };
      tx.create(decision.target === 'scoped' ? checkinRef : legacyRef, {
        userId: actorId,
        date,
        answers,
        metrics,
        productionId,
        ...(morning ? { questionnaireVersion: MORNING_INTAKE_VERSION, registryVersion: 'AMR-1.0-DRAFT' } : LEGACY_DAILY_CHECK_CONTRACT),
        createdAt: FieldValue.serverTimestamp(),
        computedBy: 'server',
        updatedAt: FieldValue.serverTimestamp(),
      });
      return {} as { existing?: FirebaseFirestore.DocumentData };
    }), readAuthority, storageMode, scopedCapable, actorId, productionId, date);

    if ('existing' in transactionResult) {
      assertExistingCheckinValid(transactionResult.existing || {});
    }

    if (!await runCanonicalAfterLegacySuccess()) return;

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
      questionnaireVersion: morning ? MORNING_INTAKE_VERSION : null,
    });
  } catch (e: unknown) {
    next(e instanceof Error ? e : new Error('DAILY_CHECK_FAILED'));
  }
});

// GET /me/growth
meRouter.get('/me/growth', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
    if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
      const err = new Error('FORBIDDEN');
      (err as Error & { status?: number }).status = 403;
      throw err;
    }

    const weekStart = currentWeekStartKst();
    const [snap, missionHistory] = await Promise.all([
      db().doc(`actor_growth/${requesterProfile.uid}`).get(),
      loadGrowthMissionHistory(requesterProfile.uid),
    ]);
    const data = snap.exists ? snap.data() || {} : {};
    const isCurrentWeek = data.weekStart === weekStart;
    res.json({
      weekStart,
      goal: isCurrentWeek && isWeeklyGrowthGoal(data.goal) ? data.goal : null,
      missionCompletions: isCurrentWeek ? normalizeMissionCompletions(data.missionCompletions) : [],
      missionHistory,
    });
  } catch (error) {
    next(error instanceof Error ? error : new Error('GROWTH_LOAD_FAILED'));
  }
});

// PUT /me/growth/goal
meRouter.put('/me/growth/goal', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
    if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
      const err = new Error('FORBIDDEN');
      (err as Error & { status?: number }).status = 403;
      throw err;
    }
    if (!isWeeklyGrowthGoal(req.body.goal)) throw new Error('INVALID_GROWTH_GOAL');
    await assertRateLimit('growth_actor', requesterProfile.uid, GROWTH_RATE_LIMIT);

    const actorId = requesterProfile.uid;
    const weekStart = currentWeekStartKst();
    const ref = db().doc(`actor_growth/${actorId}`);
    let missionCompletions: GrowthMissionCompletion[] = [];
    await db().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.exists ? snap.data() || {} : {};
      missionCompletions = data.weekStart === weekStart
        ? normalizeMissionCompletions(data.missionCompletions)
        : [];
      tx.set(ref, {
        actorId,
        weekStart,
        goal: req.body.goal,
        missionCompletions,
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: false });
    });
    const missionHistory = await loadGrowthMissionHistory(actorId);
    res.json({ weekStart, goal: req.body.goal, missionCompletions, missionHistory });
  } catch (error) {
    next(error instanceof Error ? error : new Error('GROWTH_GOAL_SAVE_FAILED'));
  }
});

// POST /me/growth/mission
meRouter.post('/me/growth/mission', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
    if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
      const err = new Error('FORBIDDEN');
      (err as Error & { status?: number }).status = 403;
      throw err;
    }
    if (!isGrowthMissionId(req.body.missionId)) throw new Error('INVALID_GROWTH_MISSION');
    await assertRateLimit('growth_actor', requesterProfile.uid, GROWTH_RATE_LIMIT);

    const actorId = requesterProfile.uid;
    const weekStart = currentWeekStartKst();
    const today = localDateStr();
    const suppliedProductionId = typeof req.body?.productionId === 'string' ? req.body.productionId.trim() : '';
    const profileSnapshot = suppliedProductionId ? null : await db().doc(`users/${actorId}`).get();
    const activeProductionId = profileSnapshot?.data()?.activeProductionId;
    const productionId = suppliedProductionId ||
      (typeof activeProductionId === 'string' ? activeProductionId : '') ||
      (requesterProfile.productionIds.length === 1 ? requesterProfile.productionIds[0] : '');
    if (!productionId || !requesterProfile.productionIds.includes(productionId)) {
      throw new Error('PRODUCTION_REQUIRED');
    }
    const ref = db().doc(`actor_growth/${actorId}`);
    let response: { weekStart: string; goal: WeeklyGrowthGoal | null; missionCompletions: GrowthMissionCompletion[] } = {
      weekStart,
      goal: null,
      missionCompletions: [],
    };

    await db().runTransaction(async (tx) => {
      // Growth state remains actor-wide, but eligibility belongs to the
      // selected, verified production rather than any same-day submission.
      const scopedCheckinRef = db().doc(`checkins/${dailyCheckId(actorId, productionId, today)}`);
      const legacyCheckinRef = db().doc(`checkins/${actorId}_${today}`);
      const [snap, scopedCheckin, legacyCheckin] = await Promise.all([
        tx.get(ref), tx.get(scopedCheckinRef), tx.get(legacyCheckinRef),
      ]);
      const checkin = decideDailyCheckStorage('ROLLING_COMPAT', true,
        scopedCheckin.data(), legacyCheckin.data(), actorId, productionId, today);
      if (checkin.kind !== 'existing') {
        const err = new Error('GROWTH_CHECKIN_REQUIRED');
        (err as Error & { status?: number }).status = 409;
        throw err;
      }
      const data = snap.exists ? snap.data() || {} : {};
      const goal = data.weekStart === weekStart && isWeeklyGrowthGoal(data.goal) ? data.goal : null;
      const current = data.weekStart === weekStart ? normalizeMissionCompletions(data.missionCompletions) : [];
      const missionCompletions = [
        ...current.filter((item) => item.date !== today),
        { date: today, missionId: req.body.missionId as GrowthMissionId },
      ].slice(-14);
      tx.set(ref, {
        actorId,
        weekStart,
        goal,
        missionCompletions,
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: false });
      tx.set(ref.collection('events').doc(today), {
        actorId,
        date: today,
        missionId: req.body.missionId as GrowthMissionId,
        goal,
        completedAt: FieldValue.serverTimestamp(),
      }, { merge: false });
      response = { weekStart, goal, missionCompletions };
    });

    await pruneGrowthMissionHistory(actorId);
    const missionHistory = await loadGrowthMissionHistory(actorId);
    res.json({ ...response, missionHistory });
  } catch (error) {
    next(error instanceof Error ? error : new Error('GROWTH_MISSION_SAVE_FAILED'));
  }
});

// GET /me/today
meRouter.get('/me/today', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const actorId = res.locals.uid;
    const snap = await db().collection(`actors/${actorId}/day_windows`)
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
  } catch {
    next(new Error('Internal Server Error'));
  }
});

// GET /me/health-record
meRouter.get('/me/health-record', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const actorId = res.locals.uid;
    const snap = await db().doc(`actor_health_records/${actorId}`).get();
    const record = snap.exists ? snap.data() || {} : null;
    res.json({
      actor_id: actorId,
      record,
      health_summary: summarizeHealthRecord(record),
    });
  } catch {
    next(new Error('Internal Server Error'));
  }
});

// PUT /me/health-record
meRouter.put('/me/health-record', async (req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
    const err = new Error('FORBIDDEN');
    (err as Error & { status?: number }).status = 403;
    next(err);
    return;
  }

  try {
    const actorId = requesterProfile.uid;
    await assertRateLimit('health_record_actor', actorId, HEALTH_RECORD_RATE_LIMIT);
    const record = sanitizeHealthRecordBody(
      req.body && typeof req.body === 'object' ? req.body : {},
      actorId,
      requesterProfile.productionIds,
    );
    const privateRecord = {
      ...record,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: actorId,
    };
    const batch = db().batch();
    batch.set(db().doc(`actor_health_records/${actorId}`), privateRecord, { merge: false });
    batch.set(db().doc(`actor_health_shared_views/${actorId}`), buildSharedHealthRecord(privateRecord), { merge: false });
    batch.set(db().doc(`actor_health_admin_views/${actorId}`), buildAdminHealthRecord(privateRecord), { merge: false });
    await batch.commit();
    res.json({ success: true, actor_id: actorId, health_summary: summarizeHealthRecord(privateRecord) });
  } catch (error) {
    next(error instanceof Error ? error : new Error('HEALTH_RECORD_SAVE_FAILED'));
  }
});

// GET /me/trends
meRouter.get('/me/trends', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const actorId = res.locals.uid;
    const snap = await db().collection(`actors/${actorId}/day_windows`)
      .orderBy('timestamp', 'desc')
      .limit(7)
      .get();
      
    const statuses = snap.docs
      .map(doc => doc.data().status as string)
      .reverse();

    res.json({ timeline_list: statuses });
  } catch {
    next(new Error('Internal Server Error'));
  }
});

// POST /me/override
meRouter.post('/me/override', (req: Request, res: Response) => {
  res.json({ success: true, strain: req.body.strain || 10 });
});

// POST /me/active-production
meRouter.post('/me/active-production', async (req: Request, res: Response, next: NextFunction) => {
  const requesterProfile = res.locals.requesterProfile as RequesterProfile | null;
  const productionId = typeof req.body?.productionId === 'string' ? req.body.productionId.trim() : '';
  if (!requesterProfile || requesterProfile.status !== 'approved') {
    const err = new Error('FORBIDDEN');
    (err as Error & { status?: number }).status = 403;
    next(err);
    return;
  }
  const isTeamChiu = isNonActorRole(requesterProfile);
  const hasProductionAccess = requesterProfile.role === 'admin' || requesterProfile.productionIds.includes(productionId);
  if (!productionId || !hasProductionAccess) {
    const err = new Error('PRODUCTION_ACCESS_DENIED');
    (err as Error & { status?: number }).status = 403;
    next(err);
    return;
  }

  try {
    const productionSnap = await db().doc(`productions/${productionId}`).get();
    if (!productionSnap.exists || productionSnap.data()?.status === 'archived') {
      const err = new Error('PRODUCTION_NOT_FOUND');
      (err as Error & { status?: number }).status = 404;
      next(err);
      return;
    }
    const batch = db().batch();
    batch.update(db().doc(`users/${requesterProfile.uid}`), {
      activeProductionId: productionId,
      updatedAt: FieldValue.serverTimestamp(),
    });
    if (isTeamChiu) {
      const accessRef = db().collection('operational_access_logs').doc();
      batch.set(accessRef, {
        actorUid: requesterProfile.uid,
        actorRole: requesterProfile.role,
        action: 'production.switch',
        productionId,
        requestId: String(res.locals.requestId || ''),
        createdAt: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
    res.json({ ok: true, activeProductionId: productionId });
  } catch (error) {
    console.error('Failed to update active production.');
    next(error as Error);
  }
});
