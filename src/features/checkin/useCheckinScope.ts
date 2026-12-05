import { useAuthStore } from '../../stores/useAuthStore';
import { useSettingsStore } from '../../stores/useSettingsStore';

export function resolveCheckinProduction(active: string | undefined, assigned: readonly string[] | undefined, preferred: string) {
  return [active, preferred].find(id => id !== undefined && assigned?.includes(id)) ?? assigned?.[0] ?? '';
}

export function useCheckinScope() {
  const uid = useAuthStore(state => state.user?.uid);
  const active = useAuthStore(state => state.profile?.activeProductionId);
  const assigned = useAuthStore(state => state.profile?.productionIds);
  const locked = useAuthStore(state => state.isLocked);
  const preferred = useSettingsStore(state => state.activeProductionId);
  return { uid, locked, productionId: resolveCheckinProduction(active, assigned, preferred) };
}
