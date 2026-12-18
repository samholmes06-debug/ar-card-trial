import assert from 'node:assert/strict';
import { PLANT, findSoles, findTops, senderCamera, plan, warp, footPoints } from '../plant.js';

const cols = PLANT.cols, rows = PLANT.rows;
const pic = () => new Uint8Array(cols * rows);
// a person: columns c0..c1, from row r0 (feet) up to r1; optional stepped-back foot
function person(a, c0, c1, r0, r1, back = null) {
  for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) a[r * cols + c] = 255;
  if (back) for (let c = back.c0; c <= back.c1; c++) for (let r = r0; r < back.r; r++) a[r * cols + c] = 0;
}
const H = 6.0;   // the picture is 6 m tall at the card (256 rows: 2.3 cm a row)
const FY = (9.5 + PLANT.on / 255) / rows;   // where a sole drawn from row 10 is found

{ // one person, both feet on the line: nothing moves
  const a = pic(); person(a, 24, 40, 10, 100);
  const ys = findSoles(a), fy = Math.min(...[...ys].filter(v => v >= 0)), pl = plan(ys, fy, H), C = senderCamera(H, fy);
  assert.equal(pl.seg.length, 1); assert.ok(Math.max(...pl.lift) === 0 && Math.max(...pl.foot) < 1e-6, 'feet on the line stay put');
  for (const p of footPoints(ys, pl, fy, H, 1.7, 0, C)) assert.ok(Math.abs(p[1]) < 0.01, 'soles on the floor');
}
{ // one foot stepped back (higher in the picture): that foot bends back onto the floor, the head doesn't move
  const a = pic(); person(a, 24, 40, 10, 100, { c0: 33, c1: 40, r: 16 });
  const ys = findSoles(a), fy = FY, pl = plan(ys, fy, H), C = senderCamera(H, fy);
  assert.equal(pl.seg.length, 1);
  assert.ok(pl.foot[37] > 0.1, 'stepped-back foot is lifted ' + pl.foot[37]);
  for (const p of footPoints(ys, pl, fy, H, 1.7, 0, C)) assert.ok(Math.abs(p[1]) < 0.01, 'every sole on the floor ' + p[1]);
  const col = { lift: pl.lift[37], foot: pl.foot[37], sole: pl.sole[37] };
  const head = warp([0, 2.5, 0], 0.9, col, C, H); assert.ok(Math.abs(head[2]) < 1e-6, 'head stays where it is');
  const sole = warp([0, (pl.sole[37] - fy) * H, 0], pl.sole[37], col, C, H); assert.ok(sole[2] < -0.1, 'that foot is behind the other ' + sole[2]);
}
{ // two people, one standing further back (smaller, feet higher): both on the floor, the far one behind
  const a = pic(); person(a, 6, 20, 10, 100); person(a, 40, 50, 22, 92);
  const ys = findSoles(a), fy = FY, pl = plan(ys, fy, H), C = senderCamera(H, fy);
  assert.equal(pl.seg.length, 2, 'two people found');
  const pts = footPoints(ys, pl, fy, H, 1.7, 0, C);
  for (const p of pts) assert.ok(Math.abs(p[1]) < 0.01, 'every sole on the floor');
  const far = pts.filter(p => p[0] > 0.2), near = pts.filter(p => p[0] < -0.2);
  assert.ok(far.length && near.length && far[0][2] < near[0][2] - 0.3, 'far person is further back');
  // their true height: the far person is 70 rows tall in the picture, but further away, so taller than 70/rows*H
  const top = warp([0, (92.5 / rows - fy) * H, 0], 92.5 / rows, { lift: pl.lift[45], foot: 0, sole: pl.sole[45] }, C, H);
  const shown = top[1]; assert.ok(shown > (92 - 22) / rows * H, 'far person keeps a true height ' + shown);
}
{ // an arm held out has no foot under it: it doesn't get pushed back on its own
  const a = pic(); person(a, 24, 34, 10, 100); for (let c = 35; c <= 44; c++) for (let r = 60; r <= 66; r++) a[r * cols + c] = 255;
  const ys = findSoles(a), fy = FY, pl = plan(ys, fy, H);
  assert.equal(pl.seg.length, 1); assert.ok(pl.foot[40] === 0 || pl.foot[40] < 1e-6, 'arm stays with the body');
}
{ // legs apart: the gap between the legs (lowest point = the crotch or a trouser hem) is not a foot
  const a = pic(); person(a, 24, 27, 10, 100); person(a, 34, 37, 10, 100); person(a, 24, 37, 50, 100);
  const ys = findSoles(a), fy = FY, pl = plan(ys, fy, H, PLANT, { W: 1.7, tops: findTops(a) });
  assert.equal(pl.seg.length, 1, 'one person');
  for (let c = 28; c <= 33; c++) assert.ok(pl.foot[c] < 1e-6, 'gap between legs not pushed ' + c + ' ' + pl.foot[c]);
}
{ // a long trouser hem hanging between the feet must not be bent like a foot
  const a = pic(); person(a, 24, 40, 18, 100); person(a, 24, 27, 10, 18); person(a, 37, 40, 10, 18);
  const ys = findSoles(a), fy = FY, pl = plan(ys, fy, H, PLANT, { W: 1.7, tops: findTops(a) });
  for (let c = 29; c <= 35; c++) assert.ok(pl.foot[c] < 1e-6, 'hem not pushed ' + c);
}
{ // a grown-up and a child holding hands, the child a step further back: two people, each on the floor
  const a = pic(); person(a, 8, 22, 10, 110); person(a, 36, 44, 16, 66);
  for (let c = 23; c <= 35; c++) for (let r = 58; r <= 62; r++) a[r * cols + c] = 255;   // joined arms
  const ys = findSoles(a), tops = findTops(a), fy = FY, pl = plan(ys, fy, H, PLANT, { W: 1.7, tops }), C = senderCamera(H, fy);
  assert.equal(pl.seg.length, 2, 'two people though they touch: ' + pl.seg.length);
  assert.ok(pl.lift[15] < 1e-6 && pl.lift[40] > 0.1, 'only the child is moved back');
  for (const p of footPoints(ys, pl, fy, H, 1.7, 0, C)) assert.ok(Math.abs(p[1]) < 0.01, 'every sole on the floor');
  for (let c = 23; c < 35; c++) assert.ok(pl.lift[c] >= pl.lift[c - 1] - 1e-6, 'arms blend from one to the other');
}
{ // a grown-up and a child side by side on one line, holding hands: nobody moves
  const a = pic(); person(a, 8, 22, 10, 110); person(a, 36, 44, 10, 66);
  for (let c = 23; c <= 35; c++) for (let r = 50; r <= 54; r++) a[r * cols + c] = 255;
  const ys = findSoles(a), fy = FY, pl = plan(ys, fy, H, PLANT, { W: 1.7, tops: findTops(a) });
  assert.ok(Math.max(...pl.lift) < 1e-6 && Math.max(...pl.foot) < 1e-6, 'all on the line');
}
{ // two grown-ups shoulder to shoulder (no gap at all), the second a step back: two people, each planted
  const a = pic(); person(a, 8, 22, 10, 95); person(a, 13, 17, 95, 110); person(a, 23, 37, 20, 86); person(a, 28, 32, 86, 100);
  const ys = findSoles(a), fy = FY, pl = plan(ys, fy, H, PLANT, { W: 1.7, tops: findTops(a) }), C = senderCamera(H, fy);
  assert.equal(pl.seg.length, 2, 'two people: ' + pl.seg.length);
  assert.ok(pl.lift[15] < 1e-6 && pl.lift[30] > 0.15, 'the one behind goes back ' + pl.lift[30]);
  for (const p of footPoints(ys, pl, fy, H, 1.7, 0, C)) assert.ok(Math.abs(p[1]) < 0.01, 'every sole on the floor');
}
{ // one person waving, hand above their head: still one person
  const a = pic(); person(a, 20, 34, 10, 95); person(a, 25, 29, 95, 110); person(a, 33, 34, 95, 118);
  const ys = findSoles(a), fy = FY, pl = plan(ys, fy, H, PLANT, { W: 1.7, tops: findTops(a) });
  assert.equal(pl.seg.length, 1, 'waving is not a second person');
}
{ // sitting or kneeling on the floor (that's fine, no stand-up ask): still one person, every bit on the floor touching it
  const cols = PLANT.cols, H6 = 6.0, pic = () => new Uint8Array(cols * PLANT.rows);
  const box = (a, c0, c1, r0, r1) => { for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) a[r * cols + c] = 255; };
  const poses = {
    floor_legs_out: a => { box(a, 18, 46, 10, 18); box(a, 26, 38, 18, 52); box(a, 29, 35, 52, 60); },
    cross_legged: a => { box(a, 16, 48, 10, 17); box(a, 26, 38, 17, 50); box(a, 29, 35, 50, 58); },
    knees_up: a => { box(a, 22, 42, 10, 14); box(a, 24, 40, 14, 40); box(a, 27, 37, 40, 62); box(a, 29, 35, 62, 70); },
    kneeling: a => { box(a, 25, 30, 10, 30); box(a, 34, 39, 10, 30); box(a, 25, 39, 30, 75); box(a, 29, 35, 75, 84); },
    one_knee: a => { box(a, 24, 29, 12, 34); box(a, 34, 40, 8, 30); box(a, 34, 40, 30, 40); box(a, 24, 40, 34, 78); box(a, 29, 35, 78, 86); },
  };
  for (const [n, f] of Object.entries(poses)) {
    const a = pic(); f(a);
    const ys = findSoles(a), fy = Math.min(...[...ys].filter(x => x >= 0)), pl = plan(ys, fy, H6), C = senderCamera(H6, fy);
    assert.equal(pl.seg.length, 1, n + ': one person');
    assert.ok(Math.max(...pl.lift) < 1e-6, n + ': not pushed back');
    for (const p of footPoints(ys, pl, fy, H6, 1.2, 0, C)) assert.ok(Math.abs(p[1]) < 0.01, n + ': touching the floor');
  }
}
console.log('plant tests passed');
