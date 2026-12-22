// 19a "Add a few photos" and 19b "What's the story?": the phone's own picker, up to four, a few words on each. Hold a print and it
// lifts off the page, drag it and the others make room, let go and it settles; a tap writes on it; the cross takes it off.
// Ported from walkthrough-site/card/index.html (m=photos). The photos are the person's own and stay in this page's memory.
const X = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const BACK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2B1A3A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
export const MAX_PHOTOS = 4, MAX_WORDS = 24;
const SL = [[36, 8], [204, 14], [40, 240], [202, 246]], RO = [-1.6, 1.3, .9, -1.2], GRID_H = 456;   // the four places, and how each sits
const CSS = `
.phg{position:absolute;left:0;top:0;width:390px;height:${GRID_H}px;transform-origin:50% 0}
.phg .pr{position:absolute;left:0;top:0;width:150px;height:200px;touch-action:none;cursor:grab;will-change:transform;transition:transform .5s cubic-bezier(.2,.9,.25,1.04),opacity .3s;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;outline:none}
.phg .in{position:absolute;inset:0;border-radius:3px;background:#F9F5EC;box-shadow:0 10px 20px -8px rgba(43,26,58,.3),0 1px 2px rgba(43,26,58,.14);transition:transform .32s cubic-bezier(.2,.9,.25,1.1),box-shadow .32s}
.phg .in img{position:absolute;left:9px;top:9px;width:132px;height:132px;object-fit:cover;pointer-events:none;display:block}
.phg .in span{position:absolute;left:0;right:0;bottom:0;height:59px;display:flex;align-items:center;justify-content:center;font:500 15.5px Caveat,cursive;white-space:nowrap;color:#2B1A3A}.phg .in em{font-style:normal;color:#6E6379}
.phg .up{z-index:5;cursor:grabbing;transition:none}.phg .up .in{transform:scale(1.09);box-shadow:0 34px 40px -18px rgba(43,26,58,.42),0 6px 12px rgba(43,26,58,.14)}.phg .set{z-index:4}
.phg .pr:focus-visible .in{outline:3px solid #F2475F;outline-offset:4px}
.phg .x{position:absolute;right:-16px;top:-16px;width:44px;height:44px;padding:0;border:0;background:none;display:grid;place-items:center;z-index:1;cursor:pointer;transition:opacity .2s}.phg .x:before{content:"";position:absolute;inset:7px;border-radius:50%;background:#2B1A3A}.phg .x svg{position:relative}.phg .up .x{opacity:0}
.phg .ad{position:absolute;left:0;top:0;width:150px;height:200px;border:2px dashed #CDBFD6;border-radius:12px;background:none;font:700 15px 'DM Sans',system-ui,sans-serif;color:#2B1A3A;display:grid;place-content:center;justify-items:center;gap:6px;cursor:pointer;transition:opacity .3s,transform .5s cubic-bezier(.2,.9,.25,1.04)}
.phg .off{opacity:0;pointer-events:none}
.phw{position:absolute;inset:0;background:#FFFCF8;z-index:20;animation:phw .25s ease-out}@keyframes phw{from{opacity:0}}
.phw .bk{position:absolute;left:20px;top:58px;width:44px;height:44px;border-radius:50%;background:#fff;border:1.5px solid #E6E1EA;display:grid;place-items:center;padding:0}
.phw h1{position:absolute;left:70px;right:70px;top:66px;margin:0;text-align:center;font:800 22px/1.2 'Bricolage Grotesque','Figtree',sans-serif;letter-spacing:-.02em;color:#2B1A3A}
.phw .pt{position:absolute;left:69px;top:118px;width:252px;height:312px;border-radius:3px;background:#F9F5EC;box-shadow:0 10px 20px -8px rgba(43,26,58,.3),0 1px 2px rgba(43,26,58,.14);transform-origin:50% 0}
.phw .pt img{position:absolute;left:15px;top:15px;width:222px;height:222px;object-fit:cover;display:block}
.phw input{position:absolute;left:8px;right:8px;bottom:0;width:236px;height:75px;padding:0;border:0;background:none;text-align:center;font:500 33px Caveat,cursive;color:#2B1A3A;caret-color:#F2475F;outline:none;user-select:text;-webkit-user-select:text}.phw input::placeholder{color:#6E6379;opacity:1}
.phw p{position:absolute;left:0;right:0;top:442px;margin:0;text-align:center;font-size:14px;color:#5E5268}
@media(prefers-reduced-motion:reduce){.phg .pr,.phg .in,.phg .ad{transition-duration:.01s!important}.phw{animation:none}}
`;

