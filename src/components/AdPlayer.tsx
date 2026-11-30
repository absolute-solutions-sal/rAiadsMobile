// Plays one ad full screen and earns its points. The app is never trusted: the server starts the clock (start), and the
// view only counts once its required time has passed (complete). The video has no controls, so it can't be skipped.
// If the video ends a moment before the server's clock, the app waits the seconds the server says and tries again.
// Attention check (product owner's rule, Nov 2026): the front camera watches the viewer's face on the phone
// (features/attention.ts). Not watching -> the screen goes dark and the video pauses; back -> it resumes, within 1 s.
// The player is always dark (a video screen), so it uses the dark rAiads colours whatever the app's theme.
import { Ionicons } from '@expo/vector-icons';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import { FaceCamera } from '@/components/FaceCamera';
import { AWAY_MESSAGES, useAttention } from '@/features/attention';
import { newIdempotencyKey, useCompleteView, useStartView } from '@/features/viewer';
import { ApiError, errorMessage } from '@/lib/api';
import { MAIN_API_URL } from '@/lib/config';
import { formatPoints, formatSeconds } from '@/lib/format';
import type { WatchAd } from '@/types/api';
import { PALETTES } from '@/theme/colors';
import { DarkTheme } from '@/theme/ThemeProvider';
import { Button, Notice } from './ui';
import VideoThumb from './VideoThumb';

type Phase = 'starting' | 'playing' | 'finishing' | 'done' | 'failed';


