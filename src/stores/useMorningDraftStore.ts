import { create } from 'zustand';
import { loadMorningDraft, saveMorningDraft, clearMorningDraft, type MorningDraft } from '../utils/encryptedMorningDraft';
import { useAuthStore } from './useAuthStore';

let hydration = 0;
interface MorningDraftState {
  draft: MorningDraft | null; storageFailed: boolean; loading: boolean; restored: boolean;
  hydrate: (actorId: string, productionId: string) => Promise<void>;
  edit: (draft: MorningDraft) => void;
  flush: () => Promise<void>;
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
      if (request !== hydration || useAuthStore.getState().user?.uid !== actorId || useAuthStore.getState().isLocked) return;
      set({ draft, loading: false, restored: Boolean(draft) });
    } catch {
      if (request === hydration && useAuthStore.getState().user?.uid === actorId) set({ loading: false, storageFailed: true });
    }
  },
  edit: (draft) => {
    if (useAuthStore.getState().user?.uid !== draft.actorId || useAuthStore.getState().isLocked) return;
    set({ draft });
    void saveMorningDraft(draft).then(() => {
      if (get().draft?.revision === draft.revision) set({ storageFailed: false });
    }).catch(() => { if (get().draft?.actorId === draft.actorId) set({ storageFailed: true }); });
  },
  flush: async () => {
    const draft = get().draft;
    if (draft) await saveMorningDraft(draft);
  },
  acknowledge: async (actorId, productionId, revision) => {
    const cleared = await clearMorningDraft(actorId, productionId, revision);
    if (cleared && get().draft?.actorId === actorId && get().draft?.productionId === productionId &&
        get().draft?.revision === revision) set({ draft: null, restored: false });
  },
}));
