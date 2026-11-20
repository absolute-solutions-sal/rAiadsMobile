// Signing in and out. Accounts live on the authServer: the app calls it directly (sign up, log in, refresh, log out),
// keeps the tokens in secure storage, and sends the access token to the main server.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { authApi, setSignedOutHandler } from '@/lib/api';
import { tokens } from '@/lib/tokens';
import { signedIn, signedOut } from '@/store/authSlice';
import { store, useAppDispatch } from '@/store';
import type { AuthResponse, Viewer } from '@/types/api';

// When a refresh fails anywhere, the app goes back to the sign-in screen
setSignedOutHandler(() => store.dispatch(signedOut()));

// At start: a saved login is checked with the authServer (refreshing it if needed)
export async function restoreSession(): Promise<void> {
  if (!(await tokens.refreshToken())) {
    store.dispatch(signedOut());
    return;
  }
  try {
    const { viewer } = await authApi.get<{ viewer: Viewer }>('/api/auth/me');
    store.dispatch(signedIn(viewer));
  } catch {
    // authApi already refreshed and retried; still failing means signed out (or offline: then sign in again)
    store.dispatch(signedOut());
  }
}

async function keep(data: AuthResponse) {
  await tokens.save(data.access_token, data.refresh_token);
  store.dispatch(signedIn(data.viewer));
}

export function useSignIn() {
  return useMutation({
    mutationFn: (input: { identifier: string; password: string }) => authApi.post<AuthResponse>('/api/auth/login', input),
    onSuccess: keep,
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: (input: { email: string; username: string; password: string; confirm_password: string; join_code?: string }) =>
      authApi.post<AuthResponse>('/api/auth/register', input),
    onSuccess: keep,
  });
}

export function useSignOut() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  return useCallback(async () => {
    const refresh = await tokens.refreshToken();
    if (refresh) await authApi.post('/api/auth/logout', { refresh_token: refresh }).catch(() => undefined);
    await tokens.clear();
    queryClient.clear();
    dispatch(signedOut());
  }, [dispatch, queryClient]);
}
