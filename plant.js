// Planting people on the floor. The person is a flat, upright picture. Anything the sender's phone
// saw further away (a foot stepped back, a second person standing behind the first) sits higher up
// that picture, so on an upright card it floats above the floor. Here every column of the picture
// finds its lowest sole and works out how far back, along the sender's camera line, that part has
// to go for the sole to touch the floor. Moving along the camera line keeps it looking exactly as
// filmed from the front, and at its true size. Pure maths, no three.js, so it can be tested.

export const PLANT = {
  cols: 64,          // columns across the picture
  rows: 256,         // rows sampled to find the soles
  on: 40,            // alpha (0-255) that counts as the person: the faint edge of a sole still shows
  gap: 2,            // this many empty columns or more separate two people
  footBand: 0.45,    // metres: a column whose lowest point is within this of its person's lowest sole is a foot
  knee: 0.4,         // metres: a stepped-back foot bends back over this much leg, fading out by the knee
  vfov: 62,          // degrees, the sender's camera, portrait (most phones 60-70)
  maxLift: 0.6,      // never push anything back for a sole more than this above the floor
};

// alpha: Uint8Array rows x cols, row 0 = BOTTOM of the picture. Returns, per column, the lowest row
// (as a share of the picture height from the bottom) where the person is, or -1.
// Between rows, it finds where the edge crosses, so a sole lands where it's seen, not up to a row off.
export function findSoles(alpha, cols = PLANT.cols, rows = PLANT.rows, on = PLANT.on) {
  const ys = new Float32Array(cols).fill(-1);
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
    const a = alpha[r * cols + c]; if (a < on) continue;
    const b = r > 0 ? alpha[(r - 1) * cols + c] : 0;
    ys[c] = r > 0 ? (r - 0.5 + (on - b) / Math.max(1, a - b)) / rows : 0.5 / rows; break;
  }
  return ys;
}

// The sender's camera, in the card's own frame (metres; card at z = 0, floor at y = 0, picture
// centre at x = cx). The camera was level and in front of the card, as far away as needed for the
// picture to be H tall at that distance.
export function senderCamera(H, fy, cx = 0, vfov = PLANT.vfov) {
  const D = H / (2 * Math.tan(vfov * Math.PI / 360));
  const camH = Math.max(0.4, (0.5 - fy) * H);
  return [cx, camH, D];
}

// The highest row with the person in it, per column (same units as findSoles), or -1.
export function findTops(alpha, cols = PLANT.cols, rows = PLANT.rows, on = PLANT.on) {
  const ys = new Float32Array(cols).fill(-1);
  for (let c = 0; c < cols; c++) for (let r = rows - 1; r >= 0; r--) if (alpha[r * cols + c] >= on) { ys[c] = (r + 0.5) / rows; break; }
  return ys;
}

