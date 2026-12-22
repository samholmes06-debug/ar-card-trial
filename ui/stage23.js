// Trial ?try=23 (T05): the whole moment on one screen, from the closed card to "That was from Sam".
// Ported from dottio-screens/step-out-v23/index.html (the card, its order and its words) and keep-video-photos-v1 (filming,
// the last page). The card itself is ui/card23.js. Everything shown is real: the phone's live camera, the sender's own
// cut-out from the engine, their words, photos, gift, amount and note. No gift = no envelope, no photos = straight past them.
import { THREE, makeStage, build, Sim, pose, giftTex, loadAssets, coloursFor, EZ, PT } from './card23.js?v=179';

const QS = new URLSearchParams(location.search);
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DOT = '<span class="dot">.</span>';
const NOTE_FONT = f => `500 ${f}px 'Caveat'`;
const I = {
  x: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  snd: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9a4 4 0 0 1 0 6"/></svg>',
  mute: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.500 9.500l5 5M21.500 9.500l-5 5"/></svg>',
  play: '<path d="M8 5.5v13l10.5-6.5z" fill="#fff"/>',
  pause: '<rect x="6.5" y="5" width="4" height="14" rx="1.4" fill="#fff"/><rect x="13.5" y="5" width="4" height="14" rx="1.4" fill="#fff"/>',
  again: '<path d="M5 12a7 7 0 1 0 2.1-5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M6.2 3.2 6.8 7.6 11 6.6" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  heart: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7.500-4.600-7.500-10.200A4.200 4.200 0 0 1 12 7.300a4.200 4.200 0 0 1 7.500 2.500C19.500 15.400 12 20 12 20z"/></svg>',
};
const CSS = `
.s23{position:fixed;inset:0;z-index:85;overflow:clip;background:#160C1C;color:#2B1A3A;font:16px/1.45 'DM Sans',system-ui,sans-serif;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
.s23 *{box-sizing:border-box}
.s23>video,.s23>canvas,.s23 .lay{position:absolute;inset:0;width:100%;height:100%}
.s23>video{object-fit:cover}.s23>canvas{touch-action:none;outline:none}.s23 .lay{opacity:0;pointer-events:none}
.s23 .ui{position:absolute;top:0;width:390px;transform-origin:0 0;pointer-events:none}
.s23 button{font-family:inherit;color:inherit;border:0;cursor:pointer;margin:0}
.s23 button:focus-visible,.s23>canvas:focus-visible{outline:3px solid #F2475F;outline-offset:2px}
.s23 .dot{color:#F2475F}
.s23 .rb{position:absolute;top:16px;width:44px;height:44px;border-radius:50%;background:rgba(43,26,58,.88);color:#fff;display:grid;place-items:center;padding:0;pointer-events:auto;transition:background .4s,color .4s,opacity .4s}
.s23.fin .rb.cls{background:#fff;color:#2B1A3A;box-shadow:inset 0 0 0 1.5px #E6E1EA}.s23.fin .rb.snd{opacity:0;pointer-events:none}
.s23 .film{position:absolute;left:74px;top:16px;height:44px;border-radius:22px;padding:0 16px 0 14px;background:rgba(43,26,58,.88);color:#fff;font-weight:700;font-size:15px;display:flex;align-items:center;gap:8px;pointer-events:auto}
.s23 .film i{width:10px;height:10px;border-radius:50%;background:#F2475F}
.s23 [hidden]{display:none!important}
.s23 .timer{right:74px;opacity:0;transform:scale(.85);transition:opacity .35s,transform .45s cubic-bezier(.2,.8,.3,1);pointer-events:none}.s23 .timer.on{opacity:1;transform:none}
.s23 .timer svg{position:absolute;inset:0}.s23 .timer span{position:relative;font:700 15px/1 'DM Sans';font-variant-numeric:tabular-nums}
.s23 .hint{position:absolute;left:50%;transform:translateX(-50%);height:40px;padding:0 18px;border-radius:20px;background:rgba(43,26,58,.88);color:#fff;font:600 14px 'DM Sans';display:flex;gap:8px;align-items:center;white-space:nowrap;opacity:0;transition:opacity .35s}
.s23 .hint.on{opacity:1}.s23 button.hint{pointer-events:none}.s23 button.hint.on{pointer-events:auto}
.s23 .badge{position:absolute;left:163px;width:64px;height:64px;border-radius:50%;background:rgba(43,26,58,.88);display:grid;place-items:center;opacity:0;transform:scale(.9);transition:opacity .25s,transform .25s}.s23 .badge.on{opacity:1;transform:none}
.s23 .tnote{position:absolute;left:20px;right:20px;text-align:center;color:#FFF8EE;text-shadow:0 1px 10px rgba(20,8,28,.65),0 0 2px rgba(20,8,28,.45);transform:rotate(-2deg);white-space:pre;clip-path:inset(-20px 100% -20px 0)}
.s23 .keep{position:absolute;left:24px;right:24px;height:54px;border-radius:27px;background:#FDB52F;font-weight:700;font-size:17px;opacity:0;transform:translateY(14px);transition:opacity .35s,transform .5s cubic-bezier(.2,.8,.3,1)}.s23 .keep.on{opacity:1;transform:none;pointer-events:auto}
.s23 .endp{position:absolute;left:20px;right:20px;text-align:center;visibility:hidden;transition:visibility 0s .3s}
.s23 .endp>*{opacity:0;transform:translateY(18px);transition:opacity .3s,transform .3s}
.s23 .endp.on{visibility:visible;pointer-events:auto;transition:none}.s23 .endp.on>*{opacity:1;transform:none;transition:opacity .45s,transform .7s cubic-bezier(.2,.8,.3,1)}
.s23 .endp.on>*:nth-child(2){transition-delay:.06s}.s23 .endp.on>*:nth-child(3){transition-delay:.14s}.s23 .endp.on>*:nth-child(4){transition-delay:.22s}.s23 .endp.on>*:nth-child(5){transition-delay:.3s}.s23 .endp.on>*:nth-child(6){transition-delay:.38s}
.s23 h3{margin:0;font:800 30px/1.08 'Bricolage Grotesque';letter-spacing:-.02em;text-wrap:balance}.s23 .sheet h3{font-size:27px}
.s23 p{margin:8px 0 0;font-size:16px;line-height:1.4;color:#5E5268}
.s23 .grow{border:0;margin-top:18px;min-height:68px;border-radius:22px;background:#FEF3D6;padding:8px 10px 8px 14px;display:flex;align-items:center;gap:12px;text-align:left}
.s23 .grow img{width:40px;height:40px}.s23 .grow div{flex:1;min-width:0;font-size:13px;line-height:1.35;color:#5E5268}.s23 .grow b{display:block;font-size:16px;color:#2B1A3A}
.s23 .pb{width:100%;height:56px;border-radius:28px;background:#FDB52F;margin-top:14px;display:flex;align-items:center;justify-content:center;gap:8px;font-weight:700;font-size:17px}
.s23 .pw2{width:100%;height:50px;border-radius:25px;background:#fff;box-shadow:inset 0 0 0 1.5px #E6E1EA;font-weight:700;font-size:16px;margin-top:10px}
.s23 .ps{height:44px;padding:0 16px;border-radius:22px;background:#fff;font-weight:700;font-size:14px;white-space:nowrap}
.s23 .pl{background:none;font-weight:700;font-size:16px;text-decoration:underline;text-underline-offset:3px;min-height:44px;padding:0 8px;white-space:nowrap}
.s23 .links{display:flex;justify-content:center;gap:20px;margin-top:4px}
.s23 .two{display:flex;gap:10px;margin-top:10px}.s23 .two .pw2{margin:0}.s23 .two.v .pw2:first-child{flex:1.5}.s23 .two.v .pw2:last-child{flex:1}
.s23 .scrim{position:absolute;inset:0;background:rgba(43,26,58,.45);opacity:0;pointer-events:none;transition:opacity .35s}.s23 .scrim.on{opacity:1;pointer-events:auto}
.s23 .sheet{position:absolute;left:0;right:0;bottom:0;background:#FFFCF8;border-radius:30px 30px 0 0;padding:28px 24px max(26px,env(safe-area-inset-bottom));transform:translateY(105%);visibility:hidden;transition:transform .5s cubic-bezier(.2,.8,.3,1),visibility 0s .5s}
.s23 .sheet.on{transform:none;visibility:visible;pointer-events:auto;transition:transform .5s cubic-bezier(.2,.8,.3,1)}
.s23 .gimg{display:block;width:100%;border-radius:20px;margin-top:18px}
.s23 .code{display:flex;align-items:center;justify-content:space-between;margin-top:12px;border-radius:18px;background:#F6F2F4;padding:8px 8px 8px 18px;font-size:13px;color:#5E5268}.s23 .code b{display:block;font-size:18px;letter-spacing:.04em;color:#2B1A3A}
.s23 .tosend{position:absolute;left:20px;top:16px;background:#fff;box-shadow:inset 0 0 0 1.5px #E6E1EA;opacity:0;transition:opacity .4s}.s23.fin .tosend{opacity:1;pointer-events:auto}
.s23 .toast{position:absolute;left:24px;right:24px;text-align:center;opacity:0;transition:opacity .3s}.s23 .toast.on{opacity:1}.s23 .toast span{display:inline-block;border-radius:20px;background:#2B1A3A;color:#fff;font-weight:600;font-size:14px;padding:10px 18px}
.s23 .dbg{position:absolute;left:8px;right:8px;bottom:4px;font:11px/1.3 ui-monospace,monospace;color:#fff;background:rgba(0,0,0,.6);padding:3px 6px;border-radius:6px;white-space:pre-wrap}
@media(prefers-reduced-motion:no-preference){.s23 .film i{animation:s23b 1.8s ease-in-out infinite}@keyframes s23b{50%{opacity:.35}}}
@media(prefers-reduced-motion:reduce){.s23 *{transition-duration:.01s!important;transition-delay:0s!important}}
`;

