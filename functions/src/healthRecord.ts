import { FieldValue } from 'firebase-admin/firestore';
import { sanitizeHealthValue, toRecordList, toStringList } from './helpers';

export function sanitizeHealthRecordBody(
  body: Record<string, unknown>,
  actorId: string,
  productionIds: string[],
) {
  const consentInput = body.sharingConsent && typeof body.sharingConsent === 'object'
    ? body.sharingConsent as Record<string, unknown>
    : {};
  const healthDataConsent = consentInput.healthDataConsent === true;
  return {
    actorId,
    productionIds,
    baseline: healthDataConsent ? sanitizeHealthValue(body.baseline || {}) : {},
    sharingConsent: {
      healthDataConsent,
      shareDetailsWithAdmin: healthDataConsent && consentInput.shareDetailsWithAdmin === true,
      shareWorkSummaryWithStaff: healthDataConsent && consentInput.shareWorkSummaryWithStaff === true,
      allowAnonymizedInsights: healthDataConsent && consentInput.allowAnonymizedInsights === true,
      agreedAt: healthDataConsent && typeof consentInput.agreedAt === 'string' ? consentInput.agreedAt.slice(0, 40) : '',
    },
    injuryHistory: healthDataConsent ? toRecordList(body.injuryHistory).slice(0, 80).map((item) => sanitizeHealthValue(item)) : [],
    carePlans: healthDataConsent ? toRecordList(body.carePlans).slice(0, 30).map((item) => sanitizeHealthValue(item)) : [],
    treatmentLog: healthDataConsent ? toRecordList(body.treatmentLog).slice(0, 120).map((item) => sanitizeHealthValue(item)) : [],
    rehabProgress: healthDataConsent ? toRecordList(body.rehabProgress).slice(0, 40).map((item) => sanitizeHealthValue(item)) : [],
    healthEvents: healthDataConsent ? toRecordList(body.healthEvents).slice(0, 120).map((item) => sanitizeHealthValue(item)) : [],
  };
}

export function buildSharedHealthRecord(record: FirebaseFirestore.DocumentData) {
  const consent = record.sharingConsent || {};
  const healthEnabled = consent.healthDataConsent === true;
  const workSummaryEnabled = healthEnabled && consent.shareWorkSummaryWithStaff === true;
  const baseline = record.baseline || {};
  const summaryBaseline = workSummaryEnabled ? {
    currentStatus: baseline.currentStatus || 'clear',
    recurringPainStatus: baseline.recurringPainStatus || 'none',
    recurringPainAreas: toStringList(baseline.recurringPainAreas).slice(0, 20),
    workStatus: baseline.workStatus || 'none',
    recentLoadChanges: typeof baseline.recentLoadChanges === 'string' ? baseline.recentLoadChanges : '',
    workLimitations: typeof baseline.workLimitations === 'string' ? baseline.workLimitations : '',
    recoveryFactors: toStringList(baseline.recoveryFactors).slice(0, 20),
    updatedAt: baseline.updatedAt || '',
  } : null;
  const healthEvents = workSummaryEnabled
    ? toRecordList(record.healthEvents).filter((event) => event.visibility === 'staff-summary')
    : [];
  return {
    actorId: record.actorId,
    productionIds: toStringList(record.productionIds),
    baseline: summaryBaseline,
    sharingConsent: consent,
    injuryHistory: [],
    carePlans: [],
    treatmentLog: [],
    rehabProgress: [],
    healthEvents,
    updatedAt: FieldValue.serverTimestamp(),
  };
}

export function buildAdminHealthRecord(record: FirebaseFirestore.DocumentData) {
  const consent = record.sharingConsent || {};
  const detailEnabled = consent.healthDataConsent === true && consent.shareDetailsWithAdmin === true;
  return {
    actorId: record.actorId,
    productionIds: toStringList(record.productionIds),
    baseline: detailEnabled ? record.baseline || {} : null,
    sharingConsent: consent,
    injuryHistory: detailEnabled ? toRecordList(record.injuryHistory) : [],
    carePlans: detailEnabled ? toRecordList(record.carePlans) : [],
    treatmentLog: detailEnabled ? toRecordList(record.treatmentLog) : [],
    rehabProgress: detailEnabled ? toRecordList(record.rehabProgress) : [],
    healthEvents: detailEnabled
      ? toRecordList(record.healthEvents).filter((event) => event.visibility !== 'private')
      : [],
    updatedAt: FieldValue.serverTimestamp(),
  };
}
