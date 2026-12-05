import { create } from 'zustand';

export const useAppUpdateState = create<{ required: boolean; activating: boolean }>(() => ({
  required: false,
  activating: false,
}));

export function requireAppUpdate() {
  useAppUpdateState.setState({ required: true });
}
