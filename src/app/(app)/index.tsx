// The ads this viewer can watch now (GET /api/watch/ads on the main server). The server decides which ads, and why
// the viewer may be blocked (identity, VPN, daily limit). Tapping an ad plays it (components/AdPlayer.tsx).
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import AdPlayer from "@/components/AdPlayer";
import { Card, Empty, Loading, Notice, Screen } from "@/components/ui";
import { useSignOut } from "@/features/auth";
import { useWatchAds } from "@/features/viewer";
import { errorMessage } from "@/lib/api";
import { formatPoints, formatSeconds } from "@/lib/format";
import { useAppSelector } from "@/store";
import type { WatchAd } from "@/types/api";

export default function AdsScreen() {
  const viewer = useAppSelector((s) => s.auth.viewer);
  const signOut = useSignOut();
  const { data, isPending, error, refetch, isRefetching } = useWatchAds();
  const [playing, setPlaying] = useState<WatchAd | null>(null);
  // The server says when the viewer can't watch (identity, VPN, daily limit)
  const canWatch = !data?.blocked_message;

  return (
    <Screen refreshing={isRefetching} onRefresh={() => void refetch()}>
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-2xl font-bold text-text">Watch ads</Text>
          <Text className="text-sm text-text-muted">
            Hi {viewer?.username}. Watch each ad to the end: every ad pays once.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          onPress={() => void signOut()}
          className="rounded-full p-2 active:bg-surface-muted"
        >
          <Ionicons name="log-out-outline" size={22} color="#586375" />
        </Pressable>
      </View>

      {isPending ? (
        <Loading label="Finding ads for you…" />
      ) : error ? (
        <Notice message={errorMessage(error)} />
      ) : (
        <>
          {data.blocked_message ? (
            <Notice
              tone={data.blocked_reason === "daily_limit" ? "info" : "warning"}
              message={data.blocked_message}
            />
          ) : null}
          {data.daily.limit !== null ? (
            <Text className="text-xs text-text-muted">
              Today: {data.daily.watched_today} of {data.daily.limit} videos
            </Text>
          ) : null}
          {data.ads.length === 0 ? (
            <Card>
              <Empty icon="film-outline" title="No ads right now">
                <Text className="text-center text-sm text-text-muted">
                  Pull down to check again.
                </Text>
              </Empty>
            </Card>
          ) : (
            data.ads.map((ad) => (
              <Pressable
                key={ad.id}
                accessibilityRole="button"
                accessibilityLabel={`Watch ${ad.title}, ${formatPoints(ad.reward_amount)}`}
                disabled={!canWatch}
                onPress={() => setPlaying(ad)}
                className={`active:opacity-80 ${canWatch ? "" : "opacity-50"}`}
              >
                <Card>
                  <View className="flex-row items-center gap-3">
                    <View className="size-12 items-center justify-center rounded-xl bg-primary-soft">
                      <Ionicons name="play" size={22} color="#1d65da" />
                    </View>
                    <View className="flex-1 gap-0.5">
                      <Text
                        numberOfLines={1}
                        className="text-base font-semibold text-text"
                      >
                        {ad.title}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className="text-sm text-text-muted"
                      >
                        {ad.company_name}
                      </Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-base font-bold text-primary">
                        {formatPoints(ad.reward_amount)}
                      </Text>
                      <Text className="text-xs text-text-muted">
                        {formatSeconds(ad.duration_seconds)}
                      </Text>
                    </View>
                  </View>
                </Card>
              </Pressable>
            ))
          )}
        </>
      )}
      {playing ? (
        <AdPlayer ad={playing} onClose={() => setPlaying(null)} />
      ) : null}
    </Screen>
  );
}
