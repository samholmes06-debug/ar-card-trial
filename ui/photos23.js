// Trial ?try=23 (T05): "Add a few photos", after the message is filmed. The phone's own picker, up to four, one short caption each,
// drawn like screens 5 and 6 of keep-video-photos-v1. The photos are the person's own and stay in this page's memory.
const X = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const BACK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const DOT = '<span style="color:#F2475F">.</span>';
export const MAX_PHOTOS = 4, MAX_WORDS = 24;
const ROT = [-1.5, 1.2, .8, -1];

export const PHOTOS_HTML = `<div class="p23" style="width:390px;height:780px;box-sizing:border-box;position:relative;overflow:hidden;background:#FFFCF8;color:#2B1A3A;font-family:'DM Sans',system-ui,sans-serif"><style>
.p23.p23 *{box-sizing:border-box}.p23.p23 button{font-family:inherit;color:inherit;border:0;margin:0;padding:0;cursor:pointer}.p23.p23 button:focus-visible,.p23.p23 input:focus-visible{outline:3px solid #F2475F;outline-offset:2px}
.p23.p23 .bk{position:absolute;left:20px;top:16px;width:44px;height:44px;border-radius:50%;background:#fff;box-shadow:inset 0 0 0 1.5px #E6E1EA;display:grid;place-items:center}
.p23.p23 .hd{position:absolute;left:24px;right:24px;top:76px}.p23.p23 h1{margin:0;font:800 30px/1.08 'Bricolage Grotesque';letter-spacing:-.025em;text-wrap:balance}.p23.p23 .hd p{margin:8px 0 0;font-size:16px;line-height:1.45;color:#5E5268}
.p23.p23 .gr{position:absolute;left:28px;right:32px;top:210px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px 22px}
.p23.p23 .pr{position:relative;display:block;width:100%;text-align:center;background:linear-gradient(150deg,#FBF8F1,#F3EEE4);border-radius:3px;padding:9px 9px 0;height:196px;box-shadow:0 10px 20px -8px rgba(43,26,58,.3),0 1px 2px rgba(43,26,58,.14)}
.p23.p23 .im{display:block;width:100%;height:140px;object-fit:cover;box-shadow:0 0 0 .5px rgba(60,45,40,.22)}
.p23.p23 .pr span{display:block;font:500 17.5px/46px 'Caveat';white-space:nowrap;overflow:hidden;color:#2F2B45}.p23.p23 .pr em{font-style:normal;color:#6E6379}
.p23.p23 .cell{position:relative}.p23.p23 .rm{position:absolute;right:-13px;top:-13px;width:44px;height:44px;border-radius:50%;background:none;display:grid;place-items:center;color:#fff}.p23.p23 .rm:before{content:"";position:absolute;inset:7px;border-radius:50%;background:#2B1A3A}.p23.p23 .rm svg{position:relative}
.p23.p23 .ad{width:100%;height:196px;border:2px dashed #CDBFD6!important;border-radius:12px;background:none;display:grid;place-content:center;justify-items:center;gap:4px;font-weight:700;font-size:15px}
.p23.p23 .ft{position:absolute;left:24px;right:24px;bottom:22px;display:flex;flex-direction:column;gap:8px;align-items:stretch}
.p23.p23 .y{width:100%;height:56px;border-radius:28px;background:#FDB52F;font-weight:700;font-size:17px}.p23.p23 .sk{align-self:center;min-height:44px;padding:0 10px;background:none;font-weight:700;font-size:15px;text-decoration:underline;text-underline-offset:3px}
.p23.p23 .wr{position:absolute;inset:0;background:#FFFCF8;z-index:20}.p23.p23 .wr h2{position:absolute;left:80px;right:80px;top:25px;margin:0;text-align:center;font:800 20px/1.2 'Bricolage Grotesque';letter-spacing:-.02em}
.p23.p23 .dn{position:absolute;right:20px;top:16px;height:44px;padding:0 16px;border-radius:22px;background:#fff;box-shadow:inset 0 0 0 1.5px #E6E1EA;font-weight:700;font-size:15px}
.p23.p23 .big{position:absolute;left:62px;top:84px;width:266px}.p23.p23 .big .pr{height:336px;padding:16px 16px 0;transform:rotate(-.6deg)}.p23.p23 .big .im{height:234px}
.p23.p23 .big input{display:block;width:234px;height:82px;padding:0;border:0;background:none;text-align:center;font:500 34px 'Caveat';color:#2F2B45;caret-color:#F2475F;outline:none;user-select:text;-webkit-user-select:text}.p23.p23 .big input::placeholder{color:#6E6379;opacity:1}
.p23.p23 .ct{position:absolute;left:0;right:0;top:432px;text-align:center;margin:0;color:#5E5268;font-size:14px}
</style><button type="button" class="bk" aria-label="Back">${BACK}</button><div class="hd"><h1>Add a few photos${DOT}</h1><p>Your message plays first, then these come out for Mum to flick through.</p></div><div class="gr"></div><div class="ft"><button type="button" class="y">Looks lovely</button><button type="button" class="sk">Skip photos</button></div></div>`;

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

