// The identity check (national ID or passport + selfie), done by Didit (rAiads rule: every viewer is verified before
// watching). The app calls the authServer: it opens Didit's page in an in-app browser, Didit sends the viewer back to
// raiads://verification, and the authServer reads the result from Didit itself (never from the link).
// One ID = one account: an ID or face already used by another account is rejected by the server.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';
import { authApi } from '@/lib/api';
import type { IdentityOptions, MyIdentity } from '@/types/api';
import { viewerKey } from './viewer';

export const RETURN_URL = 'raiads://verification';
const identityKey = ['identity'] as const;

export const useIdentity = () => useQuery({ queryKey: identityKey, queryFn: () => authApi.get<MyIdentity>('/api/verifications/me') });

export const useIdentityOptions = () =>
  useQuery({ queryKey: [...identityKey, 'options'], queryFn: () => authApi.get<IdentityOptions>('/api/verifications/options'), staleTime: Infinity });

// The session id Didit adds to the return link (verificationSessionId, or session_id)
function sessionIdOf(url: string): string | null {
  const query = url.split('?')[1] ?? '';
  const params = new URLSearchParams(query);
  return params.get('verificationSessionId') ?? params.get('session_id');
}

// Start (or continue) the check: Didit's page opens; when the viewer comes back the result is applied
export function useIdentityCheck() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (): Promise<'back' | 'closed'> => {
      const { url, session_id } = await authApi.postAuthed<{ url: string; session_id: string }>('/api/verifications/me/check', { return_to: 'app' });
      const result = await WebBrowser.openAuthSessionAsync(url, RETURN_URL);
      const sessionId = result.type === 'success' ? (sessionIdOf(result.url) ?? session_id) : session_id;
      // Ask the server to read the result from Didit now (it also checks by itself every few minutes)
      await authApi.postAuthed('/api/verifications/me/check/return', { session_id: sessionId }).catch(() => undefined);
      return result.type === 'success' ? 'back' : 'closed';
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: identityKey });
      void queryClient.invalidateQueries({ queryKey: viewerKey }); // the watch rules depend on it
    },
  });
}
