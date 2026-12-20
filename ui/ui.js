// dottio test app: every page is a mock-up page from the screens canvas, copied as is
// (ui/screens.js, made by ui/gen/build.py). This file only puts in the real names, numbers
// and video, and wires the buttons to the engine in app.js (window.ENG): camera, recording,
// cut-out, sizing, AR and sending. Nothing from the old prototype's screens is shown.
import { SCREENS } from './screens.js?v=103';
import { WALK, FR } from './walk.js?v=142';
import { WALK2 } from './walk2.js?v=142';
import { openStage } from './stage.js?v=142';
import { SAY } from '../place.js?v=95';

const VER = 'v142';
const $ = id => document.getElementById(id);
const E = () => window.ENG;
const qa = (r, s) => [...r.querySelectorAll(s)];
const T = el => (el.textContent || '').replace(/\s+/g, ' ').trim();
const buzz = (p = 8) => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
const QS = new URLSearchParams(location.search);
const FREE = (() => { try { return !!localStorage.getItem('arcard-free'); } catch { return false; } })();
const android = /Android/i.test(navigator.userAgent);

// ---------- drawing a mock-up page ----------
const stage = $('stage');
// Fill the phone: scale to the screen's width and let the page grow to the screen's full
// height (the mock-ups pin their buttons to the bottom, so they move down with it). Only a
// screen shorter than the mock-up's shape scales down to fit and leaves thin side margins.
function fitOf() {
  const vv = window.visualViewport, w = (vv && vv.width) || innerWidth || document.documentElement.clientWidth, h = (vv && vv.height) || innerHeight || document.documentElement.clientHeight;
  if (!w || !h) return null;
  const k = w / 390, H = h / k;
  return { k, H };
}
function fitArt(a) {
  const f = fitOf(); if (!f) { requestAnimationFrame(() => fitArt(a)); return; }
  // pages never shrink to fit: on a short phone the page scrolls (spacing spec). The camera
  // and AR layers always fill the screen, their controls pinned top and bottom.
  const over = a.parentElement && a.parentElement.id !== 'stage'; let H = over ? f.H : Math.max(780, f.H);
  if (over) a.style.transform = `scale(${f.k})`; else { a.style.transform = 'none'; a.style.zoom = f.k; }
  if (!over) H = Math.floor(H * 2) / 2 - (H <= f.H ? 1 : 0);   // never a hair taller than the screen
  a.style.height = H + 'px';
  const r = a.firstElementChild; if (r) r.style.height = H + 'px';
  if (!over) stage.style.overflowY = H * f.k <= innerHeight + 1 ? 'hidden' : 'auto';
}
function fitAll() { document.querySelectorAll('.art').forEach(fitArt); }
addEventListener('resize', fitAll);
if (window.visualViewport) visualViewport.addEventListener('resize', fitAll);
addEventListener('pageshow', fitAll);
// the frame the sender picked (blossom is how the pages are drawn): colours and decoration follow it
const frOf = id => FR.find(f => f.id === id) || FR[1];
// one piece of a frame's decoration, drawn bigger, for the pieces that float off the frame
const popMotif = f => {
  if (!f || !f.deco) return '';
  if (f.id === 'sky') return '<svg viewBox="-12 -12 50 34" width="100%" height="100%"><g fill="#fff"><circle cx="13" cy="8" r="11"/><circle cx="25" cy="11" r="8"/><circle cx="3" cy="11" r="7"/></g></svg>';
  const c = f.deco.match(/<circle[^>]*>/g); if (!c || c.length < 6) return '';
  return `<svg viewBox="5.5 5.6 23 23" width="100%" height="100%">${c.slice(0, 6).join('')}</svg>`;
};
const decoSlice = (f, w, h) => `<svg x="0" y="0" width="${w}" height="${h / 2}" viewBox="0 0 290 226" preserveAspectRatio="xMidYMin slice" overflow="hidden">${f.deco}</svg><svg x="0" y="${h / 2}" width="${w}" height="${h / 2}" viewBox="0 226 290 226" preserveAspectRatio="xMidYMax slice" overflow="hidden">${f.deco}</svg>`;
function skin(html, key) {
  const f = frOf(S.fr), b = FR[1];
  if (key === 'frame' || f === b) return html;
  html = html.split(b.bg).join(f.bg).split(b.sub).join(f.sub);
  return html.replace(/(<svg width="(\d+)" height="(\d+)" viewBox="0 0 \2 \3" style="position: absolute; left: 0; top: 0; pointer-events: none" aria-hidden="true">)([\s\S]*?)<\/svg>/g, (m, open, w, h, inner) => {
    if (f.id === 'plain') return open + '</svg>';
    if (f.id === 'sunny') return open + inner.split('#F6B9C9').join('#FDD36A').split('#FDB52F').join('#F2475F') + '</svg>';
    return open + decoSlice(f, +w, +h) + '</svg>';
  });
}
// screens already moved over to the current walkthrough (Dec 20): drawn from WALK2, everything else still from the Dec 18 set
const W2 = new Set(['landing', 'rcam', 'whatis', 'thanks', 'prevopen']);
function mount(host, key) {
  const wk = W2.has(key) ? WALK2[key] : WALK[key];
  host.innerHTML = `<div class="art${wk ? ' w' : ''}">${wk ? skin(wk, key) : SCREENS[key]}</div>`;
  const art = host.firstElementChild, root = art.firstElementChild;
  root.dataset.key = key;
  fitArt(art);
  return root;
}
// the phone's own top and bottom bars take the page's colour, so they blend in
const themeMeta = document.querySelector('meta[name="theme-color"]');
function barColour(c) { if (themeMeta && c) themeMeta.setAttribute('content', c); document.documentElement.style.background = c; }
// find a button or link by its words or its label
function el(r, t) {
  const all = qa(r, 'button,a');
  return all.find(b => b.getAttribute('aria-label') === t || T(b) === t) || all.find(b => T(b).startsWith(t));
}
function on(r, t, fn) {
  const b = typeof t === 'string' ? el(r, t) : t;
  if (b) b.onclick = e => { e.preventDefault(); e.stopPropagation(); buzz(); fn(b, e); };
  return b;
}
// the text node that says exactly this
const txt = (r, t) => { const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.nodeValue.trim() === t) return w.currentNode.parentElement; return null; };
const txtHas = (r, t) => { const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (w.currentNode.nodeValue.includes(t)) return w.currentNode.parentElement; return null; };
function swapText(r, pairs) {
  const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT), ns = [];
  while (w.nextNode()) ns.push(w.currentNode);
  for (const n of ns) {
    let v = n.nodeValue;
    for (const [a, b] of pairs) v = typeof a === 'string' ? v.split(a).join(b) : v.replace(a, b);
    if (v !== n.nodeValue) n.nodeValue = v;
  }
}
// One of a set is chosen (amounts, gifts, Me / Filming someone): move the chosen look from
// the old one to the new one, exactly as the mock-up draws it.
function choose(oldB, newB) {
  if (!oldB || !newB || oldB === newB) return;
  const a = [oldB, ...qa(oldB, '*:not(svg):not(svg *)')], b = [newB, ...qa(newB, '*:not(svg):not(svg *)')];
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i].tagName === 'IMG') continue;
    const sa = a[i].getAttribute('style'), sb = b[i].getAttribute('style');
    a[i].setAttribute('style', sb || ''); b[i].setAttribute('style', sa || '');
  }
  for (const at of ['aria-pressed', 'aria-checked']) if (oldB.hasAttribute(at)) { oldB.setAttribute(at, 'false'); newB.setAttribute(at, 'true'); }
  const ic = oldB.querySelector(':scope > svg');
  if (ic && !newB.querySelector(':scope > svg')) newB.prepend(ic);
}

// ---------- the words that change: names, occasion, gift, money ----------
const SHE = /^(mum|mummy|mam|mammy|mom|mommy|mother|nan|nana|nanna|nanny|gran|granny|grandma|nain|sis|sister|auntie|aunty|aunt|wife|daughter|girlfriend)$/i;
const HE = /^(dad|daddy|father|grandad|granddad|grandpa|grampy|gramps|taid|brother|bro|uncle|husband|son|boyfriend)$/i;
const pro = who => { const w = (who || '').trim().split(/\s+/)[0]; return SHE.test(w) ? 'she' : HE.test(w) ? 'he' : 'they'; };
const HEADS = { mothersday: 'Happy Mother’s Day', fathersday: 'Happy Father’s Day', anniversary: 'Happy anniversary', getwell: 'Get well soon', bigbirthday: 'Happy birthday', treat: 'A little treat for you', toughweek: 'Thinking of you' };
const GW = { coffee: ['coffee', 'coffee places', 'Coffee place', 'Coffee’s on me', 'a coffee', 'coffee'], flowers: ['flowers', 'florists', 'Florist', 'Flowers are on me', 'flowers', 'flowers'], spa: ['spa day', 'spas', 'Spa', 'Spa day’s on me', 'a spa day', 'spa'], dinner: ['dinner', 'restaurants', 'Restaurant', 'Dinner’s on me', 'dinner', 'dinner-out'] };
const GIMG = g => `ui/img/w/dottio-gift-${(GW[g] || GW.coffee)[5]}.svg`;
const OCC_BY_NAME = { 'Mother’s Day': 'mothersday', 'Father’s Day': 'fathersday', 'Birthday': 'birthday', 'Thank you': 'thanks', 'New baby': 'newbaby', 'Anniversary': 'anniversary', 'Get well soon': 'getwell', 'Wedding': 'wedding', 'Christmas': 'christmas', 'Big birthday': 'bigbirthday', 'New home': 'newhome', 'Just a treat': 'treat', 'Tough week': 'toughweek', 'Just because': 'justbecause' };
const OCC_NAME = Object.fromEntries(Object.entries(OCC_BY_NAME).map(([n, k]) => [k, n]));
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
function words() {
  const e = E(), st = e.st;
  const has = !!(st.gift && st.gift !== 'none' && GW[st.gift]);
  const g = has ? st.gift : 'coffee';
  const amtN = has ? +st.amt || 10 : 10;
  const who = $('who').value.trim(), me = $('fname').value.trim();
  const tr = e.trim, dur = tr && e.video && e.ready ? tr.tout - tr.tin : (S.dur || 0);
  return {
    has, g, gw: GW[g], amtN, amt: '£' + amtN, who, me, W: who || 'them', M: me || 'Someone',
    occ: OCC_NAME[st.occ] || '', head: HEADS[st.occ] || e.HEAD[st.occ] || 'Hello',
    note: $('gnote').value.trim(), dur: dur ? mmss(dur) : '0:00',
  };
}
const money = n => '£' + n.toFixed(2);
function useBy(long) { const d = new Date(); d.setFullYear(d.getFullYear() + 1); return d.toLocaleDateString('en-GB', long ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }); }
function fill(root) {
  const w = words(), e = E(), p = pro(w.who);
  const total = w.has ? w.amtN + e.GIFT_FEE : e.PRICE;
  const time = new Date().toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(' ', '');
  const key = root.dataset.key;
  const pairs = [
    ['Happy Mother’s Day Mum, open this', `${w.head} ${w.W}, open this`],
    ['Happy Mother’s Day', w.head],
    ['0:24, from Sam', `${w.dur}, from ${w.M}`], ['0:24', w.dur],
    ['Today, 8:14am', `Today, ${time}`],
    ['use by 11 Nov', 'use by ' + useBy(false)], ['DEMO-9GL2', e.giftCode || 'DEMO-0000'],
    ['Remind me Sunday at 8am', ['mothersday', 'fathersday'].includes(e.st.occ) ? 'Remind me Sunday at 8am' : 'Remind me tomorrow at 8am'],
  ];
  if (w.has) pairs.push(
    ['Add the coffee for £12.99', `Add the ${w.gw[0]} for ${money(w.amtN + e.GIFT_FEE)}`],
    ['£10 coffee tucked in for', `${w.amt} ${w.gw[0]} tucked in for`],
    ['£10 for a coffee', `${w.amt} for ${w.gw[4]}`],
    ['£10 coffee for Mum', `${w.amt} ${w.gw[0]} for ${w.W}`],
    ['£10 coffee', `${w.amt} ${w.gw[0]}`], ['To spend on coffee', e.GIFT_FOR[w.g] || 'To spend on ' + w.gw[0]],
    ['£10 to spend + £2.99 gift fee', `${w.amt} to spend + ${money(e.GIFT_FEE)} gift fee`],
    ['£10.00', money(w.amtN)], ['£12.99', money(total)], ['£2.99', money(e.GIFT_FEE)],
    [/£10(?![.\d])/g, w.amt]);
  else pairs.push(['Pay £12.99', 'Pay ' + money(e.PRICE)], ['£12.99', money(e.PRICE)], ['Included', money(e.PRICE)]);
  // the occasion tiles on Who's it for? keep their own names
  if (key !== 'who' && key !== 'perm') pairs.push(['Mother’s Day', w.occ]);
  pairs.push([/\bMum\b/g, w.W], [/\bSam\b/g, w.M]);
  if (p === 'he') pairs.push([/\bShe\b/g, 'He'], [/\bshe\b/g, 'he'], [/\bher\b/g, 'his']);
  if (p === 'they') pairs.push([/\bshe knows\b/g, 'they know'], [/\bShe opens\b/g, 'They open'], [/\bshe opens\b/g, 'they open'], [/\bShe\b/g, 'They'], [/\bshe\b/g, 'they'], [/\bher\b/g, 'their']);
  swapText(root, pairs);
  // the sender's initial on the little round avatars
  qa(root, 'span,div').forEach(x => { if (x.childElementCount === 0 && x.textContent === 'S') x.textContent = (w.M[0] || 'S').toUpperCase(); });
  qa(root, 'img[src*="dottio-gift-"]').forEach(i => { if (!i.closest('button')) i.src = GIMG(w.g); });
}
// photo slots in the mock-ups were stand-ins: the camera, the room or a still of the video
function photos(root, how) {
  qa(root, 'img[data-photo]').forEach(i => {
    if (how === 'still' && S.still) { i.src = S.still; if (i.style.objectPosition) i.style.objectPosition = '50% 30%'; i.removeAttribute('data-photo'); }
    else i.remove();
  });
}

// ---------- state ----------
const S = { fr: 'blossom', key: '', mode: 'send', still: '', dur: 0, blob: null, mirror: false, prep: 'idle', prepErr: '', afterName: null, sent: false, watchNext: false, askedSize: false };
window.UI = {};

function show(key) {
  document.body.classList.add('uiup');
  stopRevVideo(); clearTimeout(S.savedT);
  S.key = key; stage.hidden = false;
  const root = mount(stage, key);
  measureText(root);
  fill(root);
  photos(root, 'still');
  stdPic(root);
  fitText(root); fitPage(root); motion(root);
  stage.style.background = getComputedStyle(root).backgroundColor; barColour(stage.style.background);
  (WIRE[key] || (() => {}))(root);
  playBadges(root, key);
  tidy(root, key);
  if (key === 'welcome' || key === 'launch') verTag(root);
  return root;
}

// One look everywhere (UI sweep, Dec 18): every pill button's words in the same weight and size,
// every text link the same, and the page headlines one size.
const STEP_HEADS = ['how', 'who', 'gift', 'frame', 'ready', 'sent', 'home'];
function tidy(root, key) {
  qa(root, 'button, a').forEach(b => {
    if (b.closest('[role=radiogroup]')) return;
    const s = getComputedStyle(b), h = b.offsetHeight, bg = s.backgroundColor, filled = bg !== 'rgba(0, 0, 0, 0)' || parseFloat(s.borderWidth) > 0 || /inset/.test(s.boxShadow);
    if (h >= 50 && parseFloat(s.borderRadius) >= 24) { b.style.fontWeight = '700'; b.style.fontSize = '17px'; }
    else if (h >= 30 && filled && parseFloat(s.borderRadius) >= 15) { b.style.fontWeight = '700'; }
    else if (!filled && /underline/.test(s.textDecorationLine + getComputedStyle(b.querySelector('*') || b).textDecorationLine)) { b.style.fontSize = '15px'; b.style.fontWeight = '700'; }
  });
  // titles break evenly ("Record yourself, / head to toe"), never leaving a word or two alone
  qa(root, 'span, div, h1, h2, b').forEach(x => { if (x.childElementCount < 2 && /Bricolage/.test(getComputedStyle(x).fontFamily) && parseFloat(getComputedStyle(x).fontSize) >= 17) x.style.textWrap = 'balance'; });
  if (STEP_HEADS.includes(key)) {
    const h = qa(root, 'h1, h2, div, span').find(x => /Bricolage/.test(getComputedStyle(x).fontFamily) && parseFloat(getComputedStyle(x).fontSize) >= 27 && x.getBoundingClientRect().top < 260 / (parseFloat(getComputedStyle(root.parentElement).zoom) || 1) && x.textContent.trim().length > 4);
    if (h) { h.style.fontSize = '30px'; h.style.lineHeight = '1.08'; }
  }
  if (key === 'signin' || key === 'pay') {
    const h = qa(root, '.uish *, h1, h2, div, span').filter(x => /Bricolage/.test(getComputedStyle(x).fontFamily) && parseFloat(getComputedStyle(x).fontSize) >= 28 && x.getBoundingClientRect().top > 300).pop();
    if (h) h.style.fontSize = '28px';
  }
}

