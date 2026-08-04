import { create } from 'zustand';
import type { DailyAnswers } from '../utils/scienceEngine';

interface CheckinDraft {
  actorId: string;
  productionId: string;
  step: number;
  answers: Partial<DailyAnswers>;
  customFocusArea: string;
}

interface CheckinDraftState {
  draft: CheckinDraft | null;
  setDraft: (draft: CheckinDraft) => void;
  clearDraft: () => void;
}

// Volatile only: restores SPA navigation without writing health answers to disk.
export const useCheckinDraftStore = create<CheckinDraftState>((set) => ({
  draft: null,
  setDraft: (draft) => set({ draft }),
  clearDraft: () => set({ draft: null }),
}));
