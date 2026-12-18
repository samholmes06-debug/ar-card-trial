// Realism maths for the person in the room: how bright, what colour, which way the shadow falls.
// Pure functions so they can be tested without a phone (tests/real.test.mjs).

export function meterBox(feet, head, W, H) {
  const cx = (feet.x + head.x) / 2, h = Math.abs(head.y - feet.y) || 0.5, w = Math.max(0.25, h * 0.7);
  const x0 = Math.max(0, Math.floor((cx - w + 1) / 2 * W)), x1 = Math.min(W, Math.ceil((cx + w + 1) / 2 * W));
  const y0 = Math.max(0, Math.floor((Math.min(feet.y, head.y) - 0.1 + 1) / 2 * H)), y1 = Math.min(H, Math.ceil((Math.max(feet.y, head.y) + 0.1 + 1) / 2 * H));
  return [x0, y0, x1, y1];
}

export function meterAvg(px, W, H, [x0, y0, x1, y1]) {
  let n = 0; const s = [0, 0, 0];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; s[0] += px[i]; s[1] += px[i + 1]; s[2] += px[i + 2]; n++; }
  return n < 4 ? null : s.map(v => v / n / 255);
}

// The camera exposes so a normal room averages about 0.42 (mid grey on screen). A spot darker
// than that is a dim part of the room: darken the person to match. Colour: follow the spot's
// tint half way, so a white wall under a warm lamp warms them but a red wall doesn't paint them red.
export function meterLight(rgb) {
  const L = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  const kS = Math.min(1.12, Math.max(0.45, L / 0.42));
  const k = Math.pow(kS, 1.6);
  const col = rgb.map(v => L > 0.02 ? Math.min(1.18, Math.max(0.84, 0.5 + 0.5 * v / L)) : 1);
  return { k, col };
}

export function shadowPose(x, y, z) {
  const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
  const flat = Math.hypot(x, z), elev = Math.atan2(Math.max(0.05, y), Math.max(1e-3, flat));
  // shadow points away from the light; a low light throws a long shadow
  const rot = flat < 1e-3 ? 0 : Math.atan2(x, z);
  const len = Math.min(1.4, Math.max(0.3, 0.75 / Math.tan(elev)));
  return { rot, len };
}

export function shadowStrength(dirI, amb) { const r = dirI / (dirI + 3 * amb); return Math.min(0.55, Math.max(0.15, r * 0.7)); }

// Which side the room's light comes from, judged from the camera picture around the person:
// the brighter half of the room is the lamp side. x: -1 left .. 1 right, amt: 0 (even) .. 1.
export function sideLight(lumL, lumR) {
  const s = (lumR - lumL) / Math.max(1e-3, lumR + lumL);
  return { x: Math.max(-1, Math.min(1, s * 3)), amt: Math.max(0, Math.min(1, Math.abs(s) * 4)) };
}

// How strongly to light one side of the person: a strong lamp in a dark room (ratio of direct to
// ambient light) gives a clear side light, flat daylight almost none.
export function relightAmount(dirI, amb) {
  const r = dirI / Math.max(1e-3, dirI + 2 * amb);
  return Math.max(0.15, Math.min(1, (r - 0.1) * 1.6));
}

// How visible their body-shaped shadow should be. Real rooms: a ceiling light or daylight from a
// window gives no clear outline on the floor, only a soft pool round the feet; only a low, strong
// light (a floor lamp beside them) throws a recognisable, soft shadow. So the outline shadow
// shows only when the main light is low and clearly stronger than the room's ambient light.
export function castAmount(x, y, z, dirI, amb) {
  const l = Math.hypot(x, y, z) || 1, up = y / l;
  const low = Math.max(0, Math.min(1, (0.8 - up) / 0.45));
  return shadowStrength(dirI, amb) * low * 0.8;
}

