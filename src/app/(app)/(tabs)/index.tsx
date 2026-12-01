// Home: can the viewer watch now, today's progress, the next ad, their points, their identity. All from
// GET /api/watch/summary, worked out by the server.
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Badge, Button, Card, Empty, IconChip, Loading, Logo, Notice, Screen, StatTile } from '@/components/ui';
import { IDENTITY, ViewRow } from '@/components/viewerBits';
import { useSummary } from '@/features/viewer';
import { errorMessage } from '@/lib/api';
import { useRefreshOnFocus } from '@/lib/refresh';
import { formatPoints, formatSeconds } from '@/lib/format';
import { useAppSelector } from '@/store';
import VideoThumb from '@/components/VideoThumb';
import { InboxBell } from '@/components/InboxBits';
import ActivityChart from '@/components/ActivityChart';

export default function HomeScreen() {
  const viewer = useAppSelector((s) => s.auth.viewer);
  const { data, isPending, error, refetch, isRefetching } = useSummary();
  useRefreshOnFocus(refetch);

  return (
    <Screen refreshing={isRefetching} onRefresh={() => void refetch()}>
      <View className="flex-row items-center justify-between">
        <Logo />
        <View className="flex-row items-center gap-2">
          {data ? <Badge tone={IDENTITY[data.identity_status].tone}>{IDENTITY[data.identity_status].label}</Badge> : null}
          <InboxBell />
        </View>
      </View>

      {isPending ? (
        <Loading label="Loading…" />
      ) : error ? (
        <Notice message={errorMessage(error)} />
      ) : (
        <>
          {/* The balance on the dark brand panel, like the website's side menu */}
          <View className="gap-4 rounded-3xl border border-brand-panel-border bg-brand-panel p-5">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm text-brand-panel-fg">Hi {viewer?.username}, your balance</Text>
              <Text className="text-xs text-brand-panel-muted">10 pts = $1</Text>
            </View>
            <Text className="text-4xl font-extrabold tracking-tight text-white">{formatPoints(data.money.balance)}</Text>
            <View className="flex-row gap-3">
              <View className="flex-1 rounded-xl bg-white/5 px-3 py-2">
                <Text className="text-[11px] uppercase tracking-wide text-brand-panel-muted">This week</Text>
                <Text className="text-base font-semibold text-white">{formatPoints(data.money.earned_7d)}</Text>
              </View>
              <View className="flex-1 rounded-xl bg-white/5 px-3 py-2">
                <Text className="text-[11px] uppercase tracking-wide text-brand-panel-muted">Held for review</Text>
                <Text className="text-base font-semibold text-white">{formatPoints(data.money.pending)}</Text>
              </View>
            </View>
          </View>

          {data.blocked_message ? <Notice tone={data.blocked_reason === 'daily_limit' ? 'info' : 'warning'} message={data.blocked_message} /> : null}

          {data.identity_status !== 'approved' ? (
            <Pressable onPress={() => router.push('/identity')} className="active:opacity-80">
              <Card>
                <View className="flex-row items-center gap-3">
                  <IconChip icon="shield-checkmark" tone="warning" size="lg" />
                  <View className="flex-1">
                    <Text className="text-base font-semibold text-text">Verify your identity</Text>
                    <Text className="text-sm text-text-muted">Your ID and a selfie, once. Then you can watch.</Text>
                  </View>
                  <Text className="text-lg text-text-muted">›</Text>
                </View>
              </Card>
            </Pressable>
          ) : null}

          <View className="flex-row flex-wrap gap-3">
            <StatTile
              label="Today"
              value={data.daily.limit === null ? String(data.daily.watched_today) : `${data.daily.watched_today} / ${data.daily.limit}`}
              detail={data.daily.left_today === null ? 'Videos watched' : `${data.daily.left_today} left today`}
              icon="calendar"
            />
            <StatTile label="Waiting" value={String(data.ads_available)} detail={`Up to ${formatPoints(data.rewards_available)}`} icon="film" />
            <StatTile label="30 days" value={formatPoints(data.money.earned_30d)} detail={`${data.views.last_30_days} videos`} icon="trending-up" />
            <StatTile label="All time" value={String(data.views.total)} detail="Videos watched" icon="checkmark-done" />
          </View>

          <Card title="Next for you">
            {data.next_ad ? (
              <View className="gap-4">
                <View className="flex-row items-center gap-3">
                  <VideoThumb src={data.next_ad.thumbnail_src} size="lg" />
                  <View className="flex-1 gap-0.5">
                    <Text numberOfLines={1} className="text-base font-semibold text-text">
                      {data.next_ad.title}
                    </Text>
                    <Text className="text-sm text-text-muted">
                      {data.next_ad.company_name} · {formatSeconds(data.next_ad.duration_seconds)}
                    </Text>
                  </View>
                  <View className="items-end">
                    {data.next_ad.multiplier > 1 ? <Text className="text-[11px] font-bold text-accent">{data.next_ad.multiplier}× TODAY</Text> : null}
                    <Text className={`text-lg font-bold ${data.next_ad.multiplier > 1 ? 'text-accent' : 'text-primary'}`}>
                      +{formatPoints(data.next_ad.reward_amount)}
                    </Text>
                  </View>
                </View>
                <Button variant="accent" icon="play" disabled={!data.can_watch} onPress={() => router.push('/watch')}>
                  Watch now
                </Button>
              </View>
            ) : (
              <Empty icon="checkmark-done" title="Nothing to watch right now">
                <Text className="text-center text-sm text-text-muted">New ads show up as advertisers add them.</Text>
              </Empty>
            )}
          </Card>

          {data.activity ? <ActivityChart activity={data.activity} /> : null}

          <Card
            title="Your last views"
            right={
              data.recent_views.length ? (
                <Text onPress={() => router.push('/earnings')} className="text-sm font-semibold text-primary">
                  See all
                </Text>
              ) : undefined
            }
          >
            {data.recent_views.length === 0 ? (
              <Empty icon="time" title="No videos yet" />
            ) : (
              <View className="gap-4">
                {data.recent_views.map((v) => (
                  <ViewRow key={v.id} title={v.ad_title} company={v.company_name} at={v.watched_at} points={v.reward_amount} status={v.payment_status} />
                ))}
              </View>
            )}
          </Card>
        </>
      )}
    </Screen>
  );
}
