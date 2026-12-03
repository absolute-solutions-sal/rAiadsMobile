// One view of one ad, start to reward (moved out of the old AdPlayer, 2026-12-03, for the TikTok-style feed). The app is
// never trusted: the server starts the clock (start) and the view only counts once its required time has passed
// (complete). The video has no controls, so it can't be skipped forward. The attention check (front camera,
// features/attention.ts) pauses it while the viewer looks away.
// Leaving (swiping to another ad, closing): the component unmounts, nothing is sent, NO reward; the ad stays unwatched
// and starts again from the beginning next time (a new server session replaces the old one).
import { useEventListener } from 'expo';
import { useVideoPlayer } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { useCameraDevice, useCameraPermission } from 'react-native-vision-camera';
import { useAttention } from '@/features/attention';
import { newIdempotencyKey, useCompleteView, useStartView } from '@/features/viewer';
import { ApiError, errorMessage } from '@/lib/api';
import { MAIN_API_URL } from '@/lib/config';
import type { WatchAd } from '@/types/api';

export type WatchPhase = 'starting' | 'playing' | 'finishing' | 'done' | 'failed';
export interface Earned {
  points: string;
  paidNow: boolean;
  balance: string;
}

export function useWatchSession(ad: WatchAd, onEarned?: (earned: Earned) => void) {
  const start = useStartView();
  const complete = useCompleteView();
  const [phase, setPhase] = useState<WatchPhase>('starting');
  const [message, setMessage] = useState<string | null>(null);
  const [cameraDenied, setCameraDenied] = useState(false);
  const [earned, setEarned] = useState<Earned | null>(null);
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
    p.timeUpdateEventInterval = 0.25;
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
    // Asked once when the ad opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 1. Camera ready: the server starts the view, then the video loads (it plays only while the viewer watches)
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

  // Watching -> play; not watching -> pause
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
          const result = { points: data.earned, paidNow: data.paid_now, balance: data.earnings_balance };
          setEarned(result);
          setMessage(data.message);
          setPhase('done');
          onEarned?.(result);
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

  const total = Math.max(1, ad.duration_seconds);
  return {
    phase,
    message,
    cameraDenied,
    earned,
    player,
    watching,
    reason,
    debug,
    checking,
    frontCamera,
    onFaces,
    onCameraError,
    progress: Math.min(1, position / total),
    secondsLeft: Math.max(0, Math.ceil(total - position)),
    dark: phase === 'playing' && !watching,
    showVideo: phase === 'playing' || phase === 'finishing',
  };
}