// one picture from the phone, cut to a square about its middle (a little higher on tall ones, where faces are)
async function toPrint(file) {
  const url = URL.createObjectURL(file);
  try {
    const i = new Image(); i.src = url; await i.decode(); const w = i.naturalWidth, h = i.naturalHeight, s = Math.min(w, h); if (!s) throw new Error('empty');
    const c = document.createElement('canvas'); c.width = c.height = 740; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.fillStyle = '#fff'; x.fillRect(0, 0, 740, 740); x.drawImage(i, (w - s) / 2, (h - s) * .38, s, s, 0, 0, 740, 740);
    return { c, cap: '', url: c.toDataURL('image/jpeg', .85) };
  } finally { URL.revokeObjectURL(url); }
}
// the biggest size of handwriting that fits a width
const pen = document.createElement('canvas').getContext('2d');
const fitPen = (t, f, w, min) => { for (; f > min; f -= .5) { pen.font = `500 ${f}px 'Caveat'`; if (pen.measureText(t).width <= w) break; } return f; };

/** r: the page (WALK2.ph_add). o.list: the photos so far (changed in place), o.fit(): {k, H}, o.next(), o.back(), o.editing, o.toast, o.buzz */
export function wirePhotos(r, o) {
  const list = o.list, buzz = o.buzz || (() => {}), all = s => [...r.querySelectorAll(s)]; let busy = false, W = null;
  // the drawing's own page, with its four stand-in prints taken out and a live grid in their place
  const page = r.firstElementChild, h1 = page.querySelector('h1'), foot = page.lastElementChild, back = page.querySelector('[aria-label=Back]'), go = foot.querySelector('button'), skip = foot.querySelector('a');
  all('i').forEach(i => { const p = i.parentElement; if (p !== page && p.parentElement === page) p.remove(); }); r.removeAttribute('data-q');
  const sub = document.createElement('p'); sub.style.cssText = 'position:absolute;left:20px;right:20px;top:150px;margin:0;font-size:16px;line-height:1.4;color:#5E5268'; h1.after(sub);
  const st = document.createElement('style'); st.textContent = CSS; page.prepend(st);
  const gr = document.createElement('div'); gr.className = 'phg'; const say = document.createElement('div'); say.setAttribute('aria-live', 'polite'); say.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; sub.after(gr, say);
  const add = document.createElement('button'); add.type = 'button'; add.className = 'ad'; gr.append(add);
  const els = new Map(); let scale = 1;
  const place = () => {   // prints get smaller on a short phone so both buttons stay on the screen
    if (!r.isConnected) { removeEventListener('resize', place); return; }
    const H = o.fit().H, top = 196, room = H - 112 - 6 - top; r.style.height = page.style.height = H + 'px'; foot.style.top = 'auto'; foot.style.bottom = '18px';
    scale = Math.min(1.08, Math.max(.5, room / GRID_H)); gr.style.top = top - 4 + 'px'; gr.style.transform = `scale(${scale})`;
    if (W) { const k = Math.min(1, Math.max(.45, (H - 118 - 34) / 330)); W.querySelector('.pt').style.transform = `scale(${k})`; W.querySelector('p').style.top = 118 + 312 * k + 12 + 'px'; }
  };
  addEventListener('resize', place);
  const put = (n, x, y, ro) => { n.style.transform = `translate(${x}px,${y}px) rotate(${ro}deg)`; };
  const layout = () => {
    list.forEach((p, k) => { const n = els.get(p); if (!n) return; if (!n.classList.contains('up')) put(n, ...SL[k], RO[k]); n.setAttribute('aria-label', `${p.cap || 'No words yet'}, photo ${k + 1} of ${list.length}. Tap to write on it, arrow keys to move it`); });
    const n = list.length; add.classList.toggle('off', n >= MAX_PHOTOS); add.tabIndex = n >= MAX_PHOTOS ? -1 : 0; if (n < MAX_PHOTOS) put(add, ...SL[n], 0);
    add.innerHTML = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#2B1A3A" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>${n ? 'One more' : 'Up to four'}`;
    sub.textContent = n > 1 ? 'Hold one and drag to change the order.' : n ? 'Tap it to add a few words.' : 'They come out of the card after your message.'; go.textContent = n ? 'Looks lovely' : 'Choose photos'; skip.style.display = o.editing ? 'none' : '';
  };
  const words = p => { const s = els.get(p).querySelector('span'); if (p.cap) s.textContent = p.cap; else s.innerHTML = '<em>Add a few words</em>'; s.style.fontSize = fitPen(p.cap || 'Add a few words', 15.5, 136, 9) + 'px'; };
  const move = (p, to) => { const k = list.indexOf(p); if (k < 0 || to === k || to < 0 || to >= list.length) return false; list.splice(k, 1); list.splice(to, 0, p); layout(); return true; };
  const make = p => {
    const d = document.createElement('div'); d.className = 'pr'; d.tabIndex = 0; d.setAttribute('role', 'button'); d.innerHTML = '<div class="in"><img alt=""><span></span></div><button type="button" class="x" aria-label="Take this photo off">' + X + '</button>'; d.querySelector('img').src = p.url; gr.append(d); els.set(p, d); words(p);
    let g = null, hold = 0;
    const lift = () => { if (!g || g.up) return; g.up = true; clearTimeout(hold); buzz(10); d.classList.remove('set'); d.classList.add('up'); put(d, g.ox + g.dx, g.oy + g.dy - 6, 0); };
    d.onpointerdown = e => { if (e.target.closest('.x') || g || e.button > 0) return; const z = gr.getBoundingClientRect().width / 390, k = list.indexOf(p); g = { z, x: e.clientX, y: e.clientY, ox: SL[k][0], oy: SL[k][1], dx: 0, dy: 0, lx: e.clientX, vx: 0 }; try { d.setPointerCapture(e.pointerId); } catch {} hold = setTimeout(lift, 160); };
    d.onpointermove = e => {
      if (!g) return; g.dx = (e.clientX - g.x) / g.z; g.dy = (e.clientY - g.y) / g.z; g.vx = g.vx * .7 + (e.clientX - g.lx) * .3; g.lx = e.clientX; if (!g.up && Math.hypot(g.dx, g.dy) > 7) lift(); if (!g.up) return;
      const x = g.ox + g.dx, y = g.oy + g.dy; put(d, x, y - 6, Math.max(-5, Math.min(5, g.vx * .5)));
      let b = 0, bd = 1e9; list.forEach((_, k) => { const D = Math.hypot(SL[k][0] - x, SL[k][1] - y); if (D < bd) { bd = D; b = k; } }); if (bd < 95 && move(p, b)) buzz(5);
    };
    const up = e => { if (!g) return; clearTimeout(hold); const was = g; g = null; if (!was.up) { if (e.type === 'pointerup') write(p); return; } d.classList.remove('up'); d.classList.add('set'); setTimeout(() => d.classList.remove('set'), 450); buzz(6); layout(); };
    d.onpointerup = up; d.onpointercancel = up; d.oncontextmenu = e => e.preventDefault();
    d.onkeydown = e => { if (e.target !== d) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); write(p); return; } const s = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[e.key]; if (!s) return; e.preventDefault(); if (move(p, Math.max(0, Math.min(list.length - 1, list.indexOf(p) + s)))) say.textContent = `Now photo ${list.indexOf(p) + 1} of ${list.length}`; };
    d.querySelector('.x').onclick = e => { e.stopPropagation(); buzz(8); const k = list.indexOf(p); if (k < 0) return; list.splice(k, 1); els.delete(p); d.classList.add('off'); d.style.transform += ' scale(.86)'; setTimeout(() => d.remove(), 320); layout(); };
  };
  const pick = () => {
    if (busy) return; buzz(8); const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = list.length < MAX_PHOTOS - 1; inp.className = 'p23file'; inp.style.display = 'none'; r.append(inp);
    inp.onchange = async () => {
      const files = [...inp.files], room = MAX_PHOTOS - list.length; inp.remove(); busy = true; let bad = 0;
      for (const f of files.slice(0, room)) { try { const p = await toPrint(f); list.push(p); if (r.isConnected) { make(p); layout(); } } catch { bad++; } }
      busy = false;
      if (bad) o.toast(bad > 1 ? 'Some of those wouldn’t open. Try others.' : 'That one wouldn’t open. Try another.', 3000); else if (files.length > room) o.toast('Four is the most, so we took the first ' + (room === 1 ? 'one' : ['', '', 'two', 'three', 'four'][room]) + '.', 3000);
    };
    inp.click();
  };
  // 19b: the print, big, with the keyboard up. Done on the keyboard, or Back, keeps the words
  const write = p => {
    buzz(6); W = document.createElement('div'); W.className = 'phw';
    W.innerHTML = `<h1>What’s the story?</h1><button type="button" class="bk" aria-label="Back">${BACK}</button><div class="pt"><img alt="Your photo"><input type="text" maxlength="${MAX_WORDS}" placeholder="Add a few words" aria-label="A few words for this photo" enterkeyhint="done" autocomplete="off" autocapitalize="sentences"></div><p aria-live="polite"></p>`;
    const i = W.querySelector('input'), ct = W.querySelector('p'); W.querySelector('img').src = p.url; i.value = p.cap;
    const paint = () => { i.style.fontSize = fitPen(i.value || i.placeholder, 33, 230, 16) + 'px'; const n = MAX_WORDS - i.value.length; ct.textContent = `${n} letter${n === 1 ? '' : 's'} left`; };
    const done = () => { if (!W) return; p.cap = i.value.replace(/\s+/g, ' ').trim(); W.remove(); W = null; words(p); layout(); const n = els.get(p); if (n) { n.style.outline = 'none'; n.addEventListener('blur', () => { n.style.outline = ''; }, { once: true }); n.focus({ preventScroll: true }); } };
    i.oninput = paint; i.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); done(); } }; W.querySelector('.bk').onclick = () => { buzz(6); done(); };
    r.append(W); place(); paint(); i.focus();
  };
  add.onclick = pick; back.onclick = () => { buzz(6); o.back(); }; go.onclick = () => { if (!list.length) { pick(); return; } buzz(8); o.next(); };
  skip.setAttribute('role', 'button'); skip.href = '#'; skip.onclick = e => { e.preventDefault(); buzz(8); list.length = 0; o.next(); };
  list.forEach(make); place(); layout(); if (document.fonts && document.fonts.ready) document.fonts.load("500 20px 'Caveat'").then(() => list.forEach(p => els.has(p) && words(p))).catch(() => {});
}
