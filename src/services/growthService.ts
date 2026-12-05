import { apiClient } from '../api/apiClient';
import type { ActorGrowthState, GrowthMissionId, WeeklyGrowthGoal } from '../types/growth';
import { useSettingsStore } from '../stores/useSettingsStore';

function normalizeGrowthState(state: ActorGrowthState): ActorGrowthState {
  return {
    ...state,
    missionCompletions: Array.isArray(state.missionCompletions) ? state.missionCompletions : [],
    missionHistory: Array.isArray(state.missionHistory) ? state.missionHistory : [],
  };
}

export const growthService = {
  getState(): Promise<ActorGrowthState> {
    return apiClient('/api/me/growth').then(normalizeGrowthState);
  },

  setGoal(goal: WeeklyGrowthGoal): Promise<ActorGrowthState> {
    return apiClient('/api/me/growth/goal', {
      method: 'PUT',
      body: JSON.stringify({ goal }),
    }).then(normalizeGrowthState);
  },

  completeMission(missionId: GrowthMissionId): Promise<ActorGrowthState> {
    const productionId = useSettingsStore.getState().activeProductionId;
    return apiClient('/api/me/growth/mission', {
      method: 'POST',
      body: JSON.stringify({ missionId, productionId }),
    }).then(normalizeGrowthState);
  },
};
