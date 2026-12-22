// Pictures of the person's own card for the ordinary screens (the front, and stood open with them in it), drawn by the very same
// 3D card that opens on the other phone, so a picture can sit exactly where the live card will be. Nothing here is a stand-in.
import { makeStage, build, Sim, pose, loadAssets, coloursFor, frontTex, aim, sizing, dropStage } from './card23.js?v=180';

/** where the closed card's picture sits, in drawing units from the middle of the screen */
export const FRONT = { x: -167, y: -173, w: 334, h: 362 };
export const OPEN = { x: -173, y: -199, w: 350, h: 407 };
/** the angle the closed card is drawn at. The live card takes over from this angle, then starts to move */
export const STILL = { y: 3, p: 1.2 };
const NOTHING = () => Object.assign(document.createElement('canvas'), { width: 560, height: 672 });
// the shadow fades to nothing before the picture's edge, so it never ends in a straight line on the page
const soften = cv => {
  const W = cv.width, H = cv.height, o = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = o.getContext('2d'), s = 2.4; c.drawImage(cv, 0, 0); c.globalCompositeOperation = 'destination-in';
  const fade = (g, from) => { for (let i = 0; i <= 8; i++) { const t = i / 8; g.addColorStop(t, `rgba(0,0,0,${from ? 1 - t * t * (3 - 2 * t) : t * t * (3 - 2 * t)})`); } return g; };
  const m = 5 * s, b = 17 * s;
  c.fillStyle = fade(c.createLinearGradient(0, 0, m, 0)); c.fillRect(0, 0, W, H); c.fillStyle = fade(c.createLinearGradient(W - m, 0, W, 0), 1); c.fillRect(0, 0, W, H); c.fillStyle = fade(c.createLinearGradient(0, H - b, 0, H), 1); c.fillRect(0, 0, W, H);
  return o;
};
const canvasUrl = cv => new Promise(ok => cv.toBlob(b => ok(b ? URL.createObjectURL(b) : ''), 'image/webp', .92));

// a card held still at one moment, drawn on a clear background. box = the part of a 390 x 760 screen to draw, scale = pixels per unit
async function still(cv, { occ, head, raw, inside }, box, scale) {
  const st = makeStage(cv), A = await loadAssets(occ, '');
  await build(st, { ...coloursFor(occ), o: head.o, n: head.n }, { photos: [], gift: null }, A);
  const W = 390, H = 760; aim(st, W, H); st.ren.setPixelRatio(1); st.ren.setSize(Math.round(box.w * scale), Math.round(box.h * scale), false);
  st.cam.setViewOffset(W, H, W / 2 + box.x, H / 2 + box.y, box.w, box.h);
  return { st, draw(M, angle, src) { pose(st, M, { raw: src || raw || NOTHING(), inside, still: { ...angle, k: 1 } }, { on: true, y: 0, p: 0 }); st.ren.render(st.scene, st.cam); }, drop: () => dropStage(st) };
}
const closed = () => { const M = Sim(0, false); M.t = 9; M.arr.x = 1; M.t0 = 9; M.sk = 0; return M; };
export const opened = () => { const M = Sim(0, false); M.user = true; M.t0 = 9; M.ang.target = 180; for (let i = 0; i < 240 * 12 && !(M.playing && M.tau > 2.3); i++) M.step(1 / 240); M.cream = true; return M; };

// no 3D on this phone: the same front, flat
async function flat({ occ, head }) {
  const A = await loadAssets(occ, ''), t = frontTex({ ...coloursFor(occ), o: head.o, n: head.n }, A.P, A.LOGO), k = 2.4, cv = document.createElement('canvas'); cv.width = FRONT.w * k; cv.height = FRONT.h * k;
  const c = cv.getContext('2d'); c.scale(k, k); c.beginPath(); c.roundRect(6, 3, 322, 339, 12); c.clip(); c.drawImage(t, 0, 0, t.width, 948, 6, 3, 322, 339); return canvasUrl(cv);
}

/** o: occ, head {o, n}, raw (the sender, 560 x 672) or null, inside. Gives { front, open } as picture addresses (open only with a sender) */
export async function cardPics(o) {
  const cv = document.createElement('canvas'), out = { front: '', open: '' }; let v = null;
  try {
    v = await still(cv, o, FRONT, 2.4); v.draw(closed(), STILL); out.front = await canvasUrl(soften(cv));
    if (o.raw) { const s = 2.4, W = 390, H = 760; v.st.ren.setSize(OPEN.w * s, OPEN.h * s, false); v.st.cam.setViewOffset(W, H, W / 2 + OPEN.x, H / 2 + OPEN.y, OPEN.w, OPEN.h); v.draw(opened(), { y: 0, p: 0 }); out.open = await canvasUrl(soften(cv)); }
  } catch (e) { console.warn('card picture', e); if (!out.front) out.front = await flat(o); }
  if (v) v.drop();
  return out;
}

/** the open card, live, for Framing: draw(raw) shows the sender where they are now. */
export async function cardView(cv, o, scale) {
  const v = await still(cv, o, OPEN, scale), M = opened();
  return { draw: raw => v.draw(M, { y: 0, p: 0 }, raw), drop: v.drop };
}

/** the closed card's place on this screen, in screen pixels */
export function frontAt(W, H) { const { Z, K } = sizing(W, H), k = Z * K; return { left: W / 2 + FRONT.x * k, top: H / 2 + FRONT.y * k, width: FRONT.w * k, height: FRONT.h * k, k }; }
