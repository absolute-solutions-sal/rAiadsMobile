// The one HTTP client. Every request carries the device headers; main-server requests carry the viewer's access
// token (Authorization: Bearer). When it has expired (401), the refresh token gets a new pair once, shared by every
// request waiting at that moment, and the request is retried. If that fails the viewer is signed out.
import { AUTH_API_URL, MAIN_API_URL } from './config';
import { deviceHeaders } from './device';
import { tokens } from './tokens';

export class ApiError extends Error {
  status: number;
  code?: string;
  errors: Record<string, string>;
  data: Record<string, unknown>; // the whole answer, e.g. seconds_left when a view is finished too early
  constructor(status: number, message: string, errors: Record<string, string> = {}, code?: string, data: Record<string, unknown> = {}) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.code = code;
    this.data = data;
  }
}

// The server's message, or a plain one when it can't be reached
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  return "Can't reach rAiads. Check your connection and try again.";
}

export function fieldErrors(error: unknown): Record<string, string> {
  return error instanceof ApiError ? error.errors : {};
}

type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE';
interface Options {
  body?: unknown;
  auth?: boolean; // send the Bearer token (default: true for the main server)
  headers?: Record<string, string>; // e.g. Idempotency-Key, so a retried request never pays twice
}

let onSignedOut: (() => void) | null = null;
export const setSignedOutHandler = (handler: () => void) => {
  onSignedOut = handler;
};

async function send(base: string, method: Method, path: string, options: Options, token: string | null) {
  const headers: Record<string, string> = { Accept: 'application/json', ...(await deviceHeaders()) };
  // A FormData body (photo upload) sets its own multipart Content-Type with the boundary
  const isForm = options.body instanceof FormData;
  if (options.body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  Object.assign(headers, options.headers);
  const body = options.body === undefined ? undefined : isForm ? (options.body as FormData) : JSON.stringify(options.body);
  return fetch(`${base}${path}`, { method, headers, body });
}

async function read<T>(response: Response): Promise<T> {
  const data = (await response.json().catch(() => ({}))) as { message?: string; errors?: Record<string, string>; code?: string };
  if (!response.ok) throw new ApiError(response.status, data.message ?? 'Something went wrong', data.errors ?? {}, data.code, data as Record<string, unknown>);
  return data as T;
}

// New tokens from the refresh token. One refresh at a time: requests that fail together wait for the same one.
// 'rejected' = the authServer said no (expired, revoked, reused): sign out. 'offline' = no answer, or the server is
// down (5xx): KEEP the saved login, so a bad connection never signs the viewer out (security review, 2026-11-30).
export type RefreshResult = 'ok' | 'rejected' | 'offline';
let refreshing: Promise<RefreshResult> | null = null;
export function refreshTokens(): Promise<RefreshResult> {
  refreshing ??= (async (): Promise<RefreshResult> => {
    const refresh = await tokens.refreshToken();
    if (!refresh) return 'rejected';
    try {
      const response = await send(AUTH_API_URL, 'POST', '/api/auth/refresh', { body: { refresh_token: refresh } }, null);
      if (response.status >= 500) return 'offline';
      if (!response.ok) return 'rejected';
      const data = (await response.json()) as { access_token: string; refresh_token: string };
      await tokens.save(data.access_token, data.refresh_token);
      return 'ok';
    } catch {
      return 'offline';
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function request<T>(base: string, method: Method, path: string, options: Options = {}): Promise<T> {
  const useAuth = options.auth ?? base === MAIN_API_URL;
  const first = await send(base, method, path, options, useAuth ? await tokens.accessToken() : null);
  if (first.status !== 401 || !useAuth) return read<T>(first);
  const refreshed = await refreshTokens();
  if (refreshed === 'offline') throw new Error('offline'); // shown as "Can't reach rAiads"; the login is kept
  if (refreshed === 'rejected') {
    await tokens.clear();
    onSignedOut?.();
    return read<T>(first);
  }
  return read<T>(await send(base, method, path, options, await tokens.accessToken()));
}

export const mainApi = {
  get: <T>(path: string) => request<T>(MAIN_API_URL, 'GET', path),
  post: <T>(path: string, body?: unknown, headers?: Record<string, string>) => request<T>(MAIN_API_URL, 'POST', path, { body: body ?? {}, headers }),
  patch: <T>(path: string, body?: unknown) => request<T>(MAIN_API_URL, 'PATCH', path, { body: body ?? {} }),
  delete: <T>(path: string, body?: unknown) => request<T>(MAIN_API_URL, 'DELETE', path, { body: body ?? {} }),
};

export const authApi = {
  post: <T>(path: string, body?: unknown) => request<T>(AUTH_API_URL, 'POST', path, { body: body ?? {}, auth: false }),
  get: <T>(path: string, auth = true) => request<T>(AUTH_API_URL, 'GET', path, { auth }),
  // Signed-in calls to the authServer (identity check)
  postAuthed: <T>(path: string, body?: unknown) => request<T>(AUTH_API_URL, 'POST', path, { body: body ?? {}, auth: true }),
  // Signed-in multipart upload (identity photos)
  upload: <T>(path: string, form: FormData) => request<T>(AUTH_API_URL, 'POST', path, { body: form, auth: true }),
};
