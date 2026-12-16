import { estimateHeight, SIZE } from '../size.js';
// Make pretend measurements for someone of a known height, filmed at a known scale,
// with heads turning a little (which makes the pupil gap look smaller), then check the estimate.
let fails = 0;
const ipdFor = h => Math.min(SIZE.adultIPD, SIZE.childA + SIZE.childB * h);
function clip({ h, others = [], pxPerM = 600, frames = 12, turn = 0.15, visibleH = h }) {
  const faces = [];
  for (let i = 0; i < frames; i++) {
    const c = Math.cos((i % 4) / 3 * turn * Math.PI);   // some frames turned away a bit
    faces.push([ipdFor(h) * pxPerM * c, ...others.map(o => ipdFor(o) * pxPerM * c)]);
  }
  return { personPx: Math.max(visibleH, ...others) * pxPerM, faces };
}
function check(name, input, want, tol = 0.1, kid = false) {
  const r0 = estimateHeight(input), r = kid && r0.ok ? { ...r0, height: r0.child } : r0;
  const ok = want == null ? !r.ok : r.ok && Math.abs(r.height - want) / want <= tol;
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: got ${r.ok ? r.height + ' m' : 'no estimate (' + r.why + ')'}, want ${want == null ? 'no estimate' : want + ' m'}`);
}
check('adult 1.75 m', clip({ h: 1.75 }), 1.75);
check('adult 1.58 m, far away', clip({ h: 1.58, pxPerM: 250 }), 1.58);
check('teenager 1.62 m', clip({ h: 1.62 }), 1.62);
check('child 1.15 m alone, told it is a child', clip({ h: 1.15 }), 1.15, 0.1, true);
check('little one 0.95 m alone, told it is a child', clip({ h: 0.95 }), 0.95, 0.1, true);
check('adult in a wheelchair (shows as 1.3 m)', clip({ h: 1.75, visibleH: 1.3 }), 1.3);
{ const a = estimateHeight(clip({ h: 1.15 })), b = estimateHeight(clip({ h: 1.75 })), ok = !!a.child && !b.child; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} asks "Is this a child?" only for short results`); }
check('adult crouching (shows as 1.05 m)', clip({ h: 1.78, visibleH: 1.05 }), 1.05, 0.15);
check('child and adult together', clip({ h: 1.72, others: [1.1] }), 1.72);
check('no face found', { personPx: 900, faces: [[], [], []] }, null);
check('wildly different frames', { personPx: 1000, faces: [[30], [60], [20], [45], [38]] }, null);
console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);
