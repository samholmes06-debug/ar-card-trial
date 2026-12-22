// 19a to 19f. Four blank prints wait for photos; the phone's own picker or its camera fills them (up to four), a print shows a ring
// while its photo is still opening, and each can have a few words. Hold a print and it
// lifts off the page, drag it and the others make room, let go and it settles; a tap writes on it; the cross takes it off.
// Ported from walkthrough-site/card/index.html (m=photos). The photos are the person's own and stay in this page's memory.
const X = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const BACK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2B1A3A" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
export const MAX_PHOTOS = 4, MAX_WORDS = 24;
const TINT = ['#FBE3EA', '#DCEFFB', '#FFF1C9', '#EFE7F7'], RING = '<svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" fill="none" stroke="rgba(43,26,58,.16)" stroke-width="5"/><circle cx="22" cy="22" r="18" fill="none" stroke="#F2475F" stroke-width="5" stroke-linecap="round" stroke-dasharray="113" stroke-dashoffset="38" transform="rotate(-90 22 22)"/></svg>';
const SL = [[36, 8], [204, 14], [40, 240], [202, 246]], RO = [-1.6, 1.3, .9, -1.2], GRID_H = 456, BL = [[36, 8], [206, 15], [41, 225], [204, 232]], BLANK_H = 440;   // the four places, and how each sits
const CSS = `
.phg{position:absolute;left:0;top:0;width:390px;height:${GRID_H}px;transform-origin:50% 0}
.phg .pr{position:absolute;left:0;top:0;width:150px;height:200px;touch-action:none;cursor:grab;will-change:transform;transition:transform .5s cubic-bezier(.2,.9,.25,1.04),opacity .3s;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;outline:none}
.phg .in{position:absolute;inset:0;border-radius:3px;background:#F9F5EC;box-shadow:0 10px 20px -8px rgba(43,26,58,.3),0 1px 2px rgba(43,26,58,.14);transition:transform .32s cubic-bezier(.2,.9,.25,1.1),box-shadow .32s}
.phg .in img{position:absolute;left:9px;top:9px;width:132px;height:132px;object-fit:cover;pointer-events:none;display:block}
.phg .in span{position:absolute;left:0;right:0;bottom:0;height:59px;display:flex;align-items:center;justify-content:center;font:400 16px 'Delicious Handrawn',cursive;white-space:nowrap;color:#2B1A3A}.phg .in em{font-style:normal;color:#6E6379}
.phg .up{z-index:5;cursor:grabbing;transition:none}.phg .up .in{transform:scale(1.09);box-shadow:0 34px 40px -18px rgba(43,26,58,.42),0 6px 12px rgba(43,26,58,.14)}.phg .set{z-index:4}
.phg .pr:focus-visible .in{outline:3px solid #F2475F;outline-offset:4px}
.phg .x{position:absolute;right:-16px;top:-16px;width:44px;height:44px;padding:0;border:0;background:none;display:grid;place-items:center;z-index:1;cursor:pointer;transition:opacity .2s}.phg .x:before{content:"";position:absolute;inset:7px;border-radius:50%;background:#2B1A3A}.phg .x svg{position:relative}.phg .up .x{opacity:0}
.phg .ad{position:absolute;left:0;top:0;width:150px;height:200px;border:2px dashed #CDBFD6;border-radius:12px;background:none;font:700 15px 'DM Sans',system-ui,sans-serif;color:#2B1A3A;display:grid;place-content:center;justify-items:center;gap:6px;cursor:pointer;transition:opacity .3s,transform .5s cubic-bezier(.2,.9,.25,1.04)}
.phg .off{opacity:0;pointer-events:none}
.phg .bl{position:absolute;left:0;top:0;width:150px;height:200px;padding:0;border:0;border-radius:3px;background:#F9F5EC;box-shadow:0 10px 20px -8px rgba(43,26,58,.3),0 1px 2px rgba(43,26,58,.14);cursor:pointer;transition:opacity .3s}.phg .bl i{position:absolute;left:9px;right:9px;top:9px;height:132px;display:grid;place-items:center}
.phg .tint{position:absolute;left:9px;top:9px;width:132px;height:132px;display:grid;place-items:center}.phg .tint svg{opacity:0;animation:phr .9s linear .3s infinite,phf .2s linear .3s forwards}@keyframes phr{to{transform:rotate(360deg)}}@keyframes phf{to{opacity:1}}
.phg .in img{opacity:1;transition:opacity .3s}.phg .bz .in img{opacity:0}
[data-key] button.pht{width:100%;height:48px;margin-bottom:12px;border-radius:24px;background:#fff;color:#2B1A3A;border:1.5px solid #E6E1EA;font:700 15px 'DM Sans',system-ui,sans-serif;display:flex;align-items:center;justify-content:center;gap:8px;padding:0}
.phw{position:absolute;inset:0;background:#FFFCF8;z-index:20;animation:phw .25s ease-out}@keyframes phw{from{opacity:0}}
.phw .bk{position:absolute;left:20px;top:58px;width:44px;height:44px;border-radius:50%;background:#fff;border:1.5px solid #E6E1EA;display:grid;place-items:center;padding:0}
.phw h1{position:absolute;left:70px;right:70px;top:66px;margin:0;text-align:center;font:800 22px/1.2 'Bricolage Grotesque','Figtree',sans-serif;letter-spacing:-.02em;color:#2B1A3A}
.phw .pt{position:absolute;left:69px;top:118px;width:252px;height:312px;border-radius:3px;background:#F9F5EC;box-shadow:0 10px 20px -8px rgba(43,26,58,.3),0 1px 2px rgba(43,26,58,.14);transform-origin:50% 0}
.phw .pt img{position:absolute;left:15px;top:15px;width:222px;height:222px;object-fit:cover;display:block}
.phw input{position:absolute;left:8px;right:8px;bottom:0;width:236px;height:75px;padding:0;border:0;background:none;text-align:center;font:400 34px 'Delicious Handrawn',cursive;color:#2B1A3A;caret-color:#F2475F;outline:none;user-select:text;-webkit-user-select:text}.phw input::placeholder{color:#6E6379;opacity:1}
.phw p{position:absolute;left:0;right:0;top:442px;margin:0;text-align:center;font-size:14px;color:#5E5268}
@media(prefers-reduced-motion:reduce){.phg .pr,.phg .in,.phg .ad{transition-duration:.01s!important}.phw{animation:none}.phg .tint svg{animation:phf .01s linear .3s forwards}}
`;