// the round play button on a video card: where the video is the message itself (Enola's opening screens) it is dropped, because "Open my message" is what plays it;
// on the sender's screens it plays the clip full screen
const PLAY_D = 'M8 5.5v13l10.5-6.5z';
function playBadges(root, key) {
  const bs = qa(root, 'span').filter(x => x.querySelector(`path[d="${PLAY_D}"]`));
  if (key === 'chat') { bs.forEach(b => b.remove()); return; }
  // Mum's opening card (and the sender's preview of it): the walkthrough shows the play button; it opens the message
  if (['prevopen', 'landing', 'whatis'].includes(key)) {
    bs.forEach(b => { b.style.cursor = 'pointer'; b.style.pointerEvents = 'auto'; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Open my message'); b.onclick = ev => { ev.stopPropagation(); const go = qa(root, 'button').find(x => T(x) === 'Open my message'); if (go) go.click(); }; });
    return;
  }
  bs.forEach(b => { b.style.cursor = 'pointer'; b.style.pointerEvents = 'auto'; b.setAttribute('role', 'button'); b.setAttribute('aria-label', 'Play your message'); b.onclick = ev => { ev.stopPropagation(); playClip(); }; });
}
function playClip() {
  if (!S.url || stage.querySelector('.uiplay')) return;
  buzz();
  const o = document.createElement('div'); o.className = 'uiplay';
  o.setAttribute('style', 'position:absolute;inset:0;z-index:80;background:#14091c;display:flex;align-items:center;justify-content:center');
  const v = document.createElement('video'); v.src = S.url; v.playsInline = true; v.setAttribute('playsinline', ''); v.controls = true; v.setAttribute('style', 'width:100%;height:100%;object-fit:contain');
  const tr = E().trim; if (tr && E().video) { v.addEventListener('loadedmetadata', () => { v.currentTime = tr.tin; }); v.addEventListener('timeupdate', () => { if (v.currentTime >= tr.tout) { v.pause(); v.currentTime = tr.tin; } }); }
  const x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Close');
  x.setAttribute('style', 'position:absolute;top:14px;left:14px;width:44px;height:44px;border-radius:50%;border:1.5px solid #E6E1EA;background:#fff;color:#2B1A3A;display:flex;align-items:center;justify-content:center;padding:0');
  x.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  x.onclick = () => { v.pause(); o.remove(); };
  o.append(v, x); (stage.querySelector('.art > div') || stage).append(o); v.play().catch(() => {});
}
function verTag(root) {
  const v = document.createElement('div'); v.className = 'uiver';
  v.textContent = VER + (FREE ? ', free test mode' : '');
  root.append(v);
}

// ---------- extras in the same style (not on the canvas) ----------
function toast(t, ms = 2600) {
  const host = document.querySelector('#ov').style.display === 'block' ? $('arui') : $('camui') && $('cap').style.display === 'block' ? $('camui') : stage;
  const root = host && host.querySelector('.art > div'); if (!root) return;
  root.querySelectorAll('.uitoast').forEach(x => x.remove());
  const d = document.createElement('div'); d.className = 'uitoast'; d.textContent = t; root.append(d);
  setTimeout(() => d.remove(), ms);
}
UI.toast = toast;
// bottom sheet: white, round top corners, headline with the coral full stop, yellow button
function sheet(host, { title, body, content, yes, no, onYes, onNo, q }) {
  const root = (host || stage).querySelector('.art > div');
  const bg = document.createElement('div'); bg.className = 'uish-bg';
  const sh = document.createElement('div'); sh.className = 'uish';
  sh.innerHTML = `<h2>${title}<span class="fs">${q ? '?' : '.'}</span></h2>${body ? `<p>${body}</p>` : ''}<div class="uish-c"></div>${yes ? `<button type="button" class="uiyes">${yes}</button>` : ''}${no ? `<button type="button" class="uino">${no}</button>` : ''}`;
  if (content) sh.querySelector('.uish-c').append(content);
  const close = () => { bg.remove(); sh.remove(); };
  bg.onclick = () => { close(); onNo && onNo(); };
  if (yes) sh.querySelector('.uiyes').onclick = () => { buzz(); if (onYes && onYes() === false) return; close(); };
  if (no) sh.querySelector('.uino').onclick = () => { buzz(); close(); onNo && onNo(); };
  root.append(bg, sh);
  return { sh, close };
}
function errSheet(msg) {
  const M = {
    noperson: ['We couldn’t see anyone', 'Record again with everyone head to toe, about two steps from the phone.'],
    long: ['That’s a bit long', 'Keep it under 30 seconds. Short and sweet works best.'],
    video: ['That video won’t open', 'Try recording it again here, or pick another video.'],
  }[msg] || ['That didn’t work', 'Check your internet and try again.'];
  sheet(stage, { title: M[0], body: M[1], yes: 'Record again', no: 'Not now', onYes: () => { S.prep = 'idle'; openCamera(); } });
}
// height: worked out from the video. This is the backup when it can't tell.
function sizeSheet(host, inAR) {
  const e = E(), st = e.st, me = pro($('who').value) && !inAR;
  const c = document.createElement('div'); c.className = 'uisize';
  const kid = !inAR && st.hAuto && st.hAuto.child;
  c.innerHTML = `${kid ? `<p class="uikq">Is this a child?</p><div class="uirow"><button type="button" data-k="1">Yes, a child</button><button type="button" data-k="0">No, a grown-up</button></div>` : ''}<b class="uicm"></b><input type="range" min="60" max="210" step="1" aria-label="Height in centimetres">`;
  const r = c.querySelector('input'), b = c.querySelector('.uicm');
  const show_ = () => { const cm = +r.value, tin = Math.round(cm / 2.54); b.textContent = `${cm} cm (${Math.floor(tin / 12)} ft ${tin % 12} in)`; };
  r.value = Math.round(st.height * 100); show_();
  const drive = cm => { const s = $(inAR ? 'zslide' : 'hslide'); s.value = cm; s.dispatchEvent(new Event('input', { bubbles: true })); s.dispatchEvent(new Event('change', { bubbles: true })); if (!inAR) e.setHeight(cm / 100); };
  r.oninput = () => { show_(); drive(+r.value); };
  qa(c, '[data-k]').forEach(x => x.onclick = () => { buzz(); qa(c, '[data-k]').forEach(y => y.classList.toggle('on', y === x)); const m = x.dataset.k === '1' ? st.hAuto.child : (st.hAuto.adult || st.hAuto.height); r.value = Math.round(m * 100); show_(); drive(+r.value); });
  const you = !inAR && E().filmMode === 'self';
  sheet(host, { title: inAR ? 'Change their size' : you ? 'How tall are you' : 'How tall are they', q: !inAR, body: inAR ? 'Make them the height they really are.' : (st.askH ? 'We couldn’t measure this one, so set it here. It makes them life size in the room.' : 'We worked it out from the video. Change it if it looks wrong.'), content: c, yes: 'Done', onYes: () => { st.askH = false; st.askKid = false; if (!inAR) redraw(); } });
}
// the sender's name, once, before paying (the real app has sign in)
function nameSheet(then) {
  const c = document.createElement('div'); c.className = 'uiname';
  c.innerHTML = `<input type="text" autocomplete="given-name" placeholder="Your first name" maxlength="30">`;
  const i = c.querySelector('input'); i.value = $('fname').value;
  sheet(stage, { title: 'What’s your name', q: true, body: `So ${$('who').value.trim() || 'they'} know${pro($('who').value) === 'they' ? '' : 's'} it’s from you.`, content: c, yes: 'Continue', no: 'Not now', onYes: () => { const v = i.value.trim(); if (!v) { i.focus(); return false; } $('fname').value = v; then && setTimeout(then, 50); } });
  setTimeout(() => i.focus(), 300);
}
// Edit note: a pop-up with the note in a text box, right over the Ready screen. Save updates the note there, nothing replays.
function noteSheet(onSave) {
  const MAX = 120, c = document.createElement('div');
  c.innerHTML = `<textarea maxlength="${MAX}" aria-label="Your note" placeholder="Write a little note"></textarea><div class="uicount"></div>`;
  const t = c.querySelector('textarea'), n = c.querySelector('.uicount');
  t.value = $('gnote').value; const cnt = () => { n.textContent = `${t.value.length} / ${MAX}`; n.classList.toggle('over', t.value.length >= MAX); }; cnt(); t.addEventListener('input', cnt);
  sheet(stage, { title: 'Edit your note', content: c, yes: 'Save', no: 'Cancel', onYes: () => { $('gnote').value = t.value.trim(); S.noteSet = true; onSave && onSave(); } });
  setTimeout(() => { t.focus(); t.setSelectionRange(t.value.length, t.value.length); }, 300);
}
function redraw() { if (S.key && stage.hidden === false) show(S.key); }

// ---------- sender ----------
const WIRE = {};
// one-shot motion: the walkthrough loops its animations to show them, here each plays once and holds
const HOLD = { wSegFill: 1, wBanner: 1, wSavedCard: 1, wSavedFade: 1, wSavedTick: 1, wSavedText: 1, wSavedUi: 1, wTkPress: 1, wTkFlapBack: 1, wTkFlapFront: 1, wTkCard: 1, wSheetUp: 1, wPop: 1, wDimIn: 1,
  wTkStage: .9333, wTkShadow: .9333, wTkDot: .9167, wTkCap: .9333, wTkBot: .9333, wDrop: .92, wRise: .92, wBubble: .92, wWord0: .92, wWord1: .92, wWord2: .92, wWord3: .92, wWord4: .92, wWord5: .92 };
const DEMO = ['wGridScroll', 'wTopFade', 'wTrack', 'wFDot0', 'wFDot1', 'wFDot2', 'wSwipe', 'wInFront', 'wInNext', 'wInDotA', 'wInDotB'];
function motion(root, skipOpen) {
  if (!root.getAnimations) return;
  root.getAnimations({ subtree: true }).forEach(a => {
    const n = a.animationName; if (!n) return;
    if (/^wOp/.test(n)) return;
    if (DEMO.includes(n)) { a.cancel(); return; }
    if (HOLD[n]) a.effect.updateTiming({ iterations: HOLD[n], fill: 'forwards' });
  });
}
// headlines shrink to fit their lines, so a long name never pushes the page into the buttons (the real app's rule):
// every headline keeps the number of lines it has in the drawing, and giant words keep their height
const oneLine = h => { const html = h.innerHTML; h.textContent = 'A'; const v = h.getBoundingClientRect().height; h.innerHTML = html; return v || 1; };
const linesOf = h => Math.max(1, Math.round(h.getBoundingClientRect().height / oneLine(h)));
function measureText(root) { qa(root, 'h1').forEach(h => { if (!h.dataset.lines && !h.classList.contains('wFit')) h.dataset.l0 = linesOf(h); }); }
function fitText(root) {
  qa(root, 'h1,.wFit').forEach(h => {
    const maxL = +h.dataset.lines || (+h.dataset.l0 ? +h.dataset.l0 + 1 : 0), maxH = +h.dataset.maxh || 0;
    if (!maxL && !maxH) return;
    let fs = parseFloat(h.style.fontSize) || parseFloat(getComputedStyle(h).fontSize);
    for (let i = 0; i < 40 && fs > 19; i++) {
      const rc = h.getBoundingClientRect(), z = rc.width / (h.offsetWidth || 1) || 1;
      if ((maxL && linesOf(h) > maxL) || (maxH && rc.height / z > maxH + 1)) { fs -= 1.5; h.style.fontSize = fs + 'px'; } else break;
    }
  });
}
// a headline on a second line pushes the page down: if that runs into the buttons pinned to the bottom, the page
// shrinks a touch (everything together) so nothing is ever covered
function fitPage(root) {
  const pinned = [...root.children].filter(c => c.style && c.style.position === 'absolute' && c.style.bottom && !c.style.top);
  if (!pinned.length) return;
  const z = root.getBoundingClientRect().width / (root.offsetWidth || 390) || 1;
  const pinTop = Math.min(...pinned.map(c => c.getBoundingClientRect().top));
  let low = 0;
  [...root.children].forEach(c => { if (pinned.includes(c) || getComputedStyle(c).position === 'absolute') return; const b = c.getBoundingClientRect().bottom; if (b > low) low = b; });
  const over = (low + 8 * z - pinTop) / z;
  if (over > 0) {
    const H = root.offsetHeight, k = Math.max(0.8, (H - over) / H);
    root.style.zoom = String(k); root.style.width = (390 / k) + 'px'; root.style.height = (H / k) + 'px';
  }
}
WIRE.launch = r => {
  // the loading line fills from the left while the app opens
  const bar = r.querySelector('div[style*="width: 45%"]'); if (!bar) return;
  bar.style.width = '0%'; bar.style.transition = 'width 1.3s cubic-bezier(.4,0,.2,1)';
  requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.width = S.mode === 'recv' ? '85%' : '100%'; }));
};
WIRE.welcome = r => {
  on(r, 'Let’s get started', () => show('who'));
  on(r, 'See how it works', () => show('how'));
  on(r, 'Sign in', () => { const l = sentList(); if (l.length) show('home'); else toast('Nothing sent from this phone yet. Make your first one.'); });
};
WIRE.how = r => { on(r, 'Back', () => show('welcome')); on(r, 'Let’s get started', () => show('who')); };
WIRE.who = r => {
  const e = E(), st = e.st;
  const inp = r.querySelector('input'); inp.maxLength = 30; inp.placeholder = 'Their name';
  // the name follows the occasion (Mother's Day is Mum, Father's Day is Dad) until they type their own
  const AUTO = { mothersday: 'Mum', fathersday: 'Dad' }, autoOf = k => AUTO[k] || '';
  if (!S.occSet) { st.occ = 'mothersday'; S.occSet = true; S.autoName = ''; }
  if (S.nameTyped) inp.value = $('who').value; else { inp.value = autoOf(st.occ); S.autoName = inp.value; }
  $('who').value = inp.value;
  inp.addEventListener('focus', () => inp.select());
  // a missing name is flagged on the field itself: coral edge, a small shake and a line right under it
  const pill = inp.parentElement, okEdge = pill.style.borderColor;
  const msg = document.createElement('div');
  msg.setAttribute('role', 'alert');
  msg.style.cssText = 'font-size:13px;font-weight:700;color:#E5384F;padding:0 0 0 20px;margin-top:-4px;max-height:0;overflow:hidden;opacity:0;transition:max-height .25s cubic-bezier(.05,.7,.1,1),opacity .2s';
  msg.textContent = 'Add their name to carry on.';
  pill.after(msg);
  const clearName = () => { pill.style.borderColor = okEdge; msg.style.maxHeight = '0'; msg.style.opacity = '0'; };
  const flagName = () => {
    pill.style.borderColor = '#E5384F'; msg.style.maxHeight = '24px'; msg.style.opacity = '1'; inp.focus();
    if (pill.animate) pill.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 320, easing: 'cubic-bezier(.34,1.45,.64,1)' });
  };
  inp.addEventListener('input', () => { if (inp.value.trim()) clearName(); });
  inp.addEventListener('input', () => { $('who').value = inp.value; S.nameTyped = inp.value.trim() !== '' && inp.value !== S.autoName; });
  // occasion tiles: the chosen one gets the coral edge and the tick
  const tiles = qa(r, 'button[aria-pressed]'), first = tiles.find(t => t.getAttribute('aria-pressed') === 'true');
  const tick = first && first.querySelector(':scope > div'), edge = first && first.style.borderColor;
  const sel = t => tiles.forEach(x => { const y = x === t; x.setAttribute('aria-pressed', y); x.style.borderColor = y ? edge : 'transparent'; if (y && tick) x.prepend(tick); });
  if (!S.occSet || !OCC_NAME[st.occ]) { st.occ = 'mothersday'; S.occSet = true; }
  const mine = tiles.find(t => OCC_BY_NAME[T(t)] === st.occ) || first;
  sel(mine);
  tiles.forEach(t => on(r, t, () => { st.occ = OCC_BY_NAME[T(t)] || st.occ; sel(t); if (!S.nameTyped) { inp.value = autoOf(st.occ); S.autoName = inp.value; $('who').value = inp.value; } }));
  // the list fades at the top once it has been scrolled, and the chosen tile is in view
  const sc = r.querySelector('.wGridScroll') && r.querySelector('.wGridScroll').parentElement, fade = r.querySelector('.wTopFade');
  if (sc) { sc.style.overscrollBehavior = 'contain'; if (fade) { fade.style.animation = 'none'; fade.style.opacity = '0'; fade.style.transition = 'opacity .25s'; sc.addEventListener('scroll', () => { fade.style.opacity = sc.scrollTop > 6 ? '1' : '0'; }, { passive: true }); }
    if (mine && mine !== first) setTimeout(() => { sc.scrollTop = Math.max(0, mine.offsetTop - 110); }, 0); }
  on(r, 'Back', () => show('welcome'));
  on(r, 'Let’s record your message', () => {
    if (!inp.value.trim()) { flagName(); return; }
    $('who').value = inp.value.trim();
    show('perm');   // the light pop-up every time, as drawn
  });
  on(r, 'Upload a video instead', () => { $('who').value = inp.value.trim() || 'Mum'; $('uipick').click(); });
};
WIRE.perm = r => {
  WIRE.who(r);
  const nm = r.querySelector('input'); if (nm) nm.disabled = true;
  on(r, 'Sounds good', () => openCamera());
  on(r, 'Not now', () => show('who'));
};

