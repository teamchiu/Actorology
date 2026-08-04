import { describe, expect, it } from 'vitest';
import {
  buildPersonalBaselineTrend,
  calculateReadiness,
  isValidDailyCheckMetric,
  sanitizeDailyCheckMetrics,
  type DayMetrics,
} from '../utils/scienceEngine';

function recentDateForIndex(index: number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - (7 - index));
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function metric(day: number, overrides: Partial<Parameters<typeof calculateReadiness>[0]> = {}): DayMetrics {
  const score = calculateReadiness({
    perceivedRecovery: 3,
    fatigue: 3,
    mentalTension: 3,
    energyLevel: 3,
    focusArea: 'General',
    sceneDemand: 3,
    ...overrides,
  });
  return {
    ...score,
    date: recentDateForIndex(day),
  };
}

describe('Daily Check trend display rules', () => {
  it('requires the six approved Daily Check fields for valid trend records', () => {
    expect(isValidDailyCheckMetric(metric(1))).toBe(true);

    const incomplete = metric(2);
    incomplete.answers.focusArea = '';
    expect(isValidDailyCheckMetric(incomplete)).toBe(false);

    const invalidRange = metric(3);
    invalidRange.answers.fatigue = 6;
    expect(isValidDailyCheckMetric(invalidRange)).toBe(false);
  });

  it('builds only personal-baseline-relative trend points', () => {
    const history = [
      metric(1, { perceivedRecovery: 5, energyLevel: 5, fatigue: 1, mentalTension: 1, sceneDemand: 1 }),
      metric(2, { perceivedRecovery: 4, energyLevel: 4, fatigue: 2, mentalTension: 2, sceneDemand: 2 }),
      metric(3),
      metric(4),
      metric(5),
      metric(6),
      metric(7, { perceivedRecovery: 1, energyLevel: 1, fatigue: 5, mentalTension: 5, sceneDemand: 5 }),
    ];

    const trend = buildPersonalBaselineTrend(history, 28);
    expect(trend.valid).toHaveLength(7);
    expect(trend.hasEnoughData).toBe(true);
    expect(trend.baseline).not.toBeNull();
    expect(trend.points.every((point) => Number.isInteger(point.change))).toBe(true);
    expect(trend.points.map((point) => point.change).some((change) => change !== 0)).toBe(true);
  });

  it('does not expose baseline points before 7 valid records', () => {
    const trend = buildPersonalBaselineTrend([metric(1), metric(2), metric(3)], 28);
    expect(trend.valid).toHaveLength(3);
    expect(trend.hasEnoughData).toBe(false);
    expect(trend.baseline).toBeNull();
    expect(trend.points).toEqual([]);
  });

  it('removes unsupported internal flags from actor Daily Check submissions', () => {
    const metrics = sanitizeDailyCheckMetrics(calculateReadiness({
      perceivedRecovery: 2,
      fatigue: 5,
      mentalTension: 5,
      energyLevel: 2,
      focusArea: 'Neck',
      sceneDemand: 5,
    }));

    expect(metrics.riskFlags).toEqual([]);
    expect(metrics.burden.pain).toBe(0);
    expect(metrics.burden.illness).toBe(0);
    expect(metrics.protocol.adaptiveBranches).toEqual([]);
    expect(metrics.reportMetrics.map((item) => item.id)).not.toContain('pain');
  });
});
