// Depth worker: runs Depth Anything V2 Small (4-bit, ~27 MB) on the phone, off the main thread.
// Two jobs:
//  person: one frame of the message video -> a small map of which way each bit of their body
//          faces (normals), so the app can light them from the room's lamp side.
//  room:   the recipient's camera picture -> distance to everything in metres, so the person can
//          stand behind the sofa on phones without a depth sensor. The model only knows "nearer"
//          and "further", so we scale it with the floor, whose distance we know exactly.
import * as ort from './vendor/ort/ort.webgpu.min.mjs';

const BASE = new URL('./', import.meta.url).href;
let sess = null, ep = '';
const MEAN = [0.485, 0.456, 0.406], STD = [0.229, 0.224, 0.225];

async function init(want) {
  ort.env.wasm.wasmPaths = BASE + 'vendor/ort/';
  ort.env.wasm.numThreads = 1;              // GitHub Pages can't turn on shared memory for threads
  ort.env.logLevel = 'error';
  const model = await (await fetch(BASE + 'vendor/depth/da2s-q4.onnx')).arrayBuffer();
  const tries = [];
  if (want !== 'wasm' && self.navigator && navigator.gpu) tries.push('webgpu');
  tries.push('wasm');
  let err;
  for (const e of tries) {
    try { sess = await ort.InferenceSession.create(model, { executionProviders: [e], graphOptimizationLevel: 'all' }); ep = e; return; }
    catch (x) { err = x; }
  }
  throw err;
}

// RGBA bytes -> normalised CHW float tensor; pixels with alpha < 255 sit on mid grey
async function infer(rgba, w, h) {
  const n = w * h, x = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    const a = rgba[i * 4 + 3] / 255;
    for (let c = 0; c < 3; c++) x[c * n + i] = ((rgba[i * 4 + c] / 255) * a + 0.5 * (1 - a) - MEAN[c]) / STD[c];
  }
  const out = await sess.run({ [sess.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, h, w]) });
  return out[sess.outputNames[0]].data;   // relative inverse depth, h x w, bigger = nearer
}

function blur(a, w, h, r) {
  const t = new Float32Array(a.length), o = new Float32Array(a.length), k = r | 0, s = 2 * k + 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let i = -k; i <= k; i++) m += a[y * w + Math.min(w - 1, Math.max(0, x + i))]; t[y * w + x] = m / s; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let m = 0; for (let i = -k; i <= k; i++) m += t[Math.min(h - 1, Math.max(0, y + i)) * w + x]; o[y * w + x] = m / s; }
  return o;
}

// Body normals. Depth is scaled to the person's own near-to-far range so the result doesn't
// depend on how far they stood from their phone. Output: tile TW x TH, RGBA, top row first,
// R = x (right), G = y (up), both 0..255 around 128.
function personNormals(d, rgba, w, h, TW, TH) {
  const n = w * h; let hasA = false;
  for (let i = 0; i < n; i += 7) if (rgba[i * 4 + 3] < 250) { hasA = true; break; }
  const vals = [];
  for (let i = 0; i < n; i++) {
    const x = i % w, y = (i / w) | 0;
    if (hasA ? rgba[i * 4 + 3] > 128 : (x > w * 0.25 && x < w * 0.75 && y > h * 0.1 && y < h * 0.9)) vals.push(d[i]);
  }
  vals.sort((p, q) => p - q);
  const lo = vals[(vals.length * 0.03) | 0] || 0, hi = vals[(vals.length * 0.97) | 0] || 1, rg = Math.max(1e-6, hi - lo);
  const z = new Float32Array(n); for (let i = 0; i < n; i++) z[i] = (d[i] - lo) / rg;
  const s = blur(z, w, h, Math.max(2, Math.round(w / 35)));   // wide enough that the slope turns smoothly across the middle of the body (a narrow one made a hard light/dark line down the face)
  const K = w * 0.11;   // how strongly depth steps turn into slopes (tuned against the photo test)
  const tile = new Uint8ClampedArray(TW * TH * 4);
  for (let ty = 0; ty < TH; ty++) for (let tx = 0; tx < TW; tx++) {
    const x = Math.min(w - 2, Math.max(1, Math.round((tx + 0.5) / TW * w))), y = Math.min(h - 2, Math.max(1, Math.round((ty + 0.5) / TH * h)));
    const gx = (s[y * w + x + 1] - s[y * w + x - 1]) * 0.5 * K, gy = (s[(y + 1) * w + x] - s[(y - 1) * w + x]) * 0.5 * K;
    // nearer = bigger: a surface getting nearer to the right faces left
    let nx = -gx, ny = gy; const l = Math.hypot(nx, ny, 1); nx /= l; ny /= l;
    const o = (ty * TW + tx) * 4; tile[o] = 128 + nx * 127; tile[o + 1] = 128 + ny * 127; tile[o + 2] = 255; tile[o + 3] = 255;
  }
  return tile;
}

