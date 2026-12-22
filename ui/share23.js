// 67b "Show it off": swipe between the looks before sharing. My room is the film as it was taken; Blush and Cream are the same card
// on a plain colour, played through once and filmed on the phone when that look is chosen (the treat is always left out).
// Ported from walkthrough-site/card/index.html (m=share): the background moves a little slower than the card, so it has depth.
const LOOKS = [['My room', ''], ['Blush', '#FBE3EA'], ['Cream', '#FFF6E6']], STEP = 260;
const X = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2B1A3A" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const CSS = `
.shr{position:absolute;inset:0;background:#FFFCF8;color:#2B1A3A;text-align:center;pointer-events:auto;z-index:30;animation:shrIn .35s ease-out}@keyframes shrIn{from{opacity:0}}
.shr .cx{position:absolute;right:20px;top:16px;width:44px;height:44px;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 1.5px #E6E1EA;display:grid;place-items:center;padding:0;z-index:2}
.shr h3{position:absolute;left:20px;right:20px;top:66px}.s23 .shr h3{font-size:28px}.shr>p{position:absolute;left:20px;right:20px;top:102px;margin:0}
.shr .car{position:absolute;left:0;width:390px;display:flex;gap:14px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;padding:12px 72px 34px;scrollbar-width:none;touch-action:pan-x;transform-origin:50% 0;outline:none}.shr .car::-webkit-scrollbar{display:none}
.shr .fl{flex:0 0 246px;height:420px;scroll-snap-align:center;border-radius:30px;overflow:hidden;position:relative;box-shadow:0 20px 34px -20px rgba(43,26,58,.5);will-change:transform;isolation:isolate}
.shr .bgx{position:absolute;inset:0 -30px;will-change:transform}.shr .fl canvas,.shr .fl video{position:absolute;left:0;top:-8.5px;width:246px;height:437.3px;object-fit:cover;will-change:transform}
.shr .bar{position:absolute;left:24px;right:24px;bottom:20px;height:6px;border-radius:3px;background:rgba(43,26,58,.14);overflow:hidden;opacity:0;transition:opacity .3s}.shr .bar.on{opacity:1}.shr .bar i{display:block;height:100%;width:0;background:#F2475F;border-radius:3px}
.shr .cn{position:absolute;left:0;right:0;font-weight:700;font-size:17px}
.shr .ft{position:absolute;left:24px;right:24px;bottom:max(14px,env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center}.shr .ft .pb{margin:0}.shr .ft .pl{margin-top:4px}.shr [disabled]{opacity:.55}
@media(prefers-reduced-motion:reduce){.shr{animation:none}}
`;
/** o.host (390 wide, scaled), o.SH() its height, o.film {blob, type, name, url} or null, o.picture() the open card on a clear 9:16 canvas,
 *  o.canFilm(), o.make(colour, step(share done, canvas)) -> film, o.toast, o.buzz, o.onClose() */
export function openShare(o) {
  const looks = LOOKS.filter((l, i) => i || o.film), pic = o.picture(), made = {}, calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let cur = 0, busy = false, gone = false;
  const r = document.createElement('div'); r.className = 'shr'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-label', 'Show it off');
  r.innerHTML = `<style>${CSS}</style><button class="cx" aria-label="Close">${X}</button><h3>Show it off<span class="dot">.</span></h3><p>Swipe to choose how it looks.</p><div class="car" tabindex="0" role="group" aria-label="Looks for your video"></div><div class="cn" aria-live="polite"></div><div class="ft"><button class="pb"></button><button class="pl">Save it instead</button></div>`;
  const q = s => r.querySelector(s), car = q('.car'), go = q('.pb'), save = q('.pl');
  const tiles = looks.map(([n, bg]) => {
    const f = document.createElement('div'); f.className = 'fl'; f.setAttribute('aria-label', n); f.innerHTML = `<div class="bgx" style="background:${bg || '#160C1C'}"></div>`; let v;
    if (bg) { v = document.createElement('canvas'); v.width = 540; v.height = 960; v.getContext('2d').drawImage(pic, 0, 0); }
    else { v = document.createElement('video'); Object.assign(v, { src: o.film.url, muted: true, loop: true, playsInline: true, autoplay: true }); v.setAttribute('playsinline', ''); }
    f.append(v); f.insertAdjacentHTML('beforeend', '<div class="bar"><i></i></div>'); car.append(f); return { f, v, bg: f.firstChild, bar: f.lastChild };
  });
  o.host.append(r);
  const size = () => { if (gone) return; const H = o.SH(), top = 128, foot = 128, k = Math.min(1.12, Math.max(.5, (H - top - foot - 40) / 432)); car.style.top = top + 'px'; car.style.transform = `scale(${k})`; q('.cn').style.top = top + 12 * k + 420 * k + 14 + 'px'; };
  const say = () => { const n = looks[cur][0], m = made[n]; if (!busy) q('.cn').textContent = n; go.disabled = save.disabled = busy; go.textContent = busy ? 'Making your video…' : 'Share my video'; save.style.visibility = busy ? 'hidden' : ''; if (m) go.textContent = 'It’s ready, share it'; };
  const slide = () => {
    const c = car.scrollLeft; let bd = 9e9, best = 0; tiles.forEach((t, k) => { const d = (k * STEP - c) / STEP, a = Math.min(1, Math.abs(d)); if (!calm) { t.f.style.transform = `scale(${1 - .09 * a})`; t.bg.style.transform = `translateX(${-d * 24}px)`; if (looks[k][1]) t.v.style.transform = `translateX(${d * 26}px)`; } if (Math.abs(d) < bd) { bd = Math.abs(d); best = k; } });
    if (best !== cur) { cur = best; o.buzz(5); say(); }
  };
  car.addEventListener('scroll', slide, { passive: true });
  let g = null; car.onpointerdown = e => { if (e.pointerType !== 'mouse' || busy) return; g = { x: e.clientX, s: car.scrollLeft }; car.style.scrollSnapType = 'none'; car.setPointerCapture(e.pointerId); };
  car.onpointermove = e => { if (g) car.scrollLeft = g.s - (e.clientX - g.x); };
  car.onpointerup = car.onpointercancel = () => { if (!g) return; g = null; car.scrollTo({ left: cur * STEP, behavior: 'smooth' }); setTimeout(() => { car.style.scrollSnapType = ''; }, 450); };
  car.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || busy) return; e.preventDefault(); car.scrollTo({ left: Math.max(0, Math.min(looks.length - 1, cur + d)) * STEP, behavior: calm ? 'auto' : 'smooth' }); };
  // the film for the look on show: ready for My room, made on the spot for the plain ones
  const get = async () => {
    const [n, bg] = looks[cur], t = tiles[cur]; if (!bg) return o.film; if (made[n]) return made[n];
    if (!await o.canFilm()) { o.toast('This phone can’t make a video of it.', 3000); return null; }
    busy = true; say(); q('.cn').textContent = `Playing it once more in ${n.toLowerCase()}`; car.style.overflowX = 'hidden'; t.bar.classList.add('on'); const x = t.v.getContext('2d'); let next = 0;
    try {
      const f = await o.make(bg, (k, gl) => { t.bar.firstChild.style.width = (k * 100).toFixed(1) + '%'; const now = performance.now(); if (now < next) return; next = now + 33; x.clearRect(0, 0, 540, 960); const w = Math.min(gl.width, gl.height * 9 / 16), h = w * 16 / 9; x.drawImage(gl, (gl.width - w) / 2, (gl.height - h) / 2, w, h, 0, 0, 540, 960); });
      made[n] = { ...f, url: URL.createObjectURL(f.blob) }; if (gone) URL.revokeObjectURL(made[n].url);
    } catch (e) { if (!gone) { console.warn('look', e); o.toast('That one didn’t work. Try again.', 3000); } }
    busy = false; if (gone) return null; car.style.overflowX = ''; t.bar.classList.remove('on'); x.clearRect(0, 0, 540, 960); x.drawImage(pic, 0, 0); say(); return null;   // a phone only opens its share sheet straight from a tap, so the finished one waits for the next
  };
  const down = f => { Object.assign(document.createElement('a'), { href: f.url, download: f.name }).click(); };
  go.onclick = async () => {
    o.buzz(8); const f = await get(); if (!f) return; const file = new File([f.blob], f.name, { type: f.type });
    try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; } } catch (err) { if (err && err.name === 'AbortError') return; }
    down(f); o.toast('Saved, so you can share it from your gallery.', 3000);
  };
  save.onclick = async () => { o.buzz(8); const was = made[looks[cur][0]] || !looks[cur][1]; let f = await get(); if (!f && !was) f = made[looks[cur][0]]; if (!f || gone) return; down(f); o.toast('Saved to your phone.'); };
  const close = () => { if (gone) return; gone = true; removeEventListener('resize', size); if (busy && o.stop) o.stop(); Object.values(made).forEach(f => setTimeout(() => URL.revokeObjectURL(f.url), 4000)); r.remove(); o.onClose(); };
  q('.cx').onclick = () => { o.buzz(6); close(); }; addEventListener('resize', size); size(); slide(); say(); car.focus({ preventScroll: true });
  return { close, get busy() { return busy; } };
}
