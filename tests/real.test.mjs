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

import { lightModel, shIrr, roomSH } from '../real.js';
{
  const flat = v => Array.from({ length: 9 }, (_, i) => i === 0 ? [v, v, v] : [0, 0, 0]);
  // a normal evenly lit room: no body shadow, gentle pool, person as filmed
  const e = lightModel({ sh: roomSH(), dir: [0, 1, 0], dirI: 0 });
  assert.equal(e.castOp, 0); assert.ok(e.poolOp > 0.25 && e.poolOp < 0.45, 'even light: soft pool ' + e.poolOp);
  assert.ok(Math.abs(e.rel - 1) < 0.05, 'even light: person as filmed ' + e.rel);
  // ceiling light straight above: shadow has no length (it's the pool), front darker than floor
  const c = lightModel({ sh: flat(0.3), dir: [0, 1, 0], dirI: 3 });
  assert.ok(c.castLen < 0.01); assert.ok(c.poolOp > e.poolOp, 'ceiling light: darker pool');
  assert.ok(c.rel < 0.9, 'ceiling light: front of a standing person is darker ' + c.rel);
  // low sun behind the viewer: long crisp shadow away from viewer, bright front
  const s = lightModel({ sh: flat(0.3), dir: [0, 0.35, 1], dirI: 6, size: 0.01 });
  assert.ok(s.castLen > 2 && s.castOp > 0.6 && s.spread < 0.1, 'low sun: long dark crisp shadow');
  assert.ok(s.rel > 1.1, 'sun on their front: brighter ' + s.rel);
  assert.ok(lightModel({ sh: flat(0.3), dir: [0, 0.35, 1], dirI: 6 }).spread >= 0.2, 'unknown light size: soft, never a bare point');
  assert.ok(c.blob > 0.5 && c.sil < 0.05 && s.sil > 0.5 && s.blob < 0.05, 'high light: patch under them; low light: outline');
  // backlit (window behind them): dark front, shadow towards the viewer
  const b = lightModel({ sh: flat(0.3), dir: [0, 0.4, -1], dirI: 6 });
  assert.ok(b.rel < 0.75, 'backlit: darker front ' + b.rel);
  assert.ok(Math.abs(Math.abs(b.castRot) - Math.PI) < 0.01, 'backlit: shadow towards viewer');
  assert.ok(shIrr(flat(1), [0, 1, 0])[0] > 0, 'irradiance positive');
  console.log('light model ok');
}
{
  const { viewerLight, senderLight, roomSH } = await import('../real.js');
  const ev = (o, n) => { const [x, y, z] = n, b = [1, y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y]; let s = 0; for (let i = 0; i < 9; i++) s += o[i * 3 + 1] * b[i]; return s; };
  const v = viewerLight({ sh: roomSH() });
  assert.ok(Math.abs(ev(v.sh, [0, 0, 1]) - 1) < 0.02, 'even room: front of person unchanged');
  assert.ok(Math.abs(ev(senderLight(), [0, 0, 1]) - 1) < 0.02, 'sender front reads 1');
  console.log('relight light ok');
}

// how the sender was filmed: a small frame with a person in the middle
{
  const { senderFix, senderFixAll } = await import('../real.js');
  const frame = (bg, body) => {
    const w = 32, h = 48, px = new Uint8Array(w * h * 4), m = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i, p = i > 11 && i < 20 && j > 8 && j < 44, c = p ? body(i, j) : bg;
      px.set([...c, 255], k * 4); m[k] = p ? 255 : 0;
    }
    return [px, m, w, h];
  };
  const face = () => [200, 160, 140];
  let r = senderFix(...frame([118, 118, 118], face));
  assert.ok(r.gain.every(v => Math.abs(v - 1) < 0.08), 'grey room, normal light: left alone ' + r.gain);
  r = senderFix(...frame([128, 118, 104], face));       // white wall under a warm lamp (after the phone's own white balance)
  assert.ok(r.gain[2] > r.gain[0] * 1.1, 'warm cast taken out ' + r.gain);
  r = senderFix(...frame([190, 160, 110], face));       // beige wall: too coloured to be light, no change
  assert.ok(Math.abs(r.gain[2] / r.gain[0] - 1) < 0.05, 'beige wall not mistaken for warm light ' + r.gain);
  r = senderFix(...frame([250, 250, 250].map(v => v - 20), () => [40, 32, 28]));   // window behind them
  assert.ok(r.bl > 1.5, 'backlit lifted ' + r.bl);
  r = senderFix(...frame([40, 40, 40], () => [70, 55, 48]));   // dim room
  assert.ok(r.bl > 1.3 && r.bl <= 2.5, 'dim room lifted ' + r.bl);
  r = senderFix(...frame([230, 230, 230], face));       // bright white room: never darkened
  assert.ok(r.gain.every(v => v >= 0.92), 'bright room not darkened ' + r.gain);
  assert.deepEqual(senderFixAll([[1, 1, 1], [1.2, 1, 0.9], [5, 1, 1]]), [1.2, 1, 1]);
  console.log('sender light fix ok');
}

// room grain: noise is found, wood-like texture isn't counted as noise
{
  const { noiseSigma, grainFor } = await import('../real.js');
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const gauss = () => { let s = 0; for (let i = 0; i < 12; i++) s += rnd(); return s - 6; };
  const img = (sigma, tex) => { const w = 64, h = 64, px = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 120 + (tex && x < 32 ? 40 * Math.sin(y * 1.3) : 0) + gauss() * sigma * 255; px.set([v, v, v, 255].map(c => Math.max(0, Math.min(255, c))), (y * w + x) * 4); } return [px, w, h]; };
  for (const s of [0.004, 0.015, 0.03]) { const e = noiseSigma(...img(s, false)); assert.ok(Math.abs(e - s) < 0.003 + s * 0.2, `noise ${s} read as ${e}`); }
  const e = noiseSigma(...img(0.01, true)); assert.ok(e < 0.016, 'stripes on half the patch not read as noise ' + e);
  assert.ok(grainFor(0.02) > grainFor(0.005) && grainFor(0.003, 0.004) === 0.006);
  console.log('room grain ok');
}

// voice level
{
  const { voiceGain } = await import('../real.js');
  const sr = 16000, talk = amp => { const x = new Float32Array(sr * 4); for (let i = 0; i < x.length; i++) { const on = Math.floor(i / (sr * 0.4)) % 2 === 0; x[i] = on ? amp * Math.sin(i * 0.07) * (0.6 + 0.4 * Math.sin(i * 0.003)) : 0.001 * Math.sin(i); } return x; };
  const lvl = (x, g) => { let s = 0, n = 0; for (const v of x) if (Math.abs(v) > 0.01) { s += (v * g) ** 2; n++; } return 10 * Math.log10(s / n); };
  const q = talk(0.03), l = talk(0.3);
  const gq = voiceGain(q, sr), gl = voiceGain(l, sr);
  assert.ok(gq > 2 && gq <= 3, 'quiet voice lifted ' + gq);
  assert.ok(gl < 1, 'loud voice lowered ' + gl);
  assert.ok(Math.abs(lvl(l, gl) - (-20)) < 3, 'loud brought near -20 dB ' + lvl(l, gl));
  assert.ok(voiceGain(talk(0.9), sr) * 0.9 <= 0.95, 'never clips');
  console.log('voice level ok');
}
