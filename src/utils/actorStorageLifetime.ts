const prefix = 'actorology:storage-epoch:';
type Lifetime = { epoch: string; retiring: boolean };
const local = new Map<string, Lifetime>();
const sessions = new Map<string, string>();
const listeners = new Set<(uid: string) => void>();

function lifetime(uid: string): Lifetime {
  if (typeof localStorage === 'undefined') return local.get(uid) ?? { epoch: '', retiring: false };
  const value = localStorage.getItem(prefix + encodeURIComponent(uid));
  return value ? JSON.parse(value) as Lifetime : local.get(uid) ?? { epoch: '', retiring: false };
}

function write(uid: string, state: Lifetime) {
  local.set(uid, state);
  localStorage.setItem(prefix + encodeURIComponent(uid), JSON.stringify(state));
}

export function startActorStorageSession(uid: string) {
  const state = lifetime(uid);
  if (state.retiring) throw new Error('ACTOR_STORAGE_CLEANUP_REQUIRED');
  sessions.set(uid, state.epoch);
}

export function captureActorStorageEpoch(uid: string) {
  const initial = lifetime(uid);
  const epoch = sessions.get(uid) ?? initial.epoch;
  sessions.set(uid, epoch);
  const assertCurrent = () => {
    const state = lifetime(uid);
    if (state.retiring || state.epoch !== epoch) throw new Error('ACTOR_STORAGE_SCOPE_CHANGED');
  };
  assertCurrent();
  return assertCurrent;
}

export function retireActorStorage(uid: string) {
  const epoch = crypto.randomUUID();
  write(uid, { epoch, retiring: true });
  return () => {
    if (lifetime(uid).epoch === epoch) write(uid, { epoch, retiring: false });
  };
}

export function onActorStorageRetired(listener: (uid: string) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (!event.key?.startsWith(prefix) || !event.newValue) return;
  const uid = decodeURIComponent(event.key.slice(prefix.length));
  const state = JSON.parse(event.newValue) as Lifetime;
  if (!state.retiring || lifetime(uid).epoch !== state.epoch || sessions.get(uid) === state.epoch) return;
  for (const listener of listeners) listener(uid);
});
