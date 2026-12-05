import type { ProductionCheckinSummary } from '../../types';

const NON_SPECIFIC_AREAS = new Set(['general', '비공개 (미공유)']);

export function getReportedDiscomfortArea(item: ProductionCheckinSummary): string | null {
  const area = item.answers.focusArea?.trim();
  if (!area || NON_SPECIFIC_AREAS.has(area.toLowerCase())) return null;
  return area;
}

export function hasDiscomfortReport(item: ProductionCheckinSummary): boolean {
  return item.metrics.burden.pain > 0 || getReportedDiscomfortArea(item) !== null;
}