// ---------- camera: dottio's own camera screen (Sam chose this design, 17 Dec) ----------
// Same header and step bar as the screens around it, the camera in a rounded window on
// the cream page, and every control on a solid deck underneath, never over your face.
const cap = $('cap'), camui = $('camui'), cv = $('cv');
let camState = '', camT0 = 0, camTimer = 0, CV = null;
const ICON = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5M9.5 3h5"/>',
  spark: '<path d="M12 3.5l1.9 4.6 4.6 1.9-4.6 1.9L12 16.5l-1.9-4.6L5.5 10l4.6-1.9z"/><path d="M18.5 15.5l.8 1.9 1.9.8-1.9.8-.8 1.9-.8-1.9-1.9-.8 1.9-.8z"/>',
  heart: '<path d="M12 19s-7-4.4-7-9.3A3.8 3.8 0 0 1 12 7.6a3.8 3.8 0 0 1 7 2.1C19 14.6 12 19 12 19z"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  smile: '<circle cx="12" cy="12" r="8"/><path d="M9 14.5c1.6 1.6 4.4 1.6 6 0M9.5 10h0M14.5 10h0"/>',
  chat: '<path d="M5 6h14v9H10l-4 3v-3H5z"/>',
  gift: '<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M12 9v11M3 9h18M12 9c-2-5-6-4-5-1M12 9c2-5 6-4 5-1"/>',
  x: '<path d="M7 7l10 10M17 7L7 17"/>',
  shuffle: '<path d="M4 7h3.5c2 0 3.2 1 4.5 3l1.5 2.5c1.2 2 2.5 3 4.5 3H20M4 17h3.5c1.6 0 2.6-.6 3.5-1.8M14 8.8c.9-1.2 1.9-1.8 3.5-1.8H20M17.5 4.5L20 7l-2.5 2.5M17.5 13L20 15.5 17.5 18"/>',
  person: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.8 3.6-6 7-6s6.2 2.2 7 6"/>',
  tick: '<path d="M6 12.5l4 4 8-9"/>',
};
const svg = (n, sz = 24, c = '#2B1A3A', w = 2) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
// Ideas: bold one-liners for the occasion (Sam: no numbers, no titles, quick to read).
// You read one on the sheet, then step back and film. Nothing shows while recording.
function ideaList() {
  const W = $('who').value.trim() || 'them', o = E().st.occ, her = { she: 'her', he: 'him', they: 'them' }[pro(W)];
  const L = {
    birthday: ['Happy birthday! Here’s my wish for you.', `The best birthday we’ve had together.`, `What I love most about ${her}.`, 'Make a wish. Here’s mine for you.', 'Where we’d be celebrating right now.', 'Another year of you. Lucky us.'],
    bigbirthday: ['Happy birthday! Here’s my wish for you.', `A story about ${W} everyone should hear.`, `What ${W} has taught me.`, 'Here’s to the next ten years.', `What I love most about ${her}.`, 'Raise a glass. To you!'],
    mothersday: [`Thank ${W} for one small thing.`, 'A memory I always come back to.', `What ${W} taught me.`, 'What we’d be doing today.', `What I love most about ${her}.`, 'The thing I never say enough.'],
    fathersday: [`Thank ${W} for one small thing.`, 'A memory I always come back to.', `What ${W} taught me.`, 'What we’d be doing today.', `What I love most about ${her}.`, 'The thing I never say enough.'],
    christmas: ['Our best Christmas memory.', 'What we’d be doing right now.', 'Raise a glass. Merry Christmas!', 'What I’m looking forward to next year.', 'The best bit of this year.', 'Save me a mince pie.'],
    newbaby: ['Hello, little one!', 'What I can’t wait to do together.', 'My best advice for the first year.', 'Welcome to the family.', 'What I’ll teach them first.', 'Congratulations. Now get some sleep!'],
    wedding: ['The moment you knew they were the one.', 'Your wish for them, in one line.', 'Raise a glass. To you both!', 'My best advice for married life.', 'My favourite memory of you two.', 'Save me a dance.'],
    anniversary: ['Your wish for them, in one line.', 'My favourite memory of you two.', 'Raise a glass. To you both!', 'What makes you two work.', 'Here’s to the next one.', 'Save me a dance.'],
    getwell: ['Something to make you smile.', 'What we’ll do when you’re better.', 'The memory that always makes us laugh.', 'Sending you the biggest hug.', 'Rest up. Here’s why.', 'Thinking of you. Here’s proof.'],
    toughweek: ['Something to make you smile.', 'Sending you the biggest hug.', 'The memory that always makes us laugh.', 'What we’ll do together soon.', 'You’ve got this. Here’s why.', 'Thinking of you. Here’s proof.'],
    thanks: ['Say exactly what they did.', 'How much it helped.', 'What I’d love to do for you.', 'You’re the best. Here’s why.', 'Thank you, in one line.', 'Next one’s on me.'],
    newhome: ['Welcome home!', 'When am I coming round?', 'My wish for the new place.', 'What I’ll miss about the old one.', 'First thing to do in the new home.', 'Raise a glass. To you!'],
  }[o];
  return L || [`What made me think of ${W} today.`, `What I love most about ${her}.`, 'Our favourite memory together.', 'What we’d be doing right now.', 'The thing I never say enough.', 'Just saying hello. Hello!'];
}
function openCamera() {
  stage.hidden = true; camState = '';
  try { localStorage.setItem('arcard-ok', '1'); } catch {}
  if (window.CNT == null) window.CNT = 3;
  E().openFilm();
  CV = null; camState = 'ready';
  clearInterval(camTimer); camTimer = setInterval(camTick, 120); camTick();
}
function camReset() { closeCountdown(); clearInterval(camTimer); camui.innerHTML = ''; CV = null; }
UI.camClosed = () => { camReset(); show('who'); };
let ideaPage = 0;
const camKey = s => ({ rec: 'rec', ideas: 'ideas', cnt: 'count' })[s] || 'cam';
// The timer: tap it and the choices open right above it (3 s, 5 s, 10 s) with the current one in white, as camera apps
// do (Future Pro, Instagram, TikTok on Mobbin). Picking one says so on the button and the choices tuck away.
let cdPop = null, cdT = 0, cdAway = null;
function closeCountdown(now) { clearTimeout(cdT); if (cdAway) { document.removeEventListener('pointerdown', cdAway, true); cdAway = null; } if (cdPop) { const p = cdPop; cdPop = null; if (now) p.remove(); else { p.style.opacity = '0'; p.style.transform = 'translateY(6px) scale(.96)'; p.style.pointerEvents = 'none'; setTimeout(() => p.remove(), 180); } } const b = camui.querySelector('[data-cdbtn]'); if (b && b.firstElementChild) b.firstElementChild.style.boxShadow = ''; }
function countdownPicker(btn) {
  if (cdPop && !cdPop.isConnected) cdPop = null;   // the camera screen was redrawn under it
  // tapping the timer while the panel is open shuts it; right after picking one it just opens fresh
  if (cdPop && !cdPop.dataset.picked) { closeCountdown(); return; }
  closeCountdown(true);
  btn.setAttribute('data-cdbtn', '1');
  if (btn.firstElementChild) btn.firstElementChild.style.boxShadow = '0 0 0 2px #fff';
  const rc = btn.getBoundingClientRect(), seg = CV && CV.me && CV.me.parentElement ? CV.me.parentElement.getBoundingClientRect() : rc, top_ = Math.min(rc.top, seg.top);
  const pop = document.createElement('div'); cdPop = pop;
  pop.setAttribute('role', 'radiogroup'); pop.setAttribute('aria-label', 'Countdown before filming');
  pop.style.cssText = `position:fixed;z-index:5;right:${Math.max(10, innerWidth - rc.right - 6)}px;bottom:${innerHeight - top_ + 10}px;pointer-events:auto;display:flex;flex-direction:column;gap:6px;padding:10px 10px 10px;border-radius:24px;background:rgba(31,22,38,.94);box-shadow:0 8px 28px rgba(0,0,0,.35);opacity:0;transform:translateY(8px) scale(.96);transform-origin:100% 100%;transition:opacity .18s ease,transform .3s cubic-bezier(.34,1.45,.64,1);font-family:'DM Sans',system-ui,sans-serif`;
  const cap_ = document.createElement('div'); cap_.textContent = 'Countdown before filming'; cap_.style.cssText = 'font-size:13px;font-weight:700;color:rgba(255,255,255,.72);padding:0 4px';
  const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:4px;padding:4px;border-radius:22px;background:rgba(255,255,255,.1)';
  const paint = () => [...row.children].forEach(b => { const y = +b.dataset.v === (window.CNT || 3); b.setAttribute('aria-checked', y); b.style.background = y ? '#fff' : 'transparent'; b.style.color = y ? '#2B1A3A' : '#fff'; });
  [3, 5, 10].forEach(v => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v; b.setAttribute('role', 'radio'); b.textContent = v + ' s';
    b.style.cssText = 'flex:1;min-width:62px;height:44px;border:none;border-radius:18px;font:inherit;font-size:16px;font-weight:800;cursor:pointer;transition:background .15s,color .15s';
    b.onclick = e => { e.stopPropagation(); window.CNT = v; buzz(8); paint(); syncCam(); pop.dataset.picked = '1'; clearTimeout(cdT); cdT = setTimeout(() => closeCountdown(), 700); };
    row.append(b);
  });
  paint(); pop.append(cap_, row); camui.append(pop);
  requestAnimationFrame(() => requestAnimationFrame(() => { pop.style.opacity = '1'; pop.style.transform = 'none'; }));
  cdT = setTimeout(() => closeCountdown(), 3500);
  cdAway = e => { const live = camui.querySelector('[data-cdbtn]'); if (cdPop && !pop.contains(e.target) && !(live && live.contains(e.target))) closeCountdown(); };
  document.addEventListener('pointerdown', cdAway, true);
}
function buildCam() {
  // the canvas screen for the state we're in, drawn over the live camera
  const k = camKey(camState);
  const r = mount(camui, k); fill(r); photos(r);
  r.style.background = 'transparent'; const bg = r.firstElementChild; if (bg) bg.style.background = 'transparent';
  CV = { r, k };
  r.style.pointerEvents = 'none'; qa(r, 'button,[role=radiogroup] span').forEach(b => b.style.pointerEvents = 'auto');
  on(r, 'Close', () => $('cClose').click());
  if (k === 'cam') {
    const tools = qa(r, 'button').filter(b => b.querySelector('span'));
    const ideasB = tools.find(b => T(b) === 'Inspiration'), timerB = tools.find(b => /\d+ s$/.test(T(b)));
    CV.timer = timerB && timerB.lastElementChild;
    if (ideasB) ideasB.onclick = () => { buzz(6); camState = 'ideas'; buildCam(); };
    if (timerB) timerB.onclick = e => { e.stopPropagation(); buzz(6); countdownPicker(timerB); };
    const [me, them] = qa(r, '[role=radiogroup] span');
    CV.me = me; CV.them = them;
    const mode = m => { if (E().filmMode === m) return; const b = $('cmode').querySelector(`[data-m="${m}"]`); if (b) b.click(); buzz(6); setTimeout(syncCam, 80); };
    if (me) me.onclick = () => mode('self'); if (them) them.onclick = () => mode('helper');
    on(r, 'Record', () => $('shut').click());
  }
  if (k === 'count') {
    // countdown: close, one big number, one line, Cancel
    CV.num = qa(r, 'span').find(x => x.style.fontSize === '160px');
    on(r, 'Cancel', () => $('shut').click());
  }
  if (k === 'ideas') {
    // three stacked cards: swipe the top one away for another (nothing to pick, nothing stays on the camera)
    const L = ideaList();
    const els = qa(r, 'div').filter(x => x.style.width === '310px' && x.style.height === '400px');   // back, next, front
    const REST = els.map(x => x.getAttribute('style').match(/transform: ([^;]*)/)); const rest = [REST[0] ? REST[0][1] : 'none', REST[1] ? REST[1][1] : 'none', 'none'];
    els.forEach(x => { x.style.animation = 'none'; x.style.touchAction = 'pan-y'; x.style.transition = 'transform .35s cubic-bezier(.34,1.45,.64,1)'; });
    let roles = [2, 1, 0], n = ideaPage;   // roles[i] = which depth element i is at: 0 front, 1 next, 2 back
    const txtOf = k2 => L[(n + k2) % L.length];
    const draw = () => els.forEach((x, i) => { const d = roles[i]; x.style.zIndex = 3 - d; x.style.transform = rest[2 - d]; x.style.opacity = '1'; x.firstElementChild.textContent = txtOf(d); });
    const dots = r.querySelector('span[class^="wInDot"]') && r.querySelector('span[class^="wInDot"]').parentElement;
    const paintDots = () => { if (!dots) return; [...dots.children].forEach(d => d.style.animation = 'none'); while (dots.children.length > L.length) dots.lastElementChild.remove(); while (dots.children.length < L.length) dots.append(dots.children[1].cloneNode()); [...dots.children].forEach((d, i) => { const on_ = i === n % L.length; d.style.transition = 'width .3s cubic-bezier(.34,1.3,.64,1)'; d.style.width = on_ ? '20px' : '7px'; d.style.background = on_ ? '#FFFFFF' : 'rgba(255,255,255,.4)'; }); };
    const EASE = 'transform .35s cubic-bezier(.34,1.45,.64,1)';
    const next = dir => { buzz(6); const fi = roles.indexOf(0); const f = els[fi]; f.style.transition = 'transform .25s cubic-bezier(.2,.8,.2,1), opacity .25s'; f.style.transform = `translateX(${dir * 460}px) rotate(${dir * 24}deg)`; f.style.opacity = '0';
      const nx = els[roles.indexOf(1)]; nx.style.transition = EASE; nx.style.transform = 'none';
      setTimeout(() => { n++; roles = roles.map(d => (d + 2) % 3); f.style.transition = 'none'; draw(); void f.offsetWidth; els.forEach(x => { x.style.transition = EASE; }); paintDots(); ideaPage = n; }, 260); };
    draw(); paintDots();
    // the top card follows the finger exactly; letting go either throws it away or springs it back
    let x0 = null, dx = 0, t0 = 0;
    const host = els[2] && els[2].parentElement; const frontEl = () => els[roles.indexOf(0)];
    els.forEach(x => { x.style.pointerEvents = 'auto'; x.style.touchAction = 'pan-y'; });
    const sc = () => r.getBoundingClientRect().width / 390;
    r.addEventListener('pointerdown', ev => { if (ev.target.closest('button') || x0 != null) return; x0 = ev.clientX; dx = 0; t0 = performance.now(); const f = frontEl(); f.style.transition = 'none'; try { f.setPointerCapture(ev.pointerId); } catch {} });
    r.addEventListener('pointermove', ev => { if (x0 == null) return; dx = (ev.clientX - x0) / sc(); frontEl().style.transform = `translateX(${dx}px) rotate(${dx * 0.06}deg)`; });
    const up = () => { if (x0 == null) return; const v = dx / Math.max(1, performance.now() - t0); x0 = null; const f = frontEl();
      if (Math.abs(dx) > 77 || Math.abs(v) > 0.4) next(dx < 0 || (dx === 0 && v < 0) ? -1 : 1); else { f.style.transition = EASE; f.style.transform = 'none'; } };
    r.addEventListener('pointerup', up); r.addEventListener('pointercancel', up);
    on(r, 'Close', () => { buzz(6); camState = 'ready'; buildCam(); });
    void host;
  }
  if (k === 'rec') {
    on(r, 'Stop', () => $('shut').click());
    const pill = qa(r, 'span').find(x => /^\d+:\d\d$/.test(T(x)));
    CV.time = pill; CV.bar = qa(r, 'div').find(x => x.style.width === '40%');
    if (CV.bar) CV.bar.style.width = '0%';
    // only if someone steps out of shot: BT03b's yellow pill, under the timer
    const col = pill && pill.parentElement;
    if (col) Object.assign(col.style, { flexDirection: 'column', gap: '10px' });
    camFlag(col || r);
  }
  if (k === 'cam') {
    // before recording, only the chair tip shows here (same yellow pill, same place as while recording)
    const w = document.createElement('div');
    w.setAttribute('style', 'position: absolute; top: 112px; left: 16px; right: 16px; display: flex; justify-content: center; pointer-events: none');
    r.append(w); camFlag(w);
  }
  syncCam();
}
// BT03b's yellow pill. Sitting on a chair asks them to stand, with a way out for wheelchair users
// (tap once and we never ask again on this phone).
function camFlag(host) {
  const f = document.createElement('span');
  f.setAttribute('style', 'min-height: 44px; box-sizing: border-box; padding: 0 18px 0 14px; border-radius: 22px; background: #FDB52F; color: #2B1A3A; display: inline-flex; align-items: center; gap: 8px; font-size: 16px; font-weight: 800; box-shadow: 0 8px 20px rgba(0,0,0,.2); text-align: center');
  f.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg><span style="display:flex;flex-direction:column;align-items:center"><b style="font-weight:800;white-space:nowrap"></b><small style="display:none;font-size:13px;font-weight:700;text-decoration:underline;text-underline-offset:2px;margin-top:2px">Using a wheelchair? Tap here</small></span>';
  const [ico, txt] = f.children;
  CV.flag = f; CV.flagT = txt.firstChild; CV.flagWc = txt.lastChild; CV.flagIco = ico;
  f.onclick = () => { if (f.dataset.sit !== '1') return; try { localStorage.setItem('arcard-wc', '1'); } catch {} buzz(6); f.style.display = 'none'; };
  f.style.display = 'none'; f.classList.add('cv3-in'); host.append(f);
}
function swipeDown(el, fn) {
  let y0 = null;
  el.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchend', e => { if (y0 != null && e.changedTouches[0].clientY - y0 > 60) fn(); y0 = null; });
}
function syncCam() {
  if (!CV || CV.k !== 'cam') return;
  const helper = E().filmMode === 'helper';
  if (CV.me && CV.them) {
    const [on_, off] = helper ? [CV.them, CV.me] : [CV.me, CV.them];
    if (on_.style.background !== 'rgb(255, 255, 255)') choose(off, on_);
  }
  const tb = CV.timer && CV.timer.parentElement; if (tb) tb.style.visibility = helper ? 'hidden' : '';
  if (CV.timer) CV.timer.textContent = (window.CNT || 3) + ' s';
}
function camTick() {
  if (cap.style.display !== 'block') return;
  const s = cap.classList.contains('rec') ? 'rec' : cap.classList.contains('cnt') ? 'cnt' : camState === 'ideas' ? 'ideas' : 'ready';
  const was = camState; camState = s;
  if (!CV || CV.k !== camKey(s)) { if ((s === 'rec') !== (was === 'rec')) camT0 = performance.now(); buildCam(); }
  else if (s !== was) camT0 = performance.now();
  updateCam();
}
// engine flags, in plain words
function flagWords(t, helper) {
  if (!t) return '';
  if (/feet/i.test(t)) return helper ? 'Step back, their feet are out' : 'Step back, your feet are out';
  if (/head/i.test(t)) return helper ? 'Tilt up, their head is out' : 'Step back, your head is out';
  if (/edge/i.test(t)) return helper ? 'Keep them in the middle' : 'Move to the middle';
  return t;
}
function updateCam() {
  if (!CV) return;
  const helper = E().filmMode === 'helper';
  if (CV.k === 'count' && CV.num) {
    const n = $('cnum').textContent || '';
    if (n && CV.num.dataset.n !== n) { CV.num.dataset.n = n; CV.num.textContent = n; CV.num.classList.remove('pop'); void CV.num.offsetWidth; CV.num.classList.add('pop'); }
    CV.num.style.visibility = n ? '' : 'hidden';
  }
  if (CV.k === 'rec') {
    const s = Math.min(30, (performance.now() - camT0) / 1000);
    if (CV.time) CV.time.lastChild.nodeValue = mmss(s);
    if (CV.bar) CV.bar.style.width = (s / 30 * 100) + '%';
  }
  if (CV.flag) {
    let flag = cap.classList.contains('flag') ? flagWords($('cwarn').textContent, helper) : '';
    const sit = /stand up/i.test(flag);
    if (CV.k === 'cam' && !sit) flag = '';
    const f = CV.flag;
    f.style.display = flag ? 'inline-flex' : 'none'; if (flag && CV.flagT.textContent !== flag) CV.flagT.textContent = flag;
    f.dataset.sit = sit ? '1' : ''; f.style.pointerEvents = sit ? 'auto' : 'none'; f.style.cursor = sit ? 'pointer' : '';
    f.style.padding = sit ? '8px 20px' : '0 18px 0 14px'; f.style.borderRadius = sit ? '24px' : '22px';
    CV.flagWc.style.display = sit ? 'block' : 'none'; CV.flagIco.style.display = 'none';
  }
}

