import { useAuthStore } from '../stores/useAuthStore';
import { getAppCheckToken, getLimitedUseAppCheckToken } from '../firebase/config';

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
  const { user, isLocked } = useAuthStore.getState();

  // Decision A-01.3: Multi-layer Network Gate
  if (isLocked) {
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
        const token = await user.getIdToken();
        if (token) headers['Authorization'] = `Bearer ${token}`;
      } catch (err) {
        console.warn('Failed to get ID token:', err);
      }
    }
  }

  const localReplayTestEnabled = import.meta.env.MODE === 'test' &&
    import.meta.env.VITE_USE_EMULATOR === 'true' &&
    import.meta.env.VITE_ACTOROLOGY_PILOT_REPLAY_LOCAL_TEST_ENABLED === 'true';
  const limitedUseCandidate = options.appCheckTokenMode === 'pilot-limited-use-candidate' && localReplayTestEnabled;
  const appCheckToken = limitedUseCandidate
    ? await getLimitedUseAppCheckToken()
    : await getAppCheckToken();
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
  const response = await fetch(requestUrl, { ...requestOptions, headers });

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
    throw new ApiError(response.status, errorCode, errorMessage);
  }

  return response.json();
};
