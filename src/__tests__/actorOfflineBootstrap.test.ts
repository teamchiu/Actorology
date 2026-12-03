import { beforeEach, expect, it, vi } from 'vitest';
import { validateActorBootstrap, loadActorBootstrap, saveActorBootstrap } from '../utils/encryptedActorBootstrap';
import { verifyActorContext, bootstrapProfile } from '../services/actorBootstrap';
import { auth } from '../firebase/config';
import { getDocFromServer } from 'firebase/firestore';
vi.unmock('../services/actorBootstrap');
vi.mock('../utils/encryptedMorningDraft', () => ({ hasMorningCiphertextForActor: vi.fn().mockResolvedValue(false),
  clearMorningDraftsForActor: vi.fn(), saveMorningDraft: vi.fn(), loadMorningDraft: vi.fn(), clearMorningDraft: vi.fn() }));
vi.mock('../utils/encryptedActorBootstrap', async original => ({ ...await original<object>(),
  saveActorBootstrap: vi.fn().mockResolvedValue(undefined), clearActorBootstrap: vi.fn().mockResolvedValue(undefined) }));
vi.mock('firebase/firestore', () => ({ doc: vi.fn((...args: unknown[]) => args.slice(1).join('/')), getDocFromServer: vi.fn(), onSnapshot: vi.fn() }));
const envelope = () => ({ schemaVersion: 'ACTOR_OFFLINE_BOOTSTRAP_V1' as const, actorUid: 'synthetic-A', productionId: 'synthetic-production',
  membershipVerified: true as const, consentVersion: 'v1' as const, lastVerifiedAt: Date.now() });
const user = { uid: 'synthetic-A', getIdToken: vi.fn().mockResolvedValue('synthetic-token-never-stored') };
const snap = (value: unknown) => ({ exists: () => value !== null, data: () => value });
beforeEach(() => { vi.clearAllMocks(); Object.assign(auth, { currentUser: user }); });
it('UNIT: minimum versioned context reconstructs exactly one actor/production, no tokens or health', () => {
  const context = validateActorBootstrap(envelope(), user.uid);
  expect(bootstrapProfile(context)).toMatchObject({ id: user.uid, productionIds: ['synthetic-production'], role: 'actor' });
  expect(bootstrapProfile(context)).not.toHaveProperty('email');
});
for (const change of [{ actorUid: 'wrong' }, { schemaVersion: 'V2' }, { consentVersion: 'old' }, { productionId: '' },
  { membershipVerified: false }, { lastVerifiedAt: NaN }, { answers: {} }, { idToken: 'forbidden' }, { supportNote: 'forbidden' }]) {
  it(`UNIT: unsupported/mismatched/oversharing bootstrap rejected: ${Object.keys(change)[0]}`, () => {
    expect(() => validateActorBootstrap({ ...envelope(), ...change }, user.uid)).toThrow('BOOTSTRAP_FORMAT_INVALID');
  });
}
it('UNIT: first-time storage absence cannot fabricate offline context', async () => {
  await expect(loadActorBootstrap(user.uid)).rejects.toThrow('BOOTSTRAP_STORAGE_UNAVAILABLE');
});
it('UNIT: fresh verification forces token refresh and server-only profile, consent and production reads', async () => {
  vi.mocked(getDocFromServer).mockResolvedValueOnce(snap({ role: 'actor', status: 'approved', activeProductionId: 'synthetic-production', productionIds: ['synthetic-production'] }) as never)
    .mockResolvedValueOnce(snap({ consentVersion: 'v1', consentType: 'daily_check_privacy', accepted: true, acceptedAt: new Date().toISOString() }) as never)
    .mockResolvedValueOnce(snap({ title: 'Synthetic', status: 'active' }) as never);
  await verifyActorContext(user as never);
  expect(user.getIdToken).toHaveBeenCalledWith(true); expect(getDocFromServer).toHaveBeenCalledTimes(3);
  const stored = vi.mocked(saveActorBootstrap).mock.calls[0][0];
  expect(stored).not.toHaveProperty('idToken'); expect(stored).not.toHaveProperty('answers');
});
it('UNIT: revoked membership blocks before consent/production reads and no new bootstrap', async () => {
  vi.mocked(getDocFromServer).mockResolvedValueOnce(snap({ role: 'actor', status: 'approved', productionIds: [] }) as never);
  await expect(verifyActorContext(user as never, 'synthetic-production')).rejects.toMatchObject({ status: 403 });
  expect(getDocFromServer).toHaveBeenCalledTimes(1); expect(saveActorBootstrap).not.toHaveBeenCalled();
});
it('UNIT: revoked consent rejects fresh bootstrap even if prior profile looks approved', async () => {
  vi.mocked(getDocFromServer).mockResolvedValueOnce(snap({ role: 'actor', status: 'approved', productionIds: ['synthetic-production'] }) as never)
    .mockResolvedValueOnce(snap({ consentVersion: 'v1', consentType: 'daily_check_privacy', accepted: true, acceptedAt: new Date().toISOString(), revoked: true }) as never)
    .mockResolvedValueOnce(snap({ status: 'active' }) as never);
  await expect(verifyActorContext(user as never, 'synthetic-production')).rejects.toMatchObject({ status: 403 });
  expect(saveActorBootstrap).not.toHaveBeenCalled();
});
