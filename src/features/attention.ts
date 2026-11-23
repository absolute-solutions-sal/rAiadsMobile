// Is the viewer watching? (product owner's rule, Nov 2026) The front camera's faces come from Google ML Kit on the
// phone (react-native-vision-camera-face-detector); nothing is recorded or sent. "Watching" = a face big enough, eyes
// open and turned to the screen. Not watching -> the screen goes dark and the video pauses; watching again -> it
// resumes. Both switches happen in under 1 second (AWAY_MS / BACK_MS plus ~100 ms of detection).
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { Face } from 'react-native-vision-camera-face-detector';

const EYES_OPEN = 0.3; // ML Kit's chance (0 to 1) that an eye is open; below this the eyes count as closed
const MAX_YAW = 30; // degrees the head may turn left or right
const MAX_PITCH = 25; // degrees it may tilt up or down
const AWAY_MS = 600; // not watching this long -> dark and paused
const BACK_MS = 200; // watching this long -> resume (so a single frame doesn't flicker it back)
const TICK_MS = 100;

export function isWatching(face: Face): boolean {
  const left = face.leftEyeOpenProbability;
  const right = face.rightEyeOpenProbability;
  // Unknown eye state (classification not ready) counts as open; both eyes closed doesn't
  const eyesOpen = left === undefined || right === undefined || left >= EYES_OPEN || right >= EYES_OPEN;
  return eyesOpen && Math.abs(face.yawAngle) <= MAX_YAW && Math.abs(face.pitchAngle) <= MAX_PITCH;
}

// The biggest face is the viewer's; the others are ignored
function mainFace(faces: Face[]): Face | null {
  let best: Face | null = null;
  for (const face of faces) if (!best || face.bounds.width * face.bounds.height > best.bounds.width * best.bounds.height) best = face;
  return best;
}

export type AttentionReason = 'no_face' | 'eyes_closed_or_turned' | 'app_left' | null;

// Feed it every detection result (onFaces). `watching` flips within 1 s; it also turns false when the detector goes
// quiet (camera stopped) or the app leaves the screen.
export function useAttention(enabled: boolean) {
  const [watching, setWatching] = useState(false);
  const [reason, setReason] = useState<AttentionReason>('no_face');
  const lastGood = useRef(0);
  const goodSince = useRef<number | null>(null);
  const lastReason = useRef<AttentionReason>('no_face');
  const appActive = useRef(AppState.currentState === 'active');

  const onFaces = useCallback((faces: Face[]) => {
    const face = mainFace(faces);
    const ok = face !== null && isWatching(face);
    const now = Date.now();
    if (ok) {
      lastGood.current = now;
      goodSince.current ??= now;
    } else {
      goodSince.current = null;
      lastReason.current = face ? 'eyes_closed_or_turned' : 'no_face';
    }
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
      const now = Date.now();
      let next: boolean;
      let why: AttentionReason;
      if (!appActive.current) {
        next = false;
        why = 'app_left';
      } else if (was) {
        // Away: no good frame for AWAY_MS (also covers a camera that stopped sending)
        next = now - lastGood.current <= AWAY_MS;
        why = next ? null : lastReason.current;
      } else {
        next = goodSince.current !== null && now - goodSince.current >= BACK_MS && now - lastGood.current <= TICK_MS * 3;
        why = next ? null : lastReason.current;
      }
      was = next;
      setWatching(next);
      setReason(why);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [enabled]);

  return { watching, reason, onFaces };
}

export const AWAY_MESSAGES: Record<Exclude<AttentionReason, null>, string> = {
  no_face: 'Look at the screen to continue',
  eyes_closed_or_turned: 'Keep your eyes on the screen to continue',
  app_left: 'Come back to the app to continue',
};
