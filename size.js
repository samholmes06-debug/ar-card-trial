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
// 1.6 m up). We only use that when the sender says the person is a child.

export const SIZE = {
  adultIPD: 0.063,      // metres between pupils, grown-up average
  childA: 0.030,        // child pupil gap = childA + childB x height (metres), up to adultIPD
  childB: 0.021,
  askBelow: 1.45,       // one person shorter than this: ask if it's a child
  minH: 0.6, maxH: 2.1, // anything outside this is a bad measurement
  minFrames: 3,         // need a face in at least this many frames
  maxSpread: 0.25,      // the frames must roughly agree (spread of the middle half / median)
  frontal: 0.75,        // turned heads make the gap look smaller: use the 75th percentile
};

const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * p)))]; };

// in:  { personPx: the visible person's height in video pixels (head to lowest point),
//        faces: [[ipdPx, ...one per face in that frame], ...one per frame] }
// out: { ok, height (metres, the visible height to show them at), why, ipd, n, group }
export function estimateHeight({ personPx, faces }) {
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
  return { ok: true, height: Math.round(h * 100) / 100, child: child && child >= S.minH ? child : null, ipd: p, n: big.length, group };
}
