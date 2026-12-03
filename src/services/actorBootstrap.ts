import type { User } from 'firebase/auth';
import { doc, getDocFromServer } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import type { UserProfileSummary } from '../types';
import { validateRequiredServiceConsent } from '../../shared/protocol/serviceConsent';
import { ApiError } from '../api/apiClient';
import { clearActorBootstrap, saveActorBootstrap, type ActorBootstrap } from '../utils/encryptedActorBootstrap';

export function bootstrapProfile(context: ActorBootstrap): UserProfileSummary {
  return { id: context.actorUid, role: 'actor', status: 'approved', activeProductionId: context.productionId,
    productionIds: [context.productionId], consentVersion: context.consentVersion };
}
export async function verifyActorContext(user: User, requestedProduction?: string): Promise<{ profile: UserProfileSummary; context: ActorBootstrap }> {
  // Server-only reads. Cached consent/profile and navigator.onLine are never proof.
  if (typeof user.getIdToken === 'function') {
    await user.getIdToken(true);
  }
  const profileSnap = await getDocFromServer(doc(db, 'users', user.uid));
  const profile = profileSnap.exists() ? profileSnap.data() as UserProfileSummary : null;
  const productionId = requestedProduction ?? profile?.activeProductionId;
  const deny = async (code = 'ACTOR_CONTEXT_REVOKED') => {
    await clearActorBootstrap(user.uid).catch(() => undefined);
    throw new ApiError(403, code, code);
  };
  if (!profile || profile.role !== 'actor' || profile.status !== 'approved' ||
      !productionId || !profile.productionIds?.includes(productionId)) return deny();
  const [consent, production] = await Promise.all([
    getDocFromServer(doc(db, 'users', user.uid, 'consents', 'v1')),
    getDocFromServer(doc(db, 'productions', productionId)),
  ]);
  const consentError = validateRequiredServiceConsent(consent.exists() ? consent.data() : null);
  if (consentError) return deny(consentError);
  if (!production.exists() || production.data().status !== 'active') return deny();
  if (auth.currentUser?.uid !== user.uid) throw new Error('BOOTSTRAP_SESSION_CHANGED');
  const label = production.data().title;
  const context: ActorBootstrap = { schemaVersion: 'ACTOR_OFFLINE_BOOTSTRAP_V1', actorUid: user.uid,
    productionId, membershipVerified: true, consentVersion: 'v1', lastVerifiedAt: Date.now(),
    ...(typeof label === 'string' ? { productionLabel: label.slice(0, 120) } : {}) };
  await saveActorBootstrap(context).catch(() => undefined); // Storage failure cannot fabricate an offline context.
  return { profile: { ...profile, id: user.uid, activeProductionId: productionId, productionIds: [productionId] }, context };
}