// one picture from the phone, cut to a square about its middle (a little higher on tall ones, where faces are)
async function toPrint(p, file) {
  const url = URL.createObjectURL(file);
  try {
    const i = new Image(); i.src = url; await i.decode(); const w = i.naturalWidth, h = i.naturalHeight, s = Math.min(w, h); if (!s) throw new Error('empty');
    const c = document.createElement('canvas'); c.width = c.height = 740; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
    x.fillStyle = '#fff'; x.fillRect(0, 0, 740, 740); x.drawImage(i, (w - s) / 2, (h - s) * .38, s, s, 0, 0, 740, 740);
    p.c = c; p.url = c.toDataURL('image/jpeg', .85);
  } finally { URL.revokeObjectURL(url); }
}
// the biggest size of handwriting that fits a width
const pen = document.createElement('canvas').getContext('2d');
const fitPen = (t, f, w, min) => { for (; f > min; f -= .5) { pen.font = `400 ${f}px 'Delicious Handrawn'`; if (pen.measureText(t).width <= w) break; } return f; };

/** r: the page (WALK2.ph_add). o.list: the photos so far (changed in place), o.fit(): {k, H}, o.next(), o.back(), o.editing, o.toast, o.buzz */
export function wirePhotos(r, o) {
  const list = o.list, buzz = o.buzz || (() => {}), all = s => [...r.querySelectorAll(s)]; const busy = () => list.some(p => p.busy); let W = null;
  // the drawing's own page, with its four stand-in prints taken out and a live grid in their place
  const page = r.firstElementChild, h1 = page.querySelector('h1'), foot = page.lastElementChild, back = page.querySelector('[aria-label=Back]'), go = foot.querySelector('button'), skip = foot.querySelector('a');
  all('i').forEach(i => { const p = i.parentElement; if (p !== page && p.parentElement === page) p.remove(); }); r.removeAttribute('data-q');
  const sub = document.createElement('p'); sub.style.cssText = 'position:absolute;left:20px;right:20px;top:150px;margin:0;font-size:16px;line-height:1.4;color:#5E5268'; h1.after(sub);
  const st = document.createElement('style'); st.textContent = CSS; page.prepend(st);
  const gr = document.createElement('div'); gr.className = 'phg'; const say = document.createElement('div'); say.setAttribute('aria-live', 'polite'); say.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'; sub.after(gr, say);
  const add = document.createElement('button'); add.type = 'button'; add.className = 'ad'; gr.append(add);
  const PLUS = w => `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#2B1A3A" stroke-width="${w}" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`;
  const blanks = BL.map((at, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'bl'; b.innerHTML = `<i style="background:${TINT[k]}">${k ? '' : PLUS(2.4)}</i>`; b.style.transform = `translate(${at[0]}px,${at[1]}px) rotate(${RO[k]}deg)`; if (k) { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); } else b.setAttribute('aria-label', 'Choose photos'); gr.append(b); return b; });
  const take = document.createElement('button'); take.type = 'button'; take.className = 'pht'; foot.prepend(take);
  take.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2B1A3A" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.4"/></svg>Take one now';
  const title = [...h1.childNodes].find(n => n.nodeType === 3);
  const els = new Map(); let scale = 1;
  const place = () => {   // prints get smaller on a short phone so both buttons stay on the screen
    if (!r.isConnected) { removeEventListener('resize', place); return; }
    const H = o.fit().H, none = !list.length, top = none ? 213 : 196, room = H - (none ? 197 : 118) - top + (none ? 4 : 0); r.style.height = page.style.height = H + 'px'; foot.style.top = 'auto'; foot.style.bottom = none ? '28px' : '18px';
    scale = Math.min(none ? .94 : 1.08, Math.max(.4, room / (none ? BLANK_H : GRID_H))); gr.style.top = top - 4 + 'px'; gr.style.transform = `scale(${scale})`;
    if (W) { const k = Math.min(1, Math.max(.45, (H - 118 - 34) / 330)); W.querySelector('.pt').style.transform = `scale(${k})`; W.querySelector('p').style.top = 118 + 312 * k + 12 + 'px'; }
  };
  addEventListener('resize', place);
  const put = (n, x, y, ro) => { n.style.transform = `translate(${x}px,${y}px) rotate(${ro}deg)`; };
  const layout = () => {
    list.forEach((p, k) => { const n = els.get(p); if (!n) return; if (!n.classList.contains('up')) put(n, ...SL[k], RO[k]); n.setAttribute('aria-label', `${p.cap || 'No words yet'}, photo ${k + 1} of ${list.length}. Tap to write on it, arrow keys to move it`); });
    const n = list.length, full = n >= MAX_PHOTOS || !n; add.classList.toggle('off', full); add.tabIndex = full ? -1 : 0; if (n && n < MAX_PHOTOS) put(add, ...SL[n], 0);
    blanks.forEach((b, k) => { b.classList.toggle('off', !!n); if (!k) b.tabIndex = n ? -1 : 0; }); take.style.display = n ? 'none' : ''; place();
    const wait = list.some(p => p.late); title.nodeValue = wait ? 'Bringing them in' : 'Add a few photos';
    add.innerHTML = PLUS(2.2) + 'One more';
    sub.textContent = wait ? '' : n > 1 ? 'Hold one and drag to change the order.' : n ? 'Tap it to add a few words.' : 'Up to four. They come out of the card after your message.'; go.textContent = n ? 'Looks lovely' : 'Choose photos'; skip.style.display = o.editing ? 'none' : '';
  };
  const words = p => { const d = els.get(p); if (!d) return; const s = d.querySelector('span'); if (p.busy) { s.innerHTML = p.late ? '<em>Nearly&nbsp; there</em>' : ''; s.style.fontSize = '16px'; return; } if (p.cap) s.textContent = p.cap; else s.innerHTML = '<em>Add a few words</em>'; s.style.fontSize = fitPen(p.cap || 'Add a few words', 16, 136, 9) + 'px'; };
  const move = (p, to) => { const k = list.indexOf(p); if (k < 0 || to === k || to < 0 || to >= list.length) return false; list.splice(k, 1); list.splice(to, 0, p); layout(); return true; };
  const drop = p => { const k = list.indexOf(p), d = els.get(p); if (k >= 0) list.splice(k, 1); els.delete(p); if (d) { d.classList.add('off'); d.style.transform += ' scale(.86)'; setTimeout(() => d.remove(), 320); } layout(); };
  const make = p => {
    const d = document.createElement('div'); d.className = 'pr'; d.tabIndex = 0; d.setAttribute('role', 'button'); d.innerHTML = '<div class="in"><img alt=""><span></span></div><button type="button" class="x" aria-label="Take this photo off">' + X + '</button>'; gr.append(d); els.set(p, d); const im = d.querySelector('img');
    p.show = () => { words(p); if (p.busy) { d.classList.add('bz'); if (!d.querySelector('.tint')) { const t = document.createElement('div'); t.className = 'tint'; t.style.background = TINT[list.indexOf(p)] || TINT[3]; t.innerHTML = RING; d.firstElementChild.prepend(t); } return; } if (!p.url) return; im.src = p.url; im.decode().catch(() => {}).then(() => { d.classList.remove('bz'); const t = d.querySelector('.tint'); if (t) setTimeout(() => t.remove(), 320); }); };
    p.show();
    let g = null, hold = 0;
    const lift = () => { if (!g || g.up) return; g.up = true; clearTimeout(hold); buzz(10); d.classList.remove('set'); d.classList.add('up'); put(d, g.ox + g.dx, g.oy + g.dy - 6, 0); };
    d.onpointerdown = e => { if (e.target.closest('.x') || g || e.button > 0) return; const z = gr.getBoundingClientRect().width / 390, k = list.indexOf(p); g = { z, x: e.clientX, y: e.clientY, ox: SL[k][0], oy: SL[k][1], dx: 0, dy: 0, lx: e.clientX, vx: 0 }; try { d.setPointerCapture(e.pointerId); } catch {} hold = setTimeout(lift, 160); };
    d.onpointermove = e => {
      if (!g) return; g.dx = (e.clientX - g.x) / g.z; g.dy = (e.clientY - g.y) / g.z; g.vx = g.vx * .7 + (e.clientX - g.lx) * .3; g.lx = e.clientX; if (!g.up && Math.hypot(g.dx, g.dy) > 7) lift(); if (!g.up) return;
      const x = g.ox + g.dx, y = g.oy + g.dy; put(d, x, y - 6, Math.max(-5, Math.min(5, g.vx * .5)));
      let b = 0, bd = 1e9; list.forEach((_, k) => { const D = Math.hypot(SL[k][0] - x, SL[k][1] - y); if (D < bd) { bd = D; b = k; } }); if (bd < 95 && move(p, b)) buzz(5);
    };
    const up = e => { if (!g) return; clearTimeout(hold); const was = g; g = null; if (!was.up) { if (e.type === 'pointerup' && !p.busy) write(p); return; } d.classList.remove('up'); d.classList.add('set'); setTimeout(() => d.classList.remove('set'), 450); buzz(6); layout(); };
    d.onpointerup = up; d.onpointercancel = up; d.oncontextmenu = e => e.preventDefault();
    d.onkeydown = e => { if (e.target !== d) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!p.busy) write(p); return; } const s = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[e.key]; if (!s) return; e.preventDefault(); if (move(p, Math.max(0, Math.min(list.length - 1, list.indexOf(p) + s)))) say.textContent = `Now photo ${list.indexOf(p) + 1} of ${list.length}`; };
