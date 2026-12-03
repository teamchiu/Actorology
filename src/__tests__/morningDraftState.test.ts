import { beforeEach, expect, it, vi } from 'vitest';
import { useAuthStore } from '../stores/useAuthStore';
import { useMorningDraftStore } from '../stores/useMorningDraftStore';
import { saveMorningDraft, loadMorningDraft, clearMorningDraft, type MorningDraft } from '../utils/encryptedMorningDraft';
vi.mock('../utils/encryptedMorningDraft', () => ({ saveMorningDraft: vi.fn().mockResolvedValue(undefined),
  loadMorningDraft: vi.fn().mockResolvedValue(null), clearMorningDraft: vi.fn().mockResolvedValue(true),
  clearMorningDraftsForActor: vi.fn().mockResolvedValue(undefined) }));
const draft = (): MorningDraft => ({ format: 'ACTOR_DAILY_CHECK_PARTIAL_V1', questionnaireVersion: 'ASDC_MORNING_V1',
  actorId: 'synthetic-A', productionId: 'synthetic-production-A', instanceId: 'synthetic-instance', revision: crypto.randomUUID(),
  answers: { sleep_duration_min: { responseState: 'ANSWERED', value: 487 } }, step: 1,
  draftCreatedAt: 1, lastEditedAt: 2, localUxDate: '1999-01-01' });
beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ user: { uid: 'synthetic-A' } as never, isLocked: false });
  useMorningDraftStore.setState({ draft: null, storageFailed: false, loading: false, restored: false });
});
it('persists meaningful edits while retaining memory', async () => {
  const value = draft(); useMorningDraftStore.getState().edit(value);
  expect(useMorningDraftStore.getState().draft).toEqual(value);
  expect(saveMorningDraft).toHaveBeenCalledWith(value);
});
it('restores the exact actor/production and keeps local date as UX metadata', async () => {
  const value = draft(); vi.mocked(loadMorningDraft).mockResolvedValueOnce(value);
  await useMorningDraftStore.getState().hydrate(value.actorId, value.productionId);
  expect(useMorningDraftStore.getState()).toMatchObject({ draft: value, restored: true });
  expect(value).not.toHaveProperty('serverDate');
});
it('never edits another actor draft', () => {
  useMorningDraftStore.getState().edit({ ...draft(), actorId: 'synthetic-B' });
  expect(saveMorningDraft).not.toHaveBeenCalled(); expect(useMorningDraftStore.getState().draft).toBeNull();
});
it('discards stale hydration after a production switch', async () => {
  let resolve!: (value: MorningDraft) => void;
  vi.mocked(loadMorningDraft).mockImplementationOnce(() => new Promise(done => { resolve = done; })).mockResolvedValueOnce(null);
  const first = useMorningDraftStore.getState().hydrate('synthetic-A', 'synthetic-production-A');
  await useMorningDraftStore.getState().hydrate('synthetic-A', 'synthetic-production-B');
  resolve(draft()); await first; expect(useMorningDraftStore.getState().draft).toBeNull();
});
it('decryption/storage failure is non-destructive and explicit', async () => {
  vi.mocked(loadMorningDraft).mockRejectedValueOnce(new Error('DECRYPTION_FAILED'));
  await useMorningDraftStore.getState().hydrate('synthetic-A', 'synthetic-production-A');
  expect(useMorningDraftStore.getState().storageFailed).toBe(true); expect(clearMorningDraft).not.toHaveBeenCalled();
});
it('flush or save is not an acknowledgement', async () => {
  useMorningDraftStore.getState().edit(draft()); await useMorningDraftStore.getState().flush();
  expect(clearMorningDraft).not.toHaveBeenCalled(); expect(useMorningDraftStore.getState().draft).not.toBeNull();
});
it('clears matching revision only after explicit verified-success acknowledgement', async () => {
  const value = draft(); useMorningDraftStore.getState().edit(value);
  await useMorningDraftStore.getState().acknowledge(value.actorId, value.productionId, value.revision);
  expect(clearMorningDraft).toHaveBeenCalledWith(value.actorId, value.productionId, value.revision);
  expect(useMorningDraftStore.getState().draft).toBeNull();
});
