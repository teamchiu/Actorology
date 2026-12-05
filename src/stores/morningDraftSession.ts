import type { useMorningDraftStore } from './useMorningDraftStore';

let store: typeof useMorningDraftStore | undefined;

export function registerMorningDraftStore(value: typeof useMorningDraftStore) {
  store = value;
}

export function resetMorningDraftSession() {
  store?.getState().resetSession();
}

export async function flushMorningDraftSession() {
  await store?.getState().flush();
}

export function clearMorningDraftFromMemory(uid: string) {
  if (store?.getState().draft?.actorId === uid) store.setState({ draft: null, restored: false });
}
