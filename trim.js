// Automatic trim: keep the part where the person stands in place and talks, and cut the walk
// into position at the start and the walk back to the phone at the end. While someone walks
// towards the camera their body gets taller and their feet drop; walking away does the opposite.
// So the "standing" frames are the ones where the feet stay in one place.
// Only the two ends are ever cut. Pure maths, so it is tested in tests/trim.test.mjs.
const median = a => { const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; };

// frames: [{ t, box: { top, bot } | null }] in a grid MS tall; dur: video length in seconds.
// Returns { tin, tout, cutStart, cutEnd } or null when it can't tell (caller keeps its own trim).
export function steadyTrim(frames, dur, MS) {
  const fs = frames.filter(f => f.box);
  if (fs.length < 8) return null;
  const hOf = f => f.box.bot - f.box.top;
  // Feet staying put is what tells standing from walking; height is only a loose check, so
  // kneeling, crouching or jumping part-way through is never cut away.
  const tolH = 0.5, tolB = 0.05 * MS;
  // walking up to the phone: the body grows and the feet reach the bottom edge of the picture
  const feetOut = f => f.box.bot >= MS - 2;
  const near = (f, r) => Math.abs(f.box.bot - r.box.bot) <= tolB && hOf(f) <= 1.15 * hOf(r) && !(feetOut(f) && !feetOut(r))
    && hOf(f) >= (1 - tolH) * hOf(r);
  // the reference stance is the one most frames agree with
  let ref = null, best = -1;
  for (const r of fs) { let c = 0; for (const f of fs) if (near(f, r)) c++; if (c > best) { best = c; ref = r; } }
  // settle on the middle of that stance (not an edge of it), twice, so the edges are judged fairly
  for (let k = 0; k < 2; k++) {
    const grp = fs.filter(f => near(f, ref));
    const mh = median(grp.map(hOf)), mb = median(grp.map(f => f.box.bot));
    ref = { box: { top: mb - mh, bot: mb } };
  }
  const steady = frames.map(f => !!f.box && near(f, ref));
  // longest stretch of standing frames, forgiving short wobbles (turning round, a wave)
  let a = -1, last = -1, bestRun = null;
  const close = () => { if (a >= 0 && (!bestRun || frames[last].t - frames[a].t > frames[bestRun[1]].t - frames[bestRun[0]].t)) bestRun = [a, last]; };
  for (let i = 0; i < frames.length; i++) {
    if (!steady[i]) continue;
    if (a < 0) a = i; else if (frames[i].t - frames[last].t > 0.7) { close(); a = i; }
    last = i;
  }
  close();
  if (!bestRun) return null;
  const t0 = frames[bestRun[0]].t, t1 = frames[bestRun[1]].t;
  if (t1 - t0 < 1) return null;
  const tin = Math.max(0, t0 - 0.25), tout = Math.min(dur, t1 + 0.35);
  // safety: never throw away most of a clip. If this would, the guess is probably wrong.
  const cutStart = tin, cutEnd = dur - tout;
  if (tout - tin < 0.5 * dur || cutStart > 8 || cutEnd > 8) return null;
  return { tin, tout, cutStart, cutEnd };
}
