// The attention rule, kept pure (no React) so it can be checked on its own (attentionRule.check.mts).
// Product owner (2026-11-25): turning the face away must pause the video within ~1 s, but single bad frames, blinks or
// gaps in the camera's results must not flicker the screen.
import type { Face } from 'react-native-vision-camera-face-detector';

export const RULE = {
  EYES_CLOSED: 0.2, // ML Kit's eye-open chance; BOTH eyes under this = eyes closed
  MAX_YAW: 25, // degrees left / right; more = turned away
  MAX_PITCH: 30, // degrees up / down (people look slightly down at a phone)
  WINDOW_MS: 1000, // judged on the last second of frames
  AWAY_RATIO: 0.8, // this share of bad frames in the window -> away
  MIN_FRAMES: 3, // fewer frames than this in the window can't decide "away" by ratio...
  SILENT_MS: 1500, // ...but no frame at all for this long (no face found, camera stalled) is away
  BACK_MS: 300, // good frames only for this long -> watching again
};

export type FrameReason = 'no_face' | 'eyes_closed_or_turned';
export interface Frame {
  t: number;
  ok: boolean;
  why: FrameReason | null;
}

export function isWatching(face: Face): boolean {
  const l = face.leftEyeOpenProbability;
  const r = face.rightEyeOpenProbability;
  const eyesClosed = l !== undefined && r !== undefined && l < RULE.EYES_CLOSED && r < RULE.EYES_CLOSED;
  return !eyesClosed && Math.abs(face.yawAngle) <= RULE.MAX_YAW && Math.abs(face.pitchAngle) <= RULE.MAX_PITCH;
}

// The biggest face is the viewer's; the others are ignored
export function judgeFaces(faces: Face[], t: number): Frame {
  let face: Face | null = null;
  for (const f of faces) if (!face || f.bounds.width * f.bounds.height > face.bounds.width * face.bounds.height) face = f;
  if (!face) return { t, ok: false, why: 'no_face' };
  const ok = isWatching(face);
  return { t, ok, why: ok ? null : 'eyes_closed_or_turned' };
}

// Watching or not now, from the recent frames (oldest first) and the current state
export function decide(frames: Frame[], now: number, was: boolean): { watching: boolean; why: FrameReason | null } {
  const recent = frames.filter((f) => now - f.t <= RULE.WINDOW_MS);
  const last = frames[frames.length - 1];
  const lastBad = [...recent].reverse().find((f) => !f.ok)?.why ?? 'no_face';
  // Nothing from the camera for a while: no face in view (some detectors only report faces) or the camera stalled
  if (!last || now - last.t > RULE.SILENT_MS) return { watching: false, why: 'no_face' };
  if (was) {
    if (recent.length < RULE.MIN_FRAMES) return { watching: true, why: null };
    const bad = recent.filter((f) => !f.ok).length;
    return bad / recent.length >= RULE.AWAY_RATIO ? { watching: false, why: lastBad } : { watching: true, why: null };
  }
  // Back: every frame of the last BACK_MS is good, and there are some
  const back = frames.filter((f) => now - f.t <= RULE.BACK_MS);
  return back.length >= 2 && back.every((f) => f.ok) ? { watching: true, why: null } : { watching: false, why: lastBad };
}
