const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';
const TOKEN_KEY = 'token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(
    message: string,
    public code: string,
  ) {
    super(message);
  }
}

/** All requests go through here: adds the token and turns failures into ApiError. */
export async function api<T>(path: string, body?: unknown): Promise<T> {
  const token = tokenStore.get();
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check your connection', 'NETWORK');
  }

  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const code: string = data?.error?.code ?? 'UNKNOWN';
    // The login is no longer valid: tell the app to sign the user out.
    if (code === 'TOKEN_EXPIRED' || code === 'INVALID_TOKEN') {
      window.dispatchEvent(new CustomEvent('auth:logout', { detail: data.error.message }));
    }
    throw new ApiError(data?.error?.message ?? 'Request failed', code);
  }
  return data as T;
}
