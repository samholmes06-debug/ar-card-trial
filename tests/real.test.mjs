import assert from 'node:assert/strict';
import { meterBox, meterAvg, meterLight, shadowPose, shadowStrength } from '../real.js';

// a normally lit spot leaves the person as filmed
let r = meterLight([0.42, 0.42, 0.42]);
assert.ok(Math.abs(r.k - 1) < 0.01, 'mid grey spot keeps brightness');
assert.deepEqual(r.col.map(v => +v.toFixed(2)), [1, 1, 1]);
// a dim corner darkens them, but never to black
r = meterLight([0.12, 0.12, 0.12]);
assert.ok(r.k < 0.35 && r.k > 0.2, 'dim spot darkens: ' + r.k);
// a bright window does not blow them out
assert.ok(meterLight([0.95, 0.95, 0.95]).k <= 1.2);
// a warm lamp warms them, half way, within limits
r = meterLight([0.55, 0.42, 0.25]);
assert.ok(r.col[0] > 1 && r.col[2] < 1 && r.col[0] <= 1.18 && r.col[2] >= 0.84, 'warm tint ' + r.col);

// the box around the person on screen
const box = meterBox({ x: 0, y: -0.8 }, { x: 0, y: 0.2 }, 36, 64);
assert.ok(box[0] < 18 && box[2] > 18 && box[1] < box[3]);
const px = new Uint8Array(36 * 64 * 4).fill(100);
const a = meterAvg(px, 36, 64, box); assert.ok(Math.abs(a[0] - 100 / 255) < 1e-6);
assert.equal(meterAvg(px, 36, 64, [0, 0, 1, 1]), null, 'too small a box gives nothing');

// shadow falls away from the light: light from +x throws the shadow to -x
let p = shadowPose(1, 1, 0); // light up and to the right
const sx = -Math.sin(p.rot), sz = -Math.cos(p.rot);
assert.ok(sx < -0.99 && Math.abs(sz) < 0.01, 'shadow to -x');
// high light = short shadow, low light = long shadow
assert.ok(shadowPose(0.1, 1, 0).len < shadowPose(1, 0.3, 0).len);
assert.ok(shadowPose(0, 1, 0).len >= 0.3 && shadowPose(1, 0.01, 0).len <= 1.4);
// strong direct light = darker shadow; soft ambient only = faint
assert.ok(shadowStrength(5, 0.2) > shadowStrength(0.2, 0.5));
console.log('real tests passed');

import { sideLight, relightAmount } from '../real.js';
{
  const a = sideLight(0.2, 0.6); assert.ok(a.x > 0.9 && a.amt > 0.9, 'bright right half = light from the right');
  const b = sideLight(0.5, 0.5); assert.ok(Math.abs(b.x) < 1e-6 && b.amt === 0, 'even room = no side light');
  const c = sideLight(0.42, 0.38); assert.ok(c.x < 0 && c.x > -0.3, 'slightly brighter left = gentle left light');
  assert.ok(relightAmount(3, 0.2) > relightAmount(1, 1), 'lamp in a dark room lights one side more than flat light');
  assert.ok(relightAmount(0, 1) >= 0.15 && relightAmount(100, 0) <= 1, 'kept within range');
  console.log('relight helpers ok');
}

import { castAmount } from '../real.js';
{
  assert.equal(castAmount(0, 1, 0, 5, 0.2), 0, 'ceiling light: no body-shaped shadow');
  assert.ok(castAmount(0.2, 0.9, 0.2, 5, 0.2) < 0.05, 'mostly overhead: almost none');
  assert.ok(castAmount(1, 0.3, 0.2, 5, 0.2) > 0.25, 'low lamp beside them: a soft shadow');
  assert.ok(castAmount(1, 0.3, 0.2, 0.2, 2) < castAmount(1, 0.3, 0.2, 5, 0.2), 'flat ambient light: weaker');
  console.log('cast amount ok');
}
