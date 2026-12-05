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
  const waitingForPaint = new Set<() => void>();
  const canSave = () => !disposed && isCurrent();

  function afterPaint() {
    return new Promise<void>(resolve => {
      let afterFrame: ReturnType<typeof setTimeout> | undefined;
      let frame: number | undefined;
      const release = () => {
        if (frame !== undefined) cancelAnimationFrame(frame);
        clearTimeout(afterFrame);
        waitingForPaint.delete(release);
        resolve();
      };
      waitingForPaint.add(release);
      if (typeof requestAnimationFrame === 'function') {
        frame = requestAnimationFrame(() => { afterFrame = setTimeout(release, 0); });
      } else {
        afterFrame = setTimeout(release, 0);
      }
    });
  }

  function flushNow(draft?: MorningDraft, { deferUntilPaint = false } = {}): Promise<void> {
    clearTimeout(timer);
    // Submit, pagehide and app updates release any queued paint waits immediately.
    const defer = deferUntilPaint && document.visibilityState !== 'hidden';
    if (!defer) waitingForPaint.forEach(release => release());
    if (draft) latest = draft;
    const snapshot = latest;
    if (!canSave() || !snapshot) return Promise.resolve();
    if (queuedRevision === snapshot.revision) return inFlight;
    if (savedRevision === snapshot.revision && queuedRevision === undefined) return Promise.resolve();

    queuedRevision = snapshot.revision;
    const ready = defer ? afterPaint() : undefined;
    inFlight = inFlight.catch(() => undefined).then(async () => {
      if (ready) await ready;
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
      waitingForPaint.forEach(release => release());
      latest = null;
    },
  };
}
