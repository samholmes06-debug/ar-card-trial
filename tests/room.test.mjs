import { judgeSpot, bodyPoints, chooseSpot, floorFrom } from '../place.js';
// A pretend living room. Camera = phone held at 1.45m, at the origin, facing -z.
const boxes = [
  { name: 'sofa', min: [-1.4, 0, -2.6], max: [-0.35, 0.45, -1.8] },
  { name: 'sofa back', min: [-1.4, 0, -2.8], max: [-0.35, 0.85, -2.6] },
  { name: 'wall', min: [-5, 0, -4.5], max: [5, 2.6, -3.5] },
  { name: 'coffee table', min: [1.0, 0, -1.6], max: [1.8, 0.42, -1.0] },
  { name: 'tall cupboard', min: [2.5, 0, -1.9], max: [3.3, 2.1, -1.5] },
];
const pit = { c: [0.75, -2.3], r: 0.5, h: 0.32 };
function rayBox(o, d, b) { let t0 = 0, t1 = 1e9; for (let k = 0; k < 3; k++) { const inv = 1 / d[k]; let a = (b.min[k] - o[k]) * inv, c = (b.max[k] - o[k]) * inv; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return null; } return t0; }
function rayPit(o, d) { // vertical cylinder, closed top
  const ox = o[0] - pit.c[0], oz = o[2] - pit.c[1], A = d[0] ** 2 + d[2] ** 2, B = 2 * (ox * d[0] + oz * d[2]), C = ox * ox + oz * oz - pit.r ** 2, D = B * B - 4 * A * C;
  let best = null; if (D >= 0) for (const s of [-1, 1]) { const t = (-B + s * Math.sqrt(D)) / (2 * A), y = o[1] + t * d[1]; if (t > 0 && y >= 0 && y <= pit.h) { best = best == null ? t : Math.min(best, t); } }
  const tt = (pit.h - o[1]) / d[1]; if (tt > 0) { const x = o[0] + tt * d[0] - pit.c[0], z = o[2] + tt * d[2] - pit.c[1]; if (x * x + z * z <= pit.r ** 2) best = best == null ? tt : Math.min(best, tt); }
  return best;
}
let cam = { x: 0, y: 1.45, z: 0 };
function samplesFor(spot, h = 1.75) {
  return bodyPoints(spot, cam, h).map(p => {
    const o = [cam.x, cam.y, cam.z], v = [p.x - o[0], p.y - o[1], p.z - o[2]], L = Math.hypot(...v), d = v.map(x => x / L);
    let real = 1e9; for (const b of boxes) { const t = rayBox(o, d, b); if (t != null) real = Math.min(real, t); }
    const tp = rayPit(o, d); if (tp != null) real = Math.min(real, tp);
    const tf = -o[1] / d[1]; if (tf > 0) real = Math.min(real, tf);   // the floor
    return { exp: L, real: Math.min(real, 8), w: p.w, hi: p.hi };
  });
}
const cases = [
  ['clear floor in front', { x: 0, y: 0, z: -1.7 }, 1, true],
  ['in the ball pit', { x: 0.75, y: 0, z: -2.3 }, 1, false, 'blocked'],
  ['right next to the ball pit, half inside', { x: 0.35, y: 0, z: -2.2 }, 1, false, 'blocked'],
  ['right behind the sofa back (could be inside it)', { x: -0.9, y: 0, z: -3.1 }, 1, false, 'blocked'],
  ['well behind the coffee table, open floor', { x: 1.9, y: 0, z: -2.9 }, 1, true],
  ['behind a tall cupboard (hidden)', { x: 4.0, y: 0, z: -2.35 }, 1, false, 'blocked'],
  ['on the sofa seat', { x: -0.9, y: 0.45, z: -2.2 }, 1, false, 'raised'],
  ['on the coffee table', { x: 1.4, y: 0.42, z: -1.3 }, 1, false, 'raised'],
  ['too close', { x: 0, y: 0, z: -0.6 }, 1, false, 'close'],
  ['backed into the wall', { x: 0, y: 0, z: -3.4 }, 1, false, 'blocked'],
  ['clear, 50cm from the wall', { x: -0.15, y: 0, z: -2.95 }, 1, true],
  ['on the wall', { x: 0, y: 1.2, z: -3.5 }, 0.1, false, 'wall'],
  ['clear, a bit to the left', { x: -0.2, y: 0, z: -1.5 }, 1, true],
  ['child height, clear', { x: 0.1, y: 0, z: -1.4 }, 1, true, null, 1.1],
];
let pass = 0;
for (const [name, spot, upY, want, why, h] of cases) {
  const v = judgeSpot({ spot, upY, cam, floorY: 0, samples: samplesFor(spot, h), inPlane: null });
  const ok = v.ok === want && (!why || v.why === why);
  pass += ok; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(42)} -> ${v.why}${v.blocked != null ? ' (' + Math.round(v.blocked * 100) + '% blocked)' : ''}`);
}
// no depth camera: side rays only
const nd = judgeSpot({ spot: { x: 0.4, y: 0, z: -2 }, upY: 1, cam, floorY: 0, sides: [{ y: 0, upY: 1 }, { y: 0.32, upY: 1 }, { y: 0, upY: 1 }, { y: 0, upY: 1 }], samples: null });
pass += !nd.ok; console.log(`${!nd.ok ? 'PASS' : 'FAIL'}  ${'no depth: one side lands on the pit'.padEnd(42)} -> ${nd.why}`);
console.log(`${pass}/${cases.length + 1} passed`);
// depth cameras are noisy: add realistic noise (2% of distance + 2cm) and repeat each case 300 times
const gauss = () => Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());
for (const [name, spot, upY, want, why, h] of cases) {
  if (upY < 0.9) continue; let right = 0;
  for (let k = 0; k < 300; k++) {
    const s = samplesFor(spot, h).map(x => ({ ...x, real: x.real + gauss() * (0.02 + 0.02 * x.real) }));
    const v = judgeSpot({ spot, upY, cam, floorY: 0, samples: s, inPlane: null }); right += v.ok === want;
  }
  console.log(`noisy  ${name.padEnd(42)} right ${Math.round(right / 3)}%`);
}

// Phone held up naturally: we pick the spot. Where would they end up?
const inside = sp => (Math.hypot(sp.x - pit.c[0], sp.z - pit.c[1]) < pit.r + 0.2) || boxes.some(b => sp.x > b.min[0] - 0.2 && sp.x < b.max[0] + 0.2 && sp.z > b.min[2] - 0.2 && sp.z < b.max[2] + 0.2);
const look = [
  ['standing in the room, looking ahead', { x: 0, y: 1.45, z: 0 }, [0, -1], true],
  ['looking straight at the ball pit', { x: 0, y: 1.45, z: 0 }, [0.75, -2.3], true],
  ['looking at the sofa', { x: 0, y: 1.45, z: 0 }, [-0.9, -2.2], true],
  ['sitting on the sofa arm, looking at the rug', { x: -0.3, y: 1.0, z: -1.5 }, [0.2, -1], false],
  ['facing the wall from 80cm', { x: 0, y: 1.45, z: -2.7 }, [0, -1], false],
];
let lp = 0;
for (const [name, c, dir, want] of look) {
  cam = c; const L = Math.hypot(...dir), head = { x: dir[0] / L, z: dir[1] / L };
  const pick = chooseSpot(cam, head, 0, spot => judgeSpot({ spot, upY: 1, cam, floorY: 0, samples: samplesFor(spot), inPlane: null }));
  const good = pick ? !inside(pick.spot) : true;
  const ok = good && (want === null || !!pick === want || (!want && pick && !inside(pick.spot)));
  lp += ok; console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(44)} -> ${pick ? `stands ${pick.D}m ahead, ${pick.L}m to the side at (${pick.spot.x.toFixed(2)}, ${pick.spot.z.toFixed(2)})` : 'no clear spot: asks you to turn'}`);
}
console.log(`${lp}/${look.length} look-ahead cases passed`);
console.log('floor from glimpses with 2 bad readings:', floorFrom([0.01, 0.02, 0.0, 0.03, 0.02, -0.35, 0.01, 0.02, 0.45, 0.02, 0.01]).toFixed(2));

