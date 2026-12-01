// The viewer's data from the main server. React Query keeps it cached and fresh; the server decides everything:
// which ads, when a view counts (its own clock) and what it pays.
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { mainApi } from '@/lib/api';
import type { CompleteViewResponse, MyCashout, MyCashouts, Pagination, StartViewResponse, WatchAdsResponse, WatchHistoryResponse, WatchSummary } from '@/types/api';

export const viewerKey = ['viewer'] as const;

// Home refreshes every 30 s while the app is open (paused in the background), so new videos and a decided cash-out
// show without pulling down (2026-12-01)
const LIVE = 30_000;
export const useSummary = () => useQuery({ queryKey: [...viewerKey, 'summary'], queryFn: () => mainApi.get<WatchSummary>('/api/watch/summary'), refetchInterval: LIVE });

// Long lists come PAGE_SIZE at a time (the server pages them); "Load more" fetches the next page. Each hook gives the
// first page's details with the items of every page loaded so far, plus fetchNextPage / hasNextPage.
const PAGE_SIZE = 20;
const nextPage = (last: { pagination: Pagination }) => (last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined);

export const useWatchAds = () =>
  useInfiniteQuery({
    queryKey: [...viewerKey, 'ads'],
    queryFn: ({ pageParam }) => mainApi.get<WatchAdsResponse>(`/api/watch/ads?limit=${PAGE_SIZE}&page=${pageParam}`),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    select: (d) => ({ ...d.pages[0], ads: d.pages.flatMap((p) => p.ads) }),
    refetchInterval: 30_000, // new uploads appear within 30 s while the app is open (paused in the background)
  });

export const useHistory = () =>
  useInfiniteQuery({
    queryKey: [...viewerKey, 'history'],
    queryFn: ({ pageParam }) => mainApi.get<WatchHistoryResponse>(`/api/watch/history?limit=${PAGE_SIZE}&page=${pageParam}`),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    select: (d) => ({ ...d.pages[0], views: d.pages.flatMap((p) => p.views) }),
  });

export const useCashouts = () =>
  useInfiniteQuery({
    queryKey: [...viewerKey, 'cashouts'],
    queryFn: ({ pageParam }) => mainApi.get<MyCashouts>(`/api/cashouts/mine?limit=${PAGE_SIZE}&page=${pageParam}`),
    initialPageParam: 1,
    refetchInterval: LIVE, // a decided cash-out shows by itself
    getNextPageParam: nextPage,
    select: (d) => ({ ...d.pages[0], requests: d.pages.flatMap((p) => p.requests) }),
  });

export function useRequestCashout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (points?: string) => mainApi.post<{ message: string; request: MyCashout }>('/api/cashouts', points ? { points } : {}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: viewerKey }),
  });
}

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
