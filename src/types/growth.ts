export type WeeklyGrowthGoal = 'weekly_rhythm' | 'pre_scene_reset' | 'recovery_choice';
export type GrowthMissionId = 'breathing' | 'hydrate' | 'warmup' | 'downshift';

export interface GrowthMissionCompletion {
  date: string;
  missionId: GrowthMissionId;
}

export interface GrowthMissionEvent extends GrowthMissionCompletion {
  goal: WeeklyGrowthGoal | null;
}

export interface ActorGrowthState {
  weekStart: string;
  goal: WeeklyGrowthGoal | null;
  missionCompletions: GrowthMissionCompletion[];
  missionHistory: GrowthMissionEvent[];
}
