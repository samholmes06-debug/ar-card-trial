import { steadyTrim } from '../trim.js';
const MS = 128, FPS = 10;
// a person: height h (grid rows), feet at bot, in a clip of dur seconds
function clip(dur, f) { const o = []; for (let i = 0; i < dur * FPS; i++) { const t = i / FPS, b = f(t); o.push({ t, box: b }); } return o; }
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
const person = (h, bot) => ({ top: bot - h, bot });
let fail = 0; const ok = (n, c, x = '') => { console.log((c ? 'ok   ' : 'FAIL ') + n + ' ' + x); if (!c) fail++; };
// 1) walks in from far away for 3 s (small, feet high), talks 8 s with small sways, walks to the phone for 2 s
{
  const dur = 13, fr = clip(dur, t => t < 3 ? person(lerp(40, 96, t / 3), lerp(70, 112, t / 3)) : t < 11 ? person(96 + 2 * Math.sin(t * 2), 112 + Math.sin(t)) : person(lerp(96, 150, (t - 11) / 2), lerp(112, 160, (t - 11) / 2)));
  const r = steadyTrim(fr, dur, MS);
  ok('walk-in and walk-away cut', r && r.tin > 2.3 && r.tin < 3.4 && r.tout > 10.8 && r.tout < 11.8, JSON.stringify(r));
}
// 2) already standing in place the whole time: nothing to cut
{
  const dur = 10, fr = clip(dur, t => person(100 + 3 * Math.sin(t), 115));
  const r = steadyTrim(fr, dur, MS);
  ok('steady clip untouched', r && r.tin < 0.3 && r.tout > dur - 0.4, JSON.stringify(r));
}
// 3) only a walk-away at the end (feet out of shot)
{
  const dur = 9, fr = clip(dur, t => t < 7 ? person(100, 114) : person(lerp(100, 170, (t - 7) / 2), lerp(114, 200, (t - 7) / 2)));
  const r = steadyTrim(fr, dur, MS);
  ok('walk-away only', r && r.tin < 0.3 && r.tout > 6.9 && r.tout < 7.8, JSON.stringify(r));
}
// 4) kneels for the last third: the guess would throw away too much or be unsure, so it must keep a sensible clip
{
  const dur = 12, fr = clip(dur, t => t < 7 ? person(100, 114) : person(60, 114));
  const r = steadyTrim(fr, dur, MS);
  ok('kneeling later is not cut to nothing', !r || (r.tout - r.tin) >= 0.5 * dur, JSON.stringify(r));
}
// 5) nobody found: no answer
ok('no person gives null', steadyTrim(clip(5, () => null), 5, MS) === null);
// 6) walking in only 1 s, a person who jumps (height wobble) keeps the jumps
{
  const dur = 10, fr = clip(dur, t => t < 1 ? person(lerp(60, 100, t), 112) : person(100 + (Math.floor(t * 2) % 2 ? 8 : 0), 114));
  const r = steadyTrim(fr, dur, MS);
  ok('jumping about stays in', r && r.tout > 9.5, JSON.stringify(r));
}
process.exit(fail ? 1 : 0);
