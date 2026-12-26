// Scan the code on a printed memory and the dottio it belongs to arrives: the same card as the link,
// lifting off the print and settling in front of you. It then stays with you wherever the phone points.
// If the print can't be found within a few seconds, the card simply arrives, so nobody gets stuck.
const $ = (id) => document.getElementById(id), test = window.__test;
const now = () => performance.now() / 1000;
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
const LIFT = 1.5, GIVE_UP = 4;
// On the 88 x 107 mm print, the code is 17 mm wide and its middle is 31 mm right and 41.75 mm below the print's middle.
const CODE = 17, DX = 31, DY = 41.75, PRINT = 88;
const cardReady = new Promise((r) => addEventListener('message', (e) => e.data === 'card-ready' && r()));

function findPrint(source, w, h, ctx) {
  ctx.drawImage(source, 0, 0, w, h);
  const q = window.jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
  if (!q) return null;
  const { topLeftCorner: a, topRightCorner: b, bottomRightCorner: c, bottomLeftCorner: d } = q.location;
  const mm = (Math.hypot(b.x - a.x, b.y - a.y) + Math.hypot(c.x - d.x, c.y - d.y)) / 2 / CODE, r = Math.atan2(b.y - a.y + c.y - d.y, b.x - a.x + c.x - d.x);
  const x = (a.x + b.x + c.x + d.x) / 4, y = (a.y + b.y + c.y + d.y) / 4;
  return { x: x - (DX * Math.cos(r) - DY * Math.sin(r)) * mm, y: y - (DX * Math.sin(r) + DY * Math.cos(r)) * mm, w: PRINT * mm, r, text: q.data };
}

export async function run(source, sw, sh) {
  $('stage').style.visibility = 'visible'; await cardReady;
  const frame = $('card'), win = frame.contentWindow, cv = win.__cv;
  const k = Math.min(1, 1280 / Math.max(sw, sh)), w = Math.round(sw * k), h = Math.round(sh * k);
  const ctx = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true });
  const began = now(); let from = null, t0 = 0, opened = false, last = -1;
  const step = () => {
    const t = now();
    if (!t0 && t - last > .08) {
      last = t; const p = findPrint(source, w, h, ctx);
      if (p) { const s = Math.max(innerWidth / w, innerHeight / h); from = { x: p.x * s + (innerWidth - w * s) / 2, y: p.y * s + (innerHeight - h * s) / 2, w: p.w * s, r: p.r }; }
      if (p || t - began > GIVE_UP) {
        t0 = t; $('hint').style.opacity = 0;
        const room = Object.assign(document.createElement('canvas'), { width: 96, height: 170 }); room.getContext('2d').drawImage(source, 0, 0, 96, 170); win.__room(room);
      }
    }
    if (t0) {
      const e = ease((t - t0) / LIFT), z = Math.min(innerWidth / 390, innerHeight / 780);
      const rest = { x: innerWidth / 2, y: innerHeight / 2 + REST.y * z, w: REST.w * z }, f = from || { x: rest.x, y: rest.y + 30, w: rest.w * .9, r: 0 };
      const s = (f.w + (rest.w - f.w) * e) / rest.w, x = f.x + (rest.x - f.x) * e, y = f.y + (rest.y - f.y) * e;
      cv.style.transformOrigin = `50% ${(rest.y - (innerHeight / 2 - 390 * z)) / z + 32}px`;
      cv.style.transform = e < 1 ? `translate(${(x - rest.x) / z}px,${(y - rest.y) / z}px) rotate(${f.r * (1 - e)}rad) scale(${s})` : '';
      frame.style.opacity = ease((t - t0) / .35);
      if (e >= 1 && !opened) { opened = true; frame.style.pointerEvents = 'auto'; win.__t.set(.6); frame.focus(); return; }
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
// the shut card at rest on the card page: its middle, from the middle of the screen, and its width (at 390 wide)
const REST = { y: 2, w: 322 };

if (test) run(test.canvas, test.canvas.width, test.canvas.height);
else $('go').onclick = async () => {
  try { await (window.DeviceOrientationEvent?.requestPermission?.()); } catch { /* the card still works, it just doesn't tilt */ }
  try {
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } });
    const c = Object.assign(document.createElement('video'), { muted: true, playsInline: true, srcObject: s }); $('stage').prepend(c);
    await new Promise((r) => { c.onloadedmetadata = r; }); await c.play(); $('start').remove(); await run(c, c.videoWidth, c.videoHeight); window.__live = true;
  } catch (e) { console.error(e); $('start').querySelector('p').textContent = e.name === 'NotAllowedError' ? 'The camera is switched off for this page. Allow it in your browser’s settings, then try again.' : 'That didn’t work on this phone. (' + (e.message || e) + ')'; }
};
