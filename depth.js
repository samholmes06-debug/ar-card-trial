// On-phone depth, shared by two realism features (see depthwork.js for the model side):
//  1. relight: the shape of the person's body, frame by frame, so the room's lamp lights one
//     side of them and leaves the other a touch darker.
//  2. room depth: for phones whose AR has no depth sensor, so the person can stand behind the
//     sofa and be hidden by it.
// Everything runs in a worker. If the phone is too slow or the model fails to load, both simply
// stay off and the app looks as it did before.

let wk = null, ep = '', failed = false, busy = false, waitRoom = null;
const pend = new Map();
let seq = 0;

export function depthState() { return { ep, failed, ok: !!wk && !!ep } }

export function startDepth() {
  if (wk || failed) return;
  try {
    wk = new Worker(new URL('./depthwork.js?v=94', import.meta.url), { type: 'module' });
    wk.onmessage = ({ data: m }) => {
      if (m.type === 'ready') { ep = m.ep; pump(); return; }
      if (m.type === 'error') { console.warn('depth', m.error); if (!ep) { failed = true; wk.terminate(); wk = null; } }
      busy = false;
      const cb = pend.get(m.id); pend.delete(m.id); if (cb) cb(m.type === 'error' ? null : m);
      pump();
    };
    wk.onerror = e => { console.warn('depth worker', e.message); failed = true; wk = null; };
    wk.postMessage({ type: 'init', ep: new URLSearchParams(location.search).get('depthep') || '' });
  } catch (e) { failed = true; console.warn('depth off', e); }
}

function send(m, transfer) {
  return new Promise(res => { const id = ++seq; pend.set(id, res); busy = true; wk.postMessage({ ...m, id }, transfer); });
}

// ---------- 1. body shape ----------
// A small picture (TW x TH) per sampled frame, packed into one texture: x = which way left/right
// that bit of body faces, y = up/down. Frames are done in the order they'll be watched, starting
// from where the video is now, so the lighting is ready before each moment plays.
export const TW = 64, TH = 112, FPS = 5, COLS = 16;
export function bodyShape(srcVideo, layout) {
  const S = { n: 0, rows: 0, data: null, done: null, ready: 0, dirty: false, stop: false, fps: FPS, cols: COLS, onTile: null };
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.src = srcVideo.currentSrc || srcVideo.src;
  const W = 196, H = 350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  // never wait forever: a disposed or broken video must not jam the queue for the next one
  const seek = t => new Promise((r, no) => {
    const done = ok => { clearTimeout(tm); v.removeEventListener('seeked', on); v.removeEventListener('emptied', bad); v.removeEventListener('error', bad); ok ? r() : no(new Error('seek')); };
    const on = () => done(true), bad = () => done(false), tm = setTimeout(bad, 4000);
    v.addEventListener('seeked', on); v.addEventListener('emptied', bad); v.addEventListener('error', bad);
    if (S.stop) return bad();
    v.currentTime = t;
  });
  S.next = () => {
    if (!S.done) return -1;
    const now = Math.floor((srcVideo.currentTime || 0) * FPS);
    for (let k = 0; k < S.n; k++) { const i = (now + 1 + k) % S.n; if (!S.done[i]) return i; }
    return -1;
  };
  S.job = async () => {
    const i = S.next(); if (i < 0 || S.stop) return null;
    S.done[i] = 2;   // in flight
    await seek(Math.min(v.duration - 0.01, i / FPS));
    const vw = v.videoWidth, vh = v.videoHeight;
    cx.clearRect(0, 0, W, H);
    if (layout === 'pro') {
      // colour on the left half, the cut-out mask on the right half: rebuild a transparent frame
      cx.drawImage(v, vw / 2, 0, vw / 2, vh, 0, 0, W, H);
      const m = cx.getImageData(0, 0, W, H).data;
      cx.drawImage(v, 0, 0, vw / 2, vh, 0, 0, W, H);
      const im = cx.getImageData(0, 0, W, H);
      for (let p = 0; p < W * H; p++) im.data[p * 4 + 3] = m[p * 4];
      return { i, rgba: im.data };
    }
    cx.drawImage(v, 0, 0, vw, vh, 0, 0, W, H);
    return { i, rgba: cx.getImageData(0, 0, W, H).data };
  };
  S.put = (i, tile) => {
    const c = i % COLS, r = Math.floor(i / COLS), aw = COLS * TW;
    for (let y = 0; y < TH; y++) S.data.set(tile.subarray(y * TW * 4, (y + 1) * TW * 4), ((r * TH + y) * aw + c * TW) * 4);
    S.done[i] = 1; S.ready++; S.dirty = true;
  };
  v.addEventListener('loadedmetadata', () => {
    const dur = isFinite(v.duration) ? v.duration : (srcVideo.duration || 30);
    S.n = Math.max(1, Math.floor(dur * FPS)); S.rows = Math.ceil(S.n / COLS);
    S.data = new Uint8Array(COLS * TW * S.rows * TH * 4).fill(128); S.done = new Uint8Array(S.n);
    bodies.push(S); pump();
  }, { once: true });
  v.load();
  S.dispose = () => { S.stop = true; v.removeAttribute('src'); v.load(); const k = bodies.indexOf(S); if (k >= 0) bodies.splice(k, 1); };
  return S;
}
const bodies = [];

// ---------- 2. room depth ----------
// The caller hands over a camera picture (top row first) with the camera's projection and pose.
// Room jobs jump the queue: hiding behind furniture must keep up with the phone moving.
export function roomDepth(rgba, w, h, P, C, floorY) {
  if (!wk || !ep) return Promise.resolve(null);
  if (busy) { if (waitRoom) waitRoom.res(null); return new Promise(res => { waitRoom = { m: { type: 'room', rgba, w, h, P, C, floorY }, res }; }); }
  return send({ type: 'room', rgba, w, h, P, C, floorY }, [rgba.buffer]);
}

let pumping = false;
async function pump() {
  if (!wk || busy || pumping) return;
  if (waitRoom) { const q = waitRoom; waitRoom = null; send(q.m, [q.m.rgba.buffer]).then(q.res); return; }
  const S = bodies.find(b => !b.stop && b.next() >= 0); if (!S || !ep) { if (S && !ep) setTimeout(pump, 400); return; }
  pumping = true;
  let j = null; try { j = await S.job(); } catch (e) { console.warn('body frame', e); }
  pumping = false;
  if (!j || busy) { if (j) { S.done[j.i] = 0; setTimeout(pump, 50); } return; }
  send({ type: 'person', i: j.i, rgba: j.rgba, w: 196, h: 350, TW, TH }, [j.rgba.buffer]).then(m => { if (m && m.tile && !S.stop) S.put(m.i, m.tile); else if (S.done) S.done[j.i] = 0; });
}
