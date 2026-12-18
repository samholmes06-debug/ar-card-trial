// Where can a person stand? Pure logic (no WebXR), so it can be tested on a computer
// with a pretend room. app.js gathers the measurements from the phone and asks here.

export const RULES = {
  floorTol: 0.1,      // a spot more than 10cm (rugs are up to ~4cm) above the lowest floor seen is a sofa, a step, a toy...
  minCamH: 0.6,       // the phone is at least 60cm above the floor (standing or sitting)
  minDist: 0.9,       // closer than this and they'd be in your face
  maxDist: 5,         // further than this and they look tiny and the floor gets unreliable (a far corner is often the only open floor)
  sideTol: 0.06,      // the patch around the spot must be flat to within 6cm
  blockTol: 0.08,     // something more than 8cm (+2.5cm per metre) in front of where they'd be = in the way
  blockFrac: 0.12,    // more than 12% of their body blocked = not a clear spot
  radius: 0.24,       // half a person's width, roughly
  frontGap: 0.8,      // a surface this much nearer than their body is furniture IN FRONT of them (they stand behind it, partly hidden), not in their spot. Less than this could be furniture they'd be standing inside, so it counts as blocked.
  hiddenMax: 0.5,     // but if it hides more than half of the upper body they'd be mostly out of sight
};

// Points to check with the depth camera: a column the size of the person (and the
// envelope's spot at their feet), as seen from the phone.
export function bodyPoints(spot, cam, height) {
  const dx = cam.x - spot.x, dz = cam.z - spot.z, d = Math.hypot(dx, dz) || 1;
  const fx = dx / d, fz = dz / d;            // towards the phone
  const sx = -fz, sz = fx;                   // sideways
  const pts = [], H = Math.min(height, 1.9), r = RULES.radius;
  for (const yk of [0.03, 0.12, 0.3, 0.5, 0.7, 0.88]) {
    for (const s of [-1, -0.5, 0, 0.5, 1]) {
      pts.push({ x: spot.x + sx * s * r, y: spot.y + Math.max(0.04, yk * H), z: spot.z + sz * s * r, w: yk < 0.2 ? 1.5 : 1, hi: yk >= 0.5 });
    }
  }
  // just behind them: so their back isn't inside a wall or a cupboard
  for (const yk of [0.03, 0.1, 0.3, 0.55, 0.8]) for (const s of [-0.5, 0.5]) pts.push({ x: spot.x - fx * 0.3 + sx * s * r, y: spot.y + Math.max(0.04, yk * H), z: spot.z - fz * 0.3 + sz * s * r, w: 2 });
  // the envelope lands a little in front and to one side of their feet
  for (const s of [-0.36, -0.2]) pts.push({ x: spot.x + fx * 0.36 + sx * s, y: spot.y + 0.03, z: spot.z + fz * 0.36 + sz * s, w: 1.5 });
  return pts;
}

