import { saveMorningDraft, type MorningDraft } from '../../utils/encryptedMorningDraft';

const defaultDeps: { save: (draft: MorningDraft, isCurrent: () => boolean) => Promise<void> } = { save: saveMorningDraft };
const SAVE_DELAY_MS = 350;

export function createDraftPersistence(isCurrent: () => boolean, reportStorageError: () => void, deps = defaultDeps) {
  let latest: MorningDraft | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let inFlight = Promise.resolve();
  let queuedRevision: string | undefined;
  let savedRevision: string | undefined;
  let disposed = false;
  const canSave = () => !disposed && isCurrent();

  function flushNow(draft?: MorningDraft): Promise<void> {
    clearTimeout(timer);
    if (draft) latest = draft;
    const snapshot = latest;
    if (!canSave() || !snapshot) return Promise.resolve();
    if (queuedRevision === snapshot.revision) return inFlight;
    if (savedRevision === snapshot.revision && queuedRevision === undefined) return Promise.resolve();

    queuedRevision = snapshot.revision;
    inFlight = inFlight.catch(() => undefined).then(async () => {
      if (!canSave()) return;
      await deps.save(snapshot, canSave);
      savedRevision = snapshot.revision;
    }).finally(() => {
      if (queuedRevision === snapshot.revision) queuedRevision = undefined;
    });
    return inFlight;
  }

  return {
    schedule(draft: MorningDraft) {
      if (!canSave()) return;
      latest = draft;
      clearTimeout(timer);
      timer = setTimeout(() => { void flushNow().catch(reportStorageError); }, SAVE_DELAY_MS);
    },
    flushNow,
    dispose() {
      disposed = true;
      clearTimeout(timer);
      latest = null;
    },
  };
}
