// Scanning a 6x4 print. Finds the print through the stage's own camera, lifts the card off it, and leaves
// the card resting exactly where the stage always rests it, ready to swipe open. After that the stage is
// on its own again: nothing here runs any more.
// If the print can't be found within a few seconds, the card simply arrives, so nobody gets stuck.
//
//   const { scan } = await import(at + '/scan.js');          // fetch it early, before they tap
//   await scan(frame, { on: () => { /* the camera is showing: take the first page away */ } });
//
// frame: the stage's iframe, once it has said "ready". It must be called from their tap.
// Gives back { camera, found }. With no camera the card arrives on its plain background, as it does from a link.
const LIFT = 1.5, GIVE_UP = 4;
// The 6x4 print is 102 x 152 mm. Its code is 14 mm wide, and the code's middle is 37.6 mm right and 66.1 mm below the print's middle.
const CODE = 14, DX = 37.6, DY = 66.1, PRINT = 102;
const now = () => performance.now() / 1000;
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };

const jsqr = () => import(new URL('jsQR.js', import.meta.url)).then(() => null);
// Phones that can read codes themselves (Chrome on Android) do it better and from further away; the rest use jsQR.
const reader = (async () => {
  try { if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) return new BarcodeDetector({ formats: ['qr_code'] }); } catch { /* jsQR it is */ }
  return jsqr();
})();

async function corners(cam, w, h, ctx) {
  const own = await reader;
  if (own) try { const [c] = await own.detect(cam); const k = w / cam.videoWidth; return c ? c.cornerPoints.map((p) => ({ x: p.x * k, y: p.y * k })) : null; } catch { if (!window.jsQR) await jsqr(); }
  ctx.drawImage(cam, 0, 0, w, h);
  const q = window.jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
  return q && [q.location.topLeftCorner, q.location.topRightCorner, q.location.bottomRightCorner, q.location.bottomLeftCorner];
}

async function findPrint(cam, w, h, ctx) {
  const q = await corners(cam, w, h, ctx); if (!q) return null;
  const [a, b, c, d] = q;
  const mm = (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - d.x, c.y - d.y)) / 2 / CODE, r = Math.atan2(b.y - a.y + c.y - d.y, b.x - a.x + c.x - d.x);
  const x = (a.x + b.x + c.x + d.x) / 4, y = (a.y + b.y + c.y + d.y) / 4;
  return { x: x - (DX * Math.cos(r) - DY * Math.sin(r)) * mm, y: y - (DX * Math.sin(r) + DY * Math.cos(r)) * mm, w: PRINT * mm, r };
}

// Where the shut card rests, read off the stage itself so it can never be out of step with it. Its soft shadow is left out.
function resting(cv) {
  const W = 195, H = 422, c = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
  c.drawImage(cv, 0, 0, W, H);
  const d = c.getImageData(0, 0, W, H).data; let l = W, r = 0, t = H, b = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 230) { l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1); }
  return r > l ? { x: l + r, y: t + b, w: (r - l) * 2 } : { x: 195, y: 422, w: 322 };       // in the stage's own 390 x 844
}

export async function scan(frame, { on } = {}) {
  const w = frame.contentWindow, d = w.document, cam = d.querySelector('video.cam'), cv = d.querySelector('.phone canvas'), land = d.querySelector('.land'), snd = d.querySelector('video:not(.cam),audio');
  snd?.play?.().catch(() => {}); snd?.pause?.();                                             // from their tap, so the sound is allowed later
  await w.dottio.camera(true);
  if (!cam.srcObject || !cam.videoWidth) { frame.classList.add('on'); await w.dottio.arrive(false); on?.(); return { camera: false, found: false }; }

  const rest = resting(cv); let print = null;
  cv.style.opacity = 0; land.style.visibility = 'hidden'; frame.classList.add('on');
  const hint = Object.assign(document.createElement('div'), { textContent: 'Point at the photo', className: 'pointhint' }); hint.setAttribute('role', 'status');
  hint.style.cssText = 'position:fixed;left:24px;right:24px;bottom:calc(48px + env(safe-area-inset-bottom));z-index:5;text-align:center;color:#fff;font-weight:700;font-size:17px;text-shadow:0 1px 10px #0009;opacity:0;transition:opacity .4s;pointer-events:none';
  document.body.append(hint); on?.(); setTimeout(() => { if (!print) hint.style.opacity = 1; }, 350);

  const vw = cam.videoWidth, vh = cam.videoHeight, k = Math.min(1, 1280 / Math.max(vw, vh)), W = Math.round(vw * k), H = Math.round(vh * k);
  const ctx = Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: true });
  const began = now();
  while (!print && now() - began < GIVE_UP) { print = await findPrint(cam, W, H, ctx).catch(() => null); if (!print) await new Promise((r) => setTimeout(r, 80)); }
  hint.style.opacity = 0; setTimeout(() => hint.remove(), 500);

  // from the camera's picture to the stage's own measurements: the picture fills the screen and is cut to fit
  const box = cv.getBoundingClientRect(), z = box.width / 390, cb = cam.getBoundingClientRect(), s = Math.max(cb.width / W, cb.height / H);
  const at = print && { x: (cb.left + cb.width / 2 + (print.x - W / 2) * s - box.left) / z, y: (cb.top + cb.height / 2 + (print.y - H / 2) * s - box.top) / z, w: print.w * s / z, r: print.r };
  const from = at || { x: rest.x, y: rest.y + 30, w: rest.w * .9, r: 0 };
  scan.last = { from: at, rest, z };

  cv.style.transformOrigin = `${rest.x}px ${rest.y}px`;
  const t0 = now();
  await new Promise((done) => requestAnimationFrame(function step() {
    const t = now() - t0, e = ease(t / LIFT);
    cv.style.opacity = ease(t / .35);
    cv.style.transform = e < 1 ? `translate(${(from.x - rest.x) * (1 - e)}px,${(from.y - rest.y) * (1 - e)}px) rotate(${from.r * (1 - e)}rad) scale(${(from.w + (rest.w - from.w) * e) / rest.w})` : '';
    if (e < 1) requestAnimationFrame(step); else done();
  }));
  cv.style.transformOrigin = ''; cv.style.opacity = '';
  await w.dottio.arrive(true); w.__t.set(.7);                                                // the stage takes over: the card is at rest, and can be swiped open
  setTimeout(() => { land.style.visibility = ''; }, 1200);
  return { camera: true, found: !!print };
}