// ---------- one light model for every room ----------
// No presets: every case (ceiling light, sun outside, backlit window, dark room, lamp beside them)
// goes through the same physics, fed by what the phone measures:
//   sh:   9 spherical-harmonic RGB coefficients of the room's light from every direction
//         (three.js order: 1, y, z, x, xy, yz, 3z²-1, xz, x²-y²), the soft "glow" part
//   dir:  direction TO the main light (world, y up), dirI its strength, dirCol its colour
//   view: direction from the person to the viewer (world, flat)
// It returns what the renderer needs: how dark and how soft each shadow is, which way the body
// shadow falls and how long it is, and how the person's front is lit compared with the floor.
const SHB = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274];
const SHA = [Math.PI, 2.094395, 2.094395, 2.094395, 0.785398, 0.785398, 0.785398, 0.785398, 0.785398];
// light arriving on a surface facing n (irradiance), from the SH glow alone
export function shIrr(sh, n) {
  const [x, y, z] = n, b = [1, y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y];
  const e = [0, 0, 0];
  for (let i = 0; i < 9; i++) { const k = SHB[i] * SHA[i] * b[i]; for (let c = 0; c < 3; c++) e[c] += sh[i][c] * k; }
  return e.map(v => Math.max(0, v));
}
const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// a normal, evenly lit room: light from above, a third as much bouncing up off the floor
export function roomSH(top = 1, bottom = 0.33) {
  const sh = Array.from({ length: 9 }, () => [0, 0, 0]);
  const c0 = 0.282095 * (bottom * 4 * Math.PI + (top - bottom) * 2 * Math.PI), c1 = (top - bottom) * 0.488603 * Math.PI;
  sh[0] = [c0, c0, c0]; sh[1] = [c1, c1, c1]; return sh;
}
let EVEN = 1;
const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function lightModel({ sh, dir, dirI = 0, dirCol = [1, 1, 1], view = [0, 0, 1], size = null }) {
  const l = Math.hypot(...dir) || 1, d = dir.map(v => v / l);
  const key = dirCol.map(c => c * dirI);                           // main light, as irradiance on a surface facing it
  // floor, with nobody standing on it
  const ambUp = shIrr(sh, [0, 1, 0]), keyUp = key.map(c => c * Math.max(0, d[1]));
  const floor = ambUp.map((v, i) => v + keyUp[i]), Lf = Math.max(1e-6, lum(floor));
  // the person's front, facing the viewer
  const vl = Math.hypot(...view) || 1, v = view.map(x => x / vl);
  const ambF = shIrr(sh, v), keyF = key.map(c => c * Math.max(0, d[0] * v[0] + d[1] * v[1] + d[2] * v[2]));
  const front = ambF.map((x, i) => x + keyF[i]), LF = lum(front);
  // brightness of their front relative to the floor (a camera exposes for the room, so this
  // ratio is what decides whether they look too bright or too dark against it). A vertical surface
  // in an even room gets half the light of the floor, and people's clothes are also darker than
  // most floors, so this is used relative to that even-room ratio, damped so a misreading can't
  // turn them black.
  const even = EVEN;
  const rel = clamp(Math.pow((LF / Lf) / even, 0.75), 0.2, 2.2);
  const tint = front.map(c => LF > 1e-6 ? clamp(c / LF, 0.75, 1.3) : 1);
  // shadows. Body shadow: the share of the floor's light that comes from the main light and is
  // blocked where the shadow lies. Ambient occlusion at the feet: a standing body hides roughly a
  // third of the glow arriving low across the floor near them.
  const keyShare = lum(keyUp) / Lf;
  const ambShare = lum(ambUp) / Lf;
  const elev = Math.asin(clamp(d[1], -1, 1));
  // how spread out the light is: a point-like sun gives crisp shadows, a ceiling panel or a
  // cloudy sky gives very soft ones. From the SH: how lopsided the glow is (band 1 vs band 0).
  const L0 = lum(sh[0]) || 1e-6, L1 = Math.hypot(lum(sh[1]), lum(sh[2]), lum(sh[3]));
  const lop = clamp(L1 / (L0 * 1.2), 0, 1);
  // the light's size (radius, radians), when the phone's picture of the room shows it; otherwise
  // assume an ordinary shaded or bounced room light, never a bare point
  const spread = size != null ? clamp(size, 0.02, 0.6) : dirI > 0 ? clamp(0.55 * (1 - keyShare) * (1 - keyShare) * (1 - 0.3 * lop), 0.2, 0.5) : 0.5;
  const castOp = elev > 0.05 ? clamp(keyShare * 0.95, 0, 0.9) : 0;
  const castLen = elev > 0.05 ? clamp(1 / Math.tan(elev), 0, 4) : 0;   // metres of shadow per metre of height
  const castRot = Math.hypot(d[0], d[2]) < 1e-3 ? 0 : Math.atan2(d[0], d[2]);
  const poolOp = clamp(0.38 * ambShare + 0.6 * keyShare * clamp(1 - castLen, 0, 1), 0, 0.75);
  // Floor shadows, split the way light really works (checked against true renders of a person in
  // 14 kinds of light): the room's glow is partly blocked all round the feet (a soft pool, strength
  // = the share of the floor's light that is glow), and the main light throws the body's shadow:
  // from a high light that is a patch right under them (the body seen from above), from a low one
  // a long outline. Both are as dark as the share of the floor's light that the main light gives.
  const ao = clamp(ambShare, 0, 1);
  const blob = elev > 0.05 ? castOp * (1 - smoothstep(0.7, 1.5, castLen)) : 0;
  const sil = castOp * smoothstep(0.2, 0.7, castLen);
  // light on one side of the body: how much of the front's light comes from the main light, and
  // from where (also backlight, which lights the edges)
  const sideAmt = clamp(lum(key) / Math.max(1e-6, LF + lum(key) * 0.25), 0, 1.4);
  return { rel, tint, castOp, castLen, castRot, spread, poolOp, ao, blob, sil, sideAmt, keyShare, ambShare, elev };
}
EVEN = 1; { const r = roomSH(), f = lum(shIrr(r, [0, 1, 0])), v = lum(shIrr(r, [0, 0, 1])); EVEN = v / f; }

