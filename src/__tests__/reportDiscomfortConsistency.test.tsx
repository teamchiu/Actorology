// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PainAreaFrequency } from '../components/report/PainAreaFrequency';
import { getReportedDiscomfortArea, hasDiscomfortReport } from '../components/report/discomfortReport';
import { calculateReadiness } from '../utils/scienceEngine';
import type { ProductionCheckinSummary } from '../types';

function checkin(focusArea: string, painBurden = 0): ProductionCheckinSummary {
  const metrics = calculateReadiness({
    perceivedRecovery: 3,
    fatigue: 3,
    mentalTension: 3,
    energyLevel: 3,
    focusArea,
    sceneDemand: 3,
  });

  return {
    id: `actor-${focusArea}`,
    userId: 'actor-1',
    date: '2026-07-21',
    productionId: 'synthetic-production',
    answers: { ...metrics.answers, focusArea, painType: 'none' },
    metrics: {
      ...metrics,
      burden: { ...metrics.burden, pain: painBurden },
    },
    createdAt: null,
  };
}

describe('report discomfort consistency', () => {
  it('shows a named focus area even when privacy-safe pain type is none', () => {
    const item = checkin('Lower Back');

    expect(hasDiscomfortReport(item)).toBe(true);
    expect(getReportedDiscomfortArea(item)).toBe('Lower Back');

    render(<PainAreaFrequency checkins={[item]} period="daily" />);

    expect(screen.getByRole('heading', { name: '오늘 보고된 불편 부위' })).toBeInTheDocument();
    expect(screen.getByText('Lower Back')).toBeInTheDocument();
    expect(screen.getByText('1명')).toBeInTheDocument();
    expect(screen.queryByText('오늘 보고된 불편 부위가 없습니다.')).not.toBeInTheDocument();
  });

  it('distinguishes an unspecified discomfort signal from no report', () => {
    const item = checkin('General', 35);

    expect(hasDiscomfortReport(item)).toBe(true);
    expect(getReportedDiscomfortArea(item)).toBeNull();

    render(<PainAreaFrequency checkins={[item]} period="daily" />);

    expect(screen.getByText('불편감 보고는 있으나 구체적인 부위 정보는 없습니다.')).toBeInTheDocument();
  });

  it('uses occurrence language only for the seven-day report', () => {
    render(<PainAreaFrequency checkins={[checkin('Neck')]} period="weekly" />);

    expect(screen.getByRole('heading', { name: '최근 7일 부위 보고 횟수' })).toBeInTheDocument();
    expect(screen.getByText('1건')).toBeInTheDocument();
    expect(screen.queryByText('불편 부위 빈도')).not.toBeInTheDocument();
  });
});