// ys: soles per column (share of picture height from the bottom, -1 none), fy: the floor line (same
// units), H: picture height in metres, o.W: picture width in metres, o.tops: findTops (lets people
// who hold hands or touch be told apart). Returns per column: lift of its whole person (metres),
// extra lift of its foot (metres), where the foot is (share of height), and the people found.
export function plan(ys, fy, H, P = PLANT, o = {}) {
  const n = ys.length, W = o.W || H * 0.5625, tops = o.tops || null, colW = W / n;
  const lift = new Float32Array(n), foot = new Float32Array(n), sole = new Float32Array(n).fill(fy), seg = [];
  const near = Math.max(1, Math.round(0.35 / colW));
  // 1. runs of columns with someone in them
  const runs = []; let c = 0;
  while (c < n) {
    if (ys[c] < 0) { c++; continue; }
    let e = c, empty = 0;
    for (let k = c; k < n; k++) { if (ys[k] < 0) { if (++empty >= P.gap) break; } else { empty = 0; e = k; } }
    runs.push([c, e]); c = e + 1;
  }
  // 2. split a run where people touch: a stretch with no leg down to the floor that is also much
  // lower than the people on both sides of it, or only an arm thick (joined hands, an arm round a
  // shoulder). The gap
  // between someone's own legs is not split: their body fills it right up to their head.
  const legs = k => ys[k] >= 0 && (ys[k] - fy) * H < 0.5;
  const people = [];
  for (const [c0, c1] of runs) {
    let s = c0;
    for (let k = c0; k <= c1; k++) {
      if (!tops || legs(k) || ys[k] < 0) continue;
      let L = -1, R = -1, Lleg = false, Rleg = false;
      for (let j = Math.max(c0, k - near); j < k; j++) { L = Math.max(L, tops[j]); Lleg = Lleg || legs(j); }
      for (let j = k + 1; j <= Math.min(c1, k + near); j++) { R = Math.max(R, tops[j]); Rleg = Rleg || legs(j); }
      if (!(Lleg && Rleg && ((tops[k] - fy) < 0.8 * (Math.min(L, R) - fy) || (tops[k] - ys[k]) * H < 0.3))) continue;
      let e = k; while (e + 1 <= c1 && !legs(e + 1)) e++;
      if (k - 1 >= s) people.push({ c0: s, c1: k - 1, b: [k, e] }); else if (people.length) people[people.length - 1].b = [k, e];
      s = e + 1; k = e;
    }
    if (s <= c1) people.push({ c0: s, c1 });
  }
  // 2b. people standing close (shoulder to shoulder, one partly behind another, an arm round each
  // other) still have a head each: split where the outline dips well down between two heads. A
  // raised hand is not a head (too narrow), and each side has to have legs of its own.
  if (tops) {
    const headLike = (a, b) => {
      let pk = a; for (let k = a; k <= b; k++) if (tops[k] > tops[pk]) pk = k;
      const lim = tops[pk] - 0.12 / H; let l = pk, r = pk;
      while (l - 1 >= a && tops[l - 1] >= lim) l--; while (r + 1 <= b && tops[r + 1] >= lim) r++;
      return (r - l + 1) * colW >= 0.12;
    };
    const hasLegs = (a, b) => { for (let k = a; k <= b; k++) if (legs(k)) return true; return false; };
    const split = (a, b) => {
      let best = -1, bd = 0;
      for (let v = a + 1; v < b; v++) {
        if (tops[v] < 0) continue;
        let L = -1, R = -1; for (let k = a; k < v; k++) L = Math.max(L, tops[k]); for (let k = v + 1; k <= b; k++) R = Math.max(R, tops[k]);
        const d = (Math.min(L, R) - tops[v]) * H;
        if (d >= 0.2 && d > bd && hasLegs(a, v - 1) && hasLegs(v + 1, b) && headLike(a, v - 1) && headLike(v + 1, b)) { bd = d; best = v; }
      }
      return best < 0 ? [[a, b]] : [...split(a, best - 1), ...split(best, b)];
    };
    const out = [];
    for (const p of people) {
      const parts = split(p.c0, p.c1);
      parts.forEach(([a, b], i) => out.push(i === parts.length - 1 ? { c0: a, c1: b, b: p.b } : { c0: a, c1: b }));
    }
    people.length = 0; people.push(...out);
  }
  // 3. each person: its lowest sole sets how far back it stands; its feet are the columns that are
  // the lowest thing near them (a foot about 8 cm either side); anything else (between the legs,
  // a trouser hem, a hand) follows the feet on either side of it
  const r = Math.max(1, Math.round(0.08 / colW));
  for (const p of people) {
    let low = Infinity; for (let k = p.c0; k <= p.c1; k++) if (ys[k] >= 0) low = Math.min(low, ys[k]);
    p.low = low; p.lift = Math.min(P.maxLift, Math.max(-0.06, (low - fy) * H));   // a sole a little below the line comes forward onto the floor
    const fk = [];
    for (let k = p.c0; k <= p.c1; k++) {
      if (ys[k] < 0) continue;
      const own = (ys[k] - low) * H; if (own >= P.footBand) continue;
      let m = Infinity; for (let j = Math.max(p.c0, k - r); j <= Math.min(p.c1, k + r); j++) if (ys[j] >= 0) m = Math.min(m, ys[j]);
      if ((ys[k] - m) * H <= 0.02) fk.push(k);
    }
    // a raised stretch with lower soles on BOTH sides close by is a hem or the gap under the body,
    // not a stepped-back foot (that has the other foot on one side only)
    const wide = Math.round(0.45 / colW);
    for (let i = 0; i < fk.length;) {
      let j = i; while (j + 1 < fk.length && fk[j + 1] === fk[j] + 1) j++;
      let m = Infinity; for (let q = i; q <= j; q++) m = Math.min(m, ys[fk[q]]);
      const lower = (from, to) => { for (let k = Math.max(p.c0, from); k <= Math.min(p.c1, to); k++) if (ys[k] >= 0 && (m - ys[k]) * H > 0.02) return true; return false; };
      if ((m - low) * H > 0.02 && lower(fk[i] - wide, fk[i] - 1) && lower(fk[j] + 1, fk[j] + wide)) { fk.splice(i, j - i + 1); continue; }
      i = j + 1;
    }
    for (let k = p.c0; k <= p.c1; k++) {
      lift[k] = p.lift;
      let a = -1, b = -1; for (const f of fk) { if (f <= k) a = f; if (f >= k && b < 0) b = f; }
      const val = f => [Math.min(P.maxLift, (ys[f] - low) * H), ys[f]];
      let v;
      if (a < 0 && b < 0) v = [0, low]; else if (a < 0) v = val(b); else if (b < 0 || a === b) v = val(a);
      else { const t = (k - a) / (b - a), A = val(a), B = val(b); v = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; }
      foot[k] = v[0]; sole[k] = v[1];
    }
    p.feet = fk;
  }
  // 4. the stretch between two people who touch moves with both, blending from one to the other
  for (let i = 0; i < people.length; i++) {
    const p = people[i]; if (!p.b) continue;
    const q = people[i + 1], [b0, b1] = p.b;
    for (let k = b0; k <= b1; k++) {
      const t = q ? (k - b0 + 1) / (b1 - b0 + 2) : 0;
      lift[k] = p.lift + ((q ? q.lift : p.lift) - p.lift) * t; foot[k] = 0; sole[k] = q ? Math.min(p.low, q.low) : p.low;
    }
  }
  // each column's person's middle (a column number), blended across joined arms like the lift
  const mid = new Float32Array(n).fill((n - 1) / 2);
  for (let i = 0; i < people.length; i++) {
    const p = people[i], m = (p.c0 + p.c1) / 2; for (let k = p.c0; k <= p.c1; k++) mid[k] = m;
    if (p.b) { const q = people[i + 1], [b0, b1] = p.b; for (let k = b0; k <= b1; k++) { const t = q ? (k - b0 + 1) / (b1 - b0 + 2) : 0; mid[k] = m + ((q ? (q.c0 + q.c1) / 2 : m) - m) * t; } }
  }
  for (const p of people) seg.push({ c0: p.c0, c1: p.c1, low: p.low, lift: p.lift, feet: p.feet });
  return { lift, foot, sole, seg, mid };
}

