// Plays one ad full screen and earns its points. The app is never trusted: the server starts the clock (start), and the
// view only counts once its required time has passed (complete). The video has no controls, so it can't be skipped.
// If the video ends a moment before the server's clock, the app waits the seconds the server says and tries again.
import { Ionicons } from '@expo/vector-icons';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { newIdempotencyKey, useCompleteView, useStartView } from '@/features/viewer';
import { ApiError, errorMessage } from '@/lib/api';
import { MAIN_API_URL } from '@/lib/config';
import { formatPoints } from '@/lib/format';
import type { WatchAd } from '@/types/api';
import { Button, Notice } from './ui';

type Phase = 'starting' | 'playing' | 'finishing' | 'done' | 'failed';

export default function AdPlayer({ ad, onClose }: { ad: WatchAd; onClose: () => void }) {
  const start = useStartView();
  const complete = useCompleteView();
  const [phase, setPhase] = useState<Phase>('starting');
  const [message, setMessage] = useState<string | null>(null);
  const [earned, setEarned] = useState<{ points: string; paidNow: boolean } | null>(null);
  const session = useRef<{ id: string; key: string } | null>(null);
  const retried = useRef(false);

  const player = useVideoPlayer(null, (p) => {
    p.loop = false;
  });

  // 1. The server starts the view, then the video plays
  useEffect(() => {
    start.mutate(ad.id, {
      onSuccess: (data) => {
        session.current = { id: data.session_id, key: newIdempotencyKey() };
        void player.replaceAsync({ uri: `${MAIN_API_URL}${data.ad.video_src}` }).then(() => {
          player.play();
          setPhase('playing');
        });
      },
      onError: (error) => {
        setMessage(errorMessage(error));
        setPhase('failed');
      },
    });
    // Runs once per opened ad
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ad.id]);

  // 2. The video ended: the server checks its clock and pays
  function finish() {
    const current = session.current;
    if (!current) return;
    setPhase('finishing');
    complete.mutate(
      { sessionId: current.id, key: current.key },
      {
        onSuccess: (data) => {
          setEarned({ points: data.earned, paidNow: data.paid_now });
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
          setMessage(errorMessage(error));
          setPhase('failed');
        },
      },
    );
  }

  useEventListener(player, 'playToEnd', finish);
  useEventListener(player, 'statusChange', ({ status, error }) => {
    if (status === 'error') {
      setMessage(error?.message ? `The video couldn't play: ${error.message}` : "The video couldn't play");
      setPhase('failed');
    }
  });

  return (
    // No way out while the ad runs (product owner's rule): no close button, and the phone's Back button is ignored until
    // the result shows (done or failed), where "Back to ads" closes it.
    <Modal visible animationType="slide" onRequestClose={phase === 'done' || phase === 'failed' ? onClose : () => undefined} statusBarTranslucent>
      <SafeAreaView className="flex-1 bg-black">
        <View className="px-4 py-2">
          <Text numberOfLines={1} className="text-base font-semibold text-white">
            {ad.title}
          </Text>
          <Text className="text-xs text-white/70">
            {ad.company_name} · {formatPoints(ad.reward_amount)}
          </Text>
        </View>

        <View className="flex-1 items-center justify-center">
          {phase === 'playing' || phase === 'finishing' ? (
            <VideoView player={player} nativeControls={false} contentFit="contain" style={{ width: '100%', height: '100%' }} />
          ) : phase === 'starting' ? (
            <ActivityIndicator color="#ffffff" size="large" />
          ) : null}

          {phase === 'done' && earned ? (
            <View className="w-full items-center gap-3 px-6">
              <Ionicons name={earned.paidNow ? 'checkmark-circle' : 'time'} size={64} color={earned.paidNow ? '#22c55e' : '#fbbf24'} />
              <Text className="text-3xl font-extrabold text-white">+{formatPoints(earned.points)}</Text>
              {message ? <Text className="text-center text-sm text-white/80">{message}</Text> : null}
              <View className="mt-4 w-full">
                <Button onPress={onClose}>Back to ads</Button>
              </View>
            </View>
          ) : null}

          {phase === 'failed' ? (
            <View className="w-full gap-4 px-6">
              <Notice message={message ?? 'Something went wrong'} />
              <Button variant="secondary" onPress={onClose}>
                Back to ads
              </Button>
            </View>
          ) : null}
        </View>

        {phase === 'finishing' ? (
          <View className="flex-row items-center justify-center gap-2 py-4">
            <ActivityIndicator color="#ffffff" />
            <Text className="text-sm text-white">Checking your view…</Text>
          </View>
        ) : phase === 'playing' ? (
          <Text className="py-4 text-center text-xs text-white/60">Watch to the end to earn {formatPoints(ad.reward_amount)}</Text>
        ) : null}
      </SafeAreaView>
    </Modal>
  );
}
