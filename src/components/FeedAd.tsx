// One page of the TikTok-style feed (product owner, 2026-12-03): the ad on screen plays full screen with the SAME rules as
// before (server clock, camera attention check, no skipping forward: features/watchSession.ts). The viewer may swipe away
// at any time: then this page unmounts, no reward, and the ad starts from the beginning when they come back.
// Only the page on screen is a FeedAd; the others are posters (FeedPoster), so one video and one camera run at a time.
import { Ionicons } from '@expo/vector-icons';
import { VideoView } from 'expo-video';
import { ActivityIndicator, Linking, Text, View } from 'react-native';
import { FaceCamera } from '@/components/FaceCamera';
import { Button } from '@/components/ui';
import { AWAY_MESSAGES } from '@/features/attention';
import { useWatchSession, type Earned } from '@/features/watchSession';
import { formatPoints } from '@/lib/format';
import { FeedHeader, FeedPoster } from './FeedAdParts';
import { PALETTES } from '@/theme/colors';
import type { WatchAd } from '@/types/api';

const c = PALETTES.dark;

export default function FeedAd({ ad, onEarned, onRetry }: { ad: WatchAd; onEarned: (earned: Earned) => void; onRetry: () => void }) {
  const s = useWatchSession(ad, onEarned);

  return (
    <View className="flex-1 bg-black">
      {s.showVideo ? (
        <VideoView player={s.player} nativeControls={false} contentFit="contain" style={{ position: 'absolute', width: '100%', height: '100%' }} />
      ) : (
        <FeedPoster ad={ad}>
          {s.phase === 'starting' ? (
            <View className="items-center gap-3 px-8">
              <ActivityIndicator color={c.primary} size="large" />
              <Text className="text-center text-sm text-white">Look at the screen: the ad plays while you watch.</Text>
            </View>
          ) : null}
        </FeedPoster>
      )}

      <FeedHeader ad={ad} />

      {/* Earned: the reward, then swipe on */}
      {s.phase === 'done' && s.earned ? (
        <View className="absolute inset-0 items-center justify-center bg-black/60 px-8">
          <View className="w-full items-center gap-2 rounded-3xl border border-brand-panel-border bg-brand-panel px-6 py-7">
            <View className={`size-16 items-center justify-center rounded-full ${s.earned.paidNow ? 'bg-success-soft' : 'bg-warning-soft'}`}>
              <Ionicons name={s.earned.paidNow ? 'checkmark' : 'time-outline'} size={36} color={s.earned.paidNow ? c.success : c.warning} />
            </View>
            <Text className="text-sm text-brand-panel-fg">{s.earned.paidNow ? 'You earned' : 'Held for a quick check'}</Text>
            <Text className="text-4xl font-extrabold text-white">+{formatPoints(s.earned.points)}</Text>
            <Text className="text-xs text-brand-panel-fg">
              Balance <Text className="font-semibold text-white">{formatPoints(s.earned.balance)}</Text>
            </Text>
            <View className="mt-2 flex-row items-center gap-1.5">
              <Ionicons name="chevron-up" size={16} color="#ffffff" />
              <Text className="text-sm font-semibold text-white">Swipe up for the next ad</Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* Something went wrong (no camera, the ad stopped, a VPN...): the server's message */}
      {s.phase === 'failed' ? (
        <View className="absolute inset-0 items-center justify-center bg-black/70 px-8">
          <View className="w-full gap-3 rounded-3xl border border-brand-panel-border bg-brand-panel px-5 py-6">
            <Text className="text-center text-base font-semibold text-white">{s.message ?? 'Something went wrong'}</Text>
            {s.cameraDenied ? (
              <Button icon="settings-outline" onPress={() => void Linking.openSettings()}>
                Allow the camera in Settings
              </Button>
            ) : null}
            <Button variant="secondary" icon="refresh" onPress={onRetry}>
              Try again
            </Button>
            <Text className="text-center text-xs text-brand-panel-muted">Or swipe up for the next ad</Text>
          </View>
        </View>
      ) : null}

      {/* Progress and the rule, at the bottom */}
      {s.showVideo ? (
        <View pointerEvents="none" className="absolute bottom-0 left-0 right-0 gap-2 px-4 pb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5">
              <View className="size-2 rounded-full" style={{ backgroundColor: s.watching ? c.success : c.warning }} />
              <Text className="text-xs text-white">{s.phase === 'finishing' ? 'Checking your view…' : s.watching ? 'Watching' : 'Paused'}</Text>
            </View>
            <Text className="text-xs tabular-nums text-white">{s.phase === 'finishing' ? 'Done' : `${s.secondsLeft}s left`}</Text>
          </View>
          <View className="h-1 overflow-hidden rounded-full bg-white/20">
            <View className={`h-full rounded-full ${ad.multiplier > 1 ? 'bg-accent' : 'bg-primary'}`} style={{ width: `${s.progress * 100}%` }} />
          </View>
          <Text className="text-center text-[11px] text-white/70">Watch to the end to earn. Swipe up to skip: no points, and it starts again next time.</Text>
        </View>
      ) : null}

      {/* Not watching: dark until the viewer looks again (within 1 s) */}
      {s.dark ? (
        <View className="absolute inset-0 items-center justify-center gap-4 bg-black px-8">
          <View className="size-20 items-center justify-center rounded-full bg-white/10">
            <Ionicons name="eye-off-outline" size={40} color="#ffffff" />
          </View>
          <Text className="text-center text-xl font-semibold text-white">{AWAY_MESSAGES[s.reason ?? 'no_face']}</Text>
          <Text className="text-center text-sm text-brand-panel-fg">Paused. It goes on as soon as you look at the screen.</Text>
        </View>
      ) : null}

      {/* The front camera, small in a corner (above the dark cover), only while the ad runs */}
      {s.checking && s.frontCamera ? (
        <View className="absolute right-4 top-20 h-24 w-16 overflow-hidden rounded-2xl border-2" style={{ borderColor: s.watching ? c.success : c.warning }}>
          <FaceCamera device={s.frontCamera} isActive={s.checking} onFaces={s.onFaces} onError={s.onCameraError} />
        </View>
      ) : null}
      {__DEV__ && s.checking && s.debug ? (
        <View className="absolute right-24 top-20 rounded-lg bg-black/70 px-2 py-1">
          <Text className="font-mono text-[10px] leading-4 text-white">{s.debug}</Text>
        </View>
      ) : null}
    </View>
  );
}
