import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { buildSafeReportExport } from '../components/report/ReportExportPreview';
import { GOVERNANCE_FLAGS } from '../constants/governance';
import type { ProductionCheckinSummary } from '../types';

describe('legacy decision metric quarantine', () => {
  it('keeps every operational legacy-metric feature flag immutable and disabled', () => {
    expect(Object.isFrozen(GOVERNANCE_FLAGS)).toBe(true);
    expect(Object.values(GOVERNANCE_FLAGS).every((value) => value === false)).toBe(true);
  });

  it('does not rank the staff dashboard by readiness or scene risk', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/routes/staff/dashboard.tsx'), 'utf8');
    expect(source).not.toMatch(/\.sort\s*\(/);
    expect(source).not.toMatch(/metrics\.(readiness|sceneRisk)/);
  });

  it('removes calculated trend and prediction thresholds from the actor record list', () => {
    const source = readFileSync(resolve(process.cwd(), 'src/routes/me/trends.tsx'), 'utf8');
    expect(source).not.toContain('(fatigue + sceneDemand) / 2');
    expect(source).not.toMatch(/0\.35|0\.5/);
    expect(source).not.toContain('generateAIInsight');
  });

  it('exports only the explicit non-identifying aggregate allowlist', () => {
    const checkin = {
      date: '2026-08-04',
      answers: { perceivedRecovery: 1, fatigue: 5, mentalTension: 5, energyLevel: 1, focusArea: 'Neck', sceneDemand: 5 },
      metrics: { readiness: 1, sceneRisk: 99, status: 'Focus', actionLevel: 'Red' },
    } as unknown as ProductionCheckinSummary;
    const exported = buildSafeReportExport('Synthetic Project', 'daily', [checkin], '2026-08-04T00:00:00.000Z');
    expect(Object.keys(exported)).toEqual(['projectLabel', 'reportingPeriod', 'submissionCount', 'responseCompletionCount', 'generatedAt']);
    expect(JSON.stringify(exported)).not.toMatch(/readiness|sceneRisk|risk|status|actor|userId/i);
  });
});