d.querySelector('.x').onclick = e => { e.stopPropagation(); buzz(8); drop(p); };
  };
  // the phone hands over only the photos they tick, so there is no permission to ask for. cam: its camera instead, one photo
  const pick = cam => {
    if (busy()) return; buzz(8); const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; if (cam) inp.setAttribute('capture', 'environment'); else inp.multiple = list.length < MAX_PHOTOS - 1; inp.className = 'p23file'; inp.style.display = 'none'; r.append(inp);
    inp.onchange = async () => {
      const all = [...inp.files], room = MAX_PHOTOS - list.length; inp.remove(); if (!all.length) return; let bad = 0;
      // every photo has its print straight away; one that has to come down from iCloud or Google Photos first shows a ring until it lands
      const jobs = all.slice(0, room).map(f => { const p = { c: null, cap: '', url: '', busy: true, late: false }; list.push(p); make(p); return [p, f]; }); layout();
      const late = setTimeout(() => { jobs.forEach(([p]) => { if (p.busy) { p.late = true; words(p); } }); layout(); }, 600);
      const run = async () => { for (let j; (j = queue.shift());) { const [p, f] = j; try { if (list.includes(p)) await toPrint(p, f); p.busy = p.late = false; if (els.has(p)) p.show(); layout(); } catch { p.busy = p.late = false; if (list.includes(p)) { bad++; drop(p); } } } }, queue = [...jobs];
      await Promise.all([run(), run()]); clearTimeout(late);   // two at a time: big photos are heavy on a small phone
      if (!r.isConnected) return;
      if (bad) o.toast(bad > 1 ? 'Some of those wouldn’t open. Try others.' : 'That one wouldn’t open. Try another.', 3000); else if (all.length > room) o.toast('Four is the most, so we took the first ' + (room === 1 ? 'one' : ['', '', 'two', 'three', 'four'][room]) + '.', 3000);
    };
    inp.click();
  };
  // 19f: the print, big, with the keyboard up. Done on the keyboard, or Back, keeps the words
  const write = p => {
    buzz(6); W = document.createElement('div'); W.className = 'phw';
    W.innerHTML = `<h1>What’s the story?</h1><button type="button" class="bk" aria-label="Back">${BACK}</button><div class="pt"><img alt="Your photo"><input type="text" maxlength="${MAX_WORDS}" placeholder="Add a few words" aria-label="A few words for this photo" enterkeyhint="done" autocomplete="off" autocapitalize="sentences"></div><p aria-live="polite"></p>`;
    const i = W.querySelector('input'), ct = W.querySelector('p'); W.querySelector('img').src = p.url; i.value = p.cap;
    const paint = () => { i.style.fontSize = fitPen(i.value || i.placeholder, 34, 230, 16) + 'px'; const n = MAX_WORDS - i.value.length; ct.textContent = `${n} letter${n === 1 ? '' : 's'} left`; };
    const done = () => { if (!W) return; p.cap = i.value.replace(/\s+/g, ' ').trim(); W.remove(); W = null; words(p); layout(); const n = els.get(p); if (n) { n.style.outline = 'none'; n.addEventListener('blur', () => { n.style.outline = ''; }, { once: true }); n.focus({ preventScroll: true }); } };
    i.oninput = paint; i.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); done(); } }; W.querySelector('.bk').onclick = () => { buzz(6); done(); };
    r.append(W); place(); paint(); i.focus();
  };
  // leaving while one is still opening: going on waits for it, going back leaves it behind
  const settle = () => { for (let k = list.length - 1; k >= 0; k--) if (!list[k].c) list.splice(k, 1); };
  add.onclick = blanks[0].onclick = () => pick(); blanks.slice(1).forEach(b => { b.onclick = () => pick(); }); take.onclick = () => pick(true);
  back.onclick = () => { buzz(6); settle(); o.back(); };
  go.onclick = async () => { if (!list.length) { pick(); return; } buzz(8); if (busy()) { go.disabled = true; go.style.opacity = '.6'; while (busy()) { await new Promise(ok => setTimeout(ok, 80)); if (!r.isConnected) return; } go.disabled = false; go.style.opacity = ''; if (!list.length) return; } o.next(); };
  skip.setAttribute('role', 'button'); skip.href = '#'; skip.onclick = e => { e.preventDefault(); buzz(8); list.length = 0; o.next(); };
  list.forEach(make); place(); layout(); if (document.fonts && document.fonts.ready) document.fonts.load("400 20px 'Delicious Handrawn'").then(() => list.forEach(p => words(p))).catch(() => {});
}
