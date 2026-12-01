// The ads this viewer can watch now (GET /api/watch/ads on the main server). The server decides which ads, and why
// the viewer may be blocked (identity, VPN, daily limit). Tapping an ad plays it (components/AdPlayer.tsx), with the
// camera attention check.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AdPlayer from '@/components/AdPlayer';
import { Card, Empty, LoadMore, Loading, Notice, Screen, Title } from '@/components/ui';
import { useWatchAds } from '@/features/viewer';
import { errorMessage } from '@/lib/api';
import { useRefreshOnFocus } from '@/lib/refresh';
import { formatPoints, formatSeconds } from '@/lib/format';
import { useTheme } from '@/theme/ThemeProvider';
import type { WatchAd } from '@/types/api';
import VideoThumb from '@/components/VideoThumb';

export default function WatchScreen() {
  const { colors } = useTheme();
  const { data, isPending, error, refetch, isRefetching, hasNextPage, fetchNextPage, isFetchingNextPage } = useWatchAds();
  useRefreshOnFocus(refetch); // new uploads show when the tab is opened again
  const [playing, setPlaying] = useState<WatchAd | null>(null);
  // The server says when the viewer can't watch (identity, VPN, daily limit)
  const canWatch = !data?.blocked_message;

  return (
    <Screen refreshing={isRefetching} onRefresh={() => void refetch()}>
      <Title subtitle="Keep your eyes on the screen to the end. Every ad pays once.">Watch ads</Title>

      {isPending ? (
        <Loading label="Finding ads for you…" />
      ) : error ? (
        <Notice message={errorMessage(error)} />
      ) : (
        <>
          {data.blocked_message ? <Notice tone={data.blocked_reason === 'daily_limit' ? 'info' : 'warning'} message={data.blocked_message} /> : null}

          {data.daily.limit !== null ? (
            // Today's progress, from the server's numbers
            <View className="gap-2 rounded-2xl border border-border bg-surface p-4">
              <View className="flex-row justify-between">
                <Text className="text-sm font-medium text-text">Today</Text>
                <Text className="text-sm text-text-muted">
                  {data.daily.watched_today} of {data.daily.limit} videos
                </Text>
              </View>
              <View className="h-2 overflow-hidden rounded-full bg-surface-muted">
                <View className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (data.daily.watched_today / Math.max(1, data.daily.limit)) * 100)}%` }} />
              </View>
            </View>
          ) : null}

          {data.ads.length === 0 ? (
            <Card>
              <Empty icon="film-outline" title="No ads right now">
                <Text className="text-center text-sm text-text-muted">Pull down to check again.</Text>
              </Empty>
            </Card>
          ) : (
            <View className="gap-3">
              <Text className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                {data.pagination.total} ad{data.pagination.total === 1 ? '' : 's'} for you
              </Text>
              {data.ads.map((ad) => (
                <Pressable
                  key={ad.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Watch ${ad.title}, ${formatPoints(ad.reward_amount)}`}
                  disabled={!canWatch}
                  onPress={() => setPlaying(ad)}
                  className={`flex-row items-center gap-3 rounded-2xl border border-border bg-surface p-3 active:bg-surface-muted ${canWatch ? '' : 'opacity-50'}`}
                >
                  <VideoThumb src={ad.thumbnail_src} size="lg" />
                  <View className="flex-1 gap-0.5">
                    <Text numberOfLines={1} className="text-base font-semibold text-text">
                      {ad.title}
                    </Text>
                    <View className="flex-row items-center gap-1">
                      <Text numberOfLines={1} className="shrink text-sm text-text-muted">
                        {ad.company_name}
                      </Text>
                      <Ionicons name="time-outline" size={13} color={colors['text-muted']} />
                      <Text className="text-sm text-text-muted">{formatSeconds(ad.duration_seconds)}</Text>
                    </View>
                  </View>
                  <View className="items-end gap-1">
                    {ad.multiplier > 1 ? (
                      <View className="rounded-full bg-accent px-2 py-0.5">
                        <Text className="text-[11px] font-bold text-accent-fg">{ad.multiplier}× TODAY</Text>
                      </View>
                    ) : null}
                    <View className={`rounded-full px-3 py-1.5 ${ad.multiplier > 1 ? 'bg-accent-soft' : 'bg-primary-soft'}`}>
                      <Text className={`text-sm font-bold ${ad.multiplier > 1 ? 'text-accent' : 'text-primary'}`}>+{formatPoints(ad.reward_amount)}</Text>
                    </View>
                  </View>
                </Pressable>
              ))}
              <LoadMore hasMore={hasNextPage} loading={isFetchingNextPage} onPress={() => void fetchNextPage()} />
            </View>
          )}
        </>
      )}
      {playing ? <AdPlayer ad={playing} onClose={() => setPlaying(null)} /> : null}
    </Screen>
  );
}
