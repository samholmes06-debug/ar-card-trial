// The framed stage (walkthrough screen 65 "Sam in the frame, then the gift", 66 "No camera? A cosy backdrop",
// 28/29 "See it as Mum will"). Built from the walkthrough's OWN markup (ui/walk2.js), so it is identical to it:
// the walkthrough shows the stage as a 24.2 second loop, and here the same keyframes are played in pieces, each piece
// started by what really happens (the video ends, Mum taps the envelope, Mum taps See my gift).
// Live parts in place of the walkthrough's pictures: Mum's camera behind everything and under the window's glass
// (blueprint glass values, FIXED), the sender cut out by the engine in the window, the ring following the video,
// the note written on from the sender's own words.
import { WALK2 } from './walk2.js?v=169';

const SD = 24.2;                       // the walkthrough's loop, in seconds (22 s plus the 2.2 s Ready hold)
const C_RING = 2 * Math.PI * 20.5;
const MARK = "400 38px 'Delicious Handrawn'";
try { document.fonts.load(MARK); } catch {}

// ---- the walkthrough's @keyframes, as Web Animations keyframes
const camel = p => p.replace(/^-webkit-/, 'webkit-').replace(/-([a-z])/g, (m, c) => c.toUpperCase());
export function parseKeyframes(css) {
  const out = {};
  const re = /@keyframes\s+([\w-]+)\s*\{((?:\s*[\d.]+%\s*\{[^}]*\})+)\s*\}/g;
  let m;
  while ((m = re.exec(css))) {
    const frames = [];
    const fr = /([\d.]+)%\s*\{([^}]*)\}/g; let f;
    while ((f = fr.exec(m[2]))) {
      const k = { offset: Math.min(1, +f[1] / 100) };
      f[2].split(';').forEach(d => {
        const i = d.indexOf(':'); if (i < 0) return;
        const p = d.slice(0, i).trim(), v = d.slice(i + 1).trim(); if (!p || !v) return;
        if (p === 'animation-timing-function') k.easing = v; else k[camel(p)] = v;
      });
      frames.push(k);
    }
    out[m[1]] = frames;
  }
  return out;
}

// ---- small helpers
const qa = (r, s) => [...r.querySelectorAll(s)];
const T = n => (n.textContent || '').replace(/\s+/g, ' ').trim();
const byText = (r, sel, t) => qa(r, sel).find(n => T(n) === t);
const wait = ms => new Promise(ok => setTimeout(ok, ms));
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// the walkthrough's flowers (one <g> of 5 petals + a centre per flower) recoloured or swapped for the picked frame
function frameFlowers(svgRoot, fr) {
  if (!fr || fr.id === 'blossom') return;
  qa(svgRoot, 'g').forEach(g => {
    if (fr.id === 'plain') { g.remove(); return; }
    const cs = qa(g, 'circle');
    if (fr.id === 'sunny') { cs.forEach(c => { const f = c.getAttribute('fill'); c.setAttribute('fill', f === '#F6B9C9' ? '#FDD36A' : f === '#FDB52F' ? '#F2475F' : f); }); return; }
    // sky: each flower becomes one of the frame's clouds, the same size and place
    const ctr = cs[cs.length - 1], cx = +ctr.getAttribute('cx'), cy = +ctr.getAttribute('cy'), r = +ctr.getAttribute('r') * 2;
    g.innerHTML = `<circle cx="${cx}" cy="${cy}" r="${r * 1.05}" fill="#FFFFFF"/><circle cx="${cx + r * 1.1}" cy="${cy + r * .3}" r="${r * .78}" fill="#FFFFFF"/><circle cx="${cx - r * 1}" cy="${cy + r * .3}" r="${r * .68}" fill="#FFFFFF"/>`;
  });
}

// the speaker icon with sound off (same stroke as the walkthrough's sound icon)
const SND_ON = '<path d="M4 9.5h3.500L12 5.5v13l-4.500-4H4z"/><path d="M15.500 9a4 4 0 0 1 0 6M18 6.5a7.500 7.500 0 0 1 0 11"/>';
const SND_OFF = '<path d="M4 9.5h3.500L12 5.5v13l-4.500-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>';

