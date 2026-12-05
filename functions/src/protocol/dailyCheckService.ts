import { db, localDateStr } from '../helpers';
import { assertRateLimit, DAILY_CHECK_RATE_LIMIT } from '../rateLimit';
import { normalizeDailyAnswers, buildServerDailyMetrics, applyPersonalHistory, summarizeHealthRecord, LEGACY_DAILY_CHECK_CONTRACT } from '../scienceEngine';
import type { RequesterProfile } from '../types';
import { REQUIRED_SERVICE_CONSENT_VERSION, validateRequiredServiceConsent } from '../serviceConsent';
import { buildPrivacySafeWriteAuditEvent, emitPrivacySafeWriteAudit } from '../writePath/auditEvent';
import { classifyCanonicalReconciliation } from '../writePath/reconciliation';
import { buildVerifiedCanonicalAuthority } from '../writePath/serverAuthorityGate';
import { coordinateEmulatorCanonicalWrite } from '../writePath/canonicalWriteCoordinator';
import { evaluatePreproductionHardeningGate } from '../writePath/preproductionHardeningGate';
import { getCanonicalWriteFeatureGates } from '../writePath/featureGates';
import { CanonicalWriteError, type AppCheckOutcome } from '../writePath/types';
import { dailyCheckStorageMode, hasScopedDailyCheckCapability } from '../dailyCheckStorageMode';
import { MORNING_INTAKE_VERSION, normalizeMorningAnswers } from '../morningIntake';
import { dailyCheckRateLimitMode } from '../dailyCheckRateLimitMode';
import { assertExactDailyCheckAuthority, pilotScopedCreateOnceEligible } from '../dailyCheckCreateOnce';
import { isProtocolRecord } from './_shared/validation';
import type { DailyCheckAcknowledgement, DailyCheckScope, MorningCheckMetrics } from './_shared/contracts';
import { openCheckinSlots, readDailyCheckConsent, readLegacyCheckinContext } from './firestoreCheckins';

interface DailyCheckErrorResponse {
  status: number;
  body: { error_code: string; message: string; request_id: string };
}

interface DailyCheckRequest {
  actorId: string;
  requesterProfile: RequesterProfile | null;
  body: unknown;
  appCheckOutcome: AppCheckOutcome;
  requestId: string;
}

