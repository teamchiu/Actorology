import { create } from 'zustand';
import { loadMorningDraft, clearMorningDraft, type MorningDraft } from '../utils/encryptedMorningDraft';
import { useAuthStore } from './useAuthStore';
import { registerMorningDraftStore } from './morningDraftSession';

let hydration = 0;
let activeFlush: (() => Promise<void>) | undefined;
interface MorningDraftState {
  draft: MorningDraft | null; storageFailed: boolean; loading: boolean; restored: boolean;
  hydrate: (actorId: string, productionId: string) => Promise<void>;
  remember: (draft: MorningDraft) => void;
  bindFlush: (flush: () => Promise<void>) => () => void;
  flush: () => Promise<void>;
  resetSession: () => void;
  acknowledge: (actorId: string, productionId: string, revision: string) => Promise<void>;
}
export const useMorningDraftStore = create<MorningDraftState>((set, get) => ({
  draft: null, storageFailed: false, loading: false, restored: false,
  hydrate: async (actorId, productionId) => {
    const request = ++hydration;
    const existing = get().draft;
    if (existing?.actorId === actorId && existing.productionId === productionId) return;
    set({ draft: null, loading: true, storageFailed: false, restored: false });
    try {
      const draft = await loadMorningDraft(actorId, productionId);
      const auth = useAuthStore.getState();
      if (request !== hydration || auth.user?.uid !== actorId || auth.isLocked || auth.contextSource === 'BLOCKED') return;
      set({ draft, loading: false, restored: Boolean(draft) });
    } catch {
      if (request === hydration && useAuthStore.getState().user?.uid === actorId) set({ loading: false, storageFailed: true });
    }
  },
  remember: (draft) => {
    if (useAuthStore.getState().user?.uid !== draft.actorId || useAuthStore.getState().isLocked) return;
    set({ draft, storageFailed: false });
  },
  bindFlush: (flush) => {
    activeFlush = flush;
    return () => { if (activeFlush === flush) activeFlush = undefined; };
  },
  flush: async () => { await activeFlush?.(); },
  resetSession: () => {
    hydration++;
    activeFlush = undefined;
    set({ draft: null, storageFailed: false, loading: false, restored: false });
  },
  acknowledge: async (actorId, productionId, revision) => {
    const cleared = await clearMorningDraft(actorId, productionId, revision);
    if (cleared && get().draft?.actorId === actorId && get().draft?.productionId === productionId &&
        get().draft?.revision === revision) set({ draft: null, restored: false });
  },
}));

registerMorningDraftStore(useMorningDraftStore);
