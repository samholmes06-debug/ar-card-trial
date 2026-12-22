// 35a, the send-off: their opening, in reverse. The treat slides into its envelope, the photos drop into the fold, the card shuts,
// turns to its front and lifts away. Plays by itself once the message has been shared; a tap skips it.
// Ported from walkthrough-site/card/index.html (m=send). Everything in it is the sender's own: their cut-out, words, photos, treat.
import { makeStage, build, Sim, pose, loadAssets, coloursFor, aim, dropStage, EZ, OP, ss } from './card23.js?v=181';

// {when it starts, how long it takes}, in seconds
const SEND = { gift: [.1, 1.35], pd: [.45, .8], ek: [.05, 1.15], env: [1.38, .8], ph: [2.2, .9], tau: [1.9, 1.65], turn: [3.4, 1], fly: [4.62, .95], end: 5.3 };
const part = (t, [a, d]) => Math.max(0, Math.min(1, (t - a) / d)), TAU = 2.1;

/** o: E, w, occ, head, raw (the sender, 560 x 672), inside, photos, giftIcon, giftLine, cover() once this is over the page, buzz. Resolves when it has gone */
export async function sendOff(o) {
  const { w } = o, n = (o.photos || []).length, gift = w.has ? { amt: w.amt, line: o.giftLine } : null, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const host = document.createElement('div'); host.className = 'sndoff'; host.setAttribute('role', 'img'); host.setAttribute('aria-label', `Your card is on its way to ${w.W}`);
  host.style.cssText = 'position:fixed;inset:0;z-index:85;background:#FFFCF8;opacity:0;transition:opacity .3s;touch-action:none';
  const gl = document.createElement('canvas'); gl.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .35s'; host.append(gl); document.body.append(host);
  let st = null, gone = false; const e = o.E, raw = Object.assign(document.createElement('canvas'), { width: 560, height: 672 }), rc = raw.getContext('2d'), eng = document.createElement('div'); eng.style.cssText = 'position:absolute;width:280px;height:336px;visibility:hidden';
  if (o.raw) rc.drawImage(o.raw, 0, 0); host.prepend(eng);
  const M = Sim(n, !!gift), fit = () => { const W = host.clientWidth, H = host.clientHeight; if (!st || !W) return; st.ren.setPixelRatio(Math.min(2, devicePixelRatio || 1)); st.ren.setSize(W, H, false); aim(st, W, H); };
  const at = t => {
    Object.assign(M, { landed: true, playing: true, cream: true, n, big: -1, man: 1, fin: 0, fn: false, opened: !!gift, touched: true, oq: gift ? OP.end * (1 - part(t, SEND.gift)) : 0, pd: ss(part(t, SEND.pd)), ek: 1 - EZ.fold(part(t, SEND.ek)), envP: gift ? 1 - part(t, SEND.env) : 0, ph: n ? 3 * (1 - part(t, SEND.ph)) : 0, tau: TAU * (1 - part(t, SEND.tau)), fly: part(t, SEND.fly) });
    M.ang.x = 180 * (1 - EZ.fold(part(t, SEND.turn))); M.ang.v = 0; M.layers();
  };
  const done = () => { gone = true; removeEventListener('resize', fit); try { e.win.stop(); e.win.setMuted(false); } catch {} if (st) dropStage(st); host.style.opacity = 0; setTimeout(() => host.remove(), 300); };
  try {
    await new Promise(ok => requestAnimationFrame(() => { host.style.opacity = 1; setTimeout(ok, 300); })); if (o.cover) o.cover();
    const A = await loadAssets(o.occ, o.giftIcon); st = makeStage(gl); await build(st, { ...coloursFor(o.occ), o: o.head.o, n: o.head.n }, { photos: o.photos || [], gift, film: false }, A); fit(); addEventListener('resize', fit);
    // the sender keeps moving while it packs up, without a sound
    try { e.win.setMuted(true); await e.win.start({ host: eng, w: 280, h: 336, headK: o.inside ? .2 : .036, fillSides: true, afterRender: cv => { rc.clearRect(0, 0, 560, 672); rc.drawImage(cv, 0, 0, 560, 672); } }); } catch (err) { console.warn('send-off video', err); }
    const p0 = { raw, inside: !!o.inside, still: { y: 0, p: 0, k: 1 } }, draw = t => { at(t); pose(st, M, p0, { on: true, y: 0, p: 0 }); st.ren.render(st.scene, st.cam); };
    // parts they didn't add are left out, and so is the wait for them
    let t = gift ? 0 : n ? .4 : 1.55, skip = false; M.t = 9; M.arr.x = 1; draw(t); try { await st.ren.compileAsync(st.scene, st.cam); } catch {} draw(t); gl.style.opacity = 1;
    host.addEventListener('pointerdown', () => { skip = true; });
    await new Promise(ok => {
      const T0 = performance.now(); let last = T0, lead = .3, turned = false; window.__snd = { draw: v => draw(t = v), get t() { return t; }, set hold(v) { lead = v ? 1e9 : 0; if (!v) t = 5; } };
      const tick = now => {
        const dt = Math.min(.1, (now - last) / 1000); last = now; if (skip || (lead < 9 && now - T0 > 9000)) return ok();   // a tap skips it, and a very slow phone is never kept waiting
        if (calm) { if (now - T0 > 1100) return ok(); } else if (lead > 0) lead -= dt; else t += dt;   // Reduce Motion: the card is shown, then simply fades
        if (!turned && t > SEND.tau[0] + SEND.tau[1] - .1) { turned = true; if (o.buzz) o.buzz(8); }
        M.t += dt; draw(t); if (t >= SEND.end) return ok(); requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  } catch (err) { console.warn('send-off', err); }
  delete window.__snd; if (!gone) done();
}