// ---- relighting the filmed person, pixel by pixel ----
// Each bit of the person was lit by the sender's room. To light it by the viewer's room instead,
// multiply it by (viewer's light on that bit) / (sender's light on that bit), where "light on that
// bit" depends on which way it faces. Light from all directions is kept as 9 numbers per colour
// (spherical harmonics); the shader evaluates them for each pixel's facing.
const pre = sh => { const o = new Float32Array(27); for (let i = 0; i < 9; i++) for (let c = 0; c < 3; c++) o[i * 3 + c] = sh[i][c] * SHB[i] * SHA[i]; return o; };
// The viewer's room, scaled so the floor reads 1 (the camera exposes for the room), and so that in
// an evenly lit room the person comes out exactly as filmed.
export function viewerLight({ sh, dir = [0, 1, 0], dirI = 0, dirCol = [1, 1, 1] }) {
  const l = Math.hypot(...dir) || 1, d = dir.map(v => v / l);
  const floor = lum(shIrr(sh, [0, 1, 0])) + lum(dirCol) * dirI * Math.max(0, d[1]);
  const s = 1 / Math.max(1e-6, floor * EVEN);
  const o = pre(sh); for (let i = 0; i < 27; i++) o[i] *= s;
  return { sh: o, kDir: d, kCol: dirCol.map(c => c * dirI * s) };
}
// The sender's room, in the person's own frame (x right, y up, z towards the phone that filmed
// them). We don't measure it yet, so assume what most self-filmed clips have: an ordinary room with
// the main light (window or ceiling) in front of them and a little above. Scaled so the front of the
// person reads 1.
export function senderLight(top = 0.8, bottom = 0.28, key = 0.9, kd = [0.25, 0.5, 0.83]) {
  const sh = roomSH(top, bottom), l = Math.hypot(...kd), d = kd.map(v => v / l);
  // a soft key, folded into the harmonics (bands 0 and 1 carry a broad light)
  const b0 = key * 0.282095, b1 = key * 0.488603;
  for (let c = 0; c < 3; c++) { sh[0][c] += b0; sh[1][c] += b1 * d[1]; sh[2][c] += b1 * d[2]; sh[3][c] += b1 * d[0]; }
  const front = lum(shIrr(sh, [0, 0, 1])), o = pre(sh); for (let i = 0; i < 27; i++) o[i] /= Math.max(1e-6, front);
  return o;
}