// ---------- happy with this one? ----------
let revV = null;
function stopRevVideo() { if (revV) { revV.pause(); revV = null; } }
UI.review = (blob, dur, mirror) => {
  camReset();
  S.blob = blob; S.dur = dur || 0; S.mirror = !!mirror; S.prep = 'busy'; S.prepErr = ''; S.still = ''; S.askedSize = false; S.cover = ''; S.std = ''; S.sent = false;
  E().setCover('');
  E().makeTwin(blob, dur);
  if (S.url) URL.revokeObjectURL(S.url);
  S.url = URL.createObjectURL(blob); S.trimmed = false; S.noteShown = false;
  grabStill(S.url, mirror);
  show('review');
};
function grabStill(url, mirror) {
  const v = document.createElement('video'); Object.assign(v, { src: url, muted: true, playsInline: true });
  v.onloadeddata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 3); };
  v.onseeked = () => {
    const c = document.createElement('canvas'), k = Math.min(1, 640 / v.videoHeight); c.width = v.videoWidth * k; c.height = v.videoHeight * k;
    const x = c.getContext('2d'); if (mirror) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(v, 0, 0, c.width, c.height);
    S.still = c.toDataURL('image/jpeg', 0.85); if (!S.dur && isFinite(v.duration)) S.dur = v.duration;
    if (['ready', 'saved', 'frame', 'signin', 'pay', 'sent', 'prevopen', 'prevend'].includes(S.key)) redraw();
  };
}
WIRE.review = r => {
  // full screen: the video plays once, "Watch again" when it ends, tap anywhere to pause
  const box = r.children[0], again = el(r, 'Watch again');
  if (box && S.url) {
    box.innerHTML = '';
    const v = document.createElement('video'); v.src = S.url; v.playsInline = true; v.setAttribute('playsinline', '');
    v.style.cssText = 'width:100%;height:100%;object-fit:cover;object-position:50% 40%' + (S.mirror ? ';transform:scaleX(-1)' : '');
    box.append(v); revV = v;
    const bar = qa(r, 'div').find(x => x.style.height === '4px' && x.style.flex), dur = bar && bar.nextElementSibling;
    if (bar) { bar.style.background = 'rgba(255,255,255,.3)'; bar.innerHTML = '<i style="display:block;height:100%;width:0;border-radius:2px;background:#fff"></i>'; }
    const sync = () => { if (again) again.style.visibility = v.ended || (v.paused && v.currentTime > 0.2) ? '' : 'hidden'; if (again && again.lastElementChild) again.lastElementChild.textContent = v.ended ? 'Watch again' : 'Play'; };
    v.onplay = v.onpause = v.onended = sync;
    const tr = () => S.trimmed && E().trim ? E().trim : null;
    v.ontimeupdate = () => { const t = tr(); if (t && v.currentTime >= t.tout - 0.03 && !v.paused) { v.pause(); v.currentTime = t.tout; } if (bar && v.duration) bar.firstChild.style.width = (t ? Math.max(0, Math.min(1, (v.currentTime - t.tin) / (t.tout - t.tin))) : v.currentTime / v.duration) * 100 + '%'; };
    const play = () => { const t = tr(); if (v.ended) v.currentTime = t ? t.tin : 0; else if (t && (v.currentTime >= t.tout - 0.05 || v.currentTime < t.tin - 0.2)) v.currentTime = t.tin; v.muted = false; v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); };
    if (again) again.onclick = e => { e.stopPropagation(); buzz(6); play(); };
    r.addEventListener('click', e => { if (e.target.closest('button')) return; if (v.paused) play(); else v.pause(); });
    if (dur) dur.textContent = S.dur ? mmss(S.dur) : '';
    v.onloadedmetadata = () => { if (dur && isFinite(v.duration)) dur.textContent = mmss(v.duration); };
    play(); sync();
  } else if (again) again.style.visibility = 'hidden';
  on(r, 'Back', () => openCamera());
  on(r, 'Retake', () => openCamera());
  // Trim: top right, same glass as Back. The editor needs the clip read first, so if that is still going it opens as soon as it is.
  const bk = el(r, 'Back');
  if (bk && bk.parentElement && bk.parentElement.parentElement) {
    const tb = document.createElement('button'); tb.type = 'button'; tb.setAttribute('aria-label', 'Edit');
    tb.style.cssText = bk.getAttribute('style') + ';position:absolute;width:auto;min-width:92px;justify-content:center;padding:0 20px 0 16px;gap:6px;border-radius:22px;font:800 15px \'DM Sans\',system-ui,sans-serif;right:16px;top:' + (bk.parentElement.style.top || '56px');
    tb.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><path d="M8.2 8l11 8.6M8.2 16l11-8.6"/></svg>Edit';
    bk.parentElement.parentElement.append(tb);
    on(r, tb, () => {
      if (revV) revV.pause();
      if (E().openTrim()) return;
      S.trimWait = true; toast('Getting your clip ready for trimming…', 3500);
    });
  }
  on(r, 'Love it, use this', () => { stopRevVideo(); show('saved'); });
  setTimeout(reviewNote, 0);
};
UI.trimDone = () => {
  if (S.key === 'ready') show('ready');
  else if (S.key === 'review') { const t = E().trim; if (t) { S.trimmed = true; S.dur = t.tout - t.tin; const d = qa(stage, 'span,div').find(x => /^\d:\d\d$/.test(T(x)) && !x.children.length); if (d) d.textContent = mmss(S.dur); } if (revV) { revV.currentTime = t ? t.tin : 0; revV.play().catch(() => {}); } }
};
// When the auto-cut has taken something off, the review says so (one glass line, Trim beside it), and plays exactly what will be sent.
function reviewNote() {
  if (S.key !== 'review' || !revV) return;
  const e = E(), t = e.trim, v = e.video; if (!e.ready || !t || !v || S.noteShown) return;
  const a = t.tin > 0.5, z = v.dur - t.tout > 0.5; if (!a && !z) return;
  const r = stage.firstElementChild, bk = r && el(r, 'Back'); if (!bk || !bk.parentElement.parentElement) return;
  S.noteShown = true; S.trimmed = true; S.dur = t.tout - t.tin;
  const d = qa(r, 'span,div').find(x => /^\d:\d\d$/.test(T(x)) && !x.children.length); if (d) d.textContent = mmss(S.dur);
  if (revV.currentTime < t.tin) revV.currentTime = t.tin;
  const old = r.querySelector('button[aria-label=Edit]'); if (old) old.style.display = 'none';
  const n = document.createElement('button'); n.type = 'button'; n.setAttribute('aria-label', 'Edit');
  n.style.cssText = bk.getAttribute('style') + ";position:absolute;width:auto;height:44px;left:70px;right:16px;top:" + (bk.parentElement.style.top || '56px') + ";padding:0 5px 0 14px;gap:8px;white-space:nowrap;overflow:hidden;border-radius:22px;justify-content:space-between;font:700 15px 'DM Sans',system-ui,sans-serif;opacity:0;transform:translateX(12px);transition:opacity .25s ease,transform .45s cubic-bezier(.34,1.45,.64,1)";
  const what = a && z ? 'Start and end' : a ? 'Start' : 'End';
  n.innerHTML = `<span style="display:flex;align-items:center;gap:8px;min-width:0;overflow:hidden;text-overflow:ellipsis"><svg style="flex:none" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><path d="M8.2 8l11 8.6M8.2 16l11-8.6"/></svg>${what} trimmed</span><span style="height:34px;min-width:72px;flex:none;padding:0 18px;box-sizing:border-box;border-radius:17px;background:#fff;color:#2B1A3A;display:flex;align-items:center;justify-content:center;font-weight:800">Edit</span>`;
  bk.parentElement.parentElement.append(n);
  on(r, n, () => { revV.pause(); if (!e.openTrim()) toast('One moment…'); });
  requestAnimationFrame(() => requestAnimationFrame(() => { n.style.opacity = '1'; n.style.transform = 'none'; }));
}
UI.prepDone = (ok, err) => {
  S.prep = ok ? 'done' : 'fail'; S.prepErr = err || '';
  const making = S.key === 'making' || S.key === 'making0';
  if (!ok) { if (!making && S.key !== 'review') toast('Your video needs another go'); if (S.key === 'review' || making) { if (making) show('review'); errSheet(S.prepErr); } return; }
  if (making) magicDone();
  if (S.trimWait && S.key === 'review') { S.trimWait = false; E().openTrim(); }
  else reviewNote();
  if (S.waitPreview) { S.waitPreview = false; preview(); }
};
function preview() {
  if (S.prep === 'fail') { errSheet(S.prepErr); return; }
  if (!E().ready) { S.waitPreview = true; toast('Getting it ready. One moment…', 4000); return; }
  S.mode = 'preview'; S.back = 'ready'; stopRevVideo(); E().preview();
}
WIRE.saved = r => {
  on(r, 'Back', () => { clearTimeout(S.savedT); show('review'); });
  clearTimeout(S.savedT); S.savedT = setTimeout(() => { if (S.key === 'saved') show('gift'); }, 3200);
};

// ---------- pick a treat ----------
WIRE.gift = r => {
  const e = E(), st = e.st;
  if (st.gift === 'none' || !GW[st.gift]) st.gift = 'coffee';
  if (!(Number.isInteger(+st.amt) && +st.amt >= 5 && +st.amt <= 100)) st.amt = 10;
  const gifts = ['Coffee', 'Flowers', 'Spa', 'Dinner'].map(n => el(r, n));
  // the page text fill swaps '£10' for the chosen amount everywhere, so find the three quick picks by position and put their labels back
  const amts = [...r.querySelector('[role=radiogroup][aria-label="Amount"]').children].filter(c => c.tagName === 'BUTTON').slice(0, 3);
  amts.forEach((b, i) => { const t = [...b.childNodes].find(n => n.nodeType === 3); if (t) t.nodeValue = ['£5', '£10', '£20'][i]; });
  // amounts: three quick picks, plus Other for anything from £5 to £100 (typed inside the segment, as on Mobbin's gift card screens)
  const MIN = 5, MAX = 100, valid = n => Number.isInteger(n) && n >= MIN && n <= MAX;
  const onS = amts[1].getAttribute('style'), offS = amts[0].getAttribute('style');
  const other = document.createElement('div');
  other.setAttribute('role', 'radio'); other.setAttribute('aria-checked', 'false'); other.tabIndex = 0;
  amts[2].after(other);
  let gi = 0, otherOn = false, lastOk = valid(+st.amt) ? +st.amt : 10;
  const setG = i => { choose(gifts[gi], gifts[i]); gi = i; };
  const quick = [5, 10, 20];
  const paint = () => {
    amts.forEach((b, i) => { const y = !otherOn && +st.amt === quick[i]; b.setAttribute('style', (y ? onS : offS).replace(/position:[^;]*;?/, '') + ';position:relative'); b.setAttribute('aria-checked', y); });
    other.setAttribute('style', (otherOn ? onS : offS).replace(/position:[^;]*;?/, '') + ';display:flex;align-items:center;justify-content:center;gap:1px;cursor:pointer;padding:0;position:relative');
    other.setAttribute('aria-checked', otherOn);
  };
  const inp = document.createElement('input');
  inp.inputMode = 'numeric'; inp.maxLength = 3; inp.setAttribute('aria-label', 'Amount in pounds');
  inp.style.cssText = "width:2ch;border:none;outline:none;background:transparent;padding:0;font:inherit;color:inherit;text-align:left;min-width:0";
  const pre = document.createElement('span'); pre.textContent = '£';
  // the box is as wide as the digits, so the pound sign and number sit in the middle of the segment
  const mc = document.createElement('canvas').getContext('2d');
  const sizeInp = () => { const cs = getComputedStyle(inp); mc.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; inp.style.width = Math.ceil(mc.measureText(inp.value || '0').width) + 'px'; };
  const setOther = on_ => {
    otherOn = on_;
    other.textContent = '';
    if (on_) { inp.value = String(lastOk); other.append(pre, inp); sizeInp(); } else other.textContent = quick.includes(+st.amt) || !valid(+st.amt) ? 'Other' : '£' + st.amt;
    paint();
  };
  const setA = i => { st.amt = quick[i]; lastOk = quick[i]; setOther(false); };
  setG(['coffee', 'flowers', 'spa', 'dinner'].indexOf(st.gift));
  if (quick.includes(+st.amt)) setA(quick.indexOf(+st.amt)); else if (valid(+st.amt)) { lastOk = +st.amt; setOther(true); } else setA(1);
  // the card and the button follow the choice
  const big = r.querySelector('img[src*="dottio-gift-"]');
  const amtEl = qa(r, 'span').find(x => /^£\d+$/.test(T(x))), forEl = amtEl && amtEl.nextElementSibling;
  const fee = txtHas(r, 'to spend + '), add = el(r, 'Add the ');
  const upd = () => {
    const w = words();
    if (big) big.src = GIMG(w.g);
    if (amtEl) amtEl.textContent = w.amt; if (forEl) forEl.textContent = e.GIFT_FOR[w.g];
    if (fee) fee.textContent = `${w.amt} to spend + ${money(e.GIFT_FEE)} gift fee`;
    if (add) add.lastChild.nodeValue = `Add the ${w.gw[0]} for ${money(w.amtN + e.GIFT_FEE)}`;
    badAmt(false);
  };
  // an amount outside £5 to £100 is flagged in the fee line (coral), and the button waits
  const feeCol = fee && fee.style.color, addOp = add && add.style.opacity;
  const badAmt = bad => {
    if (fee) { if (bad) { fee.textContent = `Choose an amount from £${MIN} to £${MAX}.`; fee.style.color = '#E5384F'; fee.style.fontWeight = '700'; } else { fee.style.color = feeCol || ''; fee.style.fontWeight = ''; } }
    if (add) add.style.opacity = bad ? '.45' : addOp || '';
    other.style.boxShadow = otherOn && bad ? 'inset 0 0 0 2px #E5384F, 0 2px 8px rgba(43,26,58,.12)' : '';
    S.badAmt = bad;
  };
  const typed = () => {
    inp.value = inp.value.replace(/\D/g, '').slice(0, 3); sizeInp();
    const n = +inp.value;
    if (inp.value && valid(n)) { st.amt = n; lastOk = n; upd(); } else { badAmt(true); }
  };
  inp.addEventListener('input', typed);
  inp.addEventListener('keydown', k => { if (k.key === 'Enter') inp.blur(); });
  inp.addEventListener('focus', () => inp.select());
  inp.addEventListener('blur', () => {
    if (!(inp.value && valid(+inp.value))) { st.amt = lastOk; inp.value = String(lastOk); sizeInp(); }
    if (quick.includes(+st.amt)) setA(quick.indexOf(+st.amt)); else paint();
    upd();
  });
  on(r, other, () => { if (otherOn) { inp.focus(); return; } setOther(true); upd(); inp.focus(); });
  ['coffee', 'flowers', 'spa', 'dinner'].forEach((g, i) => on(r, gifts[i], () => { st.gift = g; setG(i); upd(); }));
  [5, 10, 20].forEach((a, i) => on(r, amts[i], () => { setA(i); upd(); }));
  on(r, 'More', () => toast('More treats come with the gift card partner.'));
  on(r, 'Back', () => show('review'));
  on(r, 'No gift this time', () => { st.gift = 'none'; toFrame(); });
  on(r, add, () => { if (S.badAmt) { inp.focus(); return; } show('tuck'); });
  upd();
};
WIRE.tuck = r => {
  const n = txtHas(r, 'Go and treat yourself x');
  if (n) {
    if (!S.noteSet) { $('gnote').value = 'Go and treat yourself x'; S.noteSet = true; }
    n.textContent = $('gnote').value; n.contentEditable = 'plaintext-only'; n.spellcheck = true; n.style.outline = 'none'; n.style.minHeight = '1.4em';
    const c = () => { if (n.textContent.length > 120) n.textContent = n.textContent.slice(0, 120); $('gnote').value = n.textContent; };
    n.addEventListener('input', c); c();
    n.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); n.blur(); } });
  }
  on(r, 'Back', () => show('gift'));
  on(r, 'Swap the gift', () => show('gift'));
  on(r, 'Choose ', () => { if (n) n.blur(); toFrame(); });
};