async function runCanonicalAfterLegacySuccess(
  actorId: string, productionId: string, requesterProfile: RequesterProfile,
  rawCanonicalSubmission: unknown, appCheckOutcome: AppCheckOutcome, requestId: string,
): Promise<DailyCheckErrorResponse | null> {
  try {
    const canonicalAuthority = buildVerifiedCanonicalAuthority({
      authenticatedUid: actorId,
      requestedProjectId: productionId,
      requesterProfile,
      serviceConsentVerified: true,
      serviceConsentVersion: REQUIRED_SERVICE_CONSENT_VERSION,
    });
    const gates = getCanonicalWriteFeatureGates();
    if (gates.canonicalWriteEnabled && rawCanonicalSubmission !== undefined) {
      const rawContractVersion = typeof rawCanonicalSubmission === 'object' && rawCanonicalSubmission !== null &&
        'contractVersion' in rawCanonicalSubmission
        ? rawCanonicalSubmission.contractVersion
        : undefined;
      const hardening = evaluatePreproductionHardeningGate({
        appCheckOutcome,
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
        if (hardening.failureCode !== 'VERSION_MISMATCH') return null;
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
    return null;
  } catch (error) {
    if (error instanceof CanonicalWriteError && error.status < 500) {
      return { status: error.status, body: { error_code: error.code, message: error.code, request_id: requestId } };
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
    return null;
  }
}

export async function submitDailyCheck({ actorId, requesterProfile, body, appCheckOutcome, requestId }: DailyCheckRequest) {
  if (!requesterProfile || requesterProfile.role !== 'actor' || requesterProfile.status !== 'approved') {
    throw Object.assign(new Error('FORBIDDEN'), { status: 403 });
  }
  const verifiedProfile = requesterProfile;
  // An unset body was an internal error. Non-object JSON has no usable production ID.
  if (body == null) throw new TypeError('DAILY_CHECK_FAILED');
  const request = isProtocolRecord(body) ? body : {};
  const productionId = typeof request.productionId === 'string' ? request.productionId.trim() : '';
  if (!productionId || !requesterProfile.productionIds.includes(productionId)) {
    throw Object.assign(new Error('FORBIDDEN'), { status: 403 });
  }
  const consent = await readDailyCheckConsent(actorId, REQUIRED_SERVICE_CONSENT_VERSION);
  const consentError = validateRequiredServiceConsent(consent);
  if (consentError) throw Object.assign(new Error(consentError), { status: 403 });

  const morning = request.questionnaireVersion === MORNING_INTAKE_VERSION;
  if (request.questionnaireVersion !== undefined && !morning) {
    throw Object.assign(new Error('INVALID_DAILY_CHECK_QUESTIONNAIRE_VERSION'), { status: 422 });
  }
  // Morning retries still validate the input before checking for an existing authority.
  const morningAnswers = morning ? normalizeMorningAnswers(request.answers) : null;
  const date = localDateStr();
  const scope: DailyCheckScope = { userId: actorId, productionId, date };
  const mode = dailyCheckStorageMode();
  const createOnceEligible = pilotScopedCreateOnceEligible(mode);
  const slots = openCheckinSlots(scope, mode, hasScopedDailyCheckCapability(request.clientCapability));

  async function acknowledge(record: FirebaseFirestore.DocumentData, existing: boolean) {
    if (!record.metrics) throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
    const canonicalError = await runCanonicalAfterLegacySuccess(
      actorId, productionId, verifiedProfile, request.canonicalSubmission, appCheckOutcome, requestId,
    );
    if (canonicalError) return canonicalError;
    if (existing && !record.metrics) throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
    const body: DailyCheckAcknowledgement<FirebaseFirestore.DocumentData> = {
      success: true,
      existing,
      userId: actorId,
      date: record.date || date,
      productionId: record.productionId || productionId,
      metrics: record.metrics,
      questionnaireVersion: record.questionnaireVersion ?? null,
    };
    return { body };
  }

  const initial = await slots.readDecision();
  if (initial.kind === 'reject') throw new Error(initial.code);
  if (initial.kind === 'existing') {
    if (!initial.record.metrics) throw new Error('DAILY_CHECK_EXISTING_RECORD_INVALID');
    if (createOnceEligible) assertExactDailyCheckAuthority(initial.record, actorId, productionId, date);
    return acknowledge(initial.record, true);
  }

  if (dailyCheckRateLimitMode() === 'LEGACY_TRANSACTIONAL') {
    await assertRateLimit('daily_check_actor', actorId, DAILY_CHECK_RATE_LIMIT);
  }

  let record: FirebaseFirestore.DocumentData;
  if (morningAnswers) {
    const metrics: MorningCheckMetrics = { date, questionnaireVersion: MORNING_INTAKE_VERSION };
    record = { ...scope, answers: morningAnswers, metrics,
      questionnaireVersion: MORNING_INTAKE_VERSION, registryVersion: 'AMR-1.0-DRAFT' };
  } else {
    const answers = normalizeDailyAnswers(isProtocolRecord(request.answers) ? request.answers : {});
    const [historySnap, healthSnap] = await readLegacyCheckinContext(scope);
    const healthSummary = summarizeHealthRecord(healthSnap.exists ? healthSnap.data() : null);
    const metrics = applyPersonalHistory(buildServerDailyMetrics(answers, date),
      historySnap.docs.map(doc => doc.data()).filter(item => item.date !== date && item.questionnaireVersion !== MORNING_INTAKE_VERSION),
      healthSummary);
    record = { ...scope, answers, metrics, ...LEGACY_DAILY_CHECK_CONTRACT };
  }

  const result = await slots.create(record, createOnceEligible);
  return 'existing' in result ? acknowledge(result.existing || {}, true) : acknowledge(record, false);
}
