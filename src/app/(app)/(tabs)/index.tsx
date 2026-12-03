// The first screen (product owner, 2026-12-03): ads like TikTok. Full-screen pages, swipe up for the next, down for the
// previous; only the page on screen plays (components/FeedAd.tsx, the same rules as before: server clock, camera check,
// no skipping forward). Swiping away = no reward, and that ad starts from the beginning next time. The list comes from
// GET /api/watch/ads (the server decides which ads and whether the viewer may watch); ads already earned stay in place
// with their reward, so the pages don't jump while the list refreshes.
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { ActivityIndicator, AppState, FlatList, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import FeedAd from '@/components/FeedAd';
import { FeedHeader, FeedPoster } from '@/components/FeedAdParts';
import { Button } from '@/components/ui';
import { useWatchAds } from '@/features/viewer';
import type { Earned } from '@/features/watchSession';
import { errorMessage } from '@/lib/api';
import { formatPoints } from '@/lib/format';
import type { WatchAd } from '@/types/api';

const VIEWABILITY = { itemVisiblePercentThreshold: 70 };

export default function FeedScreen() {
  const insets = useSafeAreaInsets();
  const ads = useWatchAds();
  const [height, setHeight] = useState(0);
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(true);
  const [earned, setEarned] = useState<Record<string, Earned>>({});
  const [tries, setTries] = useState<Record<string, number>>({}); // "Try again" remounts the page
  const { refetch } = ads;

  // Leaving the tab (or the app) stops the video at once: no page is "active" while away
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      void refetch();
      const sub = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
      return () => {
        sub.remove();
        setFocused(false);
      };
    }, [refetch]),
  );

  // The pages: kept in the order first seen, new ads added at the end (earned ones stay, the list never jumps)
  const [list, setList] = useState<WatchAd[]>([]);
  const [seen, setSeen] = useState<unknown>(null);
  if (ads.data && ads.data !== seen) {
    setSeen(ads.data);
    const incoming = ads.data.ads;
    setList((prev) => {
      const ids = new Set(prev.map((a) => a.id));
      const added = incoming.filter((a) => !ids.has(a.id));
      return added.length ? [...prev, ...added] : prev;
    });
  }

  // The page mostly on screen is the one that plays (stable callback: FlatList doesn't allow it to change)
  const onViewable = useCallback(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const first = viewableItems[0];
    if (first?.index !== null && first?.index !== undefined) setActive(first.index);
  }, []);

  const blocked = ads.data?.blocked_message ?? null;

  return (
    <View className="flex-1 bg-black" style={{ paddingTop: insets.top }}>
      {focused ? <StatusBar style="light" /> : null}
      <View className="flex-1" onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        {ads.isPending || height === 0 ? (
          <Centered>
            <ActivityIndicator color="#ffffff" size="large" />
            <Text className="text-sm text-white/80">Finding ads for you…</Text>
          </Centered>
        ) : ads.error ? (
          <Centered>
            <Ionicons name="cloud-offline-outline" size={40} color="#ffffff" />
            <Text className="text-center text-base text-white">{errorMessage(ads.error)}</Text>
            <Button icon="refresh" onPress={() => void refetch()}>
              Try again
            </Button>
          </Centered>
        ) : blocked ? (
          // The server says why this viewer can't watch now (identity, VPN, daily limit, mobile number)
          <Centered>
            <View className="size-16 items-center justify-center rounded-full bg-white/10">
              <Ionicons name={ads.data?.blocked_reason === 'daily_limit' ? 'moon-outline' : ads.data?.blocked_reason === 'vpn' ? 'shield-outline' : 'shield-checkmark-outline'} size={32} color="#ffffff" />
            </View>
            <Text className="text-center text-lg font-semibold text-white">{blocked}</Text>
            {ads.data?.blocked_reason === 'identity' ? (
              <Button icon="shield-checkmark" onPress={() => router.push('/identity')}>
                Go to Identity
              </Button>
            ) : (
              <Button variant="secondary" icon="refresh" onPress={() => void refetch()}>
                Check again
              </Button>
            )}
          </Centered>
        ) : list.length === 0 ? (
          <Centered>
            <Ionicons name="film-outline" size={40} color="#ffffff" />
            <Text className="text-center text-lg font-semibold text-white">No ads right now</Text>
            <Text className="text-center text-sm text-white/70">New ads appear here as advertisers add them.</Text>
            <Button variant="secondary" icon="refresh" loading={ads.isRefetching} onPress={() => void refetch()}>
              Check again
            </Button>
          </Centered>
        ) : (
          <FlatList
            data={list}
            keyExtractor={(ad) => ad.id}
            pagingEnabled
            snapToInterval={height}
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            onViewableItemsChanged={onViewable}
            viewabilityConfig={VIEWABILITY}
            getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
            windowSize={3}
            initialNumToRender={2}
            maxToRenderPerBatch={2}
            onEndReachedThreshold={2}
            onEndReached={() => {
              if (ads.hasNextPage && !ads.isFetchingNextPage) void ads.fetchNextPage();
            }}
            renderItem={({ item, index }) => {
              const done = earned[item.id];
              return (
                <View style={{ height }}>
                  {done ? (
                    <>
                      <FeedPoster ad={item}>
                        <View className="items-center gap-2 rounded-3xl bg-black/60 px-6 py-5">
                          <Ionicons name="checkmark-circle" size={40} color="#4ade80" />
                          <Text className="text-lg font-bold text-white">You earned +{formatPoints(done.points)}</Text>
                          <Text className="text-xs text-white/70">Swipe up for the next ad</Text>
                        </View>
                      </FeedPoster>
                      <FeedHeader ad={item} />
                    </>
                  ) : index === active && focused ? (
                    <FeedAd
                      key={`${item.id}:${tries[item.id] ?? 0}`}
                      ad={item}
                      onEarned={(result) => setEarned((e) => ({ ...e, [item.id]: result }))}
                      onRetry={() => setTries((t) => ({ ...t, [item.id]: (t[item.id] ?? 0) + 1 }))}
                    />
                  ) : (
                    <>
                      <FeedPoster ad={item}>
                        <View className="size-16 items-center justify-center rounded-full bg-black/50">
                          <Ionicons name="play" size={30} color="#ffffff" />
                        </View>
                      </FeedPoster>
                      <FeedHeader ad={item} />
                    </>
                  )}
                </View>
              );
            }}
          />
        )}
      </View>
    </View>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return <View className="flex-1 items-center justify-center gap-4 px-8">{children}</View>;
}
