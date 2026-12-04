import { apiClient } from '../../api/apiClient';
import type { ProductionSummary } from '../../types';
import type { ProtocolCheckinDates, ProtocolSubmissionStatus, ProtocolToday } from '../../../shared/protocol/contracts';
import { isOperationalDate, isProtocolRecord } from '../../../shared/protocol/validation';

const defaultDeps = { read: apiClient };

export function readCheckinSlot(productionId: string, date: string, signal: AbortSignal, deps = defaultDeps): Promise<{ legacy: boolean }> {
  return deps.read(`/me/protocol/checkin-slot?${new URLSearchParams({ productionId, date })}`, { signal });
}

export async function readProtocolToday(productionId: string, signal: AbortSignal, deps = defaultDeps): Promise<ProtocolToday> {
  const data: unknown = await deps.read(`/me/protocol/today?${new URLSearchParams({ productionId })}`, { signal });
  if (!isProtocolRecord(data) || !isOperationalDate(data.operationalDate) || (data.state !== 'submitted' && data.state !== 'not_submitted')) {
    throw new Error('INVALID_PROTOCOL_TODAY');
  }
  return { operationalDate: data.operationalDate, state: data.state };
}

export async function readProtocolHistory(productionId: string, signal: AbortSignal, deps = defaultDeps): Promise<{ operationalDate: string; dates: string[] }> {
  const query = new URLSearchParams({ productionId });
  const dates = new Set<string>();
  let anchor: string | undefined;
  const seen = new Set<string>();
  for (;;) {
    const page: ProtocolCheckinDates = await deps.read(`/me/protocol/checkins?${query}`, { signal });
    if (!isOperationalDate(page.operationalDate) || !Array.isArray(page.dates) || !page.dates.every(isOperationalDate)) {
      throw new Error('INVALID_PROTOCOL_HISTORY');
    }
    anchor ??= page.operationalDate;
    if (page.operationalDate !== anchor) throw new Error('RECORDS_DATE_CHANGED');
    page.dates.forEach(date => dates.add(date));
    if (!page.nextCursor || dates.size >= 28) return { operationalDate: anchor, dates: [...dates] };
    const cursor = JSON.stringify(page.nextCursor);
    if (seen.has(cursor)) throw new Error('INVALID_RECORD_CURSOR');
    seen.add(cursor);
    query.set('cursorDate', page.nextCursor.date);
    query.set('cursorId', page.nextCursor.id);
  }
}

export async function readSubmissionStatus(productionId: string, days: 1 | 7 | 28, signal: AbortSignal, deps = defaultDeps): Promise<ProtocolSubmissionStatus> {
  const result: ProtocolSubmissionStatus = await deps.read(`/staff/production/${encodeURIComponent(productionId)}/submission-status?days=${days}`, { signal });
  if (result.productionId !== productionId || !isOperationalDate(result.operationalDate) || !isOperationalDate(result.start) ||
    result.end !== result.operationalDate || result.start > result.end || !Array.isArray(result.actors)) throw new Error('INVALID_SUBMISSION_STATUS');
  return result;
}

export async function readStaffProductions(signal: AbortSignal, deps = defaultDeps): Promise<ProductionSummary[]> {
  const response: { productions: ProductionSummary[] } = await deps.read('/staff/productions', { signal });
  return response.productions;
}
