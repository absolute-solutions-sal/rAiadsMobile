// The identity check. Two ways, the server says which (`method`): "upload" (now, Nov 2026: Didit is switched off) =
// the viewer photographs their national ID or passport here and a person (their advertiser or the super admin)
// approves it; "didit" = done by Didit (rAiads rule: every viewer is verified before
// watching). The app calls the authServer: it opens Didit's page in an in-app browser, Didit sends the viewer back to
// raiads://verification, and the authServer reads the result from Didit itself (never from the link).
// One ID = one account: an ID or face already used by another account is rejected by the server.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as WebBrowser from 'expo-web-browser';
import { authApi } from '@/lib/api';
import type { IdentityUploadInput, MyIdentity, PickedPhoto } from '@/types/api';
import { viewerKey } from './viewer';

export const RETURN_URL = 'raiads://verification';
const identityKey = ['identity'] as const;

export const useIdentity = () => useQuery({ queryKey: identityKey, queryFn: () => authApi.get<MyIdentity>('/api/verifications/me') });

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

// Photo upload for a person to review (method "upload"). The server checks every field and the photos (real image
// type, size), and refuses an ID number already used by another account (409, errors.document_number).
export function useUploadIdentity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: IdentityUploadInput) => {
      const form = new FormData();
      form.append('full_name', input.full_name.trim());
      form.append('date_of_birth', input.date_of_birth.trim());
      form.append('nationality', input.nationality.trim());
      form.append('document_type', input.document_type);
      form.append('document_number', input.document_number.trim());
      const addPhoto = (field: string, photo: PickedPhoto | null) => {
        // React Native's FormData takes { uri, name, type } for a file
        if (photo) form.append(field, { uri: photo.uri, name: photo.fileName, type: photo.mimeType } as unknown as Blob);
      };
      addPhoto('front', input.front);
      addPhoto('back', input.back);
      addPhoto('selfie', input.selfie);
      return authApi.upload<MyIdentity>('/api/verifications/me', form);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: identityKey });
      void queryClient.invalidateQueries({ queryKey: viewerKey });
    },
  });
}