// How the sender was filmed, measured on the phone from the full camera picture before it's sent,
// so a dim, backlit or colour-cast recording is evened out before it's lit by the viewer's room.
// px: RGBA bytes of a small frame (w x h), mask: person (0..255) for the same pixels.
// Returns a gain per channel for the person's colour (1,1,1 = leave alone).
// - colour: only from bright, nearly grey surfaces behind them (white walls, ceilings, bedding),
//   so a beige wall, wood or a blue sky isn't mistaken for coloured light. Too few: no change.
// - brightness: a window behind them or a dark room, when the person is also dark: lift (never darken).
const lin8 = v => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
const LUM = [0.2126, 0.7152, 0.0722];
export function senderFix(px, mask, w, h, P = { wb: 1.2 }) {
  const n = w * h, I = new Float32Array(n * 3), L = new Float32Array(n);
  let g = [0, 0, 0], ng = 0;
  for (let i = 0; i < n; i++) {
    const r = lin8(px[i * 4]), gg = lin8(px[i * 4 + 1]), b = lin8(px[i * 4 + 2]);
    I[i * 3] = r; I[i * 3 + 1] = gg; I[i * 3 + 2] = b; L[i] = LUM[0] * r + LUM[1] * gg + LUM[2] * b;
    if (Math.max(r, gg, b) < 0.97) { g[0] += r; g[1] += gg; g[2] += b; ng++; }
  }
  if (!ng) return { gain: [1, 1, 1] };
  const Lf = (LUM[0] * g[0] + LUM[1] * g[1] + LUM[2] * g[2]) / ng;
  // colour from grey-ish bright background
  const bg = []; for (let i = 0; i < n; i++) if (mask[i] < 128 && Math.max(I[i * 3], I[i * 3 + 1], I[i * 3 + 2]) < 0.97) bg.push(i);
  let wb = [1, 1, 1], cast = [1, 1, 1];
  if (bg.length > 20) {
    const ls = bg.map(i => L[i]).sort((a, b) => a - b), cut = ls[Math.floor(ls.length * 0.6)];
    let c = [0, 0, 0], k = 0;
    for (const i of bg) {
      if (L[i] < cut) continue;
      const G = Math.max(I[i * 3 + 1], 1e-5), lr = Math.log(Math.max(I[i * 3], 1e-5) / G), lb = Math.log(Math.max(I[i * 3 + 2], 1e-5) / G);
      if (Math.abs(lr) < 0.3 && Math.abs(lb) < 0.3) { c[0] += I[i * 3]; c[1] += I[i * 3 + 1]; c[2] += I[i * 3 + 2]; k++; }
    }
    if (k >= 0.12 * bg.length) {
      const cl = LUM[0] * c[0] + LUM[1] * c[1] + LUM[2] * c[2]; cast = c.map(v => v / cl);
      wb = cast.map(v => Math.pow(v, -P.wb)); const wl = LUM[0] * wb[0] + LUM[1] * wb[1] + LUM[2] * wb[2]; wb = wb.map(v => v / wl);
    }
  }
  // brightness: lift only when the picture says so (a window behind them, or a dark room) AND the
  // person really is dark; never darken. The second check stops a dark-clothed person in a normal
  // room being lifted, and a backlit face the phone already exposed well being over-lifted.
  let bl = 1; const pl = []; for (let i = 0; i < n; i++) if (mask[i] >= 128) pl.push(L[i]);
  if (pl.length > 20) {
    pl.sort((a, b) => a - b); const p90 = pl[Math.floor(pl.length * 0.9)], r = p90 / Math.max(Lf, 1e-4);
    const A = Math.max(r < 1 ? Math.pow(1 / r, 1.5) : 1, Lf < 0.15 ? Math.pow(0.15 / Math.max(Lf, 1e-4), 0.7) : 1);
    bl = Math.min(2.5, Math.max(1, Math.min(A, 0.6 / Math.max(p90, 1e-4))));
  }
  const ex = 1;
  const gain = wb.map(v => Math.min(3, Math.max(0.33, v * ex * bl)));
  return { gain, cast, ex, bl, L: Lf };
}
// several frames' answers into one: the middle value per channel (one odd frame can't swing it)
export function senderFixAll(list) {
  if (!list.length) return [1, 1, 1];
  return [0, 1, 2].map(c => { const v = list.map(g => g[c]).sort((a, b) => a - b); return +v[Math.floor(v.length / 2)].toFixed(3); });
}

