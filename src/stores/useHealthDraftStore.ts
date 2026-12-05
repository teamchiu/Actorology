import { create } from 'zustand';
import type { ActorHealthRecord } from '../types';

type HealthDraft = Omit<ActorHealthRecord, 'actorId' | 'updatedAt'>;

interface HealthDraftState {
  actorId: string | null;
  draft: HealthDraft | null;
  setDraft: (actorId: string, draft: HealthDraft) => void;
  clearDraft: () => void;
}

// Volatile by design: protects in-app navigation without persisting health data to disk.
export const useHealthDraftStore = create<HealthDraftState>((set) => ({
  actorId: null,
  draft: null,
  setDraft: (actorId, draft) => set({ actorId, draft }),
  clearDraft: () => set({ actorId: null, draft: null }),
}));
