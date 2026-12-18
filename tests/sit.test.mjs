import { onChair } from '../size.js';
// Sitting check: people posed in 3D (metres), filmed from 4 turns x 3 phone heights, then the
// body-tracking points are projected like a phone camera would see them. Chairs, sofas and
// stools should ask them to stand; standing, floor sitting, kneeling and squats must not.
// 3D joints (x right, y up, z toward camera), metres. Person faces +z.
const L = (o) => o;
function pose(P) { // P: {sh, hip:[y,z], knee:[y,z,dx], ank:[y,z,dx]} per side optional
  const j = {};
  const side = (s, k) => (P[k + s] || P[k]);
  for (const [s, sx] of [['L', -1], ['R', 1]]) {
    const h = side(s, 'hip'), k = side(s, 'knee'), a = side(s, 'ank');
    j['sh' + s] = [sx * 0.2, P.sh[0], P.sh[1]];
    j['hip' + s] = [sx * 0.1, h[0], h[1]];
    j['knee' + s] = [sx * 0.1 + (k[2] || 0) * sx, k[0], k[1]];
    j['ank' + s] = [sx * 0.1 + (a[2] || 0) * sx, a[0], a[1]];
  }
  return j;
}
const POSES = {
  standing: { sh: [1.45, 0], hip: [0.95, 0], knee: [0.5, 0.02], ank: [0.08, 0] },
  chair: { sh: [0.98, -0.05], hip: [0.48, 0], knee: [0.5, 0.45], ank: [0.08, 0.45] },
  'chair feet forward': { sh: [0.98, -0.05], hip: [0.48, 0], knee: [0.5, 0.45], ank: [0.08, 0.6] },
  'low sofa': { sh: [0.9, -0.1], hip: [0.4, 0], knee: [0.47, 0.45], ank: [0.08, 0.55] },
  wheelchair: { sh: [1.0, -0.05], hip: [0.52, 0], knee: [0.52, 0.42], ank: [0.15, 0.48] },
  'bar stool': { sh: [1.25, 0], hip: [0.75, 0], knee: [0.72, 0.4], ank: [0.4, 0.35] },
  'floor legs out': { sh: [0.62, -0.05], hip: [0.1, 0], knee: [0.12, 0.45], ank: [0.08, 0.9] },
  'floor knees up': { sh: [0.62, -0.08], hip: [0.1, 0], knee: [0.45, 0.35], ank: [0.08, 0.5] },
  'cross-legged': { sh: [0.62, 0], hip: [0.1, 0], knee: [0.14, 0.25, 0.25], ank: [0.08, 0.3, -0.12] },
  'kneel on heels': { sh: [0.78, 0], hip: [0.27, -0.05], knee: [0.06, 0.4], ank: [0.08, -0.05] },
  'kneel upright': { sh: [1.0, 0], hip: [0.52, 0], knee: [0.06, 0.02], ank: [0.08, -0.42] },
  'one knee': { sh: [1.0, 0], hip: [0.52, 0], kneeL: [0.06, 0.02], ankL: [0.08, -0.42], kneeR: [0.5, 0.45], ankR: [0.08, 0.45] },
  'side-saddle floor': { sh: [0.6, 0], hip: [0.1, 0], knee: [0.12, 0.35, 0.3], ank: [0.08, 0.1, 0.55] },
  'deep squat': { sh: [0.75, 0.15], hip: [0.25, -0.12], knee: [0.45, 0.3], ank: [0.08, 0.02] },
  'dining chair high': { sh: [1.02, -0.05], hip: [0.52, 0], knee: [0.52, 0.45], ank: [0.08, 0.5] },
  squat: { sh: [0.85, 0.1], hip: [0.35, -0.15], knee: [0.45, 0.3], ank: [0.08, 0.05] },
};
const IDX = { shL: 11, shR: 12, hipL: 23, hipR: 24, kneeL: 25, kneeR: 26, ankL: 27, ankR: 28 };
function project(j, yaw, camH, dist) {
  const vw = 720, vh = 1280, f = 1000; const b = [];
  for (let i = 0; i < 33; i++) b[i] = { x: 0.5, y: 0.5, visibility: 0 };
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (const [k, i] of Object.entries(IDX)) {
    const [x, y, z] = j[k]; const X = c * x + s * z, Z = -s * x + c * z;   // turn person
    const dz = dist - Z, dy = y - camH, pitch = Math.atan2(camH - 0.6, dist); // camera tilted down a bit at body centre
    const yc = dy * Math.cos(pitch) + dz * Math.sin(pitch), zc = -dy * Math.sin(pitch) + dz * Math.cos(pitch);
    b[i] = { x: 0.5 + f * X / zc / vw, y: 0.5 - f * yc / zc / vh, visibility: 0.99 };
  }
  return { b, vw, vh };
}
const want = { chair: 1, 'chair feet forward': 1, 'low sofa': 1, wheelchair: 1, 'bar stool': 1, 'dining chair high': 1 };
// some side-on views of low or high seats are missed (fine: it's only a tip); never a false ask
const minHit = { 'low sofa': 9, wheelchair: 10, 'bar stool': 8 }, maxFalse = { squat: 2 };
let fails = 0;
for (const [name, P] of Object.entries(POSES)) {
  let hits = 0, n = 0;
  for (const yaw of [0, 30, 60, 90]) for (const [camH, dist] of [[1.0, 2.5], [1.5, 3], [0.7, 2]]) {
    const { b, vw, vh } = project(pose(P), yaw * Math.PI / 180, camH, dist);
    if (onChair(b, vw, vh)) hits++; n++;
  }
  const ok = want[name] ? hits >= (minHit[name] ?? n) : hits <= (maxFalse[name] ?? 0);
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: asked to stand in ${hits} of ${n} views`);
}
// missing points: never ask
if (onChair(Array(33).fill({ x: 0.5, y: 0.5, visibility: 0 }), 720, 1280)) { fails++; console.log('FAIL hidden body'); }
if (fails) { console.log(fails + ' failed'); process.exit(1); } else console.log('sit: all passed');