// Where a point of the card goes: p = [x, y, z] in the card's frame (floor y = 0), v = its height
// in the picture (share from the bottom), col = its column's plan. Same sums as the shader.
export function warp(p, v, col, C, H, P = PLANT) {
  const bend = col.foot * (1 - smooth(col.sole, col.sole + P.knee / H, v));
  const h = col.lift + bend;
  const s = C[1] / Math.max(C[1] - h, 0.05 * C[1]);
  return [C[0] + (p[0] - C[0]) * s, C[1] + (p[1] - C[1]) * s, C[2] + (p[2] - C[2]) * s];
}
function smooth(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

// The planted feet: one floor point per column with a foot in it (card frame), for the contact
// shadow and the floor pool.
export function footPoints(ys, pl, fy, H, W, cx0, C, P = PLANT) {
  const n = ys.length, out = [];
  for (let k = 0; k < n; k++) {
    if (ys[k] < 0) continue;
    const own = (ys[k] - pl.sole[k]) * H; if (own > 0.02) continue;   // not a foot (hand, arm)
    const x = cx0 + ((k + 0.5) / n - 0.5) * W, y = (pl.sole[k] - fy) * H;
    const q = warp([x, y, 0], pl.sole[k], { lift: pl.lift[k], foot: pl.foot[k], sole: pl.sole[k] }, C, H, P); q.col = k; out.push(q);
  }
  return out;
}
