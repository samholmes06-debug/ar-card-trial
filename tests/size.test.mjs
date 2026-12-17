import { estimateHeight, SIZE } from '../size.js';
// Make pretend measurements for someone of a known height, filmed at a known scale,
// with heads turning a little (which makes the pupil gap look smaller), then check the estimate.
let fails = 0;
const ipdFor = h => Math.min(SIZE.adultIPD, SIZE.childA + SIZE.childB * h);
// head height (top of head to chin) grows much more slowly than the body: about 18 cm at
// 75 cm tall, 23 cm for a grown-up. The face tracker's forehead-to-chin is about 0.8 of that.
const faceFor = h => 0.8 * Math.min(0.23, Math.max(0.18, 0.18 + (h - 0.75) / (1.7 - 0.75) * 0.05));
function clip({ h, others = [], pxPerM = 600, frames = 12, turn = 0.15, visibleH = h, stand = true, noBody = false }) {
  const faces = [], faceLen = [], standing = [];
  for (let i = 0; i < frames; i++) {
    const c = Math.cos((i % 4) / 3 * turn * Math.PI);   // some frames turned away a bit
    faces.push([ipdFor(h) * pxPerM * c, ...others.map(o => ipdFor(o) * pxPerM * c)]);
    faceLen.push(faceFor(h) * pxPerM); standing.push(noBody ? null : stand);
  }
  return { personPx: Math.max(visibleH, ...others) * pxPerM, faces, faceLen, standing };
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
check('child 1.15 m alone, worked out automatically', clip({ h: 1.15 }), 1.15);
check('little one 0.95 m alone, worked out automatically', clip({ h: 0.95 }), 0.95);
check('toddler 0.8 m alone, worked out automatically', clip({ h: 0.8 }), 0.8);
check('child 1.3 m alone, worked out automatically', clip({ h: 1.3 }), 1.3);
check('short grown-up 1.48 m standing', clip({ h: 1.48 }), 1.48);
check('child 1.15 m, no body tracking (falls back, Adjust offers child size)', clip({ h: 1.15, noBody: true }), 1.15, 0.1, true);
check('adult in a wheelchair (shows as 1.3 m)', clip({ h: 1.75, visibleH: 1.3, stand: false }), 1.3);
{ const a = estimateHeight(clip({ h: 1.15 })), b = estimateHeight(clip({ h: 1.75 })), ok = a.kid === true && b.kid === false; if (!ok) fails++; console.log(`${ok ? 'ok  ' : 'FAIL'} child or grown-up decided without asking`); }
check('adult crouching (shows as 1.05 m)', clip({ h: 1.78, visibleH: 1.05, stand: false }), 1.05, 0.15);
check('child and adult together', clip({ h: 1.72, others: [1.1] }), 1.72);
check('no face found', { personPx: 900, faces: [[], [], []] }, null);
check('wildly different frames', { personPx: 1000, faces: [[30], [60], [20], [45], [38]] }, null);
console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);
