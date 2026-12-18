// How tall are they? Worked out from the video itself, so nobody has to type a height.
// Pure logic (no camera, no MediaPipe), so it can be tested on a computer: app.js measures
// the faces in a few frames and asks here.
//
// The idea: the gap between someone's pupils is close to the same for every grown-up
// (about 63 mm), so it tells us how many pixels make a metre at the distance they stood.
// Everyone in the clip is about the same distance from the phone, so the same scale sizes
// the whole picture: a child next to a parent, someone crouching or sitting in a wheelchair
// all come out right, because we measure what the camera saw, not a typed-in height.
//
// Children's eyes are closer together (about 49 mm at 90 cm, 53 mm at 1.1 m, 63 mm from
// 1.6 m up). Whether it's a child is worked out from body shape, not asked: standing up,
// a grown-up is about 9 to 10 face-lengths tall (forehead to chin), a young child 5 to 8.
// Someone sitting or crouching is also "short for their face", so that test is only used
// when the body tracker sees straight legs.

export const SIZE = {
  adultIPD: 0.063,      // metres between pupils, grown-up average
  childA: 0.030,        // child pupil gap = childA + childB x height (metres), up to adultIPD
  childB: 0.021,
  askBelow: 1.45,       // one person shorter than this might be a child
  childRatio: 8.4,      // standing, and fewer face-lengths tall than this: a child
  standingShare: 0.6,   // straight legs in at least this share of frames counts as standing
  minH: 0.6, maxH: 2.1, // anything outside this is a bad measurement
  minFrames: 3,         // need a face in at least this many frames
  maxSpread: 0.25,      // the frames must roughly agree (spread of the middle half / median)
  frontal: 0.75,        // turned heads make the gap look smaller: use the 75th percentile
};

const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * p)))]; };

// in:  { personPx: the visible person's height in video pixels (head to lowest point),
//        faces: [[ipdPx, ...one per face in that frame], ...one per frame],
//        faceLen: [forehead-to-chin px of the biggest face, ...one per frame] (optional),
//        standing: [true if the body tracker saw straight legs, ...one per frame] (optional) }
// out: { ok, height (metres, the visible height to show them at), why, ipd, n, group,
//        child (the height if it is a child), kid (true: worked out it's a child, false: a grown-up, null: can't tell) }
export function estimateHeight({ personPx, faces, faceLen, standing }) {
  const S = SIZE;
  if (!(personPx > 0)) return { ok: false, why: 'noperson' };
  const withFace = (faces || []).filter(f => f && f.length);
  if (withFace.length < S.minFrames) return { ok: false, why: 'noface', n: withFace.length };
  const group = withFace.filter(f => f.length > 1).length >= withFace.length / 2;
  // largest face in each frame: the grown-up, or whoever is nearest
  const big = withFace.map(f => Math.max(...f));
  const p = pct(big, S.frontal);
  const q1 = pct(big, 0.25), q3 = pct(big, 0.75), m = pct(big, 0.5);
  if (!(p > 0) || (q3 - q1) / m > S.maxSpread) return { ok: false, why: 'unsteady', n: big.length };
  const k = personPx / p;       // the person's height measured in pupil gaps
  // Senders are grown-ups, so assume grown-up eyes. A child's eyes are closer together,
  // which would make a child alone look too tall (about +15%). But a short result is also
  // what a grown-up sitting, crouching or in a wheelchair gives, and the video can't tell
  // those apart. So when one person comes out shorter than a standing grown-up, we offer the
  // child size too and ask once: "Is this a child?"
  let h = S.adultIPD * k, child = null;
  if (!group && h < S.askBelow) {
    const denom = 1 - S.childB * k;
    if (denom > 0) child = Math.round(S.childA * k / denom * 100) / 100;
  }
  if (!(h >= S.minH && h <= S.maxH)) return { ok: false, why: 'implausible', height: h, n: big.length };
  child = child && child >= S.minH ? child : null;
  // child or grown-up, from body shape (only when they're standing up)
  let kid = null;
  const st = (standing || []).filter(x => x != null), fl = (faceLen || []).filter(x => x > 0);
  if (child && st.length >= S.minFrames && st.filter(Boolean).length / st.length >= S.standingShare && fl.length >= S.minFrames) {
    kid = personPx / pct(fl, 0.5) < S.childRatio;
  } else if (!child) kid = false;
  const out = kid ? child : h;
  return { ok: true, height: Math.round(out * 100) / 100, adult: Math.round(h * 100) / 100, child, kid, ipd: p, n: big.length, group };
}

// Sitting on a chair (or sofa, stool, bed edge)? Body-tracking points b (MediaPipe pose, 0..1
// picture coords, vw x vh pixels). True when both knees are bent, the thighs are nearly flat
// and the hips are well up off the floor: more than 0.7 of a torso (shoulders to hips) above
// the ankles. Sitting or kneeling on the floor keeps the hips low, so that's left alone:
// they're on the same floor Mum's room has. A wheelchair looks the same as a chair here, so
// the app never blocks: it asks once and lets people say they use a wheelchair.
export function onChair(b, vw, vh, vis = p => (p.visibility ?? 1) > 0.5) {
  if (![11, 12, 23, 24, 25, 26, 27, 28].every(i => b[i] && vis(b[i]))) return false;
  const ang = (a, k, c) => { const v1 = [(a.x - k.x) * vw, (a.y - k.y) * vh], v2 = [(c.x - k.x) * vw, (c.y - k.y) * vh], d = Math.hypot(...v1) * Math.hypot(...v2); return d ? Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / d))) * 180 / Math.PI : 180; };
  const flat = (h, k, a) => Math.abs(h.y - k.y) < 0.6 * Math.abs(a.y - k.y);
  const hy = (b[23].y + b[24].y) / 2, ay = (b[27].y + b[28].y) / 2, sy = (b[11].y + b[12].y) / 2;
  const ky = (b[25].y + b[26].y) / 2, torso = hy - sy;
  const up = (ay - hy) > 0.7 * torso;           // hips well up off the floor
  const squat = (hy - ky) > 0.12 * torso;        // knees clearly above the hips: crouching, not seated
  // knees bent: seen from the side by the angle, from the front by a foreshortened thigh
  const bent = (h, k, a) => ang(h, k, a) < 125 || Math.abs(h.y - k.y) < 0.35 * Math.abs(a.y - k.y);
  return up && !squat && bent(b[23], b[25], b[27]) && bent(b[24], b[26], b[28]) && flat(b[23], b[25], b[27]) && flat(b[24], b[26], b[28]);
}
