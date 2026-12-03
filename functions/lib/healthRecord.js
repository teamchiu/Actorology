"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeHealthRecordBody = sanitizeHealthRecordBody;
exports.buildSharedHealthRecord = buildSharedHealthRecord;
exports.buildAdminHealthRecord = buildAdminHealthRecord;
const firestore_1 = require("firebase-admin/firestore");
const helpers_1 = require("./helpers");
function sanitizeHealthRecordBody(body, actorId, productionIds) {
    const consentInput = body.sharingConsent && typeof body.sharingConsent === 'object'
        ? body.sharingConsent
        : {};
    const healthDataConsent = consentInput.healthDataConsent === true;
    return {
        actorId,
        productionIds,
        baseline: healthDataConsent ? (0, helpers_1.sanitizeHealthValue)(body.baseline || {}) : {},
        sharingConsent: {
            healthDataConsent,
            shareDetailsWithAdmin: healthDataConsent && consentInput.shareDetailsWithAdmin === true,
            shareWorkSummaryWithStaff: healthDataConsent && consentInput.shareWorkSummaryWithStaff === true,
            allowAnonymizedInsights: healthDataConsent && consentInput.allowAnonymizedInsights === true,
            agreedAt: healthDataConsent && typeof consentInput.agreedAt === 'string' ? consentInput.agreedAt.slice(0, 40) : '',
        },
        injuryHistory: healthDataConsent ? (0, helpers_1.toRecordList)(body.injuryHistory).slice(0, 80).map((item) => (0, helpers_1.sanitizeHealthValue)(item)) : [],
        carePlans: healthDataConsent ? (0, helpers_1.toRecordList)(body.carePlans).slice(0, 30).map((item) => (0, helpers_1.sanitizeHealthValue)(item)) : [],
        treatmentLog: healthDataConsent ? (0, helpers_1.toRecordList)(body.treatmentLog).slice(0, 120).map((item) => (0, helpers_1.sanitizeHealthValue)(item)) : [],
        rehabProgress: healthDataConsent ? (0, helpers_1.toRecordList)(body.rehabProgress).slice(0, 40).map((item) => (0, helpers_1.sanitizeHealthValue)(item)) : [],
        healthEvents: healthDataConsent ? (0, helpers_1.toRecordList)(body.healthEvents).slice(0, 120).map((item) => (0, helpers_1.sanitizeHealthValue)(item)) : [],
    };
}
function buildSharedHealthRecord(record) {
    const consent = record.sharingConsent || {};
    const healthEnabled = consent.healthDataConsent === true;
    const workSummaryEnabled = healthEnabled && consent.shareWorkSummaryWithStaff === true;
    const baseline = record.baseline || {};
    const summaryBaseline = workSummaryEnabled ? {
        currentStatus: baseline.currentStatus || 'clear',
        recurringPainStatus: baseline.recurringPainStatus || 'none',
        recurringPainAreas: (0, helpers_1.toStringList)(baseline.recurringPainAreas).slice(0, 20),
        workStatus: baseline.workStatus || 'none',
        recentLoadChanges: typeof baseline.recentLoadChanges === 'string' ? baseline.recentLoadChanges : '',
        workLimitations: typeof baseline.workLimitations === 'string' ? baseline.workLimitations : '',
        recoveryFactors: (0, helpers_1.toStringList)(baseline.recoveryFactors).slice(0, 20),
        updatedAt: baseline.updatedAt || '',
    } : null;
    const healthEvents = workSummaryEnabled
        ? (0, helpers_1.toRecordList)(record.healthEvents).filter((event) => event.visibility === 'staff-summary')
        : [];
    return {
        actorId: record.actorId,
        productionIds: (0, helpers_1.toStringList)(record.productionIds),
        baseline: summaryBaseline,
        sharingConsent: consent,
        injuryHistory: [],
        carePlans: [],
        treatmentLog: [],
        rehabProgress: [],
        healthEvents,
        updatedAt: firestore_1.FieldValue.serverTimestamp(),
    };
}
function buildAdminHealthRecord(record) {
    const consent = record.sharingConsent || {};
    const detailEnabled = consent.healthDataConsent === true && consent.shareDetailsWithAdmin === true;
    return {
        actorId: record.actorId,
        productionIds: (0, helpers_1.toStringList)(record.productionIds),
        baseline: detailEnabled ? record.baseline || {} : null,
        sharingConsent: consent,
        injuryHistory: detailEnabled ? (0, helpers_1.toRecordList)(record.injuryHistory) : [],
        carePlans: detailEnabled ? (0, helpers_1.toRecordList)(record.carePlans) : [],
        treatmentLog: detailEnabled ? (0, helpers_1.toRecordList)(record.treatmentLog) : [],
        rehabProgress: detailEnabled ? (0, helpers_1.toRecordList)(record.rehabProgress) : [],
        healthEvents: detailEnabled
            ? (0, helpers_1.toRecordList)(record.healthEvents).filter((event) => event.visibility !== 'private')
            : [],
        updatedAt: firestore_1.FieldValue.serverTimestamp(),
    };
}
//# sourceMappingURL=healthRecord.js.map