// A dark room or a bedroom: the depth camera gives back nothing (0) and no floor shapes are found.
// We must NOT say "there's a floor here" just because nothing said there wasn't.
{
  cam = { x: 0, y: 0.9, z: 0 };
  const spot = { x: 0, y: 0, z: -1.6 };
  const blank = samplesFor(spot).map(x => ({ ...x, real: 0 }));
  const a = judgeSpot({ spot, upY: 1, cam, floorY: 0, samples: blank, inPlane: null });
  const b = judgeSpot({ spot, upY: 1, cam, floorY: 0, samples: null, inPlane: null });
  const c = judgeSpot({ spot, upY: 1, cam, floorY: 0, samples: null, inPlane: true });
  const d = judgeSpot({ spot, upY: 1, cam, floorY: 0, samples: blank, inPlane: false });
  const okAll = a.why === 'unseen' && b.why === 'unseen' && c.ok && d.why === 'edge';
  console.log(`${okAll ? 'PASS' : 'FAIL'}  blank depth is "unseen", a found floor shape is trusted, a spot off the floor shape is refused`);
  if (!okAll) process.exitCode = 1;
}

// Sat on a sofa: phone low (1.0 m), a wide coffee table in front. A spot must still be found, and never inside the table.
{
  const saved = cam; cam = { x: 0.2, y: 1.0, z: 0.4 }; boxes.push({ name: 'wide low table', min: [-1.2, 0, -1.3], max: [2.4, 0.42, -0.6] });
  const pick = chooseSpot(cam, { x: 0.58, z: -0.82 }, 0, spot => judgeSpot({ spot, upY: 1, cam, floorY: 0, samples: samplesFor(spot), inPlane: null }));
  console.log((pick ? 'PASS' : 'FAIL') + '  sitting on a sofa, coffee table in front -> ' + (pick ? `stands ${pick.D}m ahead at (${pick.spot.x.toFixed(2)}, ${pick.spot.z.toFixed(2)})` : 'no spot'));
  cam = saved; boxes.pop();
}
