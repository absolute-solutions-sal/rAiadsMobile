// Is the viewer watching? (product owner's rule, Nov 2026) The front camera's faces come from Google ML Kit on the
// phone (react-native-vision-camera-face-detector); nothing is recorded or sent. The rule itself is in attentionRule.ts:
// turning away pauses within ~1 s (80% bad frames in the last second, or no face for 1.5 s); single bad frames, blinks
// and gaps don't. Leaving the app pauses at once.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { Face } from 'react-native-vision-camera-face-detector';
import { RULE, decide, judgeFaces, type Frame, type FrameReason } from './attentionRule';

export type AttentionReason = FrameReason | 'app_left' | null;
const TICK_MS = 100;

// Feed it every detection result (onFaces); `watching` and `reason` follow attentionRule.decide()
export function useAttention(enabled: boolean) {
  const [watching, setWatching] = useState(false);
  const [reason, setReason] = useState<AttentionReason>('no_face');
  const [debug, setDebug] = useState<string | null>(null);
  const frames = useRef<Frame[]>([]);
  const lastFace = useRef<Face | null>(null);
  const appActive = useRef(AppState.currentState === 'active');

  const onFaces = useCallback((faces: Face[]) => {
    const now = Date.now();
    if (__DEV__) lastFace.current = faces[0] ?? null;
    frames.current.push(judgeFaces(faces, now));
    // Keep only what the rule looks at
    while (frames.current.length && now - frames.current[0].t > RULE.SILENT_MS + RULE.WINDOW_MS) frames.current.shift();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      appActive.current = state === 'active';
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let was = false;
    const timer = setInterval(() => {
      const next = appActive.current ? decide(frames.current, Date.now(), was) : { watching: false, why: 'app_left' as const };
      was = next.watching;
      setWatching(next.watching);
      setReason(next.why);
      // Development builds only: detection speed and the last face's numbers, shown under the camera preview
      if (__DEV__) {
        const now = Date.now();
        const fps = frames.current.filter((f) => now - f.t <= 1000).length;
        const f = lastFace.current;
        const eye = (p: number | undefined) => (p === undefined ? '-' : p.toFixed(1));
        setDebug(
          f
            ? `${fps} fps\nturn ${Math.round(f.yawAngle)}°\ntilt ${Math.round(f.pitchAngle)}°\neyes ${eye(f.leftEyeOpenProbability)}/${eye(f.rightEyeOpenProbability)}`
            : `${fps} fps\nno face`,
        );
      }
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [enabled]);

  return { watching, reason, onFaces, debug };
}

export const AWAY_MESSAGES: Record<Exclude<AttentionReason, null>, string> = {
  no_face: 'Look at the screen to continue',
  eyes_closed_or_turned: 'Keep your eyes on the screen to continue',
  app_left: 'Come back to the app to continue',
};