/**
 * o.E engine, o.w words(), o.head {o, n} the front's words, o.mode 'recv' | 'preview', o.stream camera (or null), o.film the person
 * said yes to filming, o.photos [{c: square canvas, cap}], o.giftIcon, o.giftLine, o.code, o.useBy, o.android, o.buzz
 * o.thank(kind) shares a quick thank-you and resolves true once sent
 * o.onExit(why): 'close' | 'end' (closed on the last page) | 'back' (send one back) | 'fail'
 */
export function openStage23(o) {
  const { E: e, w } = o, buzz = o.buzz || (() => {}), occ = (e.st && e.st.occ) || '', O0 = coloursFor(occ), photos = (o.photos || []).slice(0, 4), hasGift = !!w.has;
  const host = document.createElement('div'); host.className = 's23'; host.setAttribute('role', 'dialog'); host.setAttribute('aria-label', [o.head.o, o.head.n].filter(Boolean).join(', '));
  const T = { me: esc(w.M), to: esc(w.W) };
  host.innerHTML = `<style>${CSS}</style><div class="lay dark" style="background:#160C1C"></div><div class="lay aub" style="background:#2B1A3A"></div><div class="lay endbg" style="background:#FFFCF8"></div>
  <canvas tabindex="0" role="button" aria-label="Your card. Swipe to open it"></canvas>
  <div class="ui">
   <button class="rb snd" style="left:20px" aria-label="Sound on" aria-pressed="true">${I.snd}</button>
   <button class="film" hidden aria-label="Filming. Tap to stop"><i></i>Filming</button>
   <div class="rb timer" role="timer" aria-label="Time left in the message"><svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke-width="3" stroke-linecap="round"><circle cx="22" cy="22" r="18.5" stroke="rgba(255,255,255,.2)"/><circle class="tring" cx="22" cy="22" r="18.5" stroke="#F2475F" pathLength="100" stroke-dasharray="100 200" transform="rotate(-90 22 22)"/></svg><span></span></div>
   <button class="rb cls" style="right:20px" aria-label="Close">${I.x}</button>
   ${o.mode === 'preview' ? '<button class="ps tosend">Back to send</button>' : ''}
   <div class="hint swipe"><svg width="20" height="12" viewBox="0 0 20 12" aria-hidden="true"><path d="M18 6H2M6 1.5 1.5 6 6 10.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Swipe to open your card</div>
   <div class="hint envh">Tap to open your treat</div><div class="hint ph">Swipe through</div><button class="hint wake">Tap for sound</button>
   <div class="badge"><svg width="26" height="26" viewBox="0 0 24 24"></svg></div>
   <div class="tnote"></div>
   <button class="keep">Keep it safe</button>
   <div class="endp"><h3></h3><p></p>
    ${hasGift ? `<div class="grow"><img src="${o.giftIcon}" alt=""><div><b>Your ${esc(w.amt)} ${esc(w.gw[0])} gift</b>Saved. Use by ${esc(o.useBy)}</div><button class="ps" data-s="gift">See my gift</button></div>` : ''}
    <button class="pb thank"></button>
    <div class="two v" hidden><button class="pw2 share">Share my video</button><button class="pw2 save">Save it</button></div>
    <div class="links"><button class="pl again">Watch again</button>${photos.length ? `<button class="pl seeph">Your photo${photos.length > 1 ? 's' : ''}</button>` : ''}</div></div>
   <div class="scrim"></div>
   <div class="sheet" data-id="gift" role="dialog" aria-label="Your gift">${hasGift ? `<h3>${esc(w.gw[3].replace(/\bme$/, w.M))}${DOT}</h3><img class="gimg" alt="${esc(w.amt)}. ${esc(o.giftLine)}">
    <div class="code"><span>Code<b>${esc(o.code || 'DEMO-0000')}</b></span><button class="ps copy">Copy</button></div><button class="pb wal">Add to my wallet</button><button class="pw2 mail">Email it to me</button><p style="text-align:center;font-size:14px">It’s saved in ${T.me}’s link too, so it can’t get lost.</p>` : ''}</div>
   <div class="sheet" data-id="thanks" role="dialog" aria-label="Say thanks"><h3>Say thanks to ${T.me}${DOT}</h3><p>It goes straight to ${T.me}.</p><button class="pb rec">Record a thank-you</button><div class="two"><button class="pw2" data-t="love">Love it</button><button class="pw2" data-t="thanks">Thank you!</button></div></div>
   <div class="toast" role="status"><span></span></div>
  </div>`;
  const q = s => host.querySelector(s), gl = q('canvas'), ui = q('.ui'), dark = q('.dark'), aub = q('.aub'), endbg = q('.endbg'), tnote = q('.tnote'), endp = q('.endp');
  let camV = null;
  if (o.stream) {
    camV = document.createElement('video'); camV.muted = camV.autoplay = camV.playsInline = true; camV.setAttribute('playsinline', ''); camV.srcObject = o.stream; camV.setAttribute('aria-hidden', 'true');
    host.prepend(camV); camV.play().catch(() => {});
  } else host.style.background = `radial-gradient(120% 80% at 50% 30%, #6B4A66, #3A2348 60%, #2B1A3A)`;   // no camera: a plain, calm backdrop
  // the engine draws the sender here (their own cut-out), and each picture is copied onto the card
  const eng = document.createElement('div'); eng.style.cssText = 'position:absolute;left:0;top:0;width:280px;height:336px;visibility:hidden;pointer-events:none'; host.prepend(eng);
  document.body.append(host);
  const raw = Object.assign(document.createElement('canvas'), { width: 560, height: 672 }), rc = raw.getContext('2d');

  let tt = 0; const toast = (t, ms = 2400) => { const n = q('.toast'); n.firstChild.textContent = t; n.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => n.classList.remove('on'), ms); };

  // ---- 3D
  let st = null, M = null, ready = false, gone = false, raf = 0, SH = 780, SW = 390, Z = 1, K = 1, pr = Math.min(2.5, devicePixelRatio || 1);
  const pose0 = { raw, reduce: reduce(), inside: false, fix: QS.get('yaw') !== null ? [+QS.get('yaw'), +(QS.get('pit') || 0)] : null };
  if (QS.get('pr')) pr = +QS.get('pr');
  const mid = v => SH / 2 + v * K;                       // a height from the middle of the screen, in the drawing's pixels
  const fit = () => {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
    Z = Math.min(W / 390, H / 640); SW = W / Z; SH = H / Z; K = Math.min(1, SH / 760);
    ui.style.transform = `scale(${Z})`; ui.style.left = (W - 390 * Z) / 2 + 'px'; ui.style.height = SH + 'px';
    if (st) { st.ren.setPixelRatio(pr); st.ren.setSize(W, H, false); st.cam.fov = 2 * Math.atan(SH / 2 / K / 1150) * 180 / Math.PI; st.cam.aspect = W / H; st.cam.updateProjectionMatrix(); }
    const put = (s, v, h, gap = 20) => { q(s).style.top = Math.min(mid(v), SH - h - gap) + 'px'; };
    put('.swipe', 278, 40); put('.wake', 278, 40); put('.envh', 312, 40); put('.ph', 354, 40); put('.keep', 338, 54); put('.toast', 338, 60); q('.badge').style.top = mid(-122) + 'px';
    noteFit(); endFit();
  };
  const endFit = () => { endp.style.top = Math.max(60, Math.min(mid(24), SH - 12 - endp.offsetHeight)) + 'px'; };

  // ---- the handwritten note, from the sender's own words: one line if it fits, else up to three smaller ones
  const NOTE = { lines: [], f: 38, lh: 44, k: 0, t: 0, a: 0 };
  const noteFit = () => {
    const t = (w.note || '').trim(); if (!t) { NOTE.lines = []; return; }
    const c = document.createElement('canvas').getContext('2d'); let f = 38, lines = [];
    const wrap = () => { const out = []; for (const x of t.split(/\s+/)) { const l = out.length ? out[out.length - 1] + ' ' + x : x; if (out.length && c.measureText(l).width <= 336) out[out.length - 1] = l; else out.push(x); } return out; };
    for (; f >= 18; f -= 1) { c.font = NOTE_FONT(f); lines = wrap(); if (lines.length <= (f > 33 ? 1 : f > 26 ? 2 : 3) && lines.every(l => c.measureText(l).width <= 340)) break; }
    // share the words out evenly, so no word is left alone on the last line
    if (lines.length > 1) { const n = lines.length; for (let max = c.measureText(t).width / n; max <= 340; max += 6) { const o2 = []; for (const x of t.split(/\s+/)) { const l = o2.length ? o2[o2.length - 1] + ' ' + x : x; if (o2.length && c.measureText(l).width <= max) o2[o2.length - 1] = l; else o2.push(x); } if (o2.length <= n) { lines = o2; break; } } }
    Object.assign(NOTE, { lines, f, lh: Math.round(f * 1.12) });
    tnote.textContent = lines.join('\n'); tnote.style.font = NOTE_FONT(f); tnote.style.lineHeight = NOTE.lh + 'px';
    const h = lines.length * NOTE.lh, keepTop = Math.min(mid(338), SH - 74); NOTE.y = Math.min(mid(236), keepTop - 12 - h); tnote.style.top = NOTE.y + 'px';
  };

  // ---- tilt: only movement of the phone turns the card (held still it sits square-on); a finger can turn it too, and it eases back
  const DEV = { on: false, y: 0, p: 0, b: null }, OR = { on: false, y: 0, p: 0, b: null }, LK = { y: 0, p: 0, held: false };
  const cl = (v, m) => Math.max(-m, Math.min(m, v));
  const onOri = ev => {
    if (ev.gamma == null || ev.beta == null) return; if (!OR.b) OR.b = { g: ev.gamma, b: ev.beta };
    OR.b.g += (ev.gamma - OR.b.g) * .006; OR.b.b += (ev.beta - OR.b.b) * .006;
    OR.y = OR.y * .85 + cl(ev.gamma - OR.b.g, 14) * .15; OR.p = OR.p * .85 + cl(ev.beta - OR.b.b, 10) * .15; OR.on = true;
  };
  addEventListener('deviceorientation', onOri);
  let LKon = false;
  const lookTick = dt => {
    if (!LK.held && (LK.y || LK.p)) { const k = Math.exp(-dt * 2.2); LK.y *= k; LK.p *= k; if (Math.abs(LK.y) + Math.abs(LK.p) < .05) { LK.y = LK.p = 0; LKon = false; } }
    DEV.on = OR.on || LKon; DEV.y = cl(OR.y + LK.y, 22); DEV.p = cl(OR.p + LK.p, 10);
  };

  // ---- one light: the live camera's own brightness and colour nudge it, gently
  const RM = { t: 0, k: 1, kT: 1, c: new THREE.Color(1, 1, 1), cT: new THREE.Color(1, 1, 1), g: null }, WHITE = new THREE.Color(1, 1, 1), HC = new THREE.Color(), KC = new THREE.Color();
  const roomTick = (now, dt) => {
    if (!camV || !st) return;
    if (now - RM.t > 400 && camV.readyState >= 2 && camV.videoWidth) {
      RM.t = now; if (!RM.g) RM.g = Object.assign(document.createElement('canvas'), { width: 16, height: 16 }).getContext('2d', { willReadFrequently: true });
      try {
        RM.g.drawImage(camV, 0, 0, 16, 16); const d = RM.g.getImageData(0, 0, 16, 16).data; let r = 0, g = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; } const n = d.length / 4 * 255; r /= n; g /= n; b /= n;
        RM.kT = Math.min(1.08, Math.max(.72, .72 + (.2126 * r + .7152 * g + .0722 * b - .2) * .9)); const m = 1 / Math.max(r, g, b, .01); RM.cT.setRGB(r * m, g * m, b * m);
      } catch {}
    }
    // on the last page the room is gone, so the light goes back to plain
    const f = M ? EZ.step((M.fin - 1.1) / 1) : 0, a = 1 - Math.exp(-dt * 2); RM.k += (RM.kT - RM.k) * a; RM.c.lerp(RM.cT, a);
    const k = RM.k + (1 - RM.k) * f, c = HC.copy(RM.c).lerp(WHITE, f);
    st.hemi.intensity = 1.95 * k; st.key.intensity = 1.85 * k; st.fill.intensity = .35 * k;
    st.hemi.color.setRGB(1, 1, 1).lerp(c, .15); st.key.color.copy(KC.setHex(0xFFF6EE)).lerp(c, .11); st.warm.value.setRGB(1, 1, 1).lerp(c, .12);
  };

  // ---- the message: the sender's own video and sound, run by the engine
  let started = false, muted = false, paused = false, overT = 0, wakeOn = false;
  const len = () => { const v = e.video, tr = e.trim; if (!v || !tr) return 1; const end = isFinite(v.duration) && v.duration > 0 ? Math.min(tr.tout, v.duration) : tr.tout; return Math.max(.5, end - tr.tin); };
  const rewind = () => { started = false; paused = false; M.done = false; M.vt = 0; wakeOn = false; badge(null); e.win.rewind(); };
  const playMsg = () => { started = true; paused = false; M.done = false; M.vt = 0; e.win.setMuted(muted); e.win.unlock(); e.win.replay(); setTimeout(() => { if (!gone && started && !M.done && !muted && e.win.muted) wakeOn = true; }, 500); };
  let bt = 0; const badge = (k, hold) => { const b = q('.badge'); clearTimeout(bt); if (!k) { b.classList.remove('on'); return; } b.firstChild.innerHTML = I[k]; b.classList.add('on'); if (!hold) bt = setTimeout(() => b.classList.remove('on'), 700); };

  // ---- filming: this block does nothing at all unless the person said yes
  const F = { want: !!(o.film && o.stream), mod: null, rec: null, out: null, url: '', done: false, fps0: 0, fps1: 0 };
  if (F.want) import('./film.js?v=179').then(m => { F.mod = m; if (!m.canFilm()) F.want = false; }).catch(() => { F.want = false; });
  const filmStart = () => {
    if (!F.want || F.rec || F.done || !F.mod || gone) return;
    try {
      F.fps0 = Math.round(P.fps);
      F.rec = F.mod.startFilm({ small: P.fps > 0 && P.fps < 45, sound: e.win.filmSound(true), first: (c, W, H) => { st.ren.render(st.scene, st.cam); filmDraw(c, W, H); }, onStop: out => { F.done = true; F.rec = null; F.out = out; try { e.win.filmSound(false); } catch {} q('.film').hidden = true; if (out) { F.url = URL.createObjectURL(out.blob); } endWords(); } });
      F.S = F.rec.S; q('.film').hidden = false;
    } catch (err) { console.warn('film', err); F.want = false; F.rec = null; q('.film').hidden = true; }
  };
  const filmStop = () => { if (F.rec) { F.fps1 = Math.round(P.fps); F.rec.stop(); q('.film').hidden = true; } };
  const filmDraw = (c, W, H) => {
    const rw = Math.min(SW, SH * 9 / 16), rh = rw * 16 / 9, x0 = (SW - rw) / 2, y0 = (SH - rh) / 2, k = W / rw;
    c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0);
    const vw = camV.videoWidth, vh = camV.videoHeight;
    if (vw && camV.readyState >= 2) { const s = Math.max(SW / vw, SH / vh); c.drawImage(camV, (x0 - (SW - vw * s) / 2) / s, (y0 - (SH - vh * s) / 2) / s, rw / s, rh / s, 0, 0, W, H); }
    for (const [col, a] of [['#160C1C', L.dark], ['#2B1A3A', L.aub]]) if (a > .002) { c.globalAlpha = a; c.fillStyle = col; c.fillRect(0, 0, W, H); }
    c.globalAlpha = 1; const g = gl.width / SW; c.drawImage(gl, x0 * g, y0 * g, rw * g, rh * g, 0, 0, W, H);
    if (NOTE.k > 0 && NOTE.lines.length) {
      c.setTransform(k, 0, 0, k, -x0 * k, -y0 * k); const h = NOTE.lines.length * NOTE.lh, cx = SW / 2; c.translate(cx, NOTE.y + h / 2); c.rotate(-2 * Math.PI / 180);
      c.globalAlpha = NOTE.a; c.save(); c.beginPath(); c.rect(-175, -h / 2 - 20, 350 * NOTE.k, h + 40); c.clip(); c.font = NOTE_FONT(NOTE.f); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#FFF8EE'; c.shadowColor = 'rgba(20,8,28,.65)'; c.shadowBlur = 10 * k; c.shadowOffsetY = k;
      NOTE.lines.forEach((l, i) => c.fillText(l, 0, -h / 2 + (i + .5) * NOTE.lh)); c.restore(); c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0);
    }
  };

  // ---- what the screen says at each moment
  const L = { dark: 0, aub: 0 }, on = (s, v) => q(s).classList.toggle('on', !!v);
  let tnum = -1;
  const labels = dt => {
    const D = len(), left = Math.max(0, D - M.vt), big = M.big >= 0;
    on('.timer', started && !M.rev && !M.done && M.vt > 0 && left > .15);
    const n = Math.max(1, Math.ceil(left)); if (n !== tnum) { tnum = n; q('.timer span').textContent = n > 99 ? '' : n; } q('.tring').setAttribute('stroke-dasharray', (left / D * 100).toFixed(2) + ' 200');
    on('.swipe', !(M.ang.target === 180 || M.t < .6 || M.dragging && M.ang.x > 30));
    on('.wake', wakeOn && started && !M.done && !M.rev);
    on('.envh', M.envP > .95 && !M.opened && !M.rev && !big && M.done);
    on('.ph', M.n > 1 && M.ph > PT.all(M.n) + .5 && M.man === 0 && !big && !M.rev);
    const nk = M.opened && M.oq > 1.95 && !big && !M.fn && NOTE.lines.length; if (nk) { NOTE.t = Math.min(1, NOTE.t + dt / .9); NOTE.k = EZ.fold(NOTE.t); NOTE.a = 1; } else { NOTE.a = Math.max(0, NOTE.a - dt / .25); if (!NOTE.a) NOTE.t = NOTE.k = 0; }   // written on from the left, then simply fades
    tnote.style.clipPath = `inset(-20px ${((1 - NOTE.k) * 100).toFixed(1)}% -20px 0)`; tnote.style.opacity = NOTE.a;
    on('.keep', M.opened && M.oq > 2.7 && !big && !M.fn && !M.rev);
    L.dark = .13 * M.arr.x * (.35 + .65 * Math.max(0, Math.min(1, M.fold.x))); L.aub = .34 * (st.sh.dimK || 0);
    dark.style.opacity = L.dark; aub.style.opacity = L.aub; endbg.style.opacity = EZ.step((M.fin - 1.1) / 1);
    host.classList.toggle('fin', M.fin > 1.35); const page = M.fin > 1.7 && !big; if (page && !endp.classList.contains('on')) endFit(); on('.endp', page);
  };

  // ---- the loop
  const P = { fps: 0, n: 0, t: 0, slow: 0, t0: 0 };
  const perf = now => {   // keep it smooth: a phone that can't hold about 45 pictures a second gets a slightly lighter card
    P.n++; if (!P.t) { P.t = P.t0 = now; P.n = 0; return; } if (now - P.t < 1000) return;
    P.fps = P.n * 1000 / (now - P.t); P.n = 0; P.t = now;
    if (QS.get('pr') || document.hidden) return; P.slow = P.fps < 45 ? P.slow + 1 : 0;
    if (P.slow >= 2) { P.slow = 0; if (pr > 2) { pr = 2; fit(); } else if (st.key.shadow.mapSize.x > 1024) { st.key.shadow.mapSize.set(1024, 1024); if (st.key.shadow.map) { st.key.shadow.map.dispose(); st.key.shadow.map = null; } } else if (pr > 1.5) { pr = 1.5; fit(); } }
  };
  let last = 0;
  const advance = dt => { const n = Math.max(1, Math.round(dt * 240)); for (let i = 0; i < n; i++) M.step(dt / n); };
  const draw = now => {
    pose(st, M, pose0, DEV);
    const film = F.rec && F.rec.due(now), hide = film && hasGift && st.sh.gift.visible && st.sh.giftP;
    if (hide) {   // the film's version of the gift card leaves the amount out, so it is drawn once for the film and once for the screen
      const m = st.sh.gift.material; m.map = st.sh.giftP; st.ren.render(st.scene, st.cam); F.rec && F.rec.frame(filmDraw);
      m.map = st.sh.giftT; st.ren.shadowMap.autoUpdate = false; st.ren.render(st.scene, st.cam); st.ren.shadowMap.autoUpdate = true; return;
    }
    st.ren.render(st.scene, st.cam); if (film && F.rec) F.rec.frame(filmDraw);
  };
  const tick = now => {
    if (gone) return; raf = requestAnimationFrame(tick); if (!ready || hold) return;
    const dt = Math.min(.033, last ? (now - last) / 1000 : 0); last = now; perf(now); frame(dt, now);
  };
  const frame = (dt, now) => {
    const v = e.video, tr = e.trim;
    if (!started) { if (v && !v.paused) v.pause(); }
    else if (v && tr && !M.done) M.vt = Math.max(0, Math.min(len(), v.currentTime - tr.tin));
    advance(dt);
    if (M.playing && !started && !M.rev && M.landed) playMsg();
    // nothing more to come: the card goes to the last page by itself
    if (M.over() && M.done && !M.fn && !M.rev && M.big < 0) { overT += dt; if (overT > 1.5) M.finish(); } else overT = 0;
    if (M.fin > 1.02) filmStop();
    roomTick(now, dt); lookTick(dt); labels(dt); draw(now);
    if (dbg) dbgTick();
  };
  let dbg = null, dbgN = 0; if (QS.get('debug') !== null) { dbg = document.createElement('div'); dbg.className = 'dbg'; ui.append(dbg); }
  const dbgTick = () => { if (dbgN++ % 20) return; const s = F.S; dbg.textContent = `card23 ${Math.round(P.fps)} fps, dpr ${pr}, shadow ${st.key.shadow.mapSize.x}` + (s ? ` | film ${s.W}x${s.H} ${s.type} ${(s.bytes / 1e6).toFixed(1)} MB, ${s.frames} frames, ${s.dropped} dropped, fps before ${F.fps0}${F.fps1 ? ', at end ' + F.fps1 : ''}` : o.film ? ' | film ready' : ' | no film'); };

  // ---- touch
  let sx = 0, sa = 0, lx = 0, lt = 0, dv = 0, tapX = 0, tapY = 0, look = null;
  const box = () => gl.getBoundingClientRect(), ray = new THREE.Raycaster(), invss = x => .5 - Math.sin(Math.asin(1 - 2 * x) / 3);
  const pick = () => {   // a finger is wider than a small print: if the tap lands on nothing, look just around it
    if (!st.sh.prints.length || M.ph < PT.all(M.n) * .9) return -1; const b = box(); let h;
    for (const [dx, dy] of [[0, 0], [0, -16], [0, 16], [-14, 0], [14, 0], [-12, -14], [12, -14]]) { ray.setFromCamera({ x: (tapX + dx - b.left) / b.width * 2 - 1, y: 1 - (tapY + dy - b.top) / b.height * 2 }, st.cam); h = ray.intersectObjects([...st.sh.prints.filter(g => g.visible).map(g => g.front), ...(M.envP > .6 && !M.fn ? st.sh.env.children : []), ...(M.opened ? [st.sh.gift] : [])], true)[0]; if (h) break; }
    return h && h.object.userData.i !== undefined ? h.object.userData.i : -1;
  };
  gl.addEventListener('pointerdown', ev => {
    if (!ready || M.rev) return; tapX = ev.clientX; tapY = ev.clientY; try { gl.setPointerCapture(ev.pointerId); } catch {}
    if (M.landed) { look = { hit: M.fin > 0 && M.big < 0 ? -1 : pick(), x: ev.clientX, y: ev.clientY, t: ev.timeStamp, a: LK.y, b: LK.p }; return; }
    M.user = true; M.dragging = true; sx = lx = ev.clientX; sa = M.ang.x; lt = performance.now(); dv = 0; M.lift.target = 1; filmStart();
  });
  gl.addEventListener('pointermove', ev => {
    if (look && look.hit >= 0 && (M.man === 0 || M.bg[0].x > .6)) { const dx = (ev.clientX - look.x) / Z;   // the print follows the finger until it is let go
      if (!look.lf && !M.lf && Math.abs(dx) > 6) { M.touched = true; M.idle = 0; if (dx < 0) M.leaf(0, true); else M.leaf(M.rk.indexOf(M.n - 1)); look.lf = M.lf; if (M.lf) { M.lf.hold = true; M.lf.dir = dx < 0 ? -1 : 1; } }
      if (look.lf) { look.o = Math.max(0, Math.min(1, dx * look.lf.dir / 190)); look.lf.t = .42 * invss(look.o); } }
    if (look && look.hit < 0 && M.big < 0 && Math.hypot(ev.clientX - look.x, ev.clientY - look.y) > 6) { LK.held = LKon = true; LK.y = cl(look.a + (ev.clientX - look.x) / Z * .12, 22); LK.p = cl(look.b + (ev.clientY - look.y) / Z * .08, 10); }
    if (!M.dragging) return; let a = sa + (sx - ev.clientX) / Z * .62; if (a < 0) a *= .3; if (a > 180) a = 180 + (a - 180) * .3; M.ang.x = a;
    const now = performance.now(); dv = (lx - ev.clientX) / (now - lt + 1) * 1000 * .62 / Z; lx = ev.clientX; lt = now;
  });
  const turn = v => { M.user = true; M.ang.v = v; M.ang.target = 180; buzz(8); try { e.win.unlock(); } catch {} };
  const up = () => { if (!M || !M.dragging) return; M.dragging = false; M.lift.target = 0; if (performance.now() - lt > 120) dv = 0; if (Math.abs(dv) < 5 && M.ang.x < 5) return turn(380); if (M.ang.x + dv * .18 > 70) turn(dv); else { M.ang.v = dv; M.ang.target = 0; } };
  const drop = () => { LK.held = false; if (look && look.lf) { look.lf.hold = false; look.lf.cancel = true; } look = null; };
  gl.addEventListener('pointerup', ev => {
    LK.held = false; if (!ready) return; const G = look; look = null;
    if (!M.landed) { up(); return; } if (!G) return;
    const dx = (ev.clientX - G.x) / Z, dy = (ev.clientY - G.y) / Z;
    if (G.lf) { G.lf.hold = false; if (G.o < .4 && !(G.o > .12 && ev.timeStamp - G.t < 350)) G.lf.cancel = true; return; }
    if ((G.hit >= 0 || M.big >= 0) && Math.abs(dx) > 30) { if (M.man > .5 && M.big < 0) { M.big = 0; return; } M.touched = true; M.idle = 0; if (dx < 0) M.leaf(0, true); else M.leaf(M.rk.indexOf(M.n - 1)); return; }
    if (dx > 60 && Math.abs(dy) < dx * .8 && ev.timeStamp - G.t < 500) { LK.y = G.a; LK.p = G.b; closeCard(); return; }
    if (Math.hypot(dx, dy) < 10) tap();
  });
  gl.addEventListener('pointercancel', () => { drop(); up(); });
  gl.addEventListener('keydown', ev => { if (ev.key !== 'Enter' && ev.key !== ' ' || !ready) return; ev.preventDefault(); if (!M.landed) { filmStart(); turn(380); } else { const b = box(); tapX = b.left + b.width / 2; tapY = b.top + (M.envP > .6 && !M.opened ? mid(180) : mid(-60)) * Z; tap(); } });
  const closeCard = () => { if (M.rev) return; buzz(6); badge(null); wakeOn = false; if (e.video) e.video.pause(); M.onClosed = () => rewind(); M.reverse(); };
  const tap = () => {
    if (!M.playing || M.rev) return; const ty = ((tapY - box().top) / Z - SH / 2) / K, hit = M.fin > 0 && M.big < 0 ? -1 : pick(); M.user = true;
    if (hit >= 0) { M.touched = true; M.idle = 0; buzz(6); const top = M.rk[hit] === 0; if (M.n === 1 && M.man === 0) { M.settle = true; return; } if (!top) M.leaf(hit);
      if (M.man > .01 && M.big < 0) M.big = 0; else if (top) M.leaf(0, true); return; }   // tapping the front print shows the next one; one peeking out comes straight to the front
    if (M.big >= 0) { M.big = -1; return; }
    if (M.fn) return; if (M.opened) { if (M.oq > 2.7) M.finish(); return; }
    if (M.n && M.ph > PT.all(M.n) && M.man === 0) { M.settle = true; return; }
    if (hasGift && M.envP > .6 && ty > 118 && ty < 368) { if (!M.done) { e.video.pause(); M.done = true; } M.open(); badge(null); buzz([10, 40, 14]); return; }
    if (M.n && M.ph > 0 && M.ph < PT.all(M.n)) return;
    if (M.done) { if (M.over() || (hasGift && M.envP < 1)) return; playMsg(); badge('again'); return; }
    if (!started) return; buzz(6);
    if (paused) { paused = false; e.win.unlock(); e.video.play().catch(() => {}); badge('play'); }
    else { paused = true; e.video.pause(); badge('pause', true); setTimeout(() => { if (paused && !gone) q('.badge').firstChild.innerHTML = I.play; }, 350); }
  };

  // ---- the buttons
  const tapOn = (s, fn) => { const n = q(s); if (n) n.onclick = ev => { ev.stopPropagation(); buzz(8); fn(n, ev); }; };
  const setSnd = () => { const b = q('.snd'); b.innerHTML = muted ? I.mute : I.snd; b.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on'); b.setAttribute('aria-pressed', String(!muted)); };
  tapOn('.snd', () => { muted = !muted; e.win.setMuted(muted); if (!muted) e.win.wake(); if (!started && e.video) e.video.muted = true; wakeOn = false; setSnd(); });
  tapOn('.wake', () => { wakeOn = false; e.win.unlock(); });
  tapOn('.film', () => { filmStop(); toast('Filming stopped.'); });
  tapOn('.keep', () => M.finish());
  tapOn('.cls', () => exit(M && M.fin > 1.35 ? 'end' : 'close'));
  tapOn('.tosend', () => exit('end'));
  let sent = false;
  const sheet = id => { host.querySelectorAll('.sheet').forEach(n => n.classList.toggle('on', n.dataset.id === id)); on('.scrim', !!id); };
  const endWords = () => {
    q('.endp h3').innerHTML = (sent ? `On its way to ${T.me}` : `That was from ${T.me}`) + DOT;
    q('.endp p').textContent = sent ? `You’ll have made ${w.M}’s day too.` : F.out ? 'Your video’s ready, and it’s a good one.' : 'Go on, say thanks while you’re still smiling.';
    q('.thank').innerHTML = sent ? 'Send one back' : I.heart + 'Say thank you'; q('.two.v').hidden = !F.out; endFit();
  };
  tapOn('.scrim', () => sheet());
  tapOn('.thank', () => { if (!sent) { sheet('thanks'); return; } if (o.mode === 'preview') toast(`${w.W} can send one back from here.`); else exit('back'); });
  if (hasGift) {
    tapOn('[data-s=gift]', () => sheet('gift'));
    tapOn('.copy', async n => { try { await navigator.clipboard.writeText(o.code || 'DEMO-0000'); n.textContent = 'Copied'; setTimeout(() => { n.textContent = 'Copy'; }, 1400); } catch { toast('Copying isn’t allowed here.'); } });
    tapOn('.wal', () => toast((o.android ? 'Google' : 'Apple') + ' Wallet comes with the real app.')); tapOn('.mail', () => toast('Emailing the gift comes with the real app.'));
  }
  tapOn('.rec', () => toast('Thank-you videos come later. The quick replies work now.', 3000));
  host.querySelectorAll('[data-t]').forEach(b => { b.onclick = async () => { buzz(8); if (o.mode === 'preview' || await o.thank(b.dataset.t)) { sent = true; sheet(); endWords(); } }; });
  const save = () => { Object.assign(document.createElement('a'), { href: F.url, download: F.out.name }).click(); };
  tapOn('.save', n => { save(); n.textContent = 'Saved'; setTimeout(() => { n.textContent = 'Save it'; }, 1600); });
  tapOn('.share', async () => {
    const f = new File([F.out.blob], F.out.name, { type: F.out.type });
    try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (err) { if (err && err.name === 'AbortError') return; }
    save(); toast('Saved, so you can share it from your gallery.', 3000);
  });
  tapOn('.again', () => { M = opened(); overT = 0; rewind(); last = 0; });
  tapOn('.seeph', () => { M.big = 0; });
  const opened = () => { const m = Sim(photos.length, hasGift); m.user = true; m.ang.target = 180; for (let i = 0; i < 240 * 12 && !m.playing; i++) m.step(1 / 240); return m; };

  // ---- leaving: everything stops, the camera is let go, and a film that wasn't saved is gone
  const exit = why => {
    if (gone) return; gone = true; cancelAnimationFrame(raf); clearTimeout(tt); clearTimeout(bt); removeEventListener('resize', fit); removeEventListener('deviceorientation', onOri);
    if (F.rec) F.rec.drop(); try { e.win.filmSound(false); } catch {} if (F.url) URL.revokeObjectURL(F.url); F.out = null;
    try { e.win.stop(); } catch {} if (o.stream) o.stream.getTracks().forEach(t => t.stop());
    if (st) { try { st.scene.traverse(n => { if (n.geometry) n.geometry.dispose(); [].concat(n.material || []).forEach(m => { ['map', 'alphaMap', 'normalMap'].forEach(k => m[k] && m[k].dispose()); m.dispose(); }); }); st.ren.dispose(); st.ren.forceContextLoss(); } catch {} }
    host.remove(); delete window.__s23; o.onExit(why);
  };

  // ---- go
  let hold = false;
  addEventListener('resize', fit); M = Sim(photos.length, hasGift); fit(); endWords();
  (async () => {
    const s0 = e.stats, out = !!(s0 && (s0.headTop != null ? s0.headTop : s0.top) > .02 && !(s0.heads >= 3));   // the head only comes over the top edge when the whole head is in the clip
    pose0.inside = !out;
    const [A, ok] = await Promise.all([loadAssets(occ, o.giftIcon), e.win.start({ host: eng, w: 280, h: 336, headK: out ? .036 : .2, fillSides: true, afterRender: cv => { rc.clearRect(0, 0, 560, 672); rc.drawImage(cv, 0, 0, 560, 672); }, onEnd: () => { if (started && !gone) M.done = true; } })]);
    if (gone) { try { e.win.stop(); } catch {} return; }
    if (!ok) { exit('fail'); return; }
    st = makeStage(gl);
    const gift = hasGift ? { amt: w.amt, line: o.giftLine } : null;
    await build(st, { ...O0, o: o.head.o, n: o.head.n }, { photos, gift, film: F.want && hasGift }, A);
    if (gift) q('.gimg').src = giftTex(A.GLOGO, A.GICON, gift).toDataURL('image/png');
    fit(); e.win.rewind();
    // get every material and picture onto the graphics chip now, so nothing hitches later
    pose(st, M, pose0, DEV); try { await st.ren.compileAsync(st.scene, st.cam); } catch {} st.scene.traverse(n => [].concat(n.material || []).forEach(m => { for (const k of ['map', 'alphaMap', 'normalMap']) if (m[k] && m[k].image) st.ren.initTexture(m[k]); })); if (st.sh.giftP) st.ren.initTexture(st.sh.giftP);
    if (gone) return; ready = true; gl.focus({ preventScroll: true });
  })().catch(err => { console.warn('card23', err); exit('fail'); });
  raf = requestAnimationFrame(tick);
  // for the automated checks: hold the clock and step it by hand
  window.__s23 = { get M() { return M; }, get st() { return st; }, get ready() { return ready; }, F, P, NOTE, hold: v => { hold = v; last = 0; }, step: (t, dt = 1 / 30) => { for (let s = 0; s < t; s += dt) advance(dt); labels(t); }, draw: () => frame(0, performance.now()), get started() { return started; } };
  return { exit };
}