// ---------- the frame ----------
// the card says who it is from, so the name is asked once here (the real app knows it from sign in)
function toFrame() { if ($('fname').value.trim()) show('frame'); else nameSheet(() => show('frame')); }
const CARD = { w: 290, h: 420, photo: [12, 12, 266, 328], cap: 80 };
function decoMarkup(f, w, h) {
  if (f.id === 'plain') return '';
  if (f.id === 'blossom') { const m = WALK.landing.match(/<svg width="290" height="420"[^>]*>([\s\S]*?)<\/svg>/); return m ? m[1] : ''; }
  if (f.id === 'sunny') { const m = WALK.landing.match(/<svg width="290" height="420"[^>]*>([\s\S]*?)<\/svg>/); return m ? m[1].split('#F6B9C9').join('#FDD36A').split('#FDB52F').join('#F2475F') : ''; }
  return decoSlice(f, w, h);
}
const loadImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
// the card as a picture (what shows in the chat and on Mum's first screen)
// the picture Mum's card shows (and the chat link): the standard picture, not a drawing of the card (blueprint, screen 62)
async function makeCoverCard() {
  const url = await makeStandard(); S.std = url; S.cover = url; E().setCover(url); return url;
}
WIRE.frame = r => {
  const e = E(), track = r.querySelector('.wTrack'); if (!track) return;
  track.style.animation = 'none';
  const cards = [...track.children]; cards.slice(4).forEach(c => c.remove()); cards.length = 4;
  // The frames go round and round: swipe past the last one and the first comes back. Each card sits at its own distance
  // from the front one, and they settle with a small overshoot.
  const STEP = 304, N = 4;
  cards.forEach(c => { c.style.left = '0px'; c.style.willChange = 'transform'; });
  track.style.transform = 'none'; track.style.transition = 'none';
  const dotsBox = track.nextElementSibling, dots = [...dotsBox.children];
  dots.forEach(d => { d.style.animation = 'none'; d.style.transition = 'width .35s cubic-bezier(.32,.72,0,1), background .35s'; });
  let idx = Math.max(0, FR.findIndex(f => f.id === S.fr));
  let pos = idx, vel = 0, target = idx, raf = 0, last = 0;   // pos in cards (can run past 0..3), vel in cards per second
  const wrap = o => ((o + N / 2) % N + N) % N - N / 2;
  const render = () => {
    cards.forEach((c, i) => { const o = wrap(i - pos); c.style.transform = `translateX(${(o * STEP).toFixed(1)}px)`; c.style.visibility = Math.abs(o) > 1.6 ? 'hidden' : ''; });
    const cur = ((Math.round(pos) % N) + N) % N;
    if (cur !== idx) { idx = cur; buzz(4); }
    dots.forEach((d, i) => { d.style.width = i === idx ? '20px' : '7px'; d.style.background = i === idx ? '#2B1A3A' : '#D9D2DE'; });
  };
  const settle = now => {
    const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
    const k = 190, c = 19;   // a little under-damped: lands with a tiny overshoot
    vel += (-k * (pos - target) - c * vel) * dt; pos += vel * dt;
    render();
    if (Math.abs(pos - target) < 0.0008 && Math.abs(vel) < 0.01) { pos = target; vel = 0; render(); raf = 0; return; }
    raf = requestAnimationFrame(settle);
  };
  const go = t => { target = t; if (!raf) { last = performance.now(); raf = requestAnimationFrame(settle); } };
  render();
  const hit = document.createElement('div'); hit.setAttribute('style', 'position:absolute;left:0;right:0;top:186px;height:452px;touch-action:pan-y;cursor:grab');
  r.append(hit);
  let x0 = null, p0 = 0, dx = 0, moved = false, lx = 0, lt = 0, v = 0;
  const rect = () => r.getBoundingClientRect(), sc = () => rect().width / 390;
  hit.addEventListener('pointerdown', ev => { x0 = ev.clientX; p0 = pos; dx = 0; moved = false; lx = ev.clientX; lt = performance.now(); v = 0; cancelAnimationFrame(raf); raf = 0; vel = 0; hit.setPointerCapture(ev.pointerId); });
  hit.addEventListener('pointermove', ev => {
    if (x0 == null) return; dx = (ev.clientX - x0) / sc(); if (Math.abs(dx) > 6) moved = true;
    const now = performance.now(), dtm = Math.max(1, now - lt); const inst = -((ev.clientX - lx) / sc() / STEP) / (dtm / 1000); v = v * 0.6 + inst * 0.4; lx = ev.clientX; lt = now;
    pos = p0 - dx / STEP; vel = v; render();
  });
  const end = ev => {
    if (x0 == null) return; const base = Math.round(p0);
    if (!moved) { const rx = (ev.clientX - rect().left) / sc(); vel = 0; if (rx < 50) go(base - 1); else if (rx > 340) go(base + 1); else go(base); }
    else { let t = Math.round(pos + v * 0.16); t = Math.max(base - 1, Math.min(base + 1, t)); if (t === base && Math.abs(pos - base) > 0.2) t = base + Math.sign(pos - base); vel = v; go(t); }
    x0 = null; buzz(5);
  };
  hit.addEventListener('pointerup', end); hit.addEventListener('pointercancel', end);
  // the words on the card: the pencil opens the same small pop-up as on the last screen
  const defHead = () => `${words().head}, ${words().W}`;
  const capEls = cards.map(c => { const pen = c.querySelector('[aria-label="Edit the words"]'); return pen && pen.previousElementSibling && pen.previousElementSibling.firstElementChild; });
  const pens = cards.map(c => c.querySelector('[aria-label="Edit the words"]'));
  const openWords = () => {
    if (r.querySelector('.uish')) return; buzz();
    headSheet(S.head || defHead(), defHead(), v => { S.head = v; capEls.forEach(t => { if (t) t.textContent = S.head || defHead(); }); });
  };
  pens.forEach((pen, i) => { if (!pen) return; pen.style.cursor = 'pointer'; pen.style.pointerEvents = 'auto'; pen.addEventListener('click', ev => { ev.stopPropagation(); if (i === Math.round(pos) % cards.length || i === idx) openWords(); }); });
  hit.addEventListener('click', ev => { const bd = [...cards[idx].querySelectorAll('span')].find(x => x.querySelector(`path[d="${PLAY_D}"]`)); if (bd) { const q = bd.getBoundingClientRect(); if (ev.clientX >= q.left && ev.clientX <= q.right && ev.clientY >= q.top && ev.clientY <= q.bottom) { playClip(); return; } } });
  hit.addEventListener('click', ev => { const pen = pens[idx]; if (!pen) return; const q = pen.getBoundingClientRect(); if (ev.clientX >= q.left - 8 && ev.clientX <= q.right + 8 && ev.clientY >= q.top - 8 && ev.clientY <= q.bottom + 8) openWords(); });
  on(r, 'Back', () => show(words().has ? 'tuck' : 'gift'));
  const useBtn = el(r, 'This one’s perfect'); if (useBtn) { useBtn.textContent = 'Use this frame'; useBtn.setAttribute('aria-label', 'Use this frame'); }
  on(r, useBtn, async b => { S.fr = FR[idx].id; e.st.fr = S.fr; b.disabled = true; await makeCoverCard(); show('ready'); });
};

// ---------- ready ----------
WIRE.ready = r => {
  const w = words(), e = E();
  on(r, 'Back', () => show('frame'));
  on(r, 'Preview it first', () => show('prevopen'));
  const q = txtHas(r, '“Go and treat yourself x”'); if (q) q.textContent = w.note ? `“${w.note}”` : 'No note added';
  const pay = el(r, 'Pay ');
  if (pay) on(r, pay, () => toPay());
  // two boxes, each named for what is inside, each with the same Edit button that opens a list of what can change
  const frameRow = qa(r, 'div').find(x => x.style.top === '166px');
  const blk = qa(r, 'div').find(x => x.style.top === '422px');
  const host = frameRow ? frameRow.parentElement : r;
  const FONT = "'DM Sans',system-ui,sans-serif";
  const ico = p => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const IC = { frame: ico('<rect x="4" y="4" width="16" height="16" rx="3.5"/><rect x="8" y="8" width="8" height="8" rx="1.5"/>'), words: ico('<path d="M5 18l5-12 5 12M7 14h6M17 8v6M20 11h-6"/>'), cut: ico('<circle cx="6" cy="7" r="2.6"/><circle cx="6" cy="17" r="2.6"/><path d="M8 8.5l11 8M8 15.5l11-8"/>'), gift: ico('<rect x="4" y="9" width="16" height="11" rx="2"/><path d="M3 9h18v-3H3zM12 6v14M12 6c-2-3-5-3-5-1s3 1 5 1zM12 6c2-3 5-3 5-1s-3 1-5 1z"/>'), pen: ico('<path d="M4 20h4L19 9l-4-4L4 16z"/>') };
  const head = (title, onEdit) => {
    const h = document.createElement('div'); h.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:12px';
    h.innerHTML = `<span style="font:800 15px ${FONT};color:#2B1A3A">${title}</span><button type="button" aria-label="Edit ${title.toLowerCase()}" style="display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 14px;border-radius:18px;border:1.5px solid #E6E1EA;background:#fff;color:#2B1A3A;font:800 14px ${FONT}">${IC.pen.replace('width="20" height="20"', 'width="16" height="16"')}Edit</button>`;
    h.querySelector('button').onclick = () => { buzz(); onEdit(); }; return h;
  };
  const choose = (title, rows) => {
    const c = document.createElement('div'); c.style.cssText = 'display:flex;flex-direction:column;gap:10px'; let sh;
    rows.forEach(rw => {
      const b = document.createElement('button'); b.type = 'button';
      b.style.cssText = `display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:#fff;border:1.5px solid #E6E1EA;border-radius:18px;padding:14px 16px;color:#2B1A3A;font-family:${FONT}`;
      b.innerHTML = `<span style="flex:1;min-width:0"><span style="display:block;font:800 16px ${FONT}">${rw.t}</span><span style="display:block;font:500 14px ${FONT};color:#5E5268;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px">${rw.sub}</span></span>${ico('<path d="M9 5l7 7-7 7"/>').replace('currentColor', '#9A8FA3')}`;
      b.onclick = () => { buzz(); sh.close(); setTimeout(rw.go, 0); }; c.append(b);
    });
    sh = sheet(stage, { title, content: c });
  };
  const esc = t => String(t).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
  const wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;left:20px;right:20px;top:160px;display:flex;flex-direction:column;gap:12px';
  if (frameRow) {
    const cf = el(r, 'Change frame'); if (cf) cf.remove();
    const card = document.createElement('div'); card.style.cssText = 'border-radius:22px;padding:14px;background:#fff;border:1.5px solid #EDE6F2';
    const cap = frameRow.children[1] && frameRow.children[1].firstElementChild;
    const defHead = `${w.head}, ${w.W}`, capNow = () => S.head || defHead;
    if (cap) cap.textContent = capNow();
    const shot = frameRow.children[0]; if (shot) shot.style.zoom = '.62';
    frameRow.style.cssText = 'display:flex;gap:16px;align-items:center'; frameRow.children[1].style.cssText = 'flex:1;min-width:0;display:flex;flex-direction:column;gap:6px';
    card.append(head('Your video and frame', () => choose('Edit your video and frame', [
      { icon: IC.frame, t: 'Change frame', sub: esc((S.fr || 'plain').replace(/^./, c => c.toUpperCase())), go: () => show('frame') },
      { icon: IC.words, t: 'Edit the card words', sub: esc(capNow()), go: () => headSheet(capNow(), defHead, async v => { S.head = v; if (cap) cap.textContent = capNow(); try { await makeCoverCard(); } catch {} }) },
      { icon: IC.cut, t: 'Trim your video', sub: 'Cut the start or end', go: () => { if (!e.openTrim()) toast('Getting it ready. One moment…'); } },
    ])), frameRow);
    wrap.append(card);
  }
  if (blk && w.has) {
    const inner = blk.firstElementChild;
    const card = document.createElement('div'); card.style.cssText = 'border-radius:22px;padding:14px;background:#FEF3D6';
    const row = document.createElement('div'); row.style.cssText = 'display:flex;align-items:center;gap:14px'; row.append(...inner.children);
    const doNote = () => noteSheet(() => { const v = $('gnote').value.trim(); if (q) q.textContent = v ? `“${v}”` : 'No note added'; });
    card.append(head('Gift and note', () => choose('Edit your gift and note', [
      { icon: IC.gift, t: 'Change gift', sub: esc(`£${w.amtN} ${GW[w.g][0]}`), go: () => show('gift') },
      { icon: IC.pen, t: 'Edit your note', sub: esc($('gnote').value.trim() ? `“${$('gnote').value.trim()}”` : 'No note added'), go: doNote },
    ])), row);
    wrap.append(card); blk.remove();
  } else if (blk) {
    const a = el(r, 'Change gift'), st = a && a.getAttribute('style');
    // no gift yet: a quiet add-on row, so "Preview it first" stays the only yellow button
    const ico = `<div aria-hidden="true" style="width:52px;height:52px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center;flex:none"><img src="${GIMG('coffee')}" alt="" style="width:34px;height:34px;object-fit:contain"></div>`;
    const txt = `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:3px"><span style="font-family:'Bricolage Grotesque','Figtree',sans-serif;font-size:18px;font-weight:800;color:#2B1A3A;line-height:1.15;text-wrap:balance">Add a treat for ${esc(w.W)}</span><span style="font-size:14px;color:#5E4B2C;line-height:1.3">Coffee, flowers and more. Optional.</span></div>`;
    blk.innerHTML = `<div style="display:flex;align-items:center;gap:14px">${ico}${txt}</div>`;
    const add = document.createElement('button'); add.type = 'button'; add.setAttribute('aria-label', 'Add a gift');
    add.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2.5v11M2.5 8h11" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg><span>Add a gift</span>';
    add.setAttribute('style', 'width:100%;height:48px;margin-top:14px;border-radius:24px;border:none;background:#fff;color:#2B1A3A;font:700 16px "DM Sans",system-ui,sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 1px 2px rgba(43,26,58,.08)');
    add.onclick = () => { buzz(8); e.st.gift = 'coffee'; e.st.amt = e.st.amt || 10; show('gift'); };
    blk.append(add);
    blk.setAttribute('style', 'position:static;background:#FEF3D6;border-radius:24px;padding:16px;display:block;margin:0');
    wrap.append(blk);
  }
  host.append(wrap);
};
// small text pop-up for the words on the card
function headSheet(cur, def, onSave) {
  const MAX = 60, c = document.createElement('div');
  c.innerHTML = `<textarea maxlength="${MAX}" aria-label="Words on the card" placeholder="${def.replace(/"/g, '&quot;')}" style="min-height:84px"></textarea><div class="uicount"></div>`;
  const t = c.querySelector('textarea'), n = c.querySelector('.uicount');
  t.value = cur; const cnt = () => { n.textContent = `${t.value.length} / ${MAX}`; n.classList.toggle('over', t.value.length >= MAX); }; cnt(); t.addEventListener('input', cnt);
  sheet(stage, { title: 'Edit the card words', content: c, yes: 'Save', no: 'Cancel', onYes: () => { const v = t.value.trim().slice(0, MAX); onSave(v && v !== def ? v : null); } });
  setTimeout(() => { t.focus(); t.setSelectionRange(t.value.length, t.value.length); }, 300);
}
function toPay() { if (!S.signed) show('signin'); else show('pay'); }
// the sheets that slide over Ready: tap the dimmed page above to go back
function overSheet(r) {
  const sheetEl = r.querySelector('.wSheetUp'), dim = r.querySelector('.wDimIn');
  if (dim) { dim.style.cursor = 'pointer'; dim.onclick = () => show('ready'); }
  if (sheetEl) swipeDown(sheetEl, () => show('ready'));
}
WIRE.signin = r => {
  overSheet(r);
  // test stand-in: the real app signs in with Apple, Google or an email link
  ['Continue with Apple', 'Continue with Google', 'Email me a link'].forEach(t => on(r, t, () => { S.signed = true; show('pay'); }));
};
WIRE.pay = r => {
  overSheet(r);
  const w = words();
  if (!w.has) {
    ['Gift fee'].forEach(t => { const x = txt(r, t), row = x && x.parentElement; if (row) row.style.display = 'none'; });
    const g = txtHas(r, 'coffee for') || txtHas(r, 'for ' + w.W); const row = g && g.parentElement; if (row && /£/.test(row.textContent) && !/Total|Your dottio/.test(row.textContent)) row.style.display = 'none';
    const t = txtHas(r, 'The gift is bought'); if (t) t.textContent = 'One payment.';
  }
  const pay = el(r, 'Pay with ');
  if (pay && !android) pay.lastChild.nodeValue = 'Pay with Apple Pay';
  on(r, pay, () => { buzz([10, 40, 10]); show(w.has ? 'making' : 'making0'); });
};
let magicT = 0;
WIRE.making = r => {
  clearTimeout(magicT); S.magicAt = performance.now();
  magicT = setTimeout(() => { if (S.prep === 'done') magicDone(); }, 2600);
};
WIRE.making0 = WIRE.making;
function magicDone() { if (S.key !== 'making' && S.key !== 'making0') return; if (performance.now() - S.magicAt < 2500) return; show('sent'); }
const sentList = () => { try { return JSON.parse(localStorage.getItem('arcard-sent') || '[]'); } catch { return []; } };
function saveSent() {
  const w = words(), e = E(); let l = sentList();
  l = l.filter(x => x.code !== (e.giftCode || '') || !x.code);
  l.unshift({ who: w.who || 'Them', occ: e.st.occ, gift: w.has ? w.g : '', amt: w.has ? w.amtN : 0, t: Date.now(), code: e.giftCode || '' });
  try { localStorage.setItem('arcard-sent', JSON.stringify(l.slice(0, 20))); } catch {}
}
WIRE.sent = r => {
  const send = el(r, 'Send to ');
  on(r, send, async () => { S.sent = false; await E().sendCard(); });
  if (S.sent && send) send.lastChild.nodeValue = 'Send it again';
  on(r, 'Remind me', () => toast('Reminders come later.'));
  on(r, 'Close', () => show('home'));
};
UI.sent = () => { if (!S.sent) saveSent(); S.sent = true; if (S.key === 'sent') redraw(); toast(`Sent. We’ll tell you when ${words().W} opens it.`, 3500); };
function newSend(who, occ) {
  const e = E(); S.prep = 'idle'; S.sent = false; S.head = null; S.noteSet = false; S.cover = ''; S.still = ''; S.fr = 'blossom'; e.st.fr = 'blossom'; $('gnote').value = '';
  e.st.gift = 'coffee'; e.st.amt = 10; S.nameTyped = !!who; $('who').value = who || ''; if (occ) { e.st.occ = occ; S.occSet = true; }
  show('who');
}
const MASCOT = { mothersday: 'm-mothers-day', fathersday: 'm-fatehrs-day', birthday: 'm-birthday', bigbirthday: 'm-birthday', thanks: 'm-heart', treat: 'm-gift-card', anniversary: 'm-heart', wedding: 'm-celebrate', newbaby: 'm-happy', christmas: 'm-celebrate', getwell: 'm-heart', toughweek: 'm-heart', newhome: 'm-happy', justbecause: 'm-wave', congrats: 'm-celebrate' };
WIRE.home = r => {
  const l = sentList(), cur = l[0], rest = l.slice(1);
  const when = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const clock = t => new Date(t).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(' ', '');
  const gl = x => x.gift ? `£${x.amt} ${GW[x.gift][0]}` : 'No gift';
  const card = qa(r, 'div').find(x => x.style.margin === '12px 20px 0px' || /^12px 20px 0/.test(x.style.margin || ''));
  if (card && cur) {
    const rows = [...card.children];
    const hdr = rows[0], r1 = rows[1], r2 = rows[2], r3 = rows[3], btn = rows[4];
    const img = hdr.querySelector('img'); if (img) img.src = `ui/img/w/${MASCOT[cur.occ] || 'm-wave'}.svg`;
    const col = hdr.children[1], t1 = col && col.children[0], t2 = col && col.children[1]; if (t1) t1.textContent = `${cur.who}, ${OCC_NAME[cur.occ] || ''}`; if (t2) t2.textContent = gl(cur);
    const s1 = r1.querySelectorAll('span'); s1[0].textContent = 'Sent'; s1[1].textContent = `${when(cur.t)} ${clock(cur.t)}`;
    const s3 = r3.querySelectorAll('span'); s3[1].textContent = `Waiting for ${cur.who} to open it`; s3[2].textContent = '';
    r2.remove(); btn.remove();
    const again = document.createElement('button'); again.type = 'button'; again.className = 'wAgain';
    again.setAttribute('style', 'height:48px;border-radius:24px;border:none;background:#FDB52F;color:#2B1A3A;font:700 16px "DM Sans",system-ui,sans-serif;margin-top:8px'); again.textContent = 'Send another';
    again.onclick = () => { buzz(); newSend(cur.who, cur.occ); }; card.append(again);
  } else if (card) card.remove();
  if (!l.length) {
    // nothing sent yet: say so, and one clear way to start (empty states on Mobbin: one picture, one line, one button)
    const box = document.createElement('div');
    box.setAttribute('style', 'position:absolute;left:24px;right:24px;top:50%;transform:translateY(-58%);display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px');
    box.innerHTML = `<img src="ui/img/w/m-wave.svg" alt="" style="width:112px;height:112px;object-fit:contain;margin-bottom:6px"><span style="font:800 22px/1.15 'Bricolage Grotesque',system-ui,sans-serif;color:#2B1A3A">Nothing sent yet<span style="color:#F2475F">.</span></span><span style="font:500 15px/1.4 'DM Sans',system-ui,sans-serif;color:#5E5268;max-width:260px">Your dottios show up here, with a note the moment they’re opened.</span>`;
    const go = document.createElement('button'); go.type = 'button'; go.textContent = 'Send your first dottio';
    go.setAttribute('style', 'margin-top:12px;height:56px;padding:0 28px;border-radius:28px;border:none;background:#FDB52F;color:#2B1A3A;font:700 17px "DM Sans",system-ui,sans-serif');
    go.onclick = () => { buzz(); newSend('', 'mothersday'); }; box.append(go); r.append(box);
  }
  // earlier ones
  const earlyHead = qa(r, 'h2').find(h => T(h) === 'Earlier'), list = earlyHead && earlyHead.parentElement.nextElementSibling;
  if (list) {
    const tpl = list.children[0];
    [...list.children].slice(1).forEach(c => c.remove());
    if (!rest.length) { earlyHead.parentElement.remove(); list.remove(); }
    else rest.forEach((x, i) => {
      const row = i ? tpl.cloneNode(true) : tpl; if (i) list.append(row);
      const im = row.querySelector('img'); if (im) im.src = `ui/img/w/${MASCOT[x.occ] || 'm-wave'}.svg`;
      const sp = row.querySelectorAll('span'); sp[0].textContent = `${x.who}, ${OCC_NAME[x.occ] || ''}`; sp[1].textContent = `Sent ${when(x.t)}`;
      const b = row.querySelector('button'); if (b) b.onclick = () => { buzz(); newSend(x.who, x.occ); };
    });
  }
  on(r, 'Notifications', () => toast('Nothing new yet.'));
  on(r, 'Your account', () => toast('Accounts come with the real app.'));
  on(r, 'Make a new dottio', () => newSend());
  on(r, 'Received', () => toast('Messages sent to you will show up here.'));
};