// Room depth in metres. P: projection, C: camera-to-world (both column-major), floorY: floor
// height in the same space. Rows top row first (the model needs the picture the right way up).
function roomMetres(d, w, h, P, C, floorY) {
  const sx = P[0], sy = P[5], ox = P[8], oy = P[9];
  const S = [], D = [];
  for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) {
    const xn = (i + 0.5) / w * 2 - 1, yn = 1 - (j + 0.5) / h * 2;
    const vx = (xn + ox) / sx, vy = (yn + oy) / sy, vz = -1;
    const wy = C[1] * vx + C[5] * vy + C[9] * vz;
    if (wy > -1e-3) continue;                              // ray never reaches the floor
    const t = (floorY - C[13]) / wy;
    if (t < 0.3 || t > 7) continue;
    S.push(1 / t); D.push(d[j * w + i]);
  }
  if (S.length < 60) return null;
  // d = a / z + b, refitted after dropping what isn't floor (furniture is nearer than the floor
  // behind it, so it sits well above the line)
  let keep = S.map(() => true), a = 0, b = 0, inl = 0;
  for (let it = 0; it < 4; it++) {
    let n = 0, ms = 0, md = 0, sss = 0, ssd = 0;
    for (let k = 0; k < S.length; k++) if (keep[k]) { n++; ms += S[k]; md += D[k]; }
    if (n < 30) return null;
    ms /= n; md /= n;
    for (let k = 0; k < S.length; k++) if (keep[k]) { sss += (S[k] - ms) ** 2; ssd += (S[k] - ms) * (D[k] - md); }
    a = ssd / Math.max(1e-9, sss); b = md - a * ms;
    const res = S.map((s, k) => Math.abs(D[k] - (a * s + b))), sorted = res.slice().sort((p, q) => p - q), med = sorted[(sorted.length / 2) | 0] + 1e-6;
    keep = res.map(r => r < med * 2.2); inl = keep.filter(Boolean).length / S.length;
  }
  if (!(a > 0) || inl < 0.35) return null;
  const z = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) { const q = d[i] - b; z[i] = q > a / 15 ? Math.min(15, a / q) : 15; }
  return { z, a, b, inl };
}

let ready = null;
self.onmessage = async ({ data: m }) => {
  try {
    if (!ready) ready = init(m.ep);
    await ready;
    if (m.type === 'init') { self.postMessage({ type: 'ready', ep }); return; }
    const t0 = performance.now();
    const d = await infer(m.rgba, m.w, m.h);
    if (m.type === 'person') {
      const tile = personNormals(d, m.rgba, m.w, m.h, m.TW, m.TH);
      self.postMessage({ type: 'person', id: m.id, i: m.i, tile, ms: performance.now() - t0 }, [tile.buffer]);
    } else if (m.type === 'room') {
      const r = roomMetres(d, m.w, m.h, m.P, m.C, m.floorY);
      if (r) self.postMessage({ type: 'room', id: m.id, z: r.z, w: m.w, h: m.h, P: m.P, C: m.C, inl: r.inl, ms: performance.now() - t0 }, [r.z.buffer]);
      else self.postMessage({ type: 'room', id: m.id, z: null, ms: performance.now() - t0 });
    } else if (m.type === 'raw') {
      self.postMessage({ type: 'raw', id: m.id, d, ms: performance.now() - t0 });
    }
  } catch (e) { self.postMessage({ type: 'error', id: m.id, error: String(e && e.message || e), ep }); }
};
