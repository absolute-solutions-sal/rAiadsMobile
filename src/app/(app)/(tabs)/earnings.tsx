// Points, cash-outs (points -> money from 100 points, approved by a rAiads super admin) and every video watched in
// the last month. The server checks every amount.
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Badge, Button, Card, Empty, Field, LoadMore, Loading, Notice, Screen, StatTile, Title } from '@/components/ui';
import { ViewRow } from '@/components/viewerBits';
import { useCashouts, useHistory, useRequestCashout } from '@/features/viewer';
import { errorMessage, fieldErrors } from '@/lib/api';
import { formatDateTime, formatPoints, formatUsd } from '@/lib/format';

const CASHOUT_TONE = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
} as const;

function CashOut() {
  const { data, isPending, error, hasNextPage, fetchNextPage, isFetchingNextPage } = useCashouts();
  const ask = useRequestCashout();
  const [points, setPoints] = useState('');
  const [done, setDone] = useState<string | null>(null);
  const errors = fieldErrors(ask.error);

  if (isPending) return <Loading />;
  if (error) return <Notice message={errorMessage(error)} />;
  return (
    <Card title="Cash out">
      <View className="gap-3">
        <Text className="text-sm text-text">
          You have <Text className="font-semibold">{formatPoints(data.balance)}</Text> = <Text className="font-semibold">{formatUsd(data.balance_usd)}</Text>.
        </Text>
        <Text className="text-sm text-text-muted">{data.note}</Text>
        {done ? <Notice tone="success" message={done} /> : null}
        {ask.isError && Object.keys(errors).length === 0 ? <Notice message={errorMessage(ask.error)} /> : null}
        {data.can_request ? (
          <>
            <Field
              label="Points to cash out"
              keyboardType="number-pad"
              placeholder={String(data.balance)}
              value={points}
              onChangeText={setPoints}
              error={errors.points}
              hint={`Empty: all of them. At least ${formatPoints(data.rules.min_points)}.`}
            />
            <Button
              icon="cash"
              loading={ask.isPending}
              onPress={() => {
                setDone(null);
                ask.mutate(points.trim() || undefined, {
                  onSuccess: (r) => {
                    setDone(r.message);
                    setPoints('');
                  },
                });
              }}
            >
              Ask to cash out
            </Button>
          </>
        ) : null}
        {data.requests.map((r) => (
          <View key={r.id} className="flex-row items-center justify-between gap-2 border-t border-border pt-3">
            <View className="flex-1">
              <Text className="font-medium text-text">
                {formatUsd(r.amount_usd)} <Text className="text-text-muted">· {formatPoints(r.points)}</Text>
              </Text>
              <Text className="text-xs text-text-muted">{formatDateTime(r.created_at)}</Text>
              {r.status === 'rejected' && r.rejection_reason ? <Text className="text-xs text-danger">{r.rejection_reason}</Text> : null}
            </View>
            <Badge tone={CASHOUT_TONE[r.status]}>{r.status_label}</Badge>
          </View>
        ))}
        <LoadMore hasMore={hasNextPage} loading={isFetchingNextPage} onPress={() => void fetchNextPage()} />
      </View>
    </Card>
  );
}

export default function EarningsScreen() {
  const history = useHistory();
  const cashouts = useCashouts();
  return (
    <Screen
      refreshing={history.isRefetching || cashouts.isRefetching}
      onRefresh={() => {
        void history.refetch();
        void cashouts.refetch();
      }}
    >
      <Title
        subtitle="1 point = $0.10"
        right={
          <Text onPress={() => router.push('/transactions')} className="pt-2 text-sm font-semibold text-primary">
            Transactions
          </Text>
        }
      >
        Earnings
      </Title>
      {history.data ? (
        <View className="flex-row flex-wrap gap-3">
          <StatTile label="Balance" value={formatPoints(history.data.earnings_balance)} icon="wallet" />
          <StatTile label="Held for review" value={formatPoints(history.data.pending_earnings)} detail="Paid once checked" icon="time" />
        </View>
      ) : null}
      <CashOut />
      <Card title="Your views">
        {history.isPending ? (
          <Loading />
        ) : history.error ? (
          <Notice message={errorMessage(history.error)} />
        ) : history.data.views.length === 0 ? (
          <Empty icon="film" title="No videos yet" />
        ) : (
          <View className="gap-3">
            {history.data.views.map((v) => (
              <ViewRow key={v.id} title={v.ad_title} company={v.company_name} at={v.watched_at} points={v.reward_amount} status={v.payment_status} />
            ))}
            <LoadMore hasMore={history.hasNextPage} loading={history.isFetchingNextPage} onPress={() => void history.fetchNextPage()} />
          </View>
        )}
      </Card>
    </Screen>
  );
}
