import { isOperationalDate } from '../../../shared/protocol/validation';

export type RecordRange = { start: string; end: string };
export type RecordScope = RecordRange & { uid: string; productionId: string };

export function kstDate(date = new Date()) {
  return new Date(date.getTime() + 9 * 3600_000).toISOString().slice(0, 10);
}

export function trailingRange(days: number, end = kstDate()): RecordRange {
  const start = new Date(`${end}T00:00:00.000Z`);
  start.setUTCDate(start.getUTCDate() - days + 1);
  return { start: start.toISOString().slice(0, 10), end };
}

export function scopeKey(scope: RecordScope, kind: string, authGeneration: number) {
  const { uid, productionId, start, end } = scope;
  if (!uid || !productionId || uid.includes('/') || productionId.includes('/') ||
    !isOperationalDate(start) || !isOperationalDate(end) || start > end) throw new Error('INVALID_RECORD_SCOPE');
  return JSON.stringify([uid, productionId, start, end, kind, authGeneration]);
}

type CheckinAcknowledgement = { userId: string; productionId: string; date: string };
const ackListeners = new Set<(result: CheckinAcknowledgement) => void>();

export function onNewCheckinAck(listener: (result: CheckinAcknowledgement) => void) {
  ackListeners.add(listener);
  return () => { ackListeners.delete(listener); };
}

export function publishNewCheckinAck(result: CheckinAcknowledgement) {
  for (const listener of ackListeners) listener(result);
}
