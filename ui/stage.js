// The framed stage (walkthrough screen 65 "Sam in the frame, then the gift", 66 "No camera? A cosy backdrop",
// 28/29 "See it as Mum will"). Built from the walkthrough's OWN markup (ui/walk2.js), so it is identical to it:
// the walkthrough shows the stage as a 24.2 second loop, and here the same keyframes are played in pieces, each piece
// started by what really happens (the video ends, Mum taps the envelope, Mum taps See my gift).
// Live parts in place of the walkthrough's pictures: Mum's camera behind everything and under the window's glass
// (blueprint glass values, FIXED), the sender cut out by the engine in the window, the ring following the video,
// the note written on from the sender's own words.
import { WALK2 } from './walk2.js?v=177';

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
    placeGlass(); if (c3) c3.fit(Z);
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
  const routeOn = (o.route === 'A' || o.route === 'B' || o.route === 'C' || o.route === 'D' || o.route === 'D1') && o.mode !== 'sheet' && o.mode !== 'again' && win && person;
  const stt = e.stats;
  const breakOut = !!(routeOn && stt && (stt.headTop != null ? stt.headTop : stt.top) > 0.02 && !(stt.heads >= 3));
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

  // ---- trial C (T02, card-premium-v1/BUILD-TRIAL.md): the turn-over card. Mum swipes it over; the back is a studio
  // portrait window with the person's head past the card's top edge. Geometry, colours and springs copied from the source.
  let cSim = null;
  const isD = o.route === 'D1';
  if (routeOn && (o.route === 'C' || isD)) {
    const CO = { mothersday: ['#FBE3EA', '#FFF1F5', '#F2BCCB', '#E9A3B6'], xmas: ['#E2F2E7', '#F2FAF4', '#BFE1CB', '#9FD0B1'] };
    const [bg, hi, deep, deeper] = CO[e.st && e.st.occ] || CO.mothersday;
    const CT = 150;                                    // the card's top in the 390x780 stage (the source's 196 in 844, moved up to fit)
    const WINP = 'M14 26 Q14 14 26 14 H274 Q286 14 286 26 V300 Q150 334 14 300 Z';
    const CLIP = WINP + (breakOut ? ' M60 14 H240 V-80 H60 Z' : '');
    const paperBg = `radial-gradient(120% 90% at 18% 6%,${hi} 0%,${bg} 55%,${deep} 140%)`;
    const GRAIN = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .17 0 0 0 0 .1 0 0 0 0 .23 0 0 0 .08 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;
    const paperLayers = `<div style="position:absolute;inset:0;border-radius:12px;background:${paperBg}"></div><div style="position:absolute;inset:0;border-radius:12px;background:url(ui/img/w/paper.jpg) center/cover;mix-blend-mode:multiply;opacity:.45"></div>`;
    const grain = `<div style="position:absolute;inset:0;border-radius:12px;pointer-events:none;mix-blend-mode:multiply;opacity:.55;background-image:${GRAIN}"></div>`;
    const sheen = '<div class="cSheen" style="position:absolute;inset:0;border-radius:12px;pointer-events:none;mix-blend-mode:soft-light;background:linear-gradient(112deg,rgba(255,255,255,0) 30%,rgba(255,255,255,.75) 47%,rgba(255,255,255,0) 64%);background-size:260% 100%"></div>';
    const shade = cls => `<div class="${cls}" style="position:absolute;inset:0;border-radius:12px;pointer-events:none;background:#2B1A3A;opacity:0"></div>`;
    // trial D: the sill folds out from the card's bottom edge, the person steps out onto it, the lip carries the caption and ring
    const DD = 104, LL = 60;
    const fsl = z => `<div class="dFs" style="position:absolute;inset:0;border-radius:0 0 10px 10px;background:${deep};transform:translateZ(${z}px)"></div>`;
    const bkHTML = !isD ? '' : `<div class="dBk" style="position:absolute;left:0;top:0;width:300px;height:420px;transform-style:preserve-3d;transform:rotateY(180deg) translateZ(1.8px);pointer-events:none">
  <div class="dFlap" style="position:absolute;left:0;top:420px;width:300px;height:${DD}px;transform-origin:50% 0;transform-style:preserve-3d;transform:rotateX(-180deg)">
   ${[-1.2, -.6, 0].map(fsl).join('')}
   <div class="dFs" style="position:absolute;inset:0;border-radius:0 0 4px 4px;transform:translateZ(.6px);background:linear-gradient(180deg,${deep} 0%,${bg} 30%,${hi} 100%)"><div style="position:absolute;inset:0;background:url(ui/img/w/paper.jpg) center/cover;mix-blend-mode:multiply;opacity:.45"></div><div class="dFoot" style="position:absolute;left:70px;top:${Math.round(DD * .42 - 23)}px;width:160px;height:46px;border-radius:50%;background:radial-gradient(closest-side,rgba(43,26,58,.38),rgba(43,26,58,0));opacity:0"></div></div>
   <div class="dLip" style="position:absolute;left:0;top:${DD}px;width:300px;height:${LL}px;transform-origin:50% 0;transform-style:preserve-3d">
    ${[-1.2, -.6, 0].map(fsl).join('')}
    <div style="position:absolute;inset:0;transform:translateZ(.6px);backface-visibility:hidden;-webkit-backface-visibility:hidden"><div class="dFs" style="position:absolute;inset:0;border-radius:0 0 10px 10px;background:${deep}"></div></div>
    <div class="dLipC" style="position:absolute;inset:0;transform:rotateX(180deg) translateZ(1.8px);backface-visibility:hidden;-webkit-backface-visibility:hidden"><div class="dFs" style="position:absolute;inset:0;border-radius:0 0 10px 10px;background:radial-gradient(140% 120% at 20% 0%,${hi} 0%,${bg} 60%,${deep} 150%)"></div><div style="position:absolute;inset:0;border-radius:0 0 10px 10px;background:url(ui/img/w/paper.jpg) center/cover;mix-blend-mode:multiply;opacity:.45"></div>
     <div class="cCap" style="position:absolute;left:20px;right:70px;top:9px"></div>
     <div class="cSheen" style="position:absolute;inset:0;border-radius:0;pointer-events:none;mix-blend-mode:soft-light;background:linear-gradient(112deg,rgba(255,255,255,0) 30%,rgba(255,255,255,.75) 47%,rgba(255,255,255,0) 64%);background-size:260% 100%"></div></div>
   </div>
  </div>
  <div class="dOut" style="position:absolute;transform-origin:50% 100%;backface-visibility:hidden;-webkit-backface-visibility:hidden"></div>
  <div class="dEnv" style="position:absolute;left:90px;top:200px;width:120px;height:78px;backface-visibility:hidden;-webkit-backface-visibility:hidden;opacity:0"><svg viewBox="0 0 160 104" style="width:100%;height:100%;display:block;filter:drop-shadow(0 10px 14px rgba(43,26,58,.28))"><defs><linearGradient id="dEg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFCF8"/><stop offset="1" stop-color="#F3EBE4"/></linearGradient></defs><rect x="1" y="1" width="158" height="102" rx="8" fill="url(#dEg)" stroke="rgba(43,26,58,.08)"/><path d="M4 8 L80 60 L156 8" fill="none" stroke="rgba(43,26,58,.14)" stroke-width="1.5"/></svg></div>
 </div>`;
    const world = document.createElement('div'); world.className = 'cWorld';
    world.style.cssText = 'position:absolute;inset:0;perspective:1150px;perspective-origin:50% 42%;pointer-events:none';
    world.innerHTML = `<div class="cShadow" style="position:absolute;left:70px;top:${CT + 414}px;width:250px;height:40px;border-radius:50%;background:radial-gradient(closest-side,rgba(30,18,24,.42),rgba(30,18,24,0));filter:blur(6px);opacity:0"></div>
<div class="cCard" role="button" tabindex="0" aria-label="Turn the card over" style="position:absolute;left:45px;top:${CT}px;width:300px;height:420px;transform-style:preserve-3d;cursor:grab;pointer-events:auto;touch-action:none;opacity:0">
 ${[-1.5, -1, -.5, 0, .5, 1, 1.5].map(z => `<div style="position:absolute;inset:0;border-radius:12px;background:${deep};box-shadow:inset 0 0 0 1px rgba(43,26,58,.06);transform:translateZ(${z}px)"></div>`).join('')}
 <div class="cFront" style="position:absolute;inset:0;border-radius:12px;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:translateZ(1.8px)">${paperLayers}${grain}
  <p class="cMsg" style="position:absolute;left:28px;right:20px;top:30px;margin:0;font:800 54px/.92 'Bricolage Grotesque',sans-serif;letter-spacing:-.045em;color:#2B1A3A"></p>
  <img src="ui/img/w/logo-wordmark.svg" alt="dottio" style="position:absolute;left:28px;bottom:28px;height:20px">${sheen}${shade('cShadeF')}</div>
 <div class="cBack" style="position:absolute;left:0;top:-90px;width:300px;height:510px;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform-style:flat;transform:rotateY(180deg) translateZ(1.8px);transform-origin:50% 300px">
  <div class="cInner" style="position:absolute;left:0;top:90px;width:300px;height:420px">${paperLayers}
   <svg style="position:absolute;inset:0" width="300" height="420" viewBox="0 0 300 420"><defs><radialGradient id="cSt" cx="50%" cy="34%" r="70%"><stop offset="0" stop-color="${hi}"/><stop offset=".45" stop-color="${deep}"/><stop offset="1" stop-color="${deeper}"/></radialGradient></defs><path d="${WINP}" fill="url(#cSt)"/><path d="${WINP}" fill="none" stroke="rgba(43,26,58,.10)" stroke-width="1"/></svg>
   ${isD ? '' : `<div class="cPP" style="position:absolute;inset:0;clip-path:path('${CLIP}')"></div>
   <svg style="position:absolute;left:0;top:0;pointer-events:none" width="300" height="420"><path d="M14 300 Q150 334 286 300" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="1.3"/></svg>
   <div class="cCap" style="position:absolute;left:24px;right:86px;top:338px"></div>`}
   ${grain}${sheen}${shade('cShadeB')}</div></div>
 ${isD ? bkHTML : ''}
</div>
<div class="cHint" style="position:absolute;left:50%;top:${CT + 456}px;transform:translateX(-50%);height:40px;padding:0 18px 0 14px;border-radius:20px;background:rgba(43,26,58,.88);color:#fff;font:600 14px 'DM Sans',sans-serif;display:flex;gap:8px;align-items:center;white-space:nowrap;opacity:0;transition:opacity .35s"><svg width="20" height="12" viewBox="0 0 20 12" aria-hidden="true"><path d="M18 6H2M6 1.5 1.5 6 6 10.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Swipe to turn it over</span></div>`;
    const t2 = inner.querySelector('.xBT2');
    t2.after(world);
    t2.style.visibility = 'hidden';
    ['xBT1', 'xBT3', 'xBT4'].forEach(c => { const n = inner.querySelector('.' + c); if (n) n.style.display = 'none'; });
    qa(inner, '.xBReady').forEach(n => { n.style.visibility = 'hidden'; });
    const cq = sel => world.querySelector(sel);
    // the person: the engine's cut-out video, 330 wide at left -15, top -60 on the card's back
    if (isD) { person.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%'; cq('.dOut').append(person); }
    else {
      person.style.cssText = 'position:absolute;left:-15px;top:-60px;width:330px;height:396px';
      pHost.style.filter = 'drop-shadow(4px 10px 10px rgba(43,26,58,.16))';
      cq('.cPP').append(person);
    }
    // caption and ring: the stage's own (filled with the real words; the ring keeps its pause, play and replay)
    const capRow = frameEl && [...frameEl.children].find(n => n !== win && n.querySelector && n.querySelector('.xBRingW'));
    const capText = capRow && capRow.firstElementChild;
    const ringW = capRow && capRow.querySelector('.xBRingW');
    if (capText) { capText.style.cssText = 'display:flex;flex-direction:column'; cq('.cCap').append(capText); }
    if (ringW) { ringW.style.position = 'absolute'; ringW.style.right = isD ? '16px' : '22px'; ringW.style.top = isD ? '7px' : '342px'; ringW.style.visibility = 'visible'; cq(isD ? '.dLipC' : '.cInner').append(ringW); }
    // the envelope comes out from behind the card's bottom edge, then sits just under it
    const env0 = inner.querySelector('.xBEnv'); if (env0 && !isD) env0.style.top = (parseFloat(env0.style.top) - 58) + 'px';
    const envT = inner.querySelector('.xBEnvTxt'); if (envT) envT.style.top = (CT + 516) + 'px';
    Object.assign(winBox, { w: 330, h: 396, headK: breakOut ? 38 / 396 : 90 / 396 });
    cSim = { world, card: cq('.cCard'), hint: cq('.cHint'), CT, isD, DD, LL, pHost, breakOut };
  }
  // ---- trial D (T04, step-out-v4/BUILD-TRIAL.md): the real 3D card (three.js r188, ui/card3d.js). On Android it first looks for a flat
  // surface (WebXR hit test, 2 s, silently) and stands the card on it at real size; otherwise it floats in front of Mum.
  const is4 = !!(routeOn && o.route === 'D');
  let c3 = null, c3Decided = false, c3Dead = false, c3Badge = null, c3Hint = null;
  const c3raw = is4 ? Object.assign(document.createElement('canvas'), { width: 420, height: 504 }) : null;
  if (is4) {
    const CO4 = { mothersday: ['#FBE3EA', '#FFF1F5', '#F2BCCB', '#E9A3B6'], xmas: ['#E2F2E7', '#F2FAF4', '#BFE1CB', '#9FD0B1'] };
    const [bg4, hi4, deep4, deeper4] = CO4[e.st && e.st.occ] || CO4.mothersday;
    const t2 = inner.querySelector('.xBT2'); t2.style.visibility = 'hidden';
    ['xBT1', 'xBT3', 'xBT4'].forEach(c => { const n = inner.querySelector('.' + c); if (n) n.style.display = 'none'; });
    qa(inner, '.xBReady').forEach(n => { n.style.visibility = 'hidden'; });
    const c3host = document.createElement('div');
    c3host.className = 'c3host'; c3host.style.cssText = 'position:absolute;left:0;top:0;width:390px;height:780px';
    t2.after(c3host);
    Object.assign(winBox, { w: 330, h: 396, headK: breakOut ? 38 / 396 : 90 / 396 });
    const rctx = c3raw.getContext('2d');
    c3raw.afterRender = cv => { rctx.clearRect(0, 0, 420, 504); rctx.drawImage(cv, 0, 0, 420, 504); };
    // the lines under the card (stand-ins until the real transcript exists: line 1 carries the real occasion and name)
    const ST = [[0.2, 1.9, `${w.head.replace(/[.!]+$/, '')}, ${w.W}!`], [2.0, 3.7, 'I know I don’t say it enough,'], [3.8, 5.4, 'but thank you for everything.'], ...(w.has ? [[5.5, 7.1, 'I’ve got you a little treat,'], [7.2, 8.4, 'so go and put your feet up.']] : [[5.5, 7.1, 'I hope you have a lovely day,'], [7.2, 8.4, 'so go and put your feet up.']]), [8.5, 10.6, 'Love you loads x']];
    const PAUSE = '<rect x="6.5" y="5" width="4" height="14" rx="1.4" fill="#fff"/><rect x="13.5" y="5" width="4" height="14" rx="1.4" fill="#fff"/>';
    const PLAY = '<path d="M8 5.5v13l10.5-6.5z" fill="#fff"/>';
    const AGAIN = '<path d="M5 12a7 7 0 1 0 2.1-5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M6.2 3.2 6.8 7.6 11 6.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
    c3Badge = document.createElement('div');
    c3Badge.style.cssText = 'position:absolute;left:163px;top:300px;width:64px;height:64px;border-radius:50%;background:rgba(43,26,58,.88);display:grid;place-items:center;z-index:24;opacity:0;transform:scale(.9);transition:opacity .25s,transform .25s;pointer-events:none';
    c3Badge.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"></svg>';
    c3Hint = document.createElement('button'); c3Hint.type = 'button';
    c3Hint.style.cssText = "position:absolute;left:50%;top:676px;transform:translateX(-50%);height:40px;padding:0 18px 0 14px;border:none;border-radius:20px;background:rgba(43,26,58,.88);color:#fff;font:600 14px 'DM Sans',sans-serif;display:flex;gap:8px;align-items:center;white-space:nowrap;z-index:25;opacity:0;transition:opacity .35s;pointer-events:none";
    const hintSwipe = '<svg width="20" height="12" viewBox="0 0 20 12"><path d="M18 6H2M6 1.5 1.5 6 6 10.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Swipe to turn it over';
    c3Hint.innerHTML = hintSwipe;
    inner.append(c3Badge, c3Hint);
    let badgeT = 0;
    const showBadge = (k, hold) => {
      c3Badge.firstChild.innerHTML = k === 'play' ? PLAY : k === 'pause' ? PAUSE : AGAIN; c3Badge.style.opacity = 1; c3Badge.style.transform = 'none';
      clearTimeout(badgeT); if (!hold) badgeT = setTimeout(() => { c3Badge.style.opacity = 0; c3Badge.style.transform = 'scale(.9)'; }, 700);
    };
    const hideBadge = () => { clearTimeout(badgeT); c3Badge.style.opacity = 0; c3Badge.style.transform = 'scale(.9)'; };
    // paused badge stays while paused; any other change hides it
    setInterval(() => { if (!host.isConnected) return; if (!['paused', 'replayPaused'].includes(state)) { if (c3Badge.dataset.k === 'hold') { c3Badge.dataset.k = ''; hideBadge(); } } }, 200);
    const bgWas = host.style.background;
    // The AR session owns the phone's camera while it looks for a surface, so the page's own camera stream stalls (it froze for a few
    // seconds when the session ended). Let it go before the session starts, hold the last picture still, and open it again at once.
    let camStill = null;
    const camHold = () => {
      try {
        if (!camV || camStill || !camV.videoWidth) return;
        const c = document.createElement('canvas'); c.width = camV.videoWidth; c.height = camV.videoHeight; c.getContext('2d').drawImage(camV, 0, 0);
        camStill = c; c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.78)'; camV.after(c);
      } catch {}
      if (o.stream) o.stream.getTracks().forEach(t => t.stop());
    };
    let reBusy = false;
    const reacquire = async () => {
      if (!camV || reBusy) return; reBusy = true;
      for (let k = 0; k < 3; k++) {
        try {
          const st2 = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
          if (!host.isConnected) { st2.getTracks().forEach(t => t.stop()); return; }
          o.stream = st2; camV.srcObject = st2;
          camV.onplaying = () => { camV.onplaying = null; if (camStill) { camStill.remove(); camStill = null; } };
          camV.play().catch(() => {}); glassV.forEach(v => { v.srcObject = st2; v.play().catch(() => {}); });
          reBusy = false; return;
        } catch (err) { console.warn('camera again', err); await new Promise(r => setTimeout(r, 400)); }
      }
      if (camStill) { camStill.remove(); camStill = null; }
      reBusy = false;
    };
    const cbs = {
      buzz,
      noStep: !breakOut,
      start: () => {
        if (state === 'ready' && pill && pill.isConnected) pill.click();
        setTimeout(() => {   // the phone held the sound back: one tap on the pill under the card plays it
          if (state !== 'ready' || !host.isConnected) return;
          c3Hint.innerHTML = pillWords(); c3Hint.style.opacity = 1; c3Hint.style.pointerEvents = 'auto';
          c3Hint.onclick = ev => { ev.stopPropagation(); pill.click(); if (state !== 'ready') { c3Hint.style.opacity = 0; c3Hint.style.pointerEvents = 'none'; } else c3Hint.innerHTML = pillWords(); };
        }, 150);
      },
      landed: () => { c3Hint.style.opacity = 0; },
      tap: () => {
        if (!['ready', 'playing', 'paused', 'replaying', 'replayPaused', 'ended', 'envelope'].includes(state)) return;
        const was = state; ringTap();
        if (was === 'ready') return;
        if (state === 'paused' || state === 'replayPaused') { showBadge('pause', true); c3Badge.dataset.k = 'hold'; setTimeout(() => { if (c3Badge.dataset.k === 'hold') c3Badge.firstChild.innerHTML = PLAY; }, 350); }
        else { c3Badge.dataset.k = ''; showBadge(was === 'ended' || was === 'envelope' ? 'again' : 'play'); }
      },
      xr: active => {   // inside the session the phone's own camera is the room: the page behind the card turns clear
        if (active) { camHold(); host.style.background = 'transparent'; if (camV) camV.style.visibility = 'hidden'; glassV.forEach(v => { v.style.visibility = 'hidden'; }); }
        else { host.style.background = bgWas || '#2B1A3A'; if (camV) camV.style.visibility = ''; glassV.forEach(v => { v.style.visibility = ''; }); reacquire(); }
      },
      ended: () => { reacquire(); },
    };
    // load the 3D module and look for a surface straight away (a real tap is still fresh); the card appears when the message is ready
    import('./card3d.js?v=177').then(async m => {
      c3 = await m.createCard3D({
        host: c3host, occ: { o: w.head.replace(/[.!]+$/, ''), n: w.W, bg: bg4, hi: hi4, deep: deep4, deeper: deeper4 }, raw: c3raw,
        getT: () => { const v = e.video, tr = e.trim; if (!v || !tr) return 0; if (['ended', 'envelope', 'opening', 'card', 'gift'].includes(state)) return null; const end = Math.min(tr.tout, isFinite(v.duration) && v.duration > 0 ? v.duration : tr.tout); return Math.max(0, v.currentTime - tr.tin) * 10.6 / Math.max(1, end - tr.tin); }, subs: new URLSearchParams(location.search).get('subs') === '0' ? [] : ST,
        cb: cbs, reduce: reduce(), Z, stageW: 390, stageH: 780, xrRoot: host, pump: () => { try { e.win.pump(); } catch {} }, room: () => camV,
      });
      c3.touch.style.zIndex = 1; window.__c3 = c3;
      await c3.begin(); c3Decided = true;
    }).catch(err => { console.warn('card3d', err); c3Dead = true; });
    // show the arrival once the message is ready and the surface question is settled; the hint appears after it has landed
    { let n = 0; const iv = setInterval(() => {
        if (!host.isConnected || ++n > 400) { clearInterval(iv); return; }
        if (c3Dead) { clearInterval(iv); toast('The 3D card could not start on this phone.', 3000); setTimeout(() => exit('fail'), 400); return; }
        if (state === 'ready' && c3 && c3Decided) {
          clearInterval(iv); c3.release();
          const iv2 = setInterval(() => {
            if (!host.isConnected) { clearInterval(iv2); return; }
            if (c3Hint.style.pointerEvents === 'auto') return;       // it is the sound pill now
            const M = c3.M; c3Hint.style.opacity = (M.t > .6 && !M.user && !M.landed) ? 1 : 0;
          }, 120);
        }
      }, 50); }
  }
  const cFill = () => {   // after the app's fill: the front's message, one word per line, and the caption's coral full stops
    if (!cSim) return;
    const cap = cSim.world.querySelector('.cCap'), spans = cap ? qa(cap, 'span') : [];
    const title = spans[0] ? T(spans[0]).replace(/[.!]+$/, '') : 'Happy ' + w.W;
    if (spans[0]) { spans[0].style.cssText = "font:800 22px/1.05 'Bricolage Grotesque',sans-serif;letter-spacing:-.025em;color:#2B1A3A"; spans[0].innerHTML = ''; spans[0].append(title, Object.assign(document.createElement('span'), { textContent: '.', style: 'color:#F2475F' })); }
    if (cSim.isD) {   // the lip carries only the caption, and a long name steps down to fit two lines
      if (spans[1]) spans[1].remove();
      const mc2 = document.createElement('canvas').getContext('2d'); mc2.font = "800 22px 'Bricolage Grotesque'";
      const wd = mc2.measureText(title + '.').width, avail = 210;
      if (spans[0]) spans[0].style.fontSize = (wd > avail * 2 * .9 ? 16 : wd > avail ? 19 : 22) + 'px';
    } else if (spans[1]) spans[1].style.cssText = "display:block;font:500 13px 'DM Sans',sans-serif;opacity:.62;margin-top:7px;color:#2B1A3A";
    const msg = cSim.world.querySelector('.cMsg');
    const words = title.split(/\s+/);
    // shrink the type if the longest word (a long name) would run past the card
    const mc = document.createElement('canvas').getContext('2d'); mc.font = "800 54px 'Bricolage Grotesque'";
    const widest = Math.max(...words.map(x => mc.measureText(x).width * 0.955));
    const fs = Math.min(54, Math.floor(54 * 250 / Math.max(250, widest)));
    const lines = words.length * fs * .92;
    msg.style.fontSize = (lines > 300 ? Math.floor(fs * 300 / lines) : fs) + 'px';
    msg.innerHTML = words.map(x => x.replace(/&/g, '&amp;').replace(/</g, '&lt;')).join('<br>') + '<span style="color:#F2475F">.</span>';
  };

  // ---- the flowers follow the frame
  ['xBT1', 'xBT3', 'xBT4'].forEach(c => { const n = inner.querySelector('.' + c); if (n) frameFlowers(n, fr); });

  // ---- words: the app's fill (names, occasion, gift, amount, time), then what fill can't know
  o.fill(root);
  cFill();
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
    if (c3) {   // trial D (3D card): the envelope slides out from under the stand, then the app's own envelope takes over at the same spot
      c3.envUp();
      for (let i = 0; i < 80 && !c3.envSettled() && state === 'envelope'; i++) await new Promise(r => setTimeout(r, 50));
      if (state !== 'envelope') return;
      const r = c3.envRect();
      set(['xBEnv'], 13.4);
      const sv = [...env.querySelectorAll('svg')].map(x => x.getBoundingClientRect()).filter(q => q.width);
      if (sv.length) {
        const l = Math.min(...sv.map(q => q.left)), r2 = Math.max(...sv.map(q => q.right)), t = Math.min(...sv.map(q => q.top)), b = Math.max(...sv.map(q => q.bottom));
        const k = (host.getBoundingClientRect().width / 390) || 1;
        env.style.left = (parseFloat(env.style.left) + ((r.left + r.width / 2) - (l + r2) / 2) / k) + 'px';
        env.style.top = (parseFloat(env.style.top) + ((r.top + r.height / 2) - (t + b) / 2) / k) + 'px';
      }
      if (envTxt) {
        envTxt.style.top = '678px';
        if (!envTxt.querySelector('span')) { const sp = document.createElement('span'); sp.textContent = envTxt.textContent; sp.style.cssText = "display:inline-block;height:40px;padding:0 18px;border-radius:20px;background:rgba(43,26,58,.88);color:#fff;font:600 14px/40px 'DM Sans',sans-serif;text-shadow:none"; envTxt.textContent = ''; envTxt.append(sp); }
      }
      c3.handEnv();
      await play(['xBEnvTxt'], 12.6, 13.4);
      env.style.pointerEvents = 'auto'; buzz(6); return;
    }
    if (cSim && cSim.S && cSim.isD) {   // trial D1: the envelope rises from behind the lip to Mum's chest height; then the app's envelope takes over exactly there
      const S = cSim.S; S.env.target = 1;
      for (let i = 0; i < 60 && S.env.x < .985 && state === 'envelope'; i++) await new Promise(r => setTimeout(r, 50));
      if (state !== 'envelope') return;
      const de = cSim.world.querySelector('.dEnv'), dr = de.getBoundingClientRect();
      set(['xBEnv'], 13.4);
      const sv = [...env.querySelectorAll('svg')].map(x => x.getBoundingClientRect()).filter(r => r.width);
      if (sv.length) {
        const l = Math.min(...sv.map(r => r.left)), r2 = Math.max(...sv.map(r => r.right)), t = Math.min(...sv.map(r => r.top)), b = Math.max(...sv.map(r => r.bottom));
        const k = (host.getBoundingClientRect().width / 390) || 1, sc2 = dr.width / (r2 - l);
        env.style.transformOrigin = '0 0';
        env.style.left = (parseFloat(env.style.left) + ((dr.left + dr.width / 2) - (l + r2) / 2) / k) + 'px';
        env.style.top = (parseFloat(env.style.top) + ((dr.top + dr.height / 2) - (t + b) / 2) / k) + 'px';
        void sc2;
      }
      if (envTxt) {   // the words sit low on a pill, clear of the face and readable over any room
        envTxt.style.top = '678px';
        if (!envTxt.querySelector('span')) { const sp = document.createElement('span'); sp.textContent = envTxt.textContent; sp.style.cssText = "display:inline-block;height:40px;padding:0 18px;border-radius:20px;background:rgba(43,26,58,.88);color:#fff;font:600 14px/40px 'DM Sans',sans-serif;text-shadow:none"; envTxt.textContent = ''; envTxt.append(sp); }
      }
      S.envDone = true; de.style.opacity = 0;
      await play(['xBEnvTxt'], 12.6, 13.4);
      env.style.pointerEvents = 'auto'; buzz(6); return;
    }
    if (cSim && cSim.S) {   // trial C: the envelope slides out from behind the card on a spring, and the card lifts
      set(['xBEnv'], 13.4); env.style.translate = '0 -118px'; cSim.S.env.target = 1;
      await new Promise(r => setTimeout(r, 700)); if (state !== 'envelope') return;
      await play(['xBEnvTxt'], 12.6, 13.4);
      env.style.pointerEvents = 'auto'; buzz(6); return;
    }
    if (peek && peek.isConnected) peek.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' });
    await play(['xBEnv', 'xBEnvTxt'], 12.2, 13.4);
    env.style.pointerEvents = 'auto'; buzz(6);
  }
  async function openEnv() {
    if (state !== 'envelope' && state !== 'replaying' && state !== 'replayPaused') return;
    if (state !== 'envelope' && e.video) { e.video.pause(); if (ringC) ringC.style.strokeDashoffset = 0; set(['xBIcPause', 'xBIcPlay', 'xBPaused'], 12.7); (anims.xBIcRe || []).forEach(a => { a.currentTime = 12.7 * 1000; }); }
    state = 'opening'; env.style.pointerEvents = 'none'; e.win.hush(true); if (c3) c3.touch.style.pointerEvents = 'none';   // the message stays silent and still while the gift is open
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
    if (c3) { try { c3.stop(); } catch {} }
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
  // ---- trial C: the springs (source: card-premium-v1/index.html), integrated at 240 Hz
  // trial D, one frame: the sill and lip angles, Sam stepping out of the window onto the sill, the shadow, the envelope's rise
  const dLast = { st: -1 };
  const renderD = (S, q) => {
    const DD = cSim.DD, f = S.fold.x, lp = S.lip.x, st = Math.max(0, S.stp.x), e = Math.max(0, S.env.x);
    q('.dFlap').style.transform = `rotateX(${-180 + f * 270}deg)`;   // tucked exactly flat behind the card, so no edge pokes through the front
    q('.dLip').style.transform = `rotateX(${Math.max(0, lp) * 90}deg)`;
    const W0 = 330, W1 = 372, x0 = -15, y0 = -60, w = W0 + (W1 - W0) * st, h = w * 1.2;
    const bottom = (y0 + 396) + (425 - (y0 + 396)) * st, lft = 150 - w / 2 + (x0 + 165 - 150) * (1 - st), tp = bottom - h;
    const zz = .5 + DD * .42 * Math.min(1, st) + Math.sin(Math.PI * Math.min(1, st)) * 6;
    const out = q('.dOut'), E = st * 260;
    out.style.left = lft + 'px'; out.style.top = tp + 'px'; out.style.width = w + 'px'; out.style.height = h + 'px';
    out.style.transform = `translateZ(${zz}px) translateY(${-Math.sin(Math.PI * Math.min(1, st)) * 10}px)`;
    out.style.clipPath = `path('M${(14 - E - lft).toFixed(1)} ${(-400 - tp).toFixed(1)} H${(286 + E - lft).toFixed(1)} V${(300 + E - tp).toFixed(1)} Q${(150 - lft).toFixed(1)} ${(334 + E - tp).toFixed(1)} ${(14 - E - lft).toFixed(1)} ${(300 + E - tp).toFixed(1)} Z')`;
    // Sam's shadow on the card, drawn from the cut-out itself (the engine canvas), growing as Sam steps out
    if (Math.abs(st - dLast.st) > .004) { dLast.st = st; cSim.pHost.style.filter = st > .004 ? `drop-shadow(${(4 + st * 20).toFixed(1)}px ${(10 + st * 16).toFixed(1)}px ${(8 + st * 10).toFixed(1)}px rgba(43,26,58,${(.3 * st).toFixed(2)}))` : 'none'; }
    q('.dFoot').style.opacity = st;
    const ev = q('.dEnv'); ev.style.opacity = e > .01 && !S.envDone ? 1 : 0;
    ev.style.transform = `translate3d(0,${175 - e * 125}px,${DD * .42 + 14 + e * (DD + 50 - DD * .42)}px) rotateX(${(1 - e) * 20}deg) rotateZ(${(1 - e) * -5}deg) scale(${.62 + .38 * Math.min(1, e)})`;
  };
  const setupC = () => {
    if (!cSim) return;
    const { card, hint, world } = cSim, q = sel => world.querySelector(sel);
    const Spring = (x, k, c) => ({ x, v: 0, k, c, target: x, step(dt) { const a = -this.k * (this.x - this.target) - this.c * this.v; this.v += a * dt; this.x += this.v * dt; } });
    const isD = cSim.isD, DD = cSim.DD;
    const S = { ang: Spring(0, 170, 19), lift: Spring(0, 140, 20), arr: Spring(0, 90, 13), env: isD ? Spring(0, 46, 11) : Spring(0, 70, 12), fold: Spring(0, 58, 14), lip: Spring(0, 150, 15), stp: Spring(0, 62, 14.5), t: 0, dragging: false, user: false, landed: false, playT: -1, foldT: 0, stpT: 0, started: false };
    S.arr.target = 1;
    cSim.S = S;
    const rd = reduce();
    const DEV = { on: false, y: 0, p: 0, b: null };
    const onOri = ev => { if (ev.gamma == null) return; if (!DEV.b) DEV.b = { g: ev.gamma, b: ev.beta }; const cl = (v, m) => Math.max(-m, Math.min(m, v)); DEV.y = DEV.y * .85 + cl(ev.gamma - DEV.b.g, 14) * .15; DEV.p = DEV.p * .85 + cl(ev.beta - DEV.b.b, 10) * .15; DEV.on = true; };
    addEventListener('deviceorientation', onOri);
    const turnNow = v => { S.user = true; S.ang.v = v; S.ang.target = 180; };
    const startMsg = () => {   // the video starts as the card settles: nothing pops up
      if (S.started) return; S.started = true;
      if (pill && pill.isConnected && state === 'ready') pill.click();
      setTimeout(() => {   // the phone held the sound back: one tap on the pill under the card plays it
        if (state !== 'ready' || !host.isConnected) return;
        hint.querySelector('svg').style.display = 'none'; hint.querySelector('span').textContent = pillWords();
        hint.style.opacity = '1'; hint.style.pointerEvents = 'auto';
        hint.onclick = ev => { ev.stopPropagation(); pill.click(); if (state !== 'ready') { hint.style.opacity = '0'; hint.style.pointerEvents = 'none'; } else hint.querySelector('span').textContent = pillWords(); };
      }, 150);
    };
    let sx = 0, sa = 0, lt = 0, lx = 0, dragV = 0, moved = 0;
    const sc = () => (host.getBoundingClientRect().width / 390) || 1;
    card.addEventListener('pointerdown', ev => { ev.stopPropagation(); if (S.landed) return; S.user = true; S.dragging = true; sx = lx = ev.clientX; sa = S.ang.x; lt = performance.now(); dragV = 0; moved = 0; S.lift.target = 1; try { card.setPointerCapture(ev.pointerId); } catch {} });
    card.addEventListener('pointermove', ev => {
      if (!S.dragging) return;
      const k = sc(), d = (sx - ev.clientX) / k; moved = Math.max(moved, Math.abs(d));
      let a = sa + d * .62; if (a < 0) a *= .3; if (a > 180) a = 180 + (a - 180) * .3; S.ang.x = a;
      const now = performance.now(); dragV = (lx - ev.clientX) / (now - lt + 1) * 1000 * .62 / k; lx = ev.clientX; lt = now;
    });
    const up = () => {
      if (!S.dragging) return; S.dragging = false; S.lift.target = 0;
      if (moved < 6) { if (S.ang.x < 5) turnNow(380); else S.ang.target = 0; return; }   // a tap turns it too
      S.ang.v = dragV; S.ang.target = S.ang.x + dragV * .18 > 70 ? 180 : 0; if (S.ang.target === 180) buzz(8);
    };
    card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
    card.addEventListener('click', ev => ev.stopPropagation());
    card.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && !S.landed) { ev.preventDefault(); turnNow(380); } });
    let stpGo = false, last = performance.now();
    const QSD = new URLSearchParams(location.search), QYAW = QSD.get('yaw'), QPIT = QSD.get('pit');   // test only: fix the tilt
    const frame = now => {
      if (!host.isConnected) { removeEventListener('deviceorientation', onOri); return; }
      const dt = Math.min(.033, (now - last) / 1000); last = now;
      const n = Math.max(1, Math.round(dt * 240));
      for (let i = 0; i < n; i++) {
        const h = dt / n; S.t += h;
        if (!S.user && S.t > 1.5 && S.t < 2.4) S.ang.target = rd ? 0 : Math.sin((S.t - 1.5) / .9 * Math.PI) * 14;   // the nudge: swipe me
        else if (!S.user && !S.dragging && S.ang.target < 90) S.ang.target = 0;
        if (!S.dragging) S.ang.step(h);
        S.lift.step(h); S.arr.step(h); S.env.step(h); if (isD) { S.fold.step(h); S.lip.step(h); S.stp.step(h); }
      }
      // a Play from elsewhere (Watch again, the preview's replay) turns the card itself
      if (!S.landed && S.ang.target !== 180 && state !== 'ready' && state !== 'intro') turnNow(380);
      if (!S.landed && S.ang.target === 180 && Math.abs(S.ang.x - 180) < 6 && Math.abs(S.ang.v) < 60) {
        S.landed = true; card.setAttribute('aria-label', 'Sam’s message'); card.style.cursor = 'default';
        if (isD) S.foldT = S.t + .2; else S.playT = S.t + .25;
      }
      if (isD) {   // landed, then: the sill folds out, the lip drops, Sam steps out, and the video starts
        if (S.foldT && S.t >= S.foldT) { S.foldT = 0; S.fold.target = 1; }
        if (S.fold.x > .93) S.lip.target = 1;
        if (S.lip.x > .8 && !S.stpT) S.stpT = S.t + .1;
        if (S.stpT && S.t >= S.stpT) { if (cSim.breakOut) S.stp.target = 1; stpGo = true; }
        if (stpGo && !S.started && S.playT < 0 && (cSim.breakOut ? S.stp.x > .88 : S.lip.x > .95)) S.playT = S.t + .15;
      }
      if (S.playT > 0 && S.t >= S.playT) { S.playT = -1; startMsg(); }
      // render
      const a = S.ang.x, ar = S.arr.x, lf = S.lift.x;
      let yaw, pit;
      if (rd) { yaw = 0; pit = 0; } else if (DEV.on) { yaw = DEV.y; pit = DEV.p; } else { yaw = 7 * Math.sin(S.t * .52) + 2.2 * Math.sin(S.t * 1.31 + .7); pit = 3.6 * Math.sin(S.t * .41 + 1.2) + 1.2 * Math.sin(S.t * 1.07); }
      let idle = yaw * 1.1, idx = -pit * 1.1; if (QYAW !== null) { idle = +QYAW; idx = +(QPIT || 0); }
      card.style.transform = `translate3d(0,${(1 - ar) * 60 - lf * 10 - (isD ? 0 : S.env.x * 30)}px,${lf * 70 + (1 - ar) * -120}px) rotateX(${(1 - ar) * 22 + idx + (isD ? S.fold.x * 12 : 0)}deg) rotateY(${-a + idle}deg) scale(${.94 + .06 * ar})`;
      card.style.opacity = Math.min(1, ar * 1.6);
      const ca = Math.abs(Math.cos(a * Math.PI / 180));
      { const sh = q('.cShadow'); sh.style.opacity = .85 * ar; sh.style.transform = `translateY(${isD ? S.fold.x * 40 : -S.env.x * 30}px) scaleX(${.25 + .75 * ca}) scale(${1 - lf * .12})`; }
      const pos = (a / 180) * 100;
      world.querySelectorAll('.cSheen').forEach(x => { x.style.backgroundPosition = `${100 - pos + idle * 3}% 0`; x.style.opacity = .35 + .65 * Math.sin(Math.min(Math.PI, Math.max(0, a) / 180 * Math.PI)) + .15; });
      q('.cShadeF').style.opacity = Math.max(0, Math.sin(Math.min(90, Math.max(0, a)) * Math.PI / 180)) * .35;
      q('.cShadeB').style.opacity = Math.max(0, Math.sin(Math.min(90, Math.max(0, 180 - a)) * Math.PI / 180)) * .35;
      if (!S.started) hint.style.opacity = String(Math.min(ar, 1) * (S.ang.target === 180 ? 0 : 1) * (S.t > .6 ? 1 : 0));
      if (isD) renderD(S, q);
      // the envelope slides out from behind the card's bottom edge
      if (env && S.env.target && !isD) {
        env.style.translate = `0 ${(S.env.x - 1) * 118}px`; env.style.rotate = `${(1 - S.env.x) * -4}deg`;
        const cb = card.getBoundingClientRect().bottom - 4, er = env.getBoundingClientRect(), k = er.height / (env.offsetHeight || 1);
        env.style.clipPath = S.env.x > .98 ? '' : `inset(${Math.max(0, (cb - er.top) / k).toFixed(1)}px -60px -60px -60px)`;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  if ((o.route === 'C' || o.route === 'D1') && routeOn) { let n = 0; const iv = setInterval(() => { if (!host.isConnected || ++n > 80) { clearInterval(iv); return; } if (state === 'ready') { clearInterval(iv); setupC(); } }, 50); }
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
      host: pHost, w: Math.round(winBox.w * Z), h: Math.round(winBox.h * Z), headK: winBox.headK, afterRender: c3raw ? c3raw.afterRender : null,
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
