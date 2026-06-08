import { useAuthStore } from '../stores/useAuthStore';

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

export const apiClient = async (endpoint: string, options: RequestInit = {}) => {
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
    ...options.headers as any,
  };

  if (user) {
    // Phase 3 A-01: Attach real ID Token
    const token = await user.getIdToken();
    headers['Authorization'] = `Bearer ${token}`;
  }

  const requestUrl = BASE_URL && !BASE_URL.includes(window.location.host)
    ? `${BASE_URL}${endpoint}`
    : endpoint;

  const response = await fetch(requestUrl, { ...options, headers });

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