/** o.list: the photos so far (changed in place), o.next(), o.back(), o.toast, o.buzz */
export function wirePhotos(r, o) {
  const q = s => r.querySelector(s), gr = q('.gr'), list = o.list, buzz = o.buzz || (() => {}); let busy = false;
  const pick = () => {
    if (busy) return; buzz(8); const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.multiple = list.length < MAX_PHOTOS - 1; inp.className = 'p23file'; inp.style.display = 'none'; r.append(inp);
    inp.onchange = async () => {
      const files = [...inp.files], room = MAX_PHOTOS - list.length; inp.remove(); busy = true; let bad = 0;
      for (const f of files.slice(0, room)) { try { list.push(await toPrint(f)); } catch { bad++; } }
      busy = false; if (r.isConnected) draw();
      if (bad) o.toast(bad > 1 ? 'Some of those wouldn’t open. Try others.' : 'That one wouldn’t open. Try another.', 3000); else if (files.length > room) o.toast('Four is the most, so we took the first ' + (room === 1 ? 'one' : ['', '', 'two', 'three', 'four'][room]) + '.', 3000);
    };
    inp.click();
  };
  const write = p => {
    buzz(6); const w = document.createElement('div'); w.className = 'wr';
    w.innerHTML = `<button type="button" class="bk" aria-label="Back">${BACK}</button><h2>What’s the story?</h2><button type="button" class="dn">Done</button><div class="big"><div class="pr"><img class="im" alt="Your photo"><input type="text" maxlength="${MAX_WORDS}" placeholder="Add a few words" aria-label="A few words for this photo" enterkeyhint="done" autocomplete="off" autocapitalize="sentences"></div></div><p class="ct" aria-live="polite"></p>`;
    const i = w.querySelector('input'), ct = w.querySelector('.ct'), was = p.cap; w.querySelector('.im').src = p.url; i.value = p.cap;
    const cx = document.createElement('canvas').getContext('2d');
    const paint = () => { let f = 34; do { cx.font = `500 ${f}px 'Caveat'`; f -= 1; } while (cx.measureText(i.value || i.placeholder).width > 226 && f > 16); i.style.fontSize = f + 1 + 'px'; const n = MAX_WORDS - i.value.length; ct.textContent = `${n} letter${n === 1 ? '' : 's'} left`; };
    const done = keep => { p.cap = keep ? i.value.replace(/\s+/g, ' ').trim() : was; w.remove(); draw(); };
    i.oninput = paint; i.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); done(true); } };
    w.querySelector('.bk').onclick = () => { buzz(6); done(false); }; w.querySelector('.dn').onclick = () => { buzz(8); done(true); };
    r.append(w); paint(); i.focus();
  };
  const draw = () => {
    gr.innerHTML = '';
    list.forEach((p, n) => {
      const c = document.createElement('div'); c.className = 'cell'; c.style.transform = `rotate(${ROT[n]}deg)`;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pr'; b.setAttribute('aria-label', p.cap ? `Photo ${n + 1}: ${p.cap}. Change the words` : `Photo ${n + 1}. Add a few words`);
      const im = document.createElement('img'); im.className = 'im'; im.alt = ''; im.src = p.url; const s = document.createElement('span'); if (p.cap) s.textContent = p.cap; else s.innerHTML = '<em>Add a few words</em>'; b.append(im, s); b.onclick = () => write(p);
      const x = document.createElement('button'); x.type = 'button'; x.className = 'rm'; x.setAttribute('aria-label', `Remove photo ${n + 1}`); x.innerHTML = X; x.onclick = () => { buzz(8); list.splice(n, 1); draw(); };
      c.append(b, x); gr.append(c);
      const cx = document.createElement('canvas').getContext('2d'); let f = 17.5; do { cx.font = `500 ${f}px 'Caveat'`; f -= .5; } while (cx.measureText(p.cap).width > 134 && f > 9); s.style.fontSize = f + .5 + 'px';
    });
    if (list.length < MAX_PHOTOS) { const a = document.createElement('button'); a.type = 'button'; a.className = 'ad'; a.innerHTML = `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#2B1A3A" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>${list.length ? 'One more' : 'Up to four'}`; a.onclick = pick; gr.append(a); }
    q('.y').textContent = list.length ? 'Looks lovely' : 'Choose photos'; q('.sk').textContent = list.length ? 'Skip photos' : 'No photos this time';
  };
  q('.bk').onclick = () => { buzz(6); o.back(); };
  q('.y').onclick = () => { if (!list.length) { pick(); return; } buzz(8); o.next(); };
  q('.sk').onclick = () => { buzz(8); list.length = 0; o.next(); };
  draw();
}