// ---- the trial routes (design thread, 21 Dec): flat blossom hills in the window; the front hill always covers the crop line
function hillsSvg(w, h, which) {
  const f = n => Math.round(n);
  let d, col, edge;
  if (which === 'back') { d = `M0 ${f(h * .42)} C${f(w * .18)} ${f(h * .12)} ${f(w * .36)} ${f(h * .18)} ${f(w * .52)} ${f(h * .34)} C${f(w * .68)} ${f(h * .5)} ${f(w * .84)} ${f(h * .14)} ${w} ${f(h * .2)}`; col = '#F6CBD5'; edge = '#FBDDE4'; }
  else if (which === 'mid') { d = `M0 ${f(h * .2)} C${f(w * .2)} ${f(h * .02)} ${f(w * .34)} ${f(h * .3)} ${f(w * .56)} ${f(h * .16)} C${f(w * .74)} ${f(h * .04)} ${f(w * .88)} ${f(h * .1)} ${w} ${f(h * .3)}`; col = '#F4C2CF'; edge = '#F9D6DF'; }
  else { d = `M0 ${f(h * .34)} C${f(w * .14)} ${f(h * .08)} ${f(w * .3)} ${f(h * .12)} ${f(w * .44)} ${f(h * .3)} C${f(w * .6)} ${f(h * .5)} ${f(w * .78)} ${f(h * .06)} ${w} ${f(h * .22)}`; col = '#EFAFC0'; edge = '#F7CBD6'; }
  const n = document.createElement('div');
  n.setAttribute('aria-hidden', 'true');
  n.style.cssText = `position:absolute;left:0;bottom:0;width:${w}px;height:${h}px;pointer-events:none`;
  n.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="position:absolute;left:0;bottom:0;overflow:visible;filter:drop-shadow(0 -3px 5px rgba(120,40,70,.18))"><path d="${d} V${h} H0Z" fill="${col}"/><path d="${d}" fill="none" stroke="${edge}" stroke-width="2.5"/></svg>`;
  return n;
}
function blossom(x, y, r) {
  const n = document.createElement('div'); n.setAttribute('aria-hidden', 'true');
  n.style.cssText = `position:absolute;left:${x - r}px;top:${y - r}px;width:${2 * r}px;height:${2 * r}px;pointer-events:none`;
  const petals = [0, 72, 144, 216, 288].map(a => `<ellipse cx="${r}" cy="${r * .5}" rx="${r * .36}" ry="${r * .5}" fill="#F7B5C6" transform="rotate(${a} ${r} ${r})"/>`).join('');
  n.innerHTML = `<svg width="${2 * r}" height="${2 * r}" viewBox="0 0 ${2 * r} ${2 * r}">${petals}<circle cx="${r}" cy="${r}" r="${r * .26}" fill="#FDB52F"/></svg>`;
  return n;
}

/**
 * Open the stage.
 * o.mode: 'recv' (Mum), 'preview' (the sender's See it as Mum will), 'again' (Watch again, no envelope), 'sheet' (the gift sheet only)
 * o.cam: true for Mum's camera behind it, false for the cosy blush backdrop
 * o.stream: a camera MediaStream (when o.cam)
 * o.E: the engine, o.w: words(), o.fr: the frame, o.fill(root): the app's text fill, o.buzz, o.toast
 * o.code, o.useBy, o.android
 * o.onExit(why): 'close' | 'done' | 'thanks' | 'again-end' | 'prev-send' | 'prev-film'
 */
export function openStage(o) {
  const { E, w, fr, buzz, toast } = o;
  const e = E;
  const key = o.mode === 'preview' ? 'prev' : o.cam ? 'stageB' : 'nocam';
  let html = WALK2[key];
  const css = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
  const KF = parseKeyframes(css);
  html = html.replace(/<style>[\s\S]*?<\/style>/g, '');
  // the frame's colours (the walkthrough draws Blossom)
  if (fr && fr.id !== 'blossom') html = html.split('#FBE3EA').join(fr.bg).split('#8A5A6A').join(fr.sub);

  const host = document.createElement('div');
  host.className = 'uistg';
  host.setAttribute('role', 'dialog'); host.setAttribute('aria-label', `${w.head}, ${w.W}`);
  host.style.cssText = 'position:fixed;inset:0;z-index:85;overflow:clip;background:#2B1A3A;touch-action:manipulation;-webkit-tap-highlight-color:transparent';
  // only the things you can tap take taps (the walkthrough's layers are full-screen)
  const st = document.createElement('style');
  st.textContent = '.uistg *{pointer-events:none}.uistg button,.uistg [role=button],.uistg .xBSheet,.uistg .xBSheet *{pointer-events:auto}';
  host.append(st);
  const art = document.createElement('div');
  art.style.cssText = 'position:absolute;top:0;width:390px;transform-origin:0 0';
  art.innerHTML = html;
  host.append(art);
  document.body.append(host);
  const root = art.firstElementChild;              // the 390 x 780 page
  const inner = (root.querySelector('.xBT0') || root.firstElementChild).parentElement;   // the stage (the preview has its banner first)
  root.style.background = 'transparent'; inner.style.background = 'transparent'; if (o.route === 'A') inner.style.perspective = '1100px';
  // clip, not hidden: nothing (focus, a tap near the edge) can ever scroll the stage
  [root, inner].forEach(n => { n.style.overflow = 'clip'; });

  // ---- fit: the whole 390 x 780 drawing on screen, never scrolling; taller phones get more room at the bottom
  let Z = 1;
  const fit = () => {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
    Z = Math.min(W / 390, H / 780);
    art.style.transform = `scale(${Z})`; art.style.left = ((W - 390 * Z) / 2) + 'px';
    const h = H / Z; art.style.height = h + 'px'; root.style.height = h + 'px';
    placeGlass();
  };

  // ---- the backdrop: Mum's camera (dimmed like the walkthrough's room), or the blush backdrop
  const t0 = inner.querySelector('.xBT0');
  let camV = null;
  if (o.cam && o.stream) {
    if (t0) t0.remove();
    camV = document.createElement('video');
    camV.muted = true; camV.playsInline = true; camV.setAttribute('playsinline', ''); camV.autoplay = true;
    camV.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.78)';
    camV.srcObject = o.stream; host.prepend(camV); camV.play().catch(() => {});
  } else if (t0) {
    const bd = t0.querySelector('div');
    if (bd) host.style.background = bd.style.background;
    else { const im = t0.querySelector('img'); if (im) { host.style.background = '#2B1A3A'; } }
    if (bd) t0.remove();
  }

  // ---- the window: glass over Mum's live room (FIXED values, blueprint), the person from the engine
  const win = qa(inner, 'div').find(d => d.style.width === '298px' && d.style.height === '386px');
  const glassImgs = win ? qa(win, 'img').filter(i => !i.closest('.xBPerson')) : [];
  const glassV = [];
  if (o.cam && o.stream) glassImgs.forEach(im => {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.autoplay = true;
    v.setAttribute('style', im.getAttribute('style')); v.style.objectFit = 'cover';
    v.srcObject = o.stream; im.replaceWith(v); v.play().catch(() => {}); glassV.push(v);
  });
  const glassAt = { x: 34 + 12, y: 116 + 12 };
  function placeGlass() {
    if (!glassV.length || !win) return;
    // line the glass's room up with the room behind the frame (frame at rest, before any scaling)
    const x = glassAt.x, y = glassAt.y;
    const W = host.clientWidth / Z, H = host.clientHeight / Z, ax = parseFloat(art.style.left) / Z || 0;
    glassV.forEach((v, i) => { const d = i ? 24 : 0; v.style.left = (-(x + ax) - d) + 'px'; v.style.top = (-y - d) + 'px'; v.style.width = W + 'px'; v.style.height = H + 'px'; });
  }
  const person = inner.querySelector('.xBPerson');
  const pHost = document.createElement('div');
  pHost.style.cssText = 'position:absolute;inset:0;filter:drop-shadow(0 8px 14px rgba(20,8,30,.28))';
  if (person) { const im = person.querySelector('img'); if (im) im.replaceWith(pHost); else person.append(pHost); }


  // ---- trial routes (design thread, BUILD-TRIAL.md). The person's head breaks out over the top edge when 1 or 2 people
  // are in shot (heads counted on the cut-out) and the whole head is in the video; otherwise everyone stays inside.
  let hillLayers = [], tiltWrap = null, bPop = null, peek = null;
  const PINK = '#FBE3EA';
  const routeOn = (o.route === 'A' || o.route === 'B') && o.mode !== 'sheet' && o.mode !== 'again' && win && person;
  const stt = e.stats;
  const breakOut = !!(routeOn && stt && stt.top > 0.02 && !(stt.heads >= 3));
  const winBox = { w: 298, h: 386, headK: 0 };
  const flb = (x, y, s) => { const b = blossom(x + s / 2, y + s / 2, s / 2); b.style.filter = 'drop-shadow(0 3px 3px rgba(90,30,50,.28))'; return b; };
  const frameEl = win && win.parentElement;
  if (routeOn && o.route === 'A') {
    // A: back hill in the window, the person in a layer above the frame (clipped to the window plus the space over
    // the top edge), then the mid and front hills over the person, so no crop line ever shows
    const ww = 298, wh = 386, hb = Math.round(wh * .36), hf = Math.round(wh * .2), OV = breakOut ? 90 : 0;
    const back = hillsSvg(ww, hb, 'back'); win.append(back);
    const L = document.createElement('div'); L.setAttribute('aria-hidden', 'true');
    L.style.cssText = 'position:absolute;left:0;top:0;width:322px;height:474px;pointer-events:none;z-index:5;' +
      (breakOut ? `clip-path:polygon(12px ${12 + wh}px,12px 12px,0 12px,0 -90px,322px -90px,322px 12px,310px 12px,310px ${12 + wh}px)` : 'clip-path:inset(12px 12px 76px 12px round 20px)');
    person.style.cssText = `position:absolute;left:12px;top:${12 - OV}px;width:${ww}px;height:${wh + OV}px`;
    L.append(person);
    const T = document.createElement('div'); T.setAttribute('aria-hidden', 'true');
    T.style.cssText = `position:absolute;left:12px;top:12px;width:${ww}px;height:${wh}px;overflow:hidden;border-radius:20px;pointer-events:none;z-index:6`;
    const mid = hillsSvg(ww, Math.round(hf * 1.45), 'mid'), front = hillsSvg(ww, hf, 'front');
    const fl = [blossom(ww * .36, wh - hf * 1.3, 18), blossom(14, wh - hf * .62, 24), blossom(44, wh - hf * .4, 14), blossom(ww - 48, wh - hf * .72, 22), blossom(ww * .52, wh - hf * .3, 13)];
    T.append(mid, front, ...fl);
    frameEl.append(L, T);
    hillLayers = [[back, 3], [person, 6], [mid, 10], [front, 14], ...fl.map(b => [b, 14])];
    Object.assign(winBox, { h: wh + OV, headK: breakOut ? (OV - 24) / (wh + OV) : 0 });
  }
  if (routeOn && o.route === 'B') {
    // B: the real pop-up card. The caption strip lies flat as the base, the window stands up, and the hills and the
    // person stand at different depths in front of it (BUILD-TRIAL.md, popB)
    const pw = 300, ph = 330, baseH = 170, hb = Math.round(ph * .38), hf = Math.round(ph * .24);
    const t2 = inner.querySelector('.xBT2');
    const rig = document.createElement('div'); rig.style.cssText = 'position:absolute;inset:0;perspective:1100px;perspective-origin:50% 30%;pointer-events:none;opacity:0';   // fades on the rig: opacity on the pop itself would flatten its 3D
    const pop = document.createElement('div');
    pop.style.cssText = `position:absolute;left:45px;top:150px;width:${pw}px;height:${ph}px;transform-style:preserve-3d;transform-origin:50% 100%;transform:rotateX(-24deg);pointer-events:auto`;
    const div = css => { const n = document.createElement('div'); n.style.cssText = css; return n; };
    const base = div(`position:absolute;left:0;top:${ph}px;width:${pw}px;height:${baseH}px;transform-origin:50% 0;transform:rotateX(90deg);border-radius:4px 4px 28px 28px;background:${PINK};box-shadow:inset 0 14px 18px -12px rgba(120,50,70,.25);pointer-events:auto`);
    const capRow = frameEl && [...frameEl.children].find(n => n !== win && n.querySelector && n.querySelector('.xBRingW'));
    if (capRow) { capRow.style.top = (baseH - 70) + 'px'; capRow.style.bottom = '0'; base.append(capRow); }
    const panel = div(`position:absolute;inset:0;border-radius:28px 28px 4px 4px;background:${PINK};box-shadow:0 1px 0 #F3CFD9`);
    Object.assign(win.style, { left: '12px', top: '12px', width: (pw - 24) + 'px', height: (ph - 12) + 'px', borderRadius: '18px 18px 0 0' });
    const backH = div(`position:absolute;left:12px;bottom:0;width:${pw - 24}px;height:${hb}px;transform:translateZ(14px);transform-origin:50% 100%`);
    backH.append(hillsSvg(pw - 24, hb, 'back'));
    const pl = div(`position:absolute;left:12px;top:-70px;width:${pw - 24}px;height:${ph + 70}px;overflow:hidden;transform:translateZ(30px);pointer-events:none`);
    person.style.cssText = `position:absolute;left:0;top:0;width:${pw - 24}px;height:${ph + 70}px`;
    pl.append(person);
    const midH = div(`position:absolute;left:12px;bottom:0;width:${pw - 24}px;height:${Math.round(hf * 1.4)}px;transform:translateZ(44px);transform-origin:50% 100%`);
    midH.append(hillsSvg(pw - 24, Math.round(hf * 1.4), 'mid'));
    // the envelope's corner peeks from behind the front hill while the message plays
    peek = div(`position:absolute;left:${pw - 84}px;bottom:${Math.round(hf * .62 + 30)}px;width:64px;height:42px;transform:translateZ(46px) rotate(14deg);pointer-events:none`);
    peek.innerHTML = '<svg width="64" height="42" viewBox="0 0 64 42"><rect x="1" y="1" width="62" height="40" rx="5" fill="#F5E9D8" stroke="#E6D6C0" stroke-width="1.5"/><path d="M3 4 L32 24 L61 4" fill="none" stroke="#E6D6C0" stroke-width="1.5"/></svg>';
    const frontH = div(`position:absolute;left:0;bottom:0;width:${pw}px;height:${hf}px;transform:translateZ(58px);transform-origin:50% 100%`);
    frontH.append(hillsSvg(pw, hf, 'front'), flb(10, hf * .18, 30), flb(48, hf * .42, 16), flb(pw - 50, hf * .02, 28), flb(pw * .5, hf * .5, 14));
    if (!w.has) peek.remove();
    pop.append(base, panel, win, backH, pl, midH, peek, frontH, flb(-14, -12, 32), flb(pw - 18, 70, 22));
    rig.append(pop);
    if (frameEl) frameEl.style.display = 'none';
    t2.append(rig);
    ['xBT1', 'xBT3', 'xBT4'].forEach(c => { const n = inner.querySelector('.' + c); if (n) n.style.display = 'none'; });
    const env0 = inner.querySelector('.xBEnv'); if (env0) { env0.style.top = (parseFloat(env0.style.top) - 221) + 'px'; env0.style.rotate = '-5deg'; }
    const envT = inner.querySelector('.xBEnvTxt'); if (envT) envT.style.top = '606px';   // under the base, clear of the hills
    bPop = { rig, pop, backH, pl, midH, frontH, peek };
    tiltWrap = pop;
    Object.assign(winBox, { w: pw - 24, h: ph + 70, headK: breakOut ? 50 / (ph + 70) : 94 / (ph + 70) });
    glassAt.x = 57; glassAt.y = 162;
  }

  // ---- the flowers follow the frame
  ['xBT1', 'xBT3', 'xBT4'].forEach(c => { const n = inner.querySelector('.' + c); if (n) frameFlowers(n, fr); });

  // ---- words: the app's fill (names, occasion, gift, amount, time), then what fill can't know
  o.fill(root);
  const useByEl = qa(root, 'span').find(s => /^Use by /.test(T(s))); if (useByEl) useByEl.textContent = 'Use by ' + o.useBy;
  qa(root, 'span').forEach(s => { if (T(s) === 'DEMO-KA7K') s.textContent = o.code || 'DEMO-KA7K'; });
  // the note: in the sheet as plain text, under the card written on in marker
  const sheet = inner.querySelector('.xBSheet');
  const sheetNote = sheet && qa(sheet, 'span').find(s => T(s) === 'Go and treat yourself x');
  if (sheetNote) { if (w.note) sheetNote.textContent = w.note; else sheetNote.remove(); }
  const wallet = sheet && qa(sheet, 'button').find(b => /Wallet/.test(T(b)));
  if (wallet && o.android) wallet.lastChild.nodeValue = 'Add to Google Wallet';

  // ---- the preview's dark bar drops in once with a little bounce (the walkthrough's loop repeats it; the app doesn't)
  const banner = root.querySelector('.wBanner');
  if (banner) {
    banner.style.animation = 'none';
    banner.animate([{ transform: 'translateY(-105%)' }, { transform: 'none' }], { duration: 600, delay: 600, easing: 'cubic-bezier(.34,1.5,.64,1)', fill: 'backwards' });
  }
  const bannerAway = () => { if (banner) banner.animate([{ transform: 'none' }, { transform: 'translateY(-105%)' }], { duration: 400, easing: 'cubic-bezier(.3,0,.8,.15)', fill: 'forwards' }); };

  // ---- the timeline: every element the walkthrough animates gets its keyframes, paused, driven by us
  const anims = {};
  for (const [name, frames] of Object.entries(KF)) {
    if (/^xBW\d+$/.test(name)) continue;          // the walkthrough's letters: we write the sender's own note
    qa(root, '.' + name).forEach(el => {
      try { const a = el.animate(frames, { duration: SD * 1000, fill: 'both' }); a.pause(); a.currentTime = 0; (anims[name] = anims[name] || []).push(a); } catch (err) { console.warn('kf', name, err); }
    });
  }
  // ring, tilt layers: ours, not the loop's
  ['xBRing', 'xBT0', 'xBT1', 'xBT2', 'xBT3', 'xBT4'].forEach(n => (anims[n] || []).forEach(a => a.cancel())); ['xBRing', 'xBT0', 'xBT1', 'xBT2', 'xBT3', 'xBT4'].forEach(n => delete anims[n]);
  if (!o.cam && o.mode !== 'sheet') { /* nocam keeps the walkthrough's backdrop */ }

  // the note, written on letter by letter (blueprint: soft mask, ~190 px/s, 0.11 s between words, starts as the card lands)
  const noteEl = inner.querySelector('.xBNote');
  const letters = [];
  let noteEnd = 16.2;
  if (noteEl) {
    if (!w.note) noteEl.parentElement.remove();
    else {
      noteEl.textContent = '';
      noteEl.style.whiteSpace = 'normal'; noteEl.style.maxWidth = '322px';
      const mc = document.createElement('canvas').getContext('2d'); mc.font = MARK;
      let t = 16.2;
      w.note.split(/\s+/).filter(Boolean).forEach((word, wi, all) => {
        const ws = document.createElement('span'); ws.style.whiteSpace = 'nowrap';
        for (const ch of word) {
          const s = document.createElement('span'); s.textContent = ch;
          s.style.cssText = 'display:inline-block;-webkit-mask-image:linear-gradient(90deg,#000 40%,transparent 60%);mask-image:linear-gradient(90deg,#000 40%,transparent 60%);-webkit-mask-size:250% 100%;mask-size:250% 100%;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-position:100% 0;mask-position:100% 0';
          ws.append(s);
          const d = Math.max(0.06, mc.measureText(ch).width / 190);
          letters.push({ s, t, d }); t += d;
        }
        noteEl.append(ws); if (wi < all.length - 1) { noteEl.append(document.createTextNode(' ')); t += 0.11; }
      });
      noteEnd = t;
      letters.forEach(L => {
        const end = L.t + L.d, a = L.s.animate([
          { offset: 0, webkitMaskPosition: '100% 0', maskPosition: '100% 0' },
          { offset: L.t / end, webkitMaskPosition: '100% 0', maskPosition: '100% 0', easing: 'cubic-bezier(.3,.1,.6,1)' },
          { offset: 1, webkitMaskPosition: '0 0', maskPosition: '0 0' }], { duration: end * 1000, fill: 'both' });
        a.pause(); a.currentTime = 0; (anims.xBLetters = anims.xBLetters || []).push(a);
      });
    }
  }
  const HOLD = Math.max(19.2, noteEnd + 0.4);      // the card floats still here until Mum taps See my gift

  // play a stretch of the timeline for some of the pieces
  const runs = new Set();
  function play(names, from, to, rate = 1) {
    const list = names.flatMap(n => anims[n] || []);
    return new Promise(ok => {
      if (reduce()) { list.forEach(a => { a.currentTime = to * 1000; }); ok(); return; }
      const t0 = performance.now(); const run = { stop: false }; runs.add(run);
      const step = now => {
        if (run.stop || !host.isConnected) { runs.delete(run); ok(); return; }
        const t = Math.min(to, from + (now - t0) / 1000 * rate);
        list.forEach(a => { a.currentTime = t * 1000; });
        if (t < to) requestAnimationFrame(step); else { runs.delete(run); ok(); }
      };
      requestAnimationFrame(step);
    });
  }
  const set = (names, t) => names.flatMap(n => anims[n] || []).forEach(a => { a.currentTime = t * 1000; });

  // ---- controls
  const top = inner.querySelector('.xBTop');
  const bSound = top && top.querySelector('[aria-label="Sound"]'), bClose = top && top.querySelector('[aria-label="Close"]');
  if (o.mode === 'preview' && top) top.remove();
  let myMute = false;
  const chip = document.createElement('button');
  chip.type = 'button'; chip.textContent = 'Sound’s off, tap for sound';
  chip.style.cssText = 'position:absolute;z-index:10;left:50%;top:60px;transform:translateX(-50%);height:36px;padding:0 14px;border-radius:18px;border:none;background:rgba(43,26,58,.88);color:#fff;font:700 14px/1 "DM Sans",system-ui,sans-serif;white-space:nowrap;display:none';
  inner.append(chip);
  if (o.mode === 'preview') chip.style.top = '84px';   // below the preview bar, never under it
  const paintSound = () => {
    const off = e.win.muted;
    if (bSound) { const sv = bSound.querySelector('svg'); if (sv) sv.innerHTML = off ? SND_OFF : SND_ON; bSound.setAttribute('aria-label', off ? 'Sound off' : 'Sound'); bSound.setAttribute('aria-pressed', String(!off)); }
    if (state === 'ready' && typeof paintReady === 'function') paintReady();
    chip.style.display = off && !myMute && o.mode !== 'sheet' && state !== 'gift' && state !== 'ready' ? 'block' : 'none';
  };
  chip.onclick = ev => { ev.stopPropagation(); buzz(6); e.win.wake(); paintSound(); };   // the sound controls only change the sound: never pause, play or restart
  if (bSound) bSound.onclick = ev => { ev.stopPropagation(); buzz(6); e.win.wake(); myMute = !e.win.muted; e.win.setMuted(myMute); paintSound(); };
  if (bClose) bClose.onclick = ev => { ev.stopPropagation(); buzz(8); exit('close'); };
  // the phone holds sound back until a touch: any tap on the stage wakes it
  host.addEventListener('pointerdown', () => { if (!myMute) { e.win.wake(); paintSound(); } }, { passive: true });

  // ---- the ring: the one control (pause, play, replay at the end)
  const ringC = inner.querySelector('.xBRing');
  const ringBox = ringC && ringC.closest('span');
  if (ringC) ringC.style.strokeDashoffset = C_RING;
  let state = 'intro';
  window.__stg = () => state;   // for the automated checks
  if (ringBox) {
    ringBox.setAttribute('role', 'button'); ringBox.setAttribute('aria-label', 'Pause'); ringBox.tabIndex = 0;
    ringBox.style.cursor = 'pointer';
    const hit = document.createElement('span'); hit.style.cssText = 'position:absolute;inset:-6px;border-radius:50%'; ringBox.append(hit);
    ringBox.onclick = ev => { ev.stopPropagation(); ringTap(); };
  }
  // "Ready when you are": one white pill on the held picture; tapping it, or anywhere on the frame, starts the message
  const pill = inner.querySelector('.xBReady button'), rdy = pill && pill.closest('.xBReady'), tint = inner.querySelector('.xBPaused');
  const pillWords = () => myMute ? 'Turn your sound up' : 'Play Sam’s message';
  const paintReady = () => {
    if (!pill) return; const t = [...pill.childNodes].reverse().find(n => n.nodeType === 3); const w = pillWords();
    if (t) t.nodeValue = w; pill.setAttribute('aria-label', myMute ? 'Turn your sound up, then play' : 'Play Sam’s message');
  };
  async function startReady() {
    if (state !== 'ready') return;
    if (myMute) { buzz(6); myMute = false; e.win.setMuted(false); paintSound(); paintReady(); return; }   // sound first: the pill turns into Play
    buzz(6); e.win.unlock(); e.win.replay(); state = 'playing'; ringBox.setAttribute('aria-label', 'Pause'); ringBox.style.pointerEvents = '';
    if (rdy) rdy.style.pointerEvents = 'none'; if (pill) pill.style.pointerEvents = 'none';   // it sits where See my gift comes later: never in its way
    paintSound(); setTimeout(paintSound, 600); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    await play(['xBReady', 'xBRingW', 'xBIcPause', 'xBIcPlay', 'xBPaused'], 3.2, 3.8);   // the button leaves, the ring pops in
  }
  [pill, tint].forEach(n => { if (n) { n.style.cursor = 'pointer'; n.addEventListener('click', ev => { ev.stopPropagation(); startReady(); }); } });
  if (pill) { pill.tabIndex = 0; pill.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); startReady(); } }); }
  async function ringTap() {
    if (state === 'prevend') { buzz(6); exit('prev-replay'); return; }
    const v = e.video; if (!v) return;
    if (state === 'replaying' || state === 'replayPaused') {
      buzz(6);
      if (state === 'replaying') { v.pause(); state = 'replayPaused'; ringBox.setAttribute('aria-label', 'Play'); await play(['xBIcPause', 'xBIcPlay', 'xBPaused'], 5.6, 6.0); }
      else { e.win.unlock(); v.play().catch(() => {}); state = 'replaying'; ringBox.setAttribute('aria-label', 'Pause'); await play(['xBIcPause', 'xBIcPlay', 'xBPaused'], 6.75, 7.1); }
      return;
    }
    if (state === 'ready') { startReady(); return; }
    if (state === 'playing') { buzz(6); v.pause(); state = 'paused'; ringBox.setAttribute('aria-label', 'Play'); await play(['xBIcPause', 'xBIcPlay', 'xBPaused'], 5.6, 6.0); }
    else if (state === 'paused') { buzz(6); e.win.unlock(); v.play().catch(() => {}); state = 'playing'; ringBox.setAttribute('aria-label', 'Pause'); await play(['xBIcPause', 'xBIcPlay', 'xBPaused'], 6.75, 7.1); }
    else if (state === 'ended' || state === 'envelope') {
      buzz(6); e.win.replay(); state = state === 'envelope' ? 'replaying' : 'playing'; ringBox.setAttribute('aria-label', 'Pause');
      // replay icon out, pause icon back in (the walkthrough's pop)
      (anims.xBIcRe || []).forEach(a => { a.currentTime = 0; });
      set(['xBIcPause'], 6.8); play(['xBIcPause'], 6.8, 7.1);
    }
  }
  let raf = 0;
  const tick = () => {
    if (!host.isConnected) return;
    const v = e.video, tr = e.trim;
    if (v && tr && ringC && (state === 'playing' || state === 'paused' || state === 'replaying' || state === 'replayPaused')) {
      const p = Math.max(0, Math.min(1, (v.currentTime - tr.tin) / Math.max(0.1, tr.tout - tr.tin)));
      ringC.style.strokeDashoffset = (C_RING * (1 - p)).toFixed(1);
    }
    raf = requestAnimationFrame(tick);
  };

  // ---- tilt: the floating pieces drift by depth (the walkthrough's own amounts), the frame only a little
  const LAYERS = [['xBT1', 12, 3], ['xBT2', 4, 1], ['xBT3', 9, 2], ['xBT4', 14, 4]].map(([c, a, ay]) => [inner.querySelector('.' + c), a, ay]).filter(x => x[0]);
  const tgt = { x: 0, y: 0 }, cur = { x: 0, y: 0 }; let base = null;
  const onTilt = ev => { if (ev.gamma == null) return; if (!base) base = { g: ev.gamma, b: ev.beta }; tgt.x = Math.max(-1, Math.min(1, (ev.gamma - base.g) / 18)); tgt.y = Math.max(-1, Math.min(1, (ev.beta - base.b) / 18)); };
  const onPtr = ev => { if (ev.pointerType === 'touch') return; tgt.x = ev.clientX / innerWidth * 2 - 1; tgt.y = ev.clientY / innerHeight * 2 - 1; };
  let traf = 0;
  const tiltStep = () => {
    if (!host.isConnected) return;
    cur.x += (tgt.x - cur.x) * 0.08; cur.y += (tgt.y - cur.y) * 0.08;
    if (!reduce()) for (const [n, a, ay] of LAYERS) n.style.translate = `${(-cur.x * a).toFixed(2)}px ${(cur.y * ay).toFixed(2)}px`;
    if (hillLayers.length || tiltWrap) {   // route A: the frame leans (up to 3 degrees); back hill 3px, person 6, mid 10, front 14, against the lean
      if (tiltWrap) {   // route B: the card stands up on a tilted base, and leans up to 8 degrees
        if (reduce()) tiltWrap.style.transform = 'rotateX(-24deg)';
        else tiltWrap.style.transform = `rotateX(${(-24 + cur.y * 4).toFixed(2)}deg) rotateY(${(cur.x * 8).toFixed(2)}deg)`;   // depth comes from translateZ, so no hill lean
      } else {
      const fr2 = inner.querySelector('.xBT2');
      if (reduce()) { if (fr2) fr2.style.rotate = ''; hillLayers.forEach(([n]) => { n.style.translate = ''; }); }
      else {
        if (fr2) { const m = Math.hypot(cur.x, cur.y); fr2.style.rotate = m > 0.001 ? `${(-cur.y / m).toFixed(3)} ${(cur.x / m).toFixed(3)} 0 ${(Math.min(1, m) * 3).toFixed(2)}deg` : ''; }
        hillLayers.forEach(([n, a]) => { n.style.translate = `${(cur.x * a).toFixed(2)}px ${(-cur.y * a * .3).toFixed(2)}px`; });
      }
      }
    }
    traf = requestAnimationFrame(tiltStep);
  };
  addEventListener('deviceorientation', onTilt); addEventListener('pointermove', onPtr);
  window.__stgTilt = (x, y) => { tgt.x = x; tgt.y = y; };

  // ---- the envelope: arrives as its own moment when the message ends, tap to open
  const env = inner.querySelector('.xBEnv');
  const envTxt = inner.querySelector('.xBEnvTxt');
  const btn = inner.querySelector('.xBBtn button');
  const hasGift = w.has;
  if (!hasGift) { [env, envTxt, inner.querySelector('.xBCard'), inner.querySelector('.xBBtn')].forEach(n => n && n.remove()); if (noteEl && noteEl.parentElement) noteEl.parentElement.remove(); }
  if (env) {
    env.setAttribute('role', 'button'); env.setAttribute('aria-label', 'Open your gift'); env.style.cursor = 'pointer'; env.style.pointerEvents = 'none';
    env.onclick = ev => {
      ev.stopPropagation();
      const rs = [...env.querySelectorAll('svg')].map(x => x.getBoundingClientRect()).filter(r => r.width);
      const inside = rs.some(r => ev.clientX >= r.left - 8 && ev.clientX <= r.right + 8 && ev.clientY >= r.top - 8 && ev.clientY <= r.bottom + 8);
      if (inside) { openEnv(); return; }
      const pe = env.style.pointerEvents; env.style.pointerEvents = 'none'; const under = document.elementFromPoint(ev.clientX, ev.clientY); env.style.pointerEvents = pe;
      if (under && under !== env) under.click();
    };
  }
  async function envelopeArrives() {
    if (!env || state === 'opening' || state === 'card' || state === 'gift') return;
    state = 'envelope';
    if (peek && peek.isConnected) peek.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
    await play(['xBEnv', 'xBEnvTxt'], 12.2, 13.4);
    env.style.pointerEvents = 'auto'; buzz(6);
  }
  async function openEnv() {
    if (state !== 'envelope' && state !== 'replaying' && state !== 'replayPaused') return;
    if (state !== 'envelope' && e.video) { e.video.pause(); if (ringC) ringC.style.strokeDashoffset = 0; set(['xBIcPause', 'xBIcPlay', 'xBPaused'], 12.7); (anims.xBIcRe || []).forEach(a => { a.currentTime = 12.7 * 1000; }); }
    state = 'opening'; env.style.pointerEvents = 'none'; e.win.hush(true);   // the message stays silent and still while the gift is open
    buzz(10);                                         // envelope opens: a light tap
    if (ringBox) ringBox.style.pointerEvents = 'none';
    setTimeout(() => { if (host.isConnected) buzz([12, 50, 18]); }, (14.6 - 13.4) * 1000);   // card pops out: a success tap
    // See my gift works as soon as it has risen into place (17.8 s on the walkthrough's loop, when the button is up)
    setTimeout(() => { if (state === 'opening') { state = 'card'; giftBtnOn(); } }, (17.8 - 13.4) * 1000);
    const names = ['xBEnv', 'xBEnvTxt', 'xBFlapF', 'xBFlapB', 'xBInCard', 'xBCard', 'xBDark', 'xBVeil', 'xBBack', 'xBBtn', 'xBLetters', 'xBNote'];
    // the walkthrough holds the button's press at 19.2; a long note just holds a little longer before it
    // everything stops where the walkthrough holds (19.2, just before the button's press); a long note keeps writing
    const p1 = play(names.filter(n => n !== 'xBLetters'), 13.4, 19.2);
    const p2 = play(['xBLetters'], 13.4, HOLD);
    await p1; if (state === 'opening') { state = 'card'; giftBtnOn(); } await p2;
    if (btn && state === 'card') btn.focus({ preventScroll: true });
  }
  if (btn) btn.style.pointerEvents = 'none';   // See my gift sits where Play does: it only takes taps once the gift card is up
  const giftBtnOn = () => { if (btn) btn.style.pointerEvents = ''; };
  if (btn) btn.onclick = async ev => {
    ev.stopPropagation(); if (state !== 'card') return;
    state = 'gift'; buzz(8); paintSound(); e.win.hush(true);
    runs.forEach(r => { r.stop = true; });
    set(['xBEnv', 'xBEnvTxt', 'xBFlapF', 'xBFlapB', 'xBInCard', 'xBCard', 'xBDark', 'xBVeil', 'xBBack', 'xBBtn', 'xBNote'], 19.2);
    try { e.winGift && e.winGift(); } catch {}
    (anims.xBLetters || []).forEach(a => { a.currentTime = a.effect.getTiming().duration; });
    bannerAway();                                     // the gift card rises to the top, where the preview bar sits
    await play(['xBBtn', 'xBNote', 'xBCard', 'xBSheet', 'xBDim', 'xBTop'], 19.2, 20.6);
  };
  // the sheet's own buttons
  if (sheet) {
    const done = byText(sheet, 'span', 'Done');
    if (done) { done.setAttribute('role', 'button'); done.tabIndex = 0; done.style.cursor = 'pointer'; done.onclick = () => { buzz(8); exit(o.mode === 'preview' ? 'prev-end' : 'done'); }; }
    const copy = qa(sheet, 'span').find(s => T(s) === 'Copy');
    if (copy) { copy.setAttribute('role', 'button'); copy.style.cursor = 'pointer'; copy.onclick = async () => { buzz(6); try { await navigator.clipboard.writeText(o.code || ''); } catch {} toast('Code copied'); }; }
    const where = byText(sheet, 'span', 'Where it works');
    if (where) { where.setAttribute('role', 'button'); where.style.cursor = 'pointer'; where.onclick = () => { buzz(6); toast(`Works at lots of ${w.gw[1]}. The full list comes with the gift provider.`, 3200); }; }
    if (wallet) wallet.onclick = () => { buzz(6); toast(o.android ? 'Google Wallet comes with the real app.' : 'Apple Wallet comes with the real app.'); };
    const mail = qa(sheet, 'button').find(b => T(b) === 'Email it to me');
    if (mail) mail.onclick = () => { buzz(6); toast('Emailing the gift comes with the real app.'); };
  }

  // ---- the sender's preview ends on the walkthrough's "This is what Mum gets" (screen 29)
  function prevEnd() {
    state = 'prevend';
    runs.forEach(r => { r.stop = true; });
    const all = Object.values(anims).flat();
    all.forEach(a => { a.currentTime = 12.1 * 1000; });
    (anims.xBLetters || []).forEach(a => { a.currentTime = 0; });
    const inEl = inner.querySelector('.xBIn'); (anims.xBIn || []).forEach(a => a.cancel());
    if (inEl) { inEl.style.transformOrigin = '50% 0'; inEl.style.transform = 'translateY(-12px) scale(.8)'; }
    // the ring is the replay control now (full coral ring, replay icon); a tap plays the whole preview again
    set(['xBIcPause', 'xBIcPlay', 'xBPaused'], 12.7); (anims.xBIcRe || []).forEach(a => { a.currentTime = 12.7 * 1000; }); if (ringC) ringC.style.strokeDashoffset = 0; if (ringBox) { ringBox.setAttribute('aria-label', 'Play the preview again'); ringBox.style.pointerEvents = 'auto'; }
    if (banner) banner.remove();
    const pe = WALK2.prevend; const i = pe.indexOf('<div style="position: absolute; inset: 0; z-index: 26">');
    if (i >= 0) {
      const wrap = document.createElement('div'); wrap.innerHTML = pe.slice(i); const panel = wrap.firstElementChild;
      if (panel) {
        // only the panel (the rest of prevend's markup is the stage again)
        const keep = panel; const backWrap = keep.nextElementSibling && /z-index: 30/.test(keep.nextElementSibling.getAttribute('style') || '') ? keep.nextElementSibling : null; while (keep.nextSibling) { if (keep.nextSibling === backWrap) { keep.nextSibling.remove(); continue; } keep.nextSibling.remove(); }
        if (backWrap) { const bb = backWrap.querySelector('button'); if (bb) bb.onclick = () => { buzz(8); exit('prev-back'); }; inner.append(backWrap); }
        o.fill(keep); if (!hasGift) { const ln = [...keep.querySelectorAll('span')].find(x => /, then a gift to open/.test(x.textContent)); if (ln) ln.textContent = ln.textContent.replace(', then a gift to open', ''); }
        inner.append(keep);
        const yes = byText(keep, 'button', 'Love it, let’s send it'), again = byText(keep, 'button', 'Film it again');
        if (yes) yes.onclick = () => { buzz(8); exit('prev-send'); };
        if (again) again.onclick = () => { buzz(8); exit('prev-film'); };
        keep.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'translateY(-3px)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.05,.7,.1,1)', fill: 'backwards' });
      }
    }
  }

  // ---- leaving
  let gone = false;
  function exit(why) {
    if (gone) return;
    if (why === 'prev-end') { prevEnd(); return; }
    gone = true;
    runs.forEach(r => { r.stop = true; });
    cancelAnimationFrame(raf); cancelAnimationFrame(traf);
    removeEventListener('deviceorientation', onTilt); removeEventListener('pointermove', onPtr); removeEventListener('resize', fit);
    try { e.win.stop(); } catch {}
    if (o.stream) o.stream.getTracks().forEach(t => t.stop());
    host.remove();
    o.onExit(why);
  }

  // ---- go
  addEventListener('resize', fit);
  fit();
  set(Object.keys(anims), 0);
  // ---- trial route B: Mum first sees a closed card. Tapping it opens it, the person pops up, then the message plays
  const setupB = () => {
    if (!bPop) return;
    const OCCF = { mothersday: 'a-mothers-day', fathersday: 'a-fathers-day', birthday: 'a-birthday', anniversary: 'a-anniversary', newbaby: 'a-new-baby', getwell: 'a-get-well-soon', xmas: 'a-christmas', wedding: 'a-wedding', moving: 'a-moving-home' };
    const mascot = 'ui/img/w/' + (OCCF[e.st && e.st.occ] || 'a-wave') + '.svg';
    const card = document.createElement('div');
    card.setAttribute('role', 'button'); card.tabIndex = 0; card.setAttribute('aria-label', `Open ${w.M}’s card`);
    card.style.cssText = `position:absolute;left:45px;top:170px;width:300px;height:400px;border-radius:30px;background:${PINK};box-shadow:0 1px 0 #F3CFD9,0 2px 0 #ECC2CE,0 3px 0 #E4B6C4,0 24px 40px -10px rgba(30,12,24,.42);display:flex;flex-direction:column;align-items:center;justify-content:center;transform-origin:50% 100%;pointer-events:auto;cursor:pointer;z-index:30`;
    card.innerHTML = `<img src="${mascot}" alt="" style="width:132px;height:132px;margin-top:-10px"><div style="font:800 40px/1.05 'Bricolage Grotesque',sans-serif;color:#2B1A3A;letter-spacing:-.025em;margin-top:14px">For ${w.W}<span style="color:#F2475F">.</span></div><div style="font:500 15px 'DM Sans',sans-serif;color:#8A5A6A;margin-top:4px">from ${w.M}</div>`;
    card.append(flb(-12, -10, 32), flb(300 - 26, 40, 22), flb(300 - 30, 400 - 40, 28), flb(14, 400 - 30, 18));   // only the card's own blossoms
    const open = document.createElement('button'); open.type = 'button'; open.textContent = `Open ${w.M}’s card`;
    open.style.cssText = "position:absolute;left:45px;right:45px;top:604px;height:56px;border:none;border-radius:28px;background:#FDB52F;color:#2B1A3A;font:700 17px 'DM Sans',sans-serif;pointer-events:auto;z-index:31";
    root.append(card, open);
    [rdy, tint].forEach(n => { if (n) n.style.visibility = 'hidden'; });
    let opened = false;
    const doOpen = () => {
      if (opened) return; opened = true; buzz(8); open.remove();
      const ease = 'cubic-bezier(.16,1,.3,1)', rd = reduce();
      // the cover folds down and away, then each layer stands up in turn: back hill, person, mid hill, front hill
      card.animate(rd ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'perspective(1100px) rotateX(0)', opacity: 1, offset: 0 }, { opacity: 1, offset: .7 }, { transform: 'perspective(1100px) rotateX(-90deg)', opacity: 0 }], { duration: rd ? 200 : 900, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).finished.then(() => card.remove());
      bPop.rig.animate([{ opacity: 0 }, { opacity: 1 }], { duration: rd ? 200 : 300, delay: rd ? 0 : 450, fill: 'both' });
      if (!rd) {
        const up = (n, z, at) => n.animate([{ transform: `translateZ(${z}px) rotateX(-90deg)` }, { transform: `translateZ(${z}px) rotateX(0)` }], { duration: 750, delay: at, easing: ease, fill: 'backwards' });
        up(bPop.backH, 14, 550); up(bPop.midH, 44, 750); up(bPop.frontH, 58, 950);
        bPop.pl.animate([{ transform: 'translateZ(30px) translateY(140px)' }, { transform: 'translateZ(30px) translateY(0)' }], { duration: 650, delay: 650, easing: ease, fill: 'backwards' });
        if (bPop.peek && bPop.peek.isConnected) bPop.peek.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 1100, fill: 'backwards' });
      }
      setTimeout(() => {   // the message starts by itself; the Play pill only shows if the phone held the sound back
        if (tint) tint.style.visibility = ''; if (pill.isConnected && state === 'ready') pill.click();
        setTimeout(() => { if (rdy && state === 'ready') rdy.style.visibility = ''; }, 120);
      }, rd ? 300 : 1500);
    };
    card.onclick = doOpen; open.onclick = doOpen; card.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') doOpen(); };
  };
  if (o.route === 'B' && routeOn && pill) { let n = 0; const iv = setInterval(() => { if (!host.isConnected || ++n > 60) { clearInterval(iv); return; } if (state === 'ready') { clearInterval(iv); setupB(); } }, 50); }
  traf = requestAnimationFrame(tiltStep);
  if (o.mode === 'sheet') {
    // the gift sheet again, from "That was from Sam"
    Object.values(anims).flat().forEach(a => { a.currentTime = 19.2 * 1000; });
    (anims.xBLetters || []).forEach(a => { a.currentTime = a.effect.getTiming().duration; });
    set(['xBCover'], 1.0); set(['xBIn'], 1.25); set(['xBEnv'], 15.4); set(['xBEnvTxt'], 14.2); set(['xBRingW'], 4.0); if (rdy) rdy.remove();
    state = 'gift';
    play(['xBBtn', 'xBNote', 'xBCard', 'xBSheet', 'xBDim', 'xBTop'], 19.2, 20.6);
    return { exit, host };
  }
  (async () => {
    const intro = play(['xBCover', 'xBIn'], 0, 1.25);
    const ok = await e.win.start({
      host: pHost, w: Math.round(winBox.w * Z), h: Math.round(winBox.h * Z), headK: winBox.headK,
      onEnd: () => {
        if (!host.isConnected) return;
        const was = state;
        if (['opening', 'card', 'gift', 'prevend'].includes(was)) return;
        state = 'ended'; if (ringBox) ringBox.setAttribute('aria-label', 'Watch again');
        if (ringC) ringC.style.strokeDashoffset = 0;
        play(['xBIcPause', 'xBIcRe'], 12.0, 12.7);
        if (o.mode === 'again') { setTimeout(() => exit('again-end'), 1400); return; }
        if (!hasGift) { setTimeout(() => exit(o.mode === 'preview' ? 'prev-end' : 'thanks'), 1400); return; }
        if (was === 'replaying' || was === 'replayPaused') { state = 'envelope'; env.style.pointerEvents = 'auto'; return; }
        setTimeout(envelopeArrives, 200);
      },
    });
    if (!ok) { exit('fail'); return; }
    // hold the first frame (already standing there, never fading in) until the card has settled
    const v0 = e.video; if (v0) { v0.pause(); v0.currentTime = e.trim.tin; }
    await intro; if (!host.isConnected) return;
    if (o.mode === 'again' || o.mode === 'sheet') {
      set(['xBRingW'], 4.0); e.win.replay(); state = 'playing'; if (rdy) rdy.remove();
      paintSound(); setTimeout(paintSound, 600);
      raf = requestAnimationFrame(tick);
    } else {
      // "Ready when you are": held on the first picture, no sound, no movement; the message starts only when she taps the ring
      state = 'ready'; e.win.hush(true); if (ringBox) ringBox.style.pointerEvents = 'none';   // the ring stays hidden until the message starts
      if (ringBox) ringBox.setAttribute('aria-label', 'Play');
      paintSound();
      paintReady(); await play(['xBReady', 'xBIcPlay', 'xBPaused'], 1.0, 1.7);
      // after about 4 s with no tap: one soft nudge, once, never with Reduce Motion
      setTimeout(() => { if (state === 'ready' && pill && !reduce() && pill.animate) pill.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], { duration: 700, easing: 'ease-in-out' }); }, 4000);
    }
  })();
  return { exit, host };
}
