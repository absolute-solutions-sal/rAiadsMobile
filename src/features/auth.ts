// Signing in and out. Accounts live on the authServer: the app calls it directly (sign up, log in, refresh, log out),
// keeps the tokens in secure storage, and sends the access token to the main server.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { ApiError, authApi, setSignedOutHandler } from '@/lib/api';
import { unregisterPush } from '@/lib/push';
import { tokens } from '@/lib/tokens';
import { offline, restoring, signedIn, signedOut } from '@/store/authSlice';
import { store, useAppDispatch } from '@/store';
import type { AuthResponse, Viewer } from '@/types/api';

// When a refresh fails anywhere, the app goes back to the sign-in screen
setSignedOutHandler(() => store.dispatch(signedOut()));

// At start: a saved login is checked with the authServer (refreshing it if needed)
export async function restoreSession(): Promise<void> {
  store.dispatch(restoring());
  if (!(await tokens.refreshToken())) {
    store.dispatch(signedOut());
    return;
  }
  try {
    const { viewer } = await authApi.get<{ viewer: Viewer }>('/api/auth/me');
    store.dispatch(signedIn(viewer));
  } catch (error) {
    // The server refused the login (authApi already tried a refresh): signed out. No answer at all: offline, the
    // saved login is kept and the app offers "Try again" instead of asking for the password.
    store.dispatch(error instanceof ApiError ? signedOut() : offline());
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

// Only new people sign up: the authServer says no when this phone (X-Device-Id, sent on every request) already has a
// verified account. The app hides sign-up then; the server refuses it anyway.
export function useSignUpCheck() {
  return useQuery({
    queryKey: ['sign-up-check'],
    queryFn: () => authApi.get<{ can_sign_up: boolean; message: string | null }>('/api/auth/sign-up-check', false),
    staleTime: 60_000,
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: (input: { email: string; username: string; phone_number: string; phone_code: string; password: string; confirm_password: string; join_code?: string }) =>
      authApi.post<AuthResponse>('/api/auth/register', input),
    onSuccess: keep,
  });
}

// Adds the mobile number (with its SMS code) to the signed-in account; the gate in (app)/_layout then opens the tabs
export function useAddPhone() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { phone_number: string; phone_code: string }) => authApi.postAuthed<{ viewer: Viewer }>('/api/account/phone', input),
    onSuccess: ({ viewer }) => {
      store.dispatch(signedIn(viewer));
      void queryClient.invalidateQueries(); // watching was blocked until now
    },
  });
}

// "Delete my account" (Google Play rule, 2026-11-30): the password confirms it, the authServer locks the account at
// once (every login ends) and a rAiads super admin deletes it with the ID photos. Then this phone signs out.
export function useRequestDeletion() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (password: string) => authApi.postAuthed<{ message: string }>('/api/account/delete-request', { password }),
    onSuccess: async () => {
      await tokens.clear();
      queryClient.clear();
    },
  });
}

export function useSignOut() {
  const dispatch = useAppDispatch();
  const queryClient = useQueryClient();
  return useCallback(async () => {
    await unregisterPush(); // this phone stops getting this viewer's push notifications (while still signed in)
    const refresh = await tokens.refreshToken();
    if (refresh) await authApi.post('/api/auth/logout', { refresh_token: refresh }).catch(() => undefined);
    await tokens.clear();
    queryClient.clear();
    dispatch(signedOut());
  }, [dispatch, queryClient]);
}
