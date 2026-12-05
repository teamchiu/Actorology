import { apiClient } from '../api/apiClient';
import { MORNING_INTAKE_VERSION as MORNING_VERSION } from '../../shared/protocol/contracts';
import { isOperationalDate, isProtocolRecord } from '../../shared/protocol/validation';

export { MORNING_VERSION };
export type { MorningAnswers, MorningResponse } from '../../shared/protocol/contracts';
export async function getMorningServerDate(signal: AbortSignal): Promise<string | null> {
  try {
    const window = await apiClient('/api/me/window', { signal });
    return isProtocolRecord(window) && isOperationalDate(window.serverDate) ? window.serverDate : null;
  } catch {
    signal?.throwIfAborted();
    return null;
  }
}
