// The viewer's data from the main server. React Query keeps it cached and fresh; the server decides everything:
// which ads, when a view counts (its own clock) and what it pays.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { mainApi } from '@/lib/api';
import type { CompleteViewResponse, StartViewResponse, WatchAdsResponse } from '@/types/api';

export const viewerKey = ['viewer'] as const;

export const useWatchAds = () => useQuery({ queryKey: [...viewerKey, 'ads'], queryFn: () => mainApi.get<WatchAdsResponse>('/api/watch/ads?limit=50') });

// Starts a view: the server starts its clock and fixes the reward
export const useStartView = () => useMutation({ mutationFn: (adId: string) => mainApi.post<StartViewResponse>(`/api/watch/ads/${adId}/start`) });

// Finishes it once the video ended. One Idempotency-Key per view, so a retry never pays twice.
export function useCompleteView() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ sessionId, key }: { sessionId: string; key: string }) =>
      mainApi.post<CompleteViewResponse>(`/api/watch/sessions/${sessionId}/complete`, {}, { 'Idempotency-Key': key }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: viewerKey }),
  });
}

export const newIdempotencyKey = () => Crypto.randomUUID();