export default function AdPlayer({ ad, onClose }: { ad: WatchAd; onClose: () => void }) {
  const start = useStartView();
  const complete = useCompleteView();
  const [phase, setPhase] = useState<Phase>('starting');
  const [message, setMessage] = useState<string | null>(null);
  const [cameraDenied, setCameraDenied] = useState(false);
  const [earned, setEarned] = useState<{ points: string; paidNow: boolean; balance: string } | null>(null);
  const [position, setPosition] = useState(0); // seconds played, for the progress bar (display only)
  const session = useRef<{ id: string; key: string } | null>(null);
  const retried = useRef(false);

  const { hasPermission, requestPermission } = useCameraPermission();
  const frontCamera = useCameraDevice('front');
  // The camera is ready once allowed and the front camera is found (the list can take a moment)
  const cameraReady = hasPermission && frontCamera !== undefined;
  const checking = cameraReady && (phase === 'starting' || phase === 'playing');
  const { watching, reason, onFaces, debug } = useAttention(checking);

  const player = useVideoPlayer(null, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.25; // progress bar updates
  });

  function fail(text: string) {
    setMessage(text);
    setPhase('failed');
  }
  const onCameraError = (error: Error) => fail(`The camera stopped: ${error.message}`);

  // 0. The camera first: no camera, no ad (every view is checked)
  useEffect(() => {
    if (hasPermission) return;
    void requestPermission().then((granted) => {
      if (!granted) {
        setCameraDenied(true);
        fail('rAiads needs the front camera while an ad plays, to check you are watching. Nothing is recorded or sent.');
      }
    });
    // Asked once when the player opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 1. Camera ready: the server starts the view, then the video loads (it plays only while the viewer watches, below)
  useEffect(() => {
    if (!cameraReady || session.current || phase !== 'starting') return;
    session.current = { id: '', key: newIdempotencyKey() };
    start.mutate(ad.id, {
      onSuccess: (data) => {
        session.current = { id: data.session_id, key: session.current?.key ?? newIdempotencyKey() };
        void player.replaceAsync({ uri: `${MAIN_API_URL}${data.ad.video_src}` }).then(() => setPhase('playing'));
      },
      onError: (error) => fail(errorMessage(error)),
    });
    // Runs once, when the camera is ready
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraReady]);

  // Watching -> play; not watching -> pause (the screen goes dark in the render below)
  useEffect(() => {
    if (phase !== 'playing') return;
    if (watching) player.play();
    else player.pause();
  }, [phase, watching, player]);

  // 2. The video ended: the server checks its clock and pays
  function finish() {
    const current = session.current;
    if (!current?.id) return;
    setPhase('finishing');
    complete.mutate(
      { sessionId: current.id, key: current.key },
      {
        onSuccess: (data) => {
          setEarned({ points: data.earned, paidNow: data.paid_now, balance: data.earnings_balance });
          setMessage(data.message);
          setPhase('done');
        },
        onError: (error) => {
          // Ended a moment before the server's clock: wait what it says, once
          const left = error instanceof ApiError ? Number(error.data.seconds_left) : NaN;
          if (error instanceof ApiError && error.status === 409 && left > 0 && !retried.current) {
            retried.current = true;
            setTimeout(finish, left * 1000 + 300);
            return;
          }
          fail(errorMessage(error));
        },
      },
    );
  }

  useEventListener(player, 'playToEnd', finish);
  useEventListener(player, 'timeUpdate', ({ currentTime }) => setPosition(currentTime));
  useEventListener(player, 'statusChange', ({ status, error }) => {
    if (status === 'error') fail(error?.message ? `The video couldn't play: ${error.message}` : "The video couldn't play");
  });

  const dark = phase === 'playing' && !watching;
  const showVideo = phase === 'playing' || phase === 'finishing';

  const boosted = ad.multiplier > 1;
  const total = Math.max(1, ad.duration_seconds);
  const progress = Math.min(1, position / total);
  const secondsLeft = Math.max(0, Math.ceil(total - position));
  const c = PALETTES.dark;

  return (
    // No way out while the ad runs (product owner's rule): no close button, and the phone's Back button is ignored until
    // the result shows (done or failed), where "Back to ads" closes it. Always the dark rAiads brand look.
    <Modal visible animationType="slide" onRequestClose={phase === 'done' || phase === 'failed' ? onClose : () => undefined} statusBarTranslucent>
      <DarkTheme>
        <SafeAreaView className="flex-1">
          {/* Header: the video's own picture (product owner's rule: the video's logo, not rAiads'), and what it pays */}
          <View className="flex-row items-center justify-between px-4 pb-3 pt-2">
            <View className="flex-1 flex-row items-center gap-3">
              <VideoThumb src={ad.thumbnail_src} size="md" />
              <View className="flex-1">
                <Text numberOfLines={1} className="text-base font-semibold text-white">
                  {ad.title}
                </Text>
                <Text numberOfLines={1} className="text-xs text-brand-panel-muted">
                  {ad.company_name} · {formatSeconds(ad.duration_seconds)}
                </Text>
              </View>
            </View>
            <View className={`flex-row items-center gap-1.5 rounded-full px-3 py-1.5 ${boosted ? 'bg-accent' : 'bg-primary-soft'}`}>
              <Ionicons name={boosted ? 'flash' : 'sparkles'} size={14} color={boosted ? c['accent-fg'] : c.primary} />
              <Text className={`text-sm font-bold ${boosted ? 'text-accent-fg' : 'text-primary'}`}>
                +{formatPoints(ad.reward_amount)}
                {boosted ? ` · ${ad.multiplier}×` : ''}
              </Text>
            </View>
          </View>

          <View className="flex-1 justify-center px-4">
            {phase === 'starting' ? (
              <View className="items-center gap-4 rounded-3xl border border-brand-panel-border bg-brand-panel px-6 py-10">
                <VideoThumb src={ad.thumbnail_src} size="lg" />
                <Text className="text-center text-lg font-semibold text-white">Getting your ad ready</Text>
                <Text className="text-center text-sm text-brand-panel-fg">Hold the phone in front of your face. The ad plays while you look at the screen.</Text>
                <ActivityIndicator color={c.primary} />
              </View>
            ) : null}

            {/* The video, framed, with a small logo on it, and its progress */}
            {showVideo ? (
              <View className="gap-3">
                <View className="aspect-video w-full overflow-hidden rounded-3xl border border-brand-panel-border bg-black">
                  <VideoView player={player} nativeControls={false} contentFit="contain" style={{ width: '100%', height: '100%' }} />
                </View>
                <View className="h-1.5 overflow-hidden rounded-full bg-white/10">
                  <View className={`h-full rounded-full ${boosted ? 'bg-accent' : 'bg-primary'}`} style={{ width: `${progress * 100}%` }} />
                </View>
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-1.5">
                    <View className="size-2 rounded-full" style={{ backgroundColor: watching ? c.success : c.warning }} />
                    <Text className="text-xs text-brand-panel-fg">{watching ? 'Watching' : 'Paused'}</Text>
                  </View>
                  <Text className="text-xs tabular-nums text-brand-panel-fg">{phase === 'finishing' ? 'Done' : `${secondsLeft}s left`}</Text>
                </View>
              </View>
            ) : null}

            {phase === 'done' && earned ? (
              <View className="items-center gap-3 rounded-3xl border border-brand-panel-border bg-brand-panel px-6 py-8">
                <View className={`size-20 items-center justify-center rounded-full ${earned.paidNow ? 'bg-success-soft' : 'bg-warning-soft'}`}>
                  <Ionicons name={earned.paidNow ? 'checkmark' : 'time-outline'} size={44} color={earned.paidNow ? c.success : c.warning} />
                </View>
                <Text className="text-sm text-brand-panel-fg">{earned.paidNow ? 'You earned' : 'Held for a quick check'}</Text>
                <Text className="text-5xl font-extrabold tracking-tight text-white">+{formatPoints(earned.points)}</Text>
                {message ? <Text className="text-center text-sm text-brand-panel-fg">{message}</Text> : null}
                <View className="mt-1 rounded-full bg-white/5 px-3 py-1.5">
                  <Text className="text-xs text-brand-panel-fg">
                    Balance <Text className="font-semibold text-white">{formatPoints(earned.balance)}</Text>
                  </Text>
                </View>
                <View className="mt-3 w-full">
                  <Button variant="accent" icon="play-forward" onPress={onClose}>
                    Back to ads
                  </Button>
                </View>
              </View>
            ) : null}

            {phase === 'failed' ? (
              <View className="gap-4 rounded-3xl border border-brand-panel-border bg-brand-panel px-5 py-6">
                <View className="items-center">
                  <View className="size-14 items-center justify-center rounded-full bg-danger-soft">
                    <Ionicons name="alert" size={28} color={c.danger} />
                  </View>
                </View>
                <Notice message={message ?? 'Something went wrong'} />
                {cameraDenied ? (
                  <Button icon="settings-outline" onPress={() => void Linking.openSettings()}>
                    Allow the camera in Settings
                  </Button>
                ) : null}
                <Button variant="secondary" onPress={onClose}>
                  Back to ads
                </Button>
              </View>
            ) : null}
          </View>

          <View className="items-center px-6 pb-4 pt-3">
            {phase === 'finishing' ? (
              <View className="flex-row items-center gap-2">
                <ActivityIndicator color={c.primary} />
                <Text className="text-sm text-white">Checking your view…</Text>
              </View>
            ) : phase === 'playing' ? (
              <Text className="text-center text-xs text-brand-panel-muted">Keep your eyes on the screen to the end to earn {formatPoints(ad.reward_amount)}</Text>
            ) : null}
          </View>

          {/* Not watching: the whole screen goes dark until the viewer looks again (within 1 s, features/attention.ts) */}
          {dark ? (
            <View className="absolute inset-0 items-center justify-center gap-4 bg-black px-8">
              <View className="size-20 items-center justify-center rounded-full bg-white/10">
                <Ionicons name="eye-off-outline" size={40} color="#ffffff" />
              </View>
              <Text className="text-center text-xl font-semibold text-white">{AWAY_MESSAGES[reason ?? 'no_face']}</Text>
              <Text className="text-center text-sm text-brand-panel-fg">The ad is paused. It goes on as soon as you look at the screen.</Text>
            </View>
          ) : null}

          {/* The front camera, small in a corner so the viewer sees it's on (above the dark cover). Only while the ad runs. */}
          {checking && frontCamera ? (
            <View className="absolute bottom-20 right-4 h-28 w-20 overflow-hidden rounded-2xl border-2" style={{ borderColor: watching ? c.success : c.warning }}>
              <FaceCamera device={frontCamera} isActive={checking} onFaces={onFaces} onError={onCameraError} />
            </View>
          ) : null}
          {/* Development builds only: what the face check sees */}
          {__DEV__ && checking && debug ? (
            <View className="absolute bottom-20 right-28 rounded-lg bg-black/70 px-2 py-1">
              <Text className="font-mono text-[10px] leading-4 text-white">{debug}</Text>
            </View>
          ) : null}
        </SafeAreaView>
      </DarkTheme>
    </Modal>
  );
}
