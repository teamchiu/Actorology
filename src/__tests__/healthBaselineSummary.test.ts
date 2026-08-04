import { describe, expect, it, vi } from 'vitest';

vi.unmock('../services/firebaseService');

import { buildActorHealthSharedView, summarizeActorHealthRecord } from '../services/firebaseService';

describe('actor health baseline summary', () => {
  it('requires all seven structured review domains before completion', () => {
    const incomplete = summarizeActorHealthRecord({
      baseline: {
        currentStatus: 'clear',
        exertionalWarningSigns: ['해당 없음'],
        recurringPainStatus: 'none',
      },
    });

    expect(incomplete.baselineComplete).toBe(false);
  });

  it('accepts an explicit no-concern response in every domain', () => {
    const complete = summarizeActorHealthRecord({
      baseline: {
        currentStatus: 'clear',
        exertionalWarningSigns: ['해당 없음'],
        recurringPainStatus: 'none',
        significantHistoryStatus: 'none',
        medicalStatus: 'none',
        workStatus: 'none',
        recoveryFactors: ['해당 없음'],
      },
    });

    expect(complete.baselineComplete).toBe(true);
  });

  it('keeps selected recurring pain areas in the operational summary', () => {
    const summary = summarizeActorHealthRecord({
      baseline: { recurringPainStatus: 'present', recurringPainAreas: ['어깨', '허리'] },
    });

    expect(summary.riskAreas).toEqual(['어깨', '허리']);
  });
});

describe('actor health shared view', () => {
  const baseRecord = {
    productionIds: ['PROD_A'],
    injuryHistory: [],
    carePlans: [],
    treatmentLog: [],
    rehabProgress: [],
    baseline: { chronicConditions: '비공개 질환', recurringPainAreas: ['어깨'] },
    healthEvents: [
      { id: 'private', date: '2026-07-10', type: 'injury' as const, title: '본인만', visibility: 'private' as const },
      { id: 'admin', date: '2026-07-11', type: 'clinic-visit' as const, title: '관리자 공유', visibility: 'admin-detail' as const },
      { id: 'staff', date: '2026-07-12', type: 'other' as const, title: '현장 공유', visibility: 'staff-summary' as const },
    ],
  };

  it('never exposes actor-only events to the shared dashboard view', () => {
    const shared = buildActorHealthSharedView('actor-1', {
      ...baseRecord,
      sharingConsent: { healthDataConsent: true, shareDetailsWithAdmin: true, shareWorkSummaryWithStaff: true, allowAnonymizedInsights: false },
    });

    expect(shared.healthEvents?.map((event) => event.id)).toEqual(['admin', 'staff']);
  });

  it('limits work-summary sharing to operational fields and staff-summary events', () => {
    const shared = buildActorHealthSharedView('actor-1', {
      ...baseRecord,
      sharingConsent: { healthDataConsent: true, shareDetailsWithAdmin: false, shareWorkSummaryWithStaff: true, allowAnonymizedInsights: false },
    });

    expect(shared.baseline?.chronicConditions).toBeUndefined();
    expect(shared.baseline?.recurringPainAreas).toEqual(['어깨']);
    expect(shared.healthEvents?.map((event) => event.id)).toEqual(['staff']);
  });
});
