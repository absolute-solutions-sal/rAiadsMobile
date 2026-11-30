// Self-check of the attention rule: node --experimental-strip-types src/features/attentionRule.check.mts
import assert from 'node:assert/strict';
import { decide, type Frame } from './attentionRule.ts';

const frames = (from: number, to: number, every: number, ok: (t: number) => boolean): Frame[] => {
  const out: Frame[] = [];
  for (let t = from; t <= to; t += every) out.push({ t, ok: ok(t), why: ok(t) ? null : 'eyes_closed_or_turned' });
  return out;
};

// Watching steadily at 10 fps
assert.equal(decide(frames(0, 3000, 100, () => true), 3000, true).watching, true);
// Turned away at 2000 ms: still watching at 2400 (not enough bad yet), away by 2900 (< 1 s after turning)
const turned = frames(0, 3000, 100, (t) => t < 2000);
assert.equal(decide(turned.filter((f) => f.t <= 2400), 2400, true).watching, true);
assert.equal(decide(turned.filter((f) => f.t <= 2900), 2900, true).watching, false);
// One bad frame or a blink (2 bad frames) never darkens
assert.equal(decide(frames(0, 3000, 100, (t) => t !== 2500 && t !== 2600), 3000, true).watching, true);
// No face reported at all for 1.6 s (detector silent): away
assert.equal(decide(frames(0, 1000, 100, () => true), 2600, true).watching, false);
// Slow detection (3 fps) while watching: never away
assert.equal(decide(frames(0, 3000, 333, () => true), 3200, true).watching, true);
// Back: 0.3 s of good frames after being away
const backAgain = [...frames(0, 1000, 100, () => false), ...frames(1100, 1400, 100, () => true)];
assert.equal(decide(backAgain, 1400, false).watching, true);
assert.equal(decide(backAgain.filter((f) => f.t <= 1200), 1200, false).watching, false);
console.log('attention rule: all checks passed');