// How grainy the room looks on screen: the camera's own noise, from a small patch of the camera
// picture read at full resolution. Split into small squares and take the calmest ones, so a carpet
// or wood grain isn't mistaken for noise. px: RGBA bytes (w x h). Returns the noise in 0..1 units.
export function noiseSigma(px, w, h, cell = 16) {
  const Lm = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) Lm[i] = (0.2126 * px[i * 4] + 0.7152 * px[i * 4 + 1] + 0.0722 * px[i * 4 + 2]) / 255;
  const sig = [];
  for (let y0 = 1; y0 + cell < h; y0 += cell) for (let x0 = 1; x0 + cell < w; x0 += cell) {
    let s = 0, s2 = 0, n = 0;
    for (let y = y0; y < y0 + cell - 1; y++) for (let x = x0; x < x0 + cell - 1; x++) {
      let m = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) m += Lm[(y + j) * w + x + i];
      const d = Lm[y * w + x] - m / 9; s += d; s2 += d * d; n++;
    }
    sig.push(Math.sqrt(Math.max(0, s2 / n - (s / n) ** 2)) / 0.943);
  }
  if (!sig.length) return null;
  sig.sort((a, b) => a - b);
  return sig[Math.floor(sig.length * 0.25)];   // the calmer quarter: noise, not texture
}
// the grain to add to the person so they match the room (the shader's grain setting)
export function grainFor(roomSigma, clipSigma = 0) {
  const s = Math.sqrt(Math.max(0, roomSigma * roomSigma - clipSigma * clipSigma));
  return Math.min(0.09, Math.max(0.006, s * 4.33));
}

// Voice level: quiet and loud senders should sound the same comfortable loudness. Level of the
// speech itself (the loudest third of 50 ms slices, so pauses don't count), brought to about
// -20 dBFS. A plain volume change (no compressor, which would lift the hiss between words), never
// more than x3, never so loud the peaks clip.
export function voiceGain(x, rate, target = -20) {
  const n = Math.max(1, Math.round(rate * 0.05)), lv = []; let peak = 0;
  for (let i = 0; i + n <= x.length; i += n) { let s = 0; for (let j = i; j < i + n; j++) { s += x[j] * x[j]; const a = Math.abs(x[j]); if (a > peak) peak = a; } lv.push(s / n); }
  if (lv.length < 10 || peak < 1e-4) return 1;
  lv.sort((a, b) => b - a); const top = lv.slice(0, Math.max(1, Math.floor(lv.length / 3)));
  const db = 10 * Math.log10(top.reduce((a, b) => a + b, 0) / top.length + 1e-12);
  const g = Math.pow(10, (target - db) / 20);
  return Math.max(0.4, Math.min(3, g, 0.95 / peak));
}