// upload a video instead of recording
const up = Object.assign(document.createElement('input'), { type: 'file', accept: 'video/*', id: 'uipick', hidden: true });
document.body.append(up);
up.onchange = () => { const f = up.files[0]; up.value = ''; if (f) UI.review(f, 0, false); };

// ---------- the preview of what Mum sees ----------
WIRE.prevopen = r => {
  on(r, 'Open my message', () => { try { const v = E().video; if (v && v.paused) { v.muted = false; const p = v.play(); if (p) p.then(() => v.pause()).catch(() => {}); } } catch {} preview(); });
  on(r, 'What’s dottio?', () => show('whatis'));
};
WIRE.prevend = r => {
  on(r, 'Looks good, back to send', () => { S.mode = 'send'; show('ready'); });
  on(r, 'Record it again', () => { S.mode = 'send'; openCamera(); });
  on(r, 'Close', () => { S.mode = 'send'; show('ready'); });
  const snd = el(r, 'Sound'); if (snd) snd.remove();
};

// ---------- receiving ----------
// ---- Mum's side, from the current walkthrough (screens 62 to 67)
// the standard picture (blueprint, screen 62): the sender cut out over one standard living room with exactly the AR glass
function stdPic(root) {
  const im = root.querySelector('img[src*="framed-glass.jpg"]'); if (!im) return;
  const u = S.mode === 'recv' ? E().coverURL : (S.std || E().coverURL);
  if (u) im.src = u;
}
async function makeStandard() {
  const e = E(), W = 660, H = 857;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const bg = await loadImg('ui/img/w/glass-backdrop.jpg'); if (bg) x.drawImage(bg, 0, 0, W, H); else { x.fillStyle = '#E9E1E6'; x.fillRect(0, 0, W, H); }
  const cs = e.cutStill;
  if (cs) {
    // the same framing as the stage: head near the top (7%), cut about mid-thigh, never at a joint
    const { c: im, bb } = cs; const tall = bb.h / bb.w > 2.2, span = tall ? bb.h * 0.62 : bb.h;
    const k = (H * 0.96) / span, dw = im.width * k, cx = (bb.x + bb.w / 2) * k;
    x.save(); x.shadowColor = 'rgba(20,8,30,.28)'; x.shadowBlur = 14 * 2.2; x.shadowOffsetY = 8 * 2.2;
    x.drawImage(im, W / 2 - cx, H * 0.07 - bb.y * k, dw, im.height * k); x.restore();
  } else if (S.still) { const st = await loadImg(S.still); if (st) { const k = Math.max(W / st.width, H / st.height); x.drawImage(st, (W - st.width * k) / 2, (H - st.height * k) * 0.3, st.width * k, st.height * k); } }
  return c.toDataURL('image/jpeg', 0.88);
}
// Mum's arrival card (62): Open my message asks for the camera in our own pop-up first (64)
WIRE.landing = r => {
  const go = el(r, 'Open my message');
  if (S.recvLoading && go) { go.disabled = true; go.lastChild.nodeValue = S.recvMsg || 'Getting it ready…'; go.style.opacity = '.6'; }
  on(r, go, () => { if (S.recvLoading) { if (S.recvMsg) location.reload(); return; } show('rcam'); });
  on(r, 'What’s dottio?', () => show('whatis'));
};
WIRE.whatis = r => {
  qa(r, 'button').filter(b => T(b) === 'Open my message').forEach(b => on(r, b, () => S.mode === 'preview' ? preview() : show('rcam')));
  // tapping outside the sheet goes back to the card
  const dim = qa(r, 'div').find(d => /rgba\(43, ?26, ?58, ?\.55\)/.test(d.getAttribute('style') || ''));
  if (dim) { dim.style.cursor = 'pointer'; dim.onclick = () => show(S.mode === 'preview' ? 'prevopen' : 'landing'); }
};
WIRE.rcam = r => {
  // the card under the pop-up is only a picture now
  qa(r, 'button, a').forEach(b => { if (!b.closest('.wPop')) { b.style.pointerEvents = 'none'; b.tabIndex = -1; } });
  on(r, 'Sounds good', () => recvStage(true));
  on(r, 'No camera? Watch on a backdrop', () => recvStage(false));
};
let lastCam = true;
// open the stage. The tap that got us here unlocks sound, and (iPhone) asks for motion in the same go, for the tilt
function recvStage(cam, mode = S.mode === 'preview' ? 'preview' : 'recv') {
  const e = E();
  try { const v = e.video; if (v && v.paused) { v.muted = false; const p = v.play(); if (p) p.then(() => { v.pause(); }).catch(() => {}); } } catch {}
  try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().catch(() => {}); } catch {}
  (async () => {
    let stream = null;
    if (cam) { try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); } catch (err) { console.warn('camera', err); } }
    lastCam = !!stream;
    if (!e.win.can) { if (stream) stream.getTracks().forEach(t => t.stop()); toast('Still getting it ready. Try again in a moment.', 3000); return; }
    stage.hidden = true; arStop(); $('ov').style.display = 'none'; barColour('#2B1A3A');
    const w = words();
    openStage({
      E: e, w, fr: frOf(S.fr), mode, cam: !!stream, stream, buzz, toast, android,
      code: e.giftCode, useBy: useBy(false),
      fill: root => { fill(root); if (S.head) { const t = txt(root, `${w.head}, ${w.W}`); if (t) t.textContent = S.head; } },
      onExit: why => {
        if (why === 'prev-send') { S.mode = 'send'; show('ready'); return; }
        if (why === 'prev-film') { S.mode = 'send'; openCamera(); return; }
        if (why === 'fail') { toast('This phone couldn’t play it here. Try again.', 3500); show(S.mode === 'preview' ? 'ready' : 'landing'); return; }
        if (why === 'close') { show(S.mode === 'preview' ? 'ready' : 'landing'); return; }
        show('thanks');
      },
    });
  })();
}
UI.recvOpen = () => { S.recvLoading = false; if (S.mode === 'preview') { recvStage(true, 'preview'); return; } /* the sender's preview: the sender's own camera, like Mum's (the walkthrough's room photo is only a stand-in) */ S.fr = E().st.fr || 'blossom'; show('landing'); };
UI.noAR = () => { recvStage(lastCam); };
UI.noSpace = () => { recvStage(lastCam); };
UI.arEnded = () => { winKill(); arStop(); if (S.watchNext) { S.watchNext = false; watch(); return; } if (S.mode === 'preview') { show('prevend'); return; } show('landing'); };
UI.thanks = () => { WV = null; arStop(); clearInterval(S.wt); const wv = $('watch'); wv.hidden = true; wv.querySelectorAll('.uihost').forEach(h => h.remove()); if (S.mode === 'preview') show('prevend'); else show('thanks'); };
// "That was from Sam" (67): the gift is one quiet row; See my gift reopens the sheet
WIRE.thanks = r => {
  const w = words(), e = E();
  const row = qa(r, 'span').find(x => /^Your .* gift$/.test(T(x)));
  const box = row && row.closest('div[style*="border-radius"]');
  if (!w.has && box) box.remove();
  const useEl = qa(r, 'span').find(x => /^Saved\. Use by /.test(T(x))); if (useEl) useEl.textContent = 'Saved. Use by ' + useBy(false);
  const see = qa(r, 'span, button').find(x => T(x) === 'See my gift' && x.childElementCount === 0);
  if (see) { see.setAttribute('role', 'button'); see.tabIndex = 0; see.style.cursor = 'pointer'; see.style.pointerEvents = 'auto';
    see.onclick = () => { buzz(); stage.hidden = true; openStage({ E: e, w, fr: frOf(S.fr), mode: 'sheet', cam: false, stream: null, buzz, toast, android, code: e.giftCode, useBy: useBy(false), fill: root => fill(root), onExit: () => show('thanks') }); }; }
  on(r, 'Say thank you', () => show('saythanks'));
  on(r, 'Save the video', () => { const b = $('tSave'); if (b && !b.hidden) b.click(); else { const src = e.video && e.video.src; if (!src) return toast('Nothing to save yet.'); const a = Object.assign(document.createElement('a'), { href: src, download: 'dottio.webm' }); a.click(); } });
  on(r, 'Watch again', () => recvStage(lastCam, 'again'));
  const x = qa(r, 'button').find(b => !T(b)); if (x) { x.setAttribute('aria-label', 'Close'); x.onclick = () => { buzz(); show('landing'); }; }
};
WIRE.saythanks = r => {
  const w = words();
  on(r, 'Close', () => show('thanks'));
  const share = async t => { try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Copied. Paste it in a message.'); } } catch {} };
  qa(r, 'div').filter(x => x.childElementCount === 0 && ['Love it', 'Thank you!'].includes(T(x))).forEach(p => { p.style.cursor = 'pointer'; p.onclick = () => { buzz(); share(T(p) === 'Love it' ? `Love it ${w.M}! Thank you x` : `Thank you ${w.M}! I loved my dottio x`); }; });
  const rec = qa(r, 'span').find(x => x.style.width === '84px'); if (rec) { rec.style.cursor = 'pointer'; rec.onclick = () => toast('Thank-you videos come later. The quick replies work now.'); }
};
WIRE.qigfmg = r => {
  const back = () => S.whereBack === 'ar' ? arShow('open') : show(S.whereBack || 'thanks');
  on(r, 'Back', back); on(r, 'Back to my gift', back);
  const [a, b] = [el(r, 'Near me'), el(r, 'A to Z')];
  on(r, a, () => choose(b, a)); on(r, b, () => choose(a, b));
  const inp = r.querySelector('input'); if (inp) inp.readOnly = true;
};

// watch without the camera: the person plays on screen (the walkthrough's preview chrome: close, sound, progress)
function watch() {
  stage.hidden = true; E().watch();
  const wv = $('watch'); wv.classList.add('uiw');
  wv.querySelectorAll('.art').forEach(x => x.remove());
  const host = document.createElement('div'); host.className = 'uihost'; wv.append(host);
  const r = mount(host, 'prev'); r.style.background = 'transparent'; photos(r); fill(r);
  const v = $('wv');
  const bar = r.querySelector('div[style*="width: 55%"]');
  const snd = qa(r, 'button').find(b => /^Sound/.test(b.getAttribute('aria-label') || ''));
  if (snd) snd.onclick = () => { buzz(6); v.muted = !v.muted; snd.style.opacity = v.muted ? '.5' : ''; };
  const end = () => { clearInterval(S.wt); v.pause(); wv.hidden = true; host.remove(); if (S.mode === 'preview') show('prevend'); else show('landing'); };
  on(r, 'Close', end);
  clearInterval(S.wt); S.wt = setInterval(() => { if (wv.hidden) { clearInterval(S.wt); host.remove(); return; } if (bar && v.duration) bar.style.width = Math.min(100, v.currentTime / v.duration * 100) + '%'; }, 200);
}

// ---------- in the room (inside the AR overlay, so it shows over the camera) ----------
const ov = $('ov'), arui = $('arui');
let arKey = '', arTimer = 0, arSub = '', hideProblemUntil = 0;
function arStop() { clearInterval(arTimer); arTimer = 0; arKey = ''; arui.innerHTML = ''; }
function arCommon(r) {
  if (r.dataset.key !== 'qigfmg') r.style.background = 'transparent';
  photos(r);
  const sound = qa(r, 'button').find(b => /^Sound/.test(b.getAttribute('aria-label') || ''));
  if (sound) sound.onclick = () => { buzz(6); if (!$('bUnmute').hidden) $('bUnmute').click(); else $('bSound').click(); };
  on(r, 'Close', () => E().exitAR());
  const grad = r.children[0]; if (grad && !grad.querySelector('button')) grad.style.pointerEvents = 'none';
}
const unmute = () => { const b = $('bUnmute'); if (b && !b.hidden) b.click(); };
function arProgress(r) {
  const bar = r.querySelector('div[style*="width: 55%"]'); if (!bar) return;
  const v = E().video, tr = E().trim; if (!v) return;
  const a = tr ? tr.tin : 0, b = tr ? tr.tout : (v.duration || 1);
  bar.style.width = Math.max(0, Math.min(100, (v.currentTime - a) / Math.max(0.1, b - a) * 100)) + '%';
}
function arShow(key) {
  arKey = key; const r = mount(arui, key); fill(r); arCommon(r);
  if (key === 'waiting') {
    // the real envelope is on the floor in 3D, so the drawn one and its ring go
    qa(r, '.wEnvBob, .wRing').forEach(x => x.remove());
    // no name in the headline: "Sam left you something."
    const w3 = r.querySelector('.wWord3'), w4 = r.querySelector('.wWord4'); if (w3) w3.textContent = 'something'; if (w4) w4.remove();
  }
  if (key === 'open') openGift(r);
  if (key === 'qigfmg') WIRE.qigfmg(r);
  if (key === 'open' || key === 'qigfmg') r.style.pointerEvents = 'auto';   // full panels
  if (key === 'find' || key === 'BT07b') {
    // no taps, no buttons: the words follow what the room needs, then they just appear
    const me = S.mode === 'preview' ? 'You' : words().M;
    const h = qa(r, 'span').find(x => x.style.fontSize === '24px'), sub = qa(r, 'span').find(x => x.style.fontSize === '15px');
    const pr = problem(); arSub = $('tip').textContent.trim();
    const plain = !pr || [SAY.tilt, SAY.wall, SAY.unseen].includes(pr[0]);
    if (key === 'BT07b' && plain) return r;   // the drawn words: Point your phone at the floor
    if (h) h.textContent = pr ? pr[1] : 'Hold your phone up, like taking a photo';
    if (sub) sub.textContent = pr ? pr[2].replace(/\bSam\b/g, me === 'You' ? 'you' : me).replace(/ A clear patch.*$/, '') : `${me} ${me === 'You' ? 'appear' : 'appears'} in a moment. No tapping needed.`;
  }
  if (key === 'play' || key === 'playrec') {
    const rec = qa(r, 'span').find(x => /^(Record|Stop)$/.test(T(x))), box = rec && rec.parentElement;
    if (box) {
      if ($('bRec').hidden && !ov.classList.contains('rec')) box.style.display = 'none';
      else { box.style.cursor = 'pointer'; box.style.pointerEvents = 'auto'; box.onclick = () => { buzz(8); $('bRec').click(); }; }
    }
    CV_AR.time = qa(r, 'span').find(x => /^\d+:\d\d$/.test(T(x)));
  }
  if (key === 'prev') arProgress(r);
  return r;
}
const CV_AR = {};
// the gift: the envelope opens, the card floats, "See my gift", then the sheet rises (12 s journey, user paced)
function openGift(r) {
  const w = words();
  if (!w.has) { arCommon(r); }
  const nt = txtHas(r, 'Go and treat yourself x'); if (nt) { if (w.note) nt.textContent = w.note; else nt.style.display = 'none'; }
  const anims = r.getAnimations({ subtree: true }).filter(a => /^wOp/.test(a.animationName || ''));
  anims.forEach(a => { a.effect.updateTiming({ iterations: 1, fill: 'forwards' }); a.pause(); a.currentTime = 0; });
  const set = t => anims.forEach(a => { a.currentTime = t; });
  const HOLD1 = 5900, GO = 6050, END = 10950;
  let t = 0, last = performance.now(), phase = 'a', raf = 0;
  const tick = now => {
    if (!r.isConnected) return;
    const dt = now - last; last = now;
    if (phase === 'a') { t = Math.min(HOLD1, t + dt); set(t); if (t >= HOLD1) phase = 'wait'; }
    else if (phase === 'b') { t = Math.min(END, t + dt); set(t); if (t >= END) phase = 'done'; }
    if (phase !== 'done') raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  const see = el(r, 'See my gift');
  on(r, see, () => { if (phase === 'wait' || phase === 'a') { phase = 'b'; t = Math.max(t, GO); last = performance.now(); } });
  const code = e => { navigator.clipboard && navigator.clipboard.writeText(E().giftCode || ''); toast('Code copied'); };
  on(r, 'Copy', () => { $('gCopy').click(); toast('Code copied'); });
  const wal = qa(r, 'button').find(b => /Wallet/.test(T(b)));
  if (wal) { if (android) wal.lastChild.nodeValue = 'Add to Google Wallet'; on(r, wal, () => toast('Adding to your wallet comes later.')); }
  on(r, 'Email it to me', () => toast('Emailing the gift comes later.'));
  on(r, 'Done', () => { cancelAnimationFrame(raf); arKey = ''; if (WV) { const rr = WV.root; if (WV.stream) WV.stream.getTracks().forEach(t => t.stop()); rr.remove(); WV = null; E().win.thanks(); return; } $('gClose').click(); });
  void code;
}
// what the room needs, in the mock-up's words
function problem() {
  const t = $('tip').textContent.trim();
  const P = [
    [SAY.tilt, 'Tilt your phone down a little', 'We need to see a bit of floor so Sam can stand on it. A clear patch about two steps away is perfect.'],
    [SAY.wall, 'Point down at the floor', 'We need to see a bit of floor so Sam can stand on it. A clear patch about two steps away is perfect.'],
    [SAY.raised, 'That’s not the floor', 'Aim at the floor, so Sam isn’t standing on furniture. A clear patch about two steps away is perfect.'],
    [SAY.blocked, 'Something’s in the way', 'Try a clearer spot. A clear patch about two steps away is perfect.'],
    [SAY.unseen, 'We can’t see the floor here yet', 'Move your phone slowly and show us more floor. A clear patch about two steps away is perfect.'],
    [SAY.noroom, 'Not enough room here', 'Turn towards a clearer bit of floor, about two steps away.'],
  ];
  const hit = P.find(p => p[0] === t);
  if (hit) return hit;
  if (!$('bAnyway').hidden) return [t, t.split('.')[0], 'We’re not sure this is the floor. Put Sam here anyway, or move your phone slowly to show us more.'];
  return null;
}
function arTick() {
  if (ov.style.display !== 'block' && !document.querySelector('#ov.finding, #ov.playing, #ov.nudging')) return;
  stage.hidden = true;
  const gift = $('gcard').classList.contains('on');
  const pre = S.mode === 'preview';
  let k;
  if (arKey === 'qigfmg' && gift) k = 'qigfmg';
  else if (gift) k = 'open';
  else if (ov.classList.contains('nudging') && !ov.classList.contains('playing')) k = 'waiting';
  else if (ov.classList.contains('playing')) k = pre ? 'prev' : (ov.classList.contains('rec') ? 'playrec' : 'play');
  else if (ov.classList.contains('finding')) k = problem() ? 'BT07b' : 'find';
  else k = ov.classList.contains('nudging') ? 'waiting' : pre ? 'prev' : 'play';
  if (k !== arKey) arShow(k);
  else if ((k === 'find' || k === 'BT07b') && ($('tip').textContent.trim() !== arSub)) arShow(k);
  const cur = arui.querySelector('.art > div');
  if (cur && k === 'prev') arProgress(cur);
  if (cur && k === 'playrec' && CV_AR.time) { const m = /(\d+:\d\d)/.exec($('bRecT').textContent); if (m) CV_AR.time.lastChild.nodeValue = m[1]; }
}
UI.gift = () => { arTick(); };
// ---------- window mode: the person inside the card's frame, over the live camera ----------
// Used when there is no floor space, or the phone can't do floor AR. Same person, same engine.
let WV = null;
const OUTW = 'cubic-bezier(.05,.7,.1,1)', SPRW = 'cubic-bezier(.34,1.45,.64,1)';
const ENV_BK = 'M0 0 H260 V158 Q260 170 248 170 H12 Q0 170 0 158 Z';
function envSvg(w, open) {
  const h = w * 170 / 260, id = 'we' + Math.round(Math.random() * 1e6);
  const base = `width="${w}" height="${h}" viewBox="0 0 260 170" style="position:absolute;left:0;top:0;overflow:visible"`;
  const sh = 'filter:drop-shadow(0 8px 10px rgba(20,10,30,.35))';
  const flaps = `<path d="M0 0 L126 112 L0 170 Z" fill="#F3E7D5"/><path d="M260 0 L134 112 L260 170 Z" fill="#F3E7D5"/><path d="M0 170 L118 102 Q130 92 142 102 L260 170 Z" fill="#E7D5BB"/>`;
  const edge = `<path d="${ENV_BK}" fill="none" stroke="#DCC8A9" stroke-opacity=".35"/>`;
  if (!open) return { back: `<svg ${base.replace('overflow:visible', 'overflow:visible;' + sh)}><path d="${ENV_BK}" fill="#EEDFC8"/><defs><clipPath id="${id}"><path d="${ENV_BK}"/></clipPath></defs><g clip-path="url(#${id})">${flaps}</g><path d="M0 0 L116 106 Q130 118 144 106 L260 0 Z" fill="#000" opacity=".08" transform="translate(0 4)"/><path d="M0 0 L116 106 Q130 118 144 106 L260 0 Z" fill="#F8EFE2"/>${edge}</svg>`, front: '' };
  return {
    back: `<svg ${base.replace('overflow:visible', 'overflow:visible;' + sh)}><path d="M0 0 L120 -80 Q130 -88 140 -80 L260 0 Z" fill="#F6EBDC"/><path d="${ENV_BK}" fill="#FFFBF4"/><path d="M0 0 H260 V30 H0 Z" fill="#000" opacity=".05"/></svg>`,
    front: `<svg ${base}><defs><clipPath id="${id}"><path d="${ENV_BK}"/></clipPath></defs><g clip-path="url(#${id})">${flaps}</g>${edge}</svg>`,
  };
}
// the gift card as on the Ready screen, at any width, with real-card corners (about 5% of its width)
function giftEl(width) {
  const host = document.createElement('div'); const r = mount(host, 'ready'); fill(r);
  const c = qa(r, 'div').find(d => /width: 204px/.test(d.getAttribute('style') || '') && /height: 124px/.test(d.getAttribute('style') || ''));
  const wrap = document.createElement('div'); const k = width / 204;
  wrap.className = 'wgift';
  wrap.style.cssText = `position:absolute;width:${width}px;height:${124 * k}px;pointer-events:none;border-radius:${GIFT_R * width}px;box-shadow:0 2px 4px rgba(20,10,30,.2),0 14px 30px rgba(20,10,30,.35)`;
  if (!c) return wrap;
  const g = c.cloneNode(true); g.style.transform = `scale(${k})`; g.style.transformOrigin = '0 0'; g.style.position = 'absolute'; g.style.left = g.style.top = '0'; g.style.borderRadius = (GIFT_R * 204) + 'px';
  wrap.append(g); return wrap;
}
const GIFT_R = 0.05;
function winKill() {
  if (!WV) return;
  try { E().win.stop(); } catch {}
  if (WV.stream) WV.stream.getTracks().forEach(t => t.stop());
  WV.root.remove(); WV = null;
}
const WIN_CSS = `
.uiwin{position:fixed;inset:0;z-index:80;background:#1E1428;overflow:hidden;font-family:'DM Sans',system-ui,sans-serif;color:#2B1A3A;touch-action:manipulation;display:flex;flex-direction:column}
.uiwin .wcam{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.uiwin .wtop{position:relative;flex:none;height:max(116px,calc(env(safe-area-inset-top) + 92px));z-index:30}
.uiwin .wcirc{position:absolute;bottom:16px;width:44px;height:44px;border-radius:50%;background:rgba(43,26,58,.82);box-shadow:0 2px 10px rgba(0,0,0,.25);display:grid;place-items:center;border:0;padding:0;cursor:pointer}
.uiwin .wcirc svg{width:20px;height:20px;stroke:#fff;fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.uiwin .wmid{position:relative;flex:1;min-height:0}
.uiwin .wbot{position:relative;flex:none;height:calc(env(safe-area-inset-bottom) + 158px);z-index:20}
.uiwin .wframe{position:absolute;border-radius:30px;box-shadow:0 1px 2px rgba(0,0,0,.22),0 8px 18px rgba(0,0,0,.22),0 26px 52px rgba(0,0,0,.26);z-index:2}
.uiwin .wframe>svg{position:absolute;left:0;top:0;pointer-events:none}
.uiwin .whole{position:absolute;overflow:hidden;border-radius:20px}
.uiwin .wdim{position:absolute;inset:0;background:radial-gradient(120% 90% at 50% 45%,rgba(24,14,34,.16) 0%,rgba(24,14,34,.30) 100%);pointer-events:none}
.uiwin .wrim{position:absolute;inset:0;border-radius:20px;pointer-events:none;z-index:3}
.uiwin .wcap{position:absolute;left:44px;right:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:3px}
.uiwin .wcap b{font:800 20px/1.15 'Bricolage Grotesque',system-ui,sans-serif;letter-spacing:-.01em;color:#2B1A3A;text-wrap:balance}
.uiwin .wcap span{font:500 14px/1.35 'DM Sans',system-ui,sans-serif;text-wrap:balance}
.uiwin .wnote{position:absolute;left:50%;transform:translateX(-50%);z-index:9;background:rgba(43,26,58,.9);color:#fff;border-radius:22px;padding:11px 16px;font:700 14px/1.25 'DM Sans',system-ui,sans-serif;text-align:center;width:max-content;max-width:80%;box-shadow:0 4px 14px rgba(0,0,0,.25)}
.uiwin .wbtn{position:absolute;left:24px;right:24px;height:56px;border:0;border-radius:28px;background:#FDB52F;color:#2B1A3A;font:800 17px 'DM Sans',system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.22)}
.uiwin .wlink{position:absolute;left:0;right:0;border:0;background:none;color:#fff;font:700 15px 'DM Sans',system-ui,sans-serif;text-shadow:0 1px 6px rgba(0,0,0,.6);height:40px;cursor:pointer}
.uiwin .wtap{position:absolute;left:0;right:0;text-align:center;color:#fff;font:700 15px 'DM Sans',system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.55),0 0 14px rgba(0,0,0,.45);pointer-events:none}
.uiwin .wenv{position:absolute;border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
.uiwin .wgp{position:absolute;inset:0;z-index:40;background:transparent;display:flex;align-items:center;justify-content:center;overflow:hidden}
`;
async function winView(reason) {
  winKill();
  const e = E(); if (!e.win.can) { toast('This phone can’t put them in your room, so here they are on screen.', 4000); setTimeout(watch, 800); return; }
  stage.hidden = true; arStop(); $('ov').style.display = 'none';
  const w = words(), f = frOf(S.fr), me = S.mode === 'preview' ? 'You' : w.M, meL = me === 'You' ? 'you' : me;
  const hasGift = w.has || !!w.note;
  const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const head = S.head || `${w.head}, ${w.W}`;
  const root = document.createElement('div'); root.className = 'uiwin';
  root.innerHTML = `<style>${WIN_CSS}</style>
<video class="wcam" playsinline muted autoplay></video>
<div class="wtop"><button class="wcirc" aria-label="Sound" style="left:16px"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg></button><button class="wcirc" aria-label="Close" style="right:16px"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<div class="wmid"></div>
<div class="wbot"></div>`;
  document.body.append(root);
  WV = { root, stream: null, opened: false };
  const q = s => root.querySelector(s), mid = q('.wmid'), bot = q('.wbot');
  // ---- the frame: a card with a window cut through it, so her room shows round it and through it
  const mw = mid.clientWidth, mh = mid.clientHeight, B = 13, R = 30, HR = 20;
  // the words under the window are measured, so long names wrap instead of running into it
  const measure = (fw, t1, t2) => { const m = document.createElement('div'); m.className = 'wcap'; m.style.cssText = `position:absolute;visibility:hidden;left:0;right:auto;width:${fw - 88}px`; m.innerHTML = `<b>${esc(t1)}</b>${t2 ? `<span>${esc(t2)}</span>` : ''}`; root.append(m); const h = m.offsetHeight; m.remove(); return h; };
  const giftHead = `A little treat from ${meL}`, giftSub = w.note ? `“${w.note}”` : '';
  let fw = Math.min(mw * 0.8, 350), capH, holeH;
  for (let i = 0; i < 8; i++) {
    capH = Math.max(measure(fw, head, ''), hasGift ? measure(fw, giftHead, giftSub) : 0) + 56;
    // portrait 0.74 when there is room; on short screens the window gets a little squarer (up to 0.9) before the card gets narrower
    holeH = Math.min((fw - 2 * B) / 0.74, mh - 36 - B - capH);
    if ((fw - 2 * B) / holeH <= 0.9) break;
    fw *= 0.94;
  }
  const fh = B + holeH + capH, fx = (mw - fw) / 2, fy = 0;
  const hw = fw - 2 * B;
  const ring = `M${R} 0H${fw - R}A${R} ${R} 0 0 1 ${fw} ${R}V${fh - R}A${R} ${R} 0 0 1 ${fw - R} ${fh}H${R}A${R} ${R} 0 0 1 0 ${fh - R}V${R}A${R} ${R} 0 0 1 ${R} 0Z` +
    `M${B + HR} ${B}H${B + hw - HR}A${HR} ${HR} 0 0 1 ${B + hw} ${B + HR}V${B + holeH - HR}A${HR} ${HR} 0 0 1 ${B + hw - HR} ${B + holeH}H${B + HR}A${HR} ${HR} 0 0 1 ${B} ${B + holeH - HR}V${B + HR}A${HR} ${HR} 0 0 1 ${B + HR} ${B}Z`;
  const frame = document.createElement('div'); frame.className = 'wframe';
  frame.style.cssText = `left:${fx}px;top:${fy}px;width:${fw}px;height:${fh}px`;
  // the shadow is drawn outside the card only (an outer shadow never shows through the window)
  frame.innerHTML = `<svg width="${fw}" height="${fh}" viewBox="0 0 ${fw} ${fh}" aria-hidden="true"><defs><clipPath id="wclip"><rect width="${fw}" height="${fh}" rx="${R}"/></clipPath></defs><g clip-path="url(#wclip)"><path d="${ring}" fill="${f.bg}" fill-rule="evenodd"/></g></svg>
<div class="whole" style="left:${B}px;top:${B}px;width:${hw}px;height:${holeH}px"><div class="wdim"></div><div class="wcv" style="position:absolute;inset:0"></div><div class="wrim"></div></div>
${f.id === 'plain' ? '' : `<svg width="${fw}" height="${fh}" viewBox="0 0 ${fw} ${fh}" aria-hidden="true" style="z-index:4"><g clip-path="url(#wclip)">${decoSlice(f, fw, fh)}</g></svg>`}
<div class="wcap" style="top:${B + holeH}px;height:${capH}px;color:${f.sub}"><b>${esc(head)}</b></div>`;
  mid.append(frame);
  frame.animate([{ opacity: 0, transform: 'translateY(16px) scale(.96)' }, { opacity: 1, transform: 'translateY(-3px) scale(1.005)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 620, easing: OUTW, fill: 'backwards' });
  // a few of the frame's own flowers (or clouds) float off it at different depths: the near ones are
  // big and soft-focus, the ones at the frame cast a small shadow on it, one far one sits behind
  const pop = document.createElement('div'); pop.className = 'wpop'; pop.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:4';
  const motif = popMotif(f);
  if (motif) {
    const P = [
      // [x, y, size, blur, depth: 0 behind the frame, 1 at the frame, 2 near the viewer, turn]
      [fx + 10, fy + 16, 50, 0, 1, -12],
      [fx + fw - 2, fy + fh * 0.30, 30, 0, 1, 18],
      [fx - 4, fy + fh * 0.60, 62, 2.6, 2, 8],
      [fx + fw - 36, fy - 12, 24, 1.4, 0, -20],
      [fx + fw - 8, fy + fh - 10, 36, 0, 1, 30],
    ];
    P.forEach(([x, y, sz, bl, dp, rot], i) => {
      const d = document.createElement('div'); d.className = 'wpop';
      const tint = f.id === 'sky' ? '30,70,110' : '60,30,30', sh = dp === 2 ? `drop-shadow(6px 12px 9px rgba(${tint},.22))` : dp === 1 ? `drop-shadow(2px 4px 3px rgba(${tint},${f.id === 'sky' ? .2 : .3}))` : '';
      d.style.cssText = `position:absolute;left:${x - sz / 2}px;top:${y - sz / 2}px;width:${sz}px;height:${sz}px;transform:rotate(${rot}deg);filter:${bl ? `blur(${bl}px) ` : ''}${dp === 0 ? 'saturate(.85) brightness(.97)' : sh || 'none'};z-index:${dp === 0 ? 1 : 4}`;
      d.innerHTML = motif; d.dataset.k = dp === 2 ? 1 : dp === 1 ? 0.32 : -0.55;
      (dp === 0 ? mid : pop).append(d);
      if (dp === 0) frame.before(d);
      d.animate([{ opacity: 0, transform: `rotate(${rot - 25}deg) scale(.4)` }, { opacity: 1, transform: `rotate(${rot + 4}deg) scale(1.08)`, offset: .7 }, { opacity: 1, transform: `rotate(${rot}deg) scale(1)` }], { duration: 560, delay: 260 + i * 70, easing: SPRW, fill: 'backwards' });
    });
    mid.append(pop);
    // parallax: tilting the phone (or moving the pointer on a computer) slides each piece by its depth,
    // so the near blurred ones travel most, the ones on the frame a little, the far ones the other way
    const pcs = [...mid.querySelectorAll('.wpop')].filter(n => n.dataset.k), tgt = { x: 0, y: 0 }, cur = { x: 0, y: 0 }; let base = null, raf = 0;
    const onTilt = ev => { if (ev.gamma == null) return; if (!base) base = { g: ev.gamma, b: ev.beta }; tgt.x = Math.max(-1, Math.min(1, (ev.gamma - base.g) / 18)); tgt.y = Math.max(-1, Math.min(1, (ev.beta - base.b) / 18)); };
    const onPtr = ev => { if (ev.pointerType === 'touch') return; tgt.x = ev.clientX / innerWidth * 2 - 1; tgt.y = ev.clientY / innerHeight * 2 - 1; };
    const step = () => {
      if (!root.isConnected) { removeEventListener('deviceorientation', onTilt); removeEventListener('pointermove', onPtr); return; }
      cur.x += (tgt.x - cur.x) * 0.1; cur.y += (tgt.y - cur.y) * 0.1;
      for (const n of pcs) { const k = +n.dataset.k; n.style.translate = `${(cur.x * 16 * k).toFixed(2)}px ${(cur.y * 11 * k).toFixed(2)}px`; }
      raf = requestAnimationFrame(step);
    };
    addEventListener('deviceorientation', onTilt); addEventListener('pointermove', onPtr); raf = requestAnimationFrame(step);
    window.__winTilt = (x, y) => { tgt.x = x; tgt.y = y; };
  }
  // ---- the live camera, full screen and sharp: the frame sits in her room
  try {
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    if (!WV || WV.root !== root) { st.getTracks().forEach(t => t.stop()); return; }
    WV.stream = st; q('.wcam').srcObject = st; q('.wcam').play().catch(() => {});
  } catch (err) { console.warn('window camera', err); }
  const close = () => { winKill(); buzz(8); if (S.mode === 'preview') show('prevend'); else show('landing'); };
  const [snd, x] = root.querySelectorAll('.wcirc');
  x.onclick = close;
  snd.onclick = () => { buzz(6); e.win.unlock(); const m = e.win.setMuted(!e.win.muted); snd.style.opacity = m ? '.55' : ''; };
  snd.style.opacity = e.win.muted ? '.55' : '';
  // any tap in the window wakes the sound (phones hold it back until you touch the screen)
  root.addEventListener('pointerdown', () => { const r0 = e.win.unlock(); if (r0 && !r0.muted) snd.style.opacity = ''; }, { passive: true });
  e.win.unlock();
  if (reason === 'space') {
    const n = document.createElement('div'); n.className = 'wnote'; n.textContent = `Cosy space here. ${me === 'You' ? 'You pop' : me + '’s popping'} in instead.`;
    n.style.top = (q('.wtop').clientHeight + fy + B + 14) + 'px'; n.style.maxWidth = (hw - 28) + 'px'; root.append(n);
    n.animate([{ opacity: 0, transform: 'translate(-50%,-10px)' }, { opacity: 1, transform: 'translate(-50%,2px)', offset: .7 }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 520, easing: OUTW, fill: 'forwards' });
    setTimeout(() => { if (n.isConnected) n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).onfinish = () => n.remove(); }, 4200);
  }
  // ---- the person, in the window
  let done = false;
  const started = await e.win.start({ host: q('.wcv'), w: hw, h: holeH, onEnd: () => { if (!done) ended(); } });
  if (!started) { winKill(); toast('This phone can’t put them in your room, so here they are on screen.', 4000); setTimeout(watch, 800); return; }
  const cap = q('.wcap');
  // ---- under the frame: the envelope (or, with nothing in it, Done)
  const ew = 116, eh = ew * 170 / 260, ex = (mw - ew) / 2, ey = fy + fh + 12 - mh; // envelope sits just under the frame, clear of the caption
  let envBtn = null, tapLbl = null;
  const btn = (t, top) => { const b = document.createElement('button'); b.className = 'wbtn'; b.textContent = t; b.style.top = top + 'px'; bot.append(b); b.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(-2px)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 480, easing: OUTW, fill: 'backwards' }); return b; };
  if (hasGift) {
    envBtn = document.createElement('button'); envBtn.className = 'wenv'; envBtn.setAttribute('aria-label', 'Open your gift');
    envBtn.style.cssText = `left:${ex}px;top:${ey}px;width:${ew}px;height:${eh}px`;
    envBtn.innerHTML = envSvg(ew, false).back; bot.append(envBtn);
    tapLbl = document.createElement('div'); tapLbl.className = 'wtap'; tapLbl.textContent = 'Tap to open your gift'; tapLbl.style.top = (ey + eh + 14) + 'px'; bot.append(tapLbl);
    envBtn.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'translateY(-3px)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 650, delay: 250, easing: OUTW, fill: 'backwards' });
    envBtn.onclick = openIt;
  }
  function ended() {
    done = true;
    if (hasGift) { if (envBtn && !WV.opened) { envBtn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)', offset: .4 }, { transform: 'scale(1)' }], { duration: 560, easing: SPRW }); buzz([10, 50, 10]); } return; }
    const b = btn('Done', 20); b.onclick = () => finish();
    const again = document.createElement('button'); again.className = 'wlink'; again.textContent = 'Watch again'; again.style.top = '84px'; bot.append(again);
    again.onclick = () => { buzz(6); done = false; b.remove(); again.remove(); e.win.replay(); };
  }
  const finish = () => { const r = WV && WV.root; if (WV && WV.stream) WV.stream.getTracks().forEach(t => t.stop()); if (r) r.remove(); WV = null; e.win.thanks(); };
  // ---- tapping the envelope: the person steps back, the envelope opens, the gift card rises into the window
  function openIt() {
    if (WV.opened) return; WV.opened = true; buzz(10);
    e.video.pause(); done = true;
    const cv = e.win.canvas; if (cv) cv.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' });
    tapLbl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
    const o = envSvg(ew, true);
    envBtn.remove();
    const mk = (html, z) => { const d = document.createElement('div'); d.style.cssText = `position:absolute;left:${ex}px;top:${ey}px;width:${ew}px;height:${eh}px;z-index:${z};pointer-events:none`; d.innerHTML = html; bot.append(d); return d; };
    const back = mk(o.back, 1), front = mk(o.front, 3);
    // the card travels in screen space, from inside the envelope up into the middle of the window
    const top0 = q('.wtop').clientHeight, gw = Math.min(hw * 0.86, 300), gh = gw * 124 / 204, g = giftEl(gw);
    const gx = (mw - gw) / 2, gy1 = top0 + fy + B + (holeH - gh) / 2, gy0 = top0 + mh + ey + eh * 0.3;
    g.style.left = gx + 'px'; g.style.top = gy1 + 'px'; g.style.zIndex = 25;
    // starts tucked behind the envelope front, so it comes out of it
    const clip = document.createElement('div'); clip.style.cssText = 'position:absolute;inset:0;z-index:25;pointer-events:none'; clip.append(g); root.append(clip);
    bot.style.zIndex = 26; front.style.zIndex = 30;
    const dy = gy0 - gy1, s0 = (ew - 20) / gw;
    // one smooth rise (0.65 s), 16px past its spot, then two soft damped bounces (+5, -2, rest; 0.8 s)
    const sm = 'cubic-bezier(.4,0,.6,1)';
    g.animate([
      { transform: `translateY(${dy}px) scale(${s0})`, opacity: 0, offset: 0, easing: 'linear' },
      { transform: `translateY(${dy}px) scale(${s0})`, opacity: 1, offset: .03, easing: 'cubic-bezier(.2,.85,.35,1)' },
      { transform: 'translateY(-16px) scale(1)', opacity: 1, offset: .448, easing: sm },
      { transform: 'translateY(5px) scale(1)', opacity: 1, offset: .632, easing: sm },
      { transform: 'translateY(-2px) scale(1)', opacity: 1, offset: .816, easing: sm },
      { transform: 'none', opacity: 1, offset: 1 }], { duration: 1450, delay: 300, fill: 'both' })
      .onfinish = () => { bot.style.zIndex = ''; };
    // once the card is out, the envelope steps away and the button takes its place
    [back, front].forEach(n => n.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(16px) scale(.94)' }], { duration: 420, delay: 1500, easing: 'cubic-bezier(.3,0,.8,.15)', fill: 'forwards' }));
    cap.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, delay: 300, fill: 'forwards' }).onfinish = () => {
      cap.querySelector('b').textContent = giftHead; if (giftSub) { const sp = document.createElement('span'); sp.textContent = giftSub; sp.style.fontStyle = 'italic'; cap.append(sp); }
      cap.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, fill: 'forwards' });
    };
    const b = btn('See my gift', fy + fh + 24 - mh); b.getAnimations().forEach(a => { a.effect.updateTiming({ delay: 1800 }); });
    b.onclick = () => seeGift(g, b);
  }
  // "See my gift": the card glides up to where the gift sheet keeps it, and the sheet rises under it
  function seeGift(g, b) {
    buzz(8); e.winGift(); b.disabled = true;
    [frame, b, q('.wtop'), ...mid.querySelectorAll('.wpop')].forEach(n => n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' })); q('.wtop').style.pointerEvents = 'none';
    const gp = document.createElement('div'); gp.className = 'wgp'; root.append(gp);
    const r = mount(gp, 'open'); fill(r); arCommon(r); r.style.pointerEvents = 'auto';
    const pc = r.querySelector('.wOpCard'), pin = pc && pc.firstElementChild;
    let to = null;
    if (pc) { pc.style.animation = 'none'; const rc = pin.getBoundingClientRect(); to = rc; pc.style.animation = ''; pc.style.visibility = 'hidden'; }
    const env = r.querySelector('.wOpEnv'); if (env) env.style.visibility = 'hidden';
    const cap2 = r.querySelector('.wOpCap'), btn2 = r.querySelector('.wOpBtn'); [cap2, btn2].forEach(n => n && (n.style.visibility = 'hidden'));
    openGift(r); const sg = el(r, 'See my gift'); if (sg) sg.click();
    if (to) {
      const from = g.getBoundingClientRect(), k = to.width / from.width;
      g.parentElement.style.zIndex = 45;
      g.getAnimations().forEach(a => a.cancel());
      g.style.transformOrigin = '0 0';
      g.animate([{ transform: 'none' }, { transform: `translate(${to.left - from.left}px,${to.top - from.top}px) scale(${k})` }], { duration: 700, easing: OUTW, fill: 'forwards' });
    }
  }
}

function moreSheet() {
  const c = document.createElement('div'); c.className = 'uimore';
  // the person opening it never has to size or move anyone: that's all automatic
  c.innerHTML = (S.mode === 'recv' ? '' : '<button type="button" data-b="bMove">Move them</button><button type="button" data-b="size">Change their size</button>') + '<button type="button" data-b="bSound">Sound on or off</button>';
  const s = sheet(arui, { title: 'More', content: c, no: 'Back to the room' });
  qa(c, 'button').forEach(b => b.onclick = () => { buzz(); s.close(); if (b.dataset.b === 'size') sizeSheet(arui, true); else $(b.dataset.b).click(); });
}
// start watching the AR overlay whenever a session starts
new MutationObserver(() => { if (ov.style.display === 'block' && !arTimer) { arTimer = setInterval(arTick, 150); arTick(); } }).observe(ov, { attributes: true, attributeFilter: ['style', 'class'] });

// ---------- start ----------
// If the engine didn't load, say so instead of showing a blank page
if (!window.ENG) {
  stage.hidden = false; stage.style.background = '#FFFCF8';
  stage.innerHTML = '<div style="padding:24px;font:700 18px/1.4 DM Sans,system-ui,sans-serif;color:#2B1A3A;text-align:center">Something didn’t load.<br>Close this tab and open the link again.</div>';
  throw new Error('engine missing');
}
const G = E().G;
if (G.join) document.body.classList.remove('nui');
else if (G.recv) {
  S.mode = 'recv'; S.recvLoading = true; show('launch');
  // the engine reports a failed load on its old button
  new MutationObserver(() => { const t = $('oOpen').textContent; if (S.recvLoading && /Try again|expired|Not quite/i.test(t)) { S.recvMsg = t; toast(t === 'Try again' ? 'We couldn’t open it just now. Tap to try again.' : t, 8000); stage.onclick = () => location.reload(); } }).observe($('oOpen'), { childList: true, characterData: true, subtree: true });
} else {
  show('launch');
  setTimeout(() => { if (S.key === 'launch') show('welcome'); }, 1400);
}
// for the automated checks
window.__ui = { winView, arShow, makeCoverCard, show, S, words, arShow, sizeSheet, nameSheet, toast, WALK };
