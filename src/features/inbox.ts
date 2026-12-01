// Notifications and transactions (2026-12-01). Both come from the main server, worked out there:
//   GET /api/inbox          announcements from rAiads + decisions about this viewer (cash-out, identity, held rewards)
//   POST /api/inbox/seen    the Notifications screen was opened: everything is read
//   GET /api/transactions   every movement of the viewer's points (rewards from each advertiser, cash-outs...)
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mainApi } from '@/lib/api';
import type { InboxResponse, Pagination, TransactionsResponse } from '@/types/api';

export const inboxKey = ['inbox'] as const;
const PAGE_SIZE = 20;
const nextPage = (last: { pagination: Pagination }) => (last.pagination.page < last.pagination.totalPages ? last.pagination.page + 1 : undefined);

// Checked every 30 s while the app is open (paused in the background): new items pop up as a banner
export const useInbox = () =>
  useInfiniteQuery({
    queryKey: inboxKey,
    queryFn: ({ pageParam }) => mainApi.get<InboxResponse>(`/api/inbox?limit=${PAGE_SIZE}&page=${pageParam}`),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    select: (d) => ({ ...d.pages[0], items: d.pages.flatMap((p) => p.items) }),
    refetchInterval: 30_000,
  });

export function useMarkInboxSeen() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => mainApi.post('/api/inbox/seen'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: inboxKey }),
  });
}

export const useTransactions = () =>
  useInfiniteQuery({
    queryKey: ['viewer', 'transactions'],
    queryFn: ({ pageParam }) => mainApi.get<TransactionsResponse>(`/api/transactions?limit=${PAGE_SIZE}&page=${pageParam}`),
    initialPageParam: 1,
    getNextPageParam: nextPage,
    select: (d) => ({ ...d.pages[0], transactions: d.pages.flatMap((p) => p.transactions) }),
    refetchInterval: 30_000,
  });
