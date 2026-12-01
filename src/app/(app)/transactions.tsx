// Transactions, and only those (product owner, 2026-12-01): every movement of the viewer's points, newest first, from
// GET /api/transactions. Points in = a reward paid by an advertiser's video (or held rewards paid later); points out = a
// cash-out (with its dollars and status); a rejected cash-out's points coming back. The server works out every line.
import { Text, View } from 'react-native';
import BackHeader from '@/components/BackHeader';
import { Badge, Card, Empty, IconChip, LoadMore, Loading, Notice, Screen, StatTile, type IconName } from '@/components/ui';
import { useTransactions } from '@/features/inbox';
import { errorMessage } from '@/lib/api';
import { formatDateTime, formatPoints } from '@/lib/format';
import type { Transaction } from '@/types/api';

const LOOK: Record<Transaction['kind'], { icon: IconName; tone: 'success' | 'primary' | 'warning' | 'accent' }> = {
  reward: { icon: 'play-circle', tone: 'success' },
  held_paid: { icon: 'time', tone: 'success' },
  cashout: { icon: 'cash', tone: 'accent' },
  cashout_back: { icon: 'arrow-undo', tone: 'warning' },
};

const STATUS: Record<string, { label: string; tone: 'warning' | 'success' | 'danger' }> = {
  pending: { label: 'Waiting', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  rejected: { label: 'Rejected', tone: 'danger' },
};

export default function TransactionsScreen() {
  const list = useTransactions();

  return (
    <Screen refreshing={list.isRefetching} onRefresh={() => void list.refetch()}>
      <BackHeader title="Transactions" subtitle="Every point in and out of your balance." fallback="/earnings" />
      {list.isPending ? (
        <Loading />
      ) : list.error ? (
        <Notice message={errorMessage(list.error)} />
      ) : (
        <>
          <View className="flex-row flex-wrap gap-3">
            <StatTile label="Balance" value={formatPoints(list.data.balance)} icon="wallet" />
            <StatTile label="Earned" value={formatPoints(list.data.totals.earned)} detail="From advertisers' videos" icon="trending-up" />
            <StatTile label="Cashed out" value={`$${list.data.totals.cashed_out_usd}`} detail={formatPoints(list.data.totals.cashed_out)} icon="cash" />
          </View>
          <Card title="All transactions">
            {list.data.transactions.length === 0 ? (
              <Empty icon="swap-vertical" title="No transactions yet">
                <Text className="text-center text-sm text-text-muted">Watch an ad to the end and its reward shows up here.</Text>
              </Empty>
            ) : (
              <View>
                {list.data.transactions.map((t, i) => {
                  const look = LOOK[t.kind];
                  const amount = Number(t.points);
                  const status = t.status ? STATUS[t.status] : null;
                  return (
                    <View key={t.id} className={`flex-row items-center gap-3 py-3 ${i > 0 ? 'border-t border-border' : ''}`}>
                      <IconChip icon={look.icon} tone={look.tone} size="sm" />
                      <View className="flex-1">
                        <Text className="text-sm font-semibold text-text" numberOfLines={1}>
                          {t.kind === 'reward' ? `Reward from ${t.title}` : t.kind === 'held_paid' ? `Held rewards from ${t.title}` : t.title}
                        </Text>
                        <Text className="text-xs text-text-muted" numberOfLines={1}>
                          {t.detail} · {formatDateTime(t.at)}
                        </Text>
                      </View>
                      <View className="items-end gap-1">
                        <Text className={`text-sm font-bold ${amount < 0 ? 'text-text' : 'text-success'}`}>
                          {amount < 0 ? '−' : '+'}
                          {formatPoints(Math.abs(amount))}
                        </Text>
                        {status ? <Badge tone={status.tone}>{status.label}</Badge> : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
            <LoadMore hasMore={list.hasNextPage} loading={list.isFetchingNextPage} onPress={() => void list.fetchNextPage()} />
          </Card>
        </>
      )}
    </Screen>
  );
}