// in: { spot:{x,y,z}, upY, cam:{x,y,z}, floorY, sides:[{y,upY}|null], samples:[{exp,real}|null], inPlane:true|false|null }
// out: { ok, why, blocked }
export function judgeSpot(i) {
  const R = RULES;
  if (i.upY < 0.9) return { ok: false, why: 'wall' };
  if (i.floorY != null && i.spot.y > i.floorY + R.floorTol) return { ok: false, why: 'raised' };
  if (i.cam.y - i.spot.y < R.minCamH) return { ok: false, why: 'raised' };
  const d = Math.hypot(i.cam.x - i.spot.x, i.cam.z - i.spot.z);
  if (d < R.minDist) return { ok: false, why: 'close' };
  if (d > R.maxDist) return { ok: false, why: 'far' };
  let blocked = null;
  const ss = (i.samples || []).filter(Boolean);
  // A depth reading of 0 means "the depth camera couldn't tell" (dark rooms, blank walls, a phone
  // that has barely moved). That must never count as "clear": only readings that came back count.
  let all = 0, bad = 0, valid = 0, validW = 0, hiW = 0, hiFront = 0;
  for (const s of ss) {
    const w = s.w || 1; all += w;
    if (s.real > 0) {
      valid++; validW += w; if (s.hi) hiW += w;
      const short = s.exp - s.real, tol = R.blockTol + 0.025 * s.exp;   // the depth camera gets less sure further away
      if (short > R.frontGap + 0.03 * s.exp) { if (s.hi) hiFront += w; }   // furniture well in front of them: they stand behind it
      else if (short > tol) bad += w;                                     // something in the column where they'd stand
    }
  }
  if (valid >= 8 && validW >= 0.6 * all) {
    // depth camera: is anything real where they'd stand, or between you and them?
    blocked = bad / validW;
    if (blocked > R.blockFrac) return { ok: false, why: 'blocked', blocked };
    if (hiW > 0 && hiFront / hiW > R.hiddenMax) return { ok: false, why: 'blocked', blocked };   // mostly hidden behind something
  } else if (i.sides && i.sides.length) {
    // no depth camera: the floor all round the spot must be the same flat floor
    for (const s of i.sides) if (!s || s.upY < 0.9 || Math.abs(s.y - i.spot.y) > R.sideTol) return { ok: false, why: 'blocked' };
  } else if (i.inPlane == null) {
    // nothing could check this spot (no usable depth, no floor shape found): we only have a guess
    // at the floor's height, so don't claim there's a floor here. The person can still tap
    // "Put them here anyway".
    return { ok: false, why: 'unseen' };
  }
  if (i.inPlane === false) return { ok: false, why: 'edge' };
  return { ok: true, why: 'ok', blocked };
}

export const SAY = {
  find: 'Point your phone at a clear bit of floor',
  wall: 'Point down at the floor',
  raised: 'That’s not the floor. Aim at the floor',
  close: 'A bit further away',
  far: 'Come a little closer',
  blocked: 'Something’s in the way. Try a clearer spot',
  unseen: 'I can’t see the floor here yet. Move your phone slowly and show me more floor',
  edge: 'Move your phone slowly to see more floor',
  ok: 'Here’s a good spot. Hold still…',
  look: 'Hold your phone up, like taking a photo',
  tilt: 'Tilt your phone down a little. I need to see a bit of floor',
  tapok: 'Tap to put them here',
  noroom: 'Not enough room here. Turn towards a clearer bit',
};

// Is the point (x,z) inside a polygon of {x,z}?
export function inPoly(x, z, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c;
  }
  return c;
}

// Hold the phone up naturally and look where you'd like them: we pick the spot for you.
// Try distances and small steps left/right around where you're facing, nearest-to-ideal
// first, and take the first one that's clear. test(spot) -> judgeSpot verdict.
export function chooseSpot(cam, heading, floorY, test) {
  const hx = heading.x, hz = heading.z, sx = -hz, sz = hx, tried = [];
  for (const D of [1.8, 1.55, 2.1, 1.3, 2.4, 2.9, 3.4, 4.0, 4.6]) for (const L of [0, -0.3, 0.3, -0.6, 0.6]) {
    const spot = { x: cam.x + hx * D + sx * L, y: floorY, z: cam.z + hz * D + sz * L };
    const v = test(spot);
    if (v.ok && (v.blocked == null || v.blocked < 0.04)) return { spot, v, D, L };   // completely clear: take it
    if (v.ok) tried.push({ spot, v, D, L });
  }
  // nothing completely clear: the least cluttered spot that still passes
  tried.sort((a, b) => a.v.blocked - b.v.blocked);
  return tried[0] || null;
}

// The floor height: from many glimpses (hits and plane shapes well below the phone).
// The lowest fifth, not the very lowest, so one bad reading can't drag it down.
export function floorFrom(ys) {
  if (!ys.length) return null;
  const s = [...ys].sort((a, b) => a - b);
  return s[Math.floor((s.length - 1) * 0.2)];
}
