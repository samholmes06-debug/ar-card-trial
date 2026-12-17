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
