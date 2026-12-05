import type { User } from 'firebase/auth';
import { auth } from '../firebase/config';
import type { UserProfileSummary } from '../types';
import { isOperationalDate, isProtocolRecord } from '../../shared/protocol/validation';
import { getApiErrorDetails, readActorBootstrapRequest } from '../api/apiClient';
import { clearActorBootstrap, saveActorBootstrap, type ActorBootstrap } from '../utils/encryptedActorBootstrap';

export function bootstrapProfile(context: ActorBootstrap): UserProfileSummary {
  return { id: context.actorUid, role: 'actor', status: 'approved', activeProductionId: context.productionId,
    productionIds: [context.productionId], consentVersion: context.consentVersion };
}

export async function verifyActorContext(user: User, requestedProduction: string | undefined, signal: AbortSignal): Promise<{ profile: UserProfileSummary; context: ActorBootstrap }> {
  let response: unknown;
  try {
    response = await readActorBootstrapRequest(user, requestedProduction, signal);
  } catch (failure) {
    if (!signal.aborted && auth.currentUser?.uid === user.uid && getApiErrorDetails(failure)?.status === 403) {
      await clearActorBootstrap(user.uid).catch(() => undefined);
    }
    throw failure;
  }
  signal.throwIfAborted();
  if (auth.currentUser?.uid !== user.uid) throw new Error('BOOTSTRAP_SESSION_CHANGED');
  if (!isProtocolRecord(response) || response.uid !== user.uid || response.consentVersion !== 'v1' ||
    typeof response.productionId !== 'string' || !response.productionId || response.productionId.includes('/') ||
    (requestedProduction !== undefined && response.productionId !== requestedProduction) || !isOperationalDate(response.operationalDate)) {
    throw new Error('BOOTSTRAP_RESPONSE_INVALID');
  }
  const context: ActorBootstrap = { schemaVersion: 'ACTOR_OFFLINE_BOOTSTRAP_V1', actorUid: user.uid,
    productionId: response.productionId, membershipVerified: true, consentVersion: 'v1', lastVerifiedAt: Date.now(),
    serverSubmissionDay: response.operationalDate,
    ...(typeof response.productionLabel === 'string' ? { productionLabel: response.productionLabel.slice(0, 120) } : {}) };
  void saveActorBootstrap(context, signal).catch(() => undefined);
  signal.throwIfAborted();
  return { profile: { ...bootstrapProfile(context), ...(typeof response.displayName === 'string' ? { displayName: response.displayName } : {}) }, context };
}
