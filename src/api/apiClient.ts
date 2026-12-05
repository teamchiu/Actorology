import { blockActorContext, useAuthStore } from '../stores/useAuthStore';
import { auth, getAppCheckToken, getLimitedUseAppCheckToken } from '../firebase/config';
import type { User } from 'firebase/auth';
import { requireAppUpdate } from '../stores/useAppUpdateState';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  constructor(
    status: number,
    code: string,
    message: string
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.name = 'ApiError';
  }
}

export interface ApiErrorDetails {
  status: number;
  code: string;
  message: string;
}

export interface ApiClientOptions extends RequestInit {
  appCheckTokenMode?: 'standard' | 'pilot-limited-use-candidate';
}

export function getApiErrorDetails(error: unknown): ApiErrorDetails | null {
  if (!error || typeof error !== 'object') return null;
  const candidate = error as Partial<ApiErrorDetails>;
  if (typeof candidate.status !== 'number') return null;
  return {
    status: candidate.status,
    code: typeof candidate.code === 'string' ? candidate.code : 'API_ERROR',
    message: typeof candidate.message === 'string' ? candidate.message : 'API_ERROR',
  };
}

export const apiClient = async (endpoint: string, options: ApiClientOptions = {}) => {
  if (!/^(GET|HEAD)$/i.test(options.method ?? 'GET')) return request(endpoint, options);
  const controller = new AbortController();
  const owner = useAuthStore.getState().user?.uid;
  const unsubscribe = useAuthStore.subscribe(state => {
    if (state.user?.uid !== owner || state.isLocked || state.contextSource === 'BLOCKED') controller.abort();
  });
  const signal = options.signal ? AbortSignal.any([options.signal, controller.signal]) : controller.signal;
  try { return await request(endpoint, { ...options, signal }); }
  finally { unsubscribe(); }
};

export function readActorBootstrapRequest(user: User, productionId: string | undefined, signal: AbortSignal) {
  const query = new URLSearchParams(productionId === undefined ? {} : { productionId });
  return request(`/me/protocol/bootstrap?${query}`, { signal }, user);
}

async function request(endpoint: string, options: ApiClientOptions, bootstrapUser?: User) {
  const method = options.method?.toUpperCase() ?? 'GET';
  const readSignal = method === 'GET' || method === 'HEAD' ? options.signal : undefined;
  readSignal?.throwIfAborted();
  const state = useAuthStore.getState();
  const user = bootstrapUser ?? state.user;
  const bootstrapAllowed = () => {
    const current = useAuthStore.getState();
    return bootstrapUser && auth.currentUser?.uid === bootstrapUser.uid && (!current.isLocked || current.loading);
  };

  // Decision A-01.3: Multi-layer Network Gate
  if (bootstrapUser ? !bootstrapAllowed() : state.isLocked || state.contextSource === 'BLOCKED') {
    if (import.meta.env.DEV) {
      console.warn('[Kodari Audit] Network Locked: Request blocked. Awaiting secure unlock from sequence.');
    }
    throw new Error('NETWORK_SHUTDOWN_LOCKED');
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  for (const name of Object.keys(headers)) {
    if (name.toLowerCase() === 'x-firebase-appcheck') delete headers[name];
  }

  if (user) {
    // Phase 3 A-01: Attach real ID Token safely
    if (typeof user.getIdToken === 'function') {
      try {
        const token = bootstrapUser ? await user.getIdToken(true) : await user.getIdToken();
        if (token) headers['Authorization'] = `Bearer ${token}`;
      } catch (err) {
        readSignal?.throwIfAborted();
        if (bootstrapUser) throw err;
        console.warn('Failed to get ID token:', err);
      }
    }
  }

  readSignal?.throwIfAborted();
  if (bootstrapUser && !bootstrapAllowed()) throw new Error('BOOTSTRAP_SESSION_CHANGED');
  const localReplayTestEnabled = import.meta.env.MODE === 'test' &&
    import.meta.env.VITE_USE_EMULATOR === 'true' &&
    import.meta.env.VITE_ACTOROLOGY_PILOT_REPLAY_LOCAL_TEST_ENABLED === 'true';
  const limitedUseCandidate = options.appCheckTokenMode === 'pilot-limited-use-candidate' && localReplayTestEnabled;
  const appCheckToken = limitedUseCandidate
    ? await getLimitedUseAppCheckToken()
    : await getAppCheckToken();
  readSignal?.throwIfAborted();
  if (bootstrapUser && !bootstrapAllowed()) throw new Error('BOOTSTRAP_SESSION_CHANGED');
  if (limitedUseCandidate && !appCheckToken) {
    throw new ApiError(503, 'APP_CHECK_TOKEN_ACQUISITION_FAILED', 'APP_CHECK_TOKEN_ACQUISITION_FAILED');
  }
  if (appCheckToken) {
    headers['X-Firebase-AppCheck'] = appCheckToken;
  }

  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const endpointForBaseUrl = normalizedEndpoint.replace(/^\/api(?=\/)/, '');
  const endpointForProxy = normalizedEndpoint.startsWith('/api/') ? normalizedEndpoint : `/api${normalizedEndpoint}`;
  const requestUrl = BASE_URL && !BASE_URL.includes(window.location.host)
    ? `${BASE_URL}${endpointForBaseUrl}`
    : endpointForProxy;

  const requestOptions = { ...options };
  delete requestOptions.appCheckTokenMode;
  if (method !== 'GET' && method !== 'HEAD') delete requestOptions.signal;
  if (!bootstrapUser) {
    const current = useAuthStore.getState();
    if (current.isLocked || current.contextSource === 'BLOCKED' || current.user?.uid !== user?.uid) {
      throw new Error('NETWORK_SCOPE_CHANGED');
    }
  }
  const response = await fetch(requestUrl, { ...requestOptions, headers });
  readSignal?.throwIfAborted();

  if (!response.ok) {
    // Parse server error body for accurate code propagation
    let errorCode = 'API_ERROR';
    let errorMessage = `API error: ${response.status}`;
    try {
      const body = await response.json();
      if (body?.error_code) errorCode   = String(body.error_code);
      if (body?.message)    errorMessage = String(body.message);
    } catch {
      // Body not JSON — use defaults
    }
    readSignal?.throwIfAborted();
    if (errorCode === 'CLIENT_UPGRADE_REQUIRED' && useAuthStore.getState().user?.uid === user?.uid) requireAppUpdate();
    if (user && /^\/(?:api\/)?me\/(?:protocol\/|daily-check)/.test(normalizedEndpoint) &&
        (['CONSENT_REQUIRED', 'CONSENT_INVALID', 'PRODUCTION_ACCESS_DENIED', 'MEMBERSHIP_REQUIRED', 'ACTOR_ACCESS_DENIED'].includes(errorCode) ||
          (response.status === 403 && errorCode === '403'))) {
      blockActorContext(user.uid);
    }
    throw new ApiError(response.status, errorCode, errorMessage);
  }

  const body = await response.json();
  readSignal?.throwIfAborted();
  return body;
}
