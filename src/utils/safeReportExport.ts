import type { ProductionCheckinSummary } from '../types';

export interface SafeReportExport {
  projectLabel: string;
  reportingPeriod: 'daily' | 'weekly';
  submissionCount: number;
  responseCompletionCount: number;
  generatedAt: string;
}

const requiredAnswerKeys = ['perceivedRecovery', 'fatigue', 'mentalTension', 'energyLevel', 'focusArea', 'sceneDemand'] as const;

export function buildSafeReportExport(
  projectLabel: string,
  reportingPeriod: 'daily' | 'weekly',
  checkins: ProductionCheckinSummary[],
  generatedAt = new Date().toISOString(),
): SafeReportExport {
  const submitted = checkins.filter((item) => item.date !== 'MISSING');
  return {
    projectLabel,
    reportingPeriod,
    submissionCount: submitted.length,
    responseCompletionCount: submitted.filter((item) => requiredAnswerKeys.every((key) => {
      const value = item.answers[key];
      return value !== undefined && value !== null && value !== '';
    })).length,
    generatedAt,
  };
}
