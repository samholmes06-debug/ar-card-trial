// dottio test app: every page is a mock-up page from the screens canvas, copied as is
// (ui/screens.js, made by ui/gen/build.py). This file only puts in the real names, numbers
// and video, and wires the buttons to the engine in app.js (window.ENG): camera, recording,
// cut-out, sizing, AR and sending. Nothing from the old prototype's screens is shown.
import { SCREENS } from './screens.js?v=82';
import { SAY } from '../place.js?v=82';

const VER = 'v82';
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
  return H >= 844 ? { k, H } : { k: h / 844, H: 844 };
}
function fitArt(a) {
  const f = fitOf(); if (!f) { requestAnimationFrame(() => fitArt(a)); return; }
  a.style.transform = `scale(${f.k})`; a.style.height = f.H + 'px';
  const r = a.firstElementChild; if (r) r.style.height = f.H + 'px';
}
function fitAll() { document.querySelectorAll('.art').forEach(fitArt); }
addEventListener('resize', fitAll);
if (window.visualViewport) visualViewport.addEventListener('resize', fitAll);
addEventListener('pageshow', fitAll);
function mount(host, key) {
  host.innerHTML = `<div class="art">${SCREENS[key]}</div>`;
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
const HEADS = { mothersday: 'Happy Mother’s day', fathersday: 'Happy Father’s day', anniversary: 'Happy anniversary', getwell: 'Get well soon', bigbirthday: 'Happy birthday', treat: 'A little treat for you', toughweek: 'Thinking of you' };
const GW = { coffee: ['coffee', 'coffee places', 'Coffee place', 'Coffee’s on me'], flowers: ['flowers', 'florists', 'Florist', 'Flowers are on me'], spa: ['spa day', 'spas', 'Spa', 'Spa day’s on me'], dinner: ['dinner', 'restaurants', 'Restaurant', 'Dinner’s on me'] };
const OCC_BY_NAME = { 'Mother’s day': 'mothersday', 'Father’s day': 'fathersday', 'Birthday': 'birthday', 'Thank you': 'thanks', 'New baby': 'newbaby', 'Anniversary': 'anniversary', 'Get well soon': 'getwell', 'Wedding': 'wedding', 'Christmas': 'christmas', 'Big birthday': 'bigbirthday', 'New home': 'newhome', 'Just a treat': 'treat', 'Tough week': 'toughweek', 'Just because': 'justbecause' };
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
function words() {
  const e = E(), st = e.st;
  const has = !!(st.gift && st.gift !== 'none' && GW[st.gift]);
  const g = has ? st.gift : 'coffee';
  const amtN = has ? +st.amt || 10 : 10;
  const who = $('who').value.trim(), me = $('fname').value.trim();
  const tr = e.trim, dur = tr && e.video ? tr.tout - tr.tin : (S.dur || 0);
  return {
    has, g, gw: GW[g], amtN, amt: '£' + amtN, who, me, W: who || 'them', M: me || 'Someone',
    occ: (e.OCC[st.occ] && e.OCC[st.occ].name) || '', head: HEADS[st.occ] || e.HEAD[st.occ] || 'Hello',
    note: $('gnote').value.trim(), dur: dur ? mmss(dur) : '0:00',
  };
}
const money = n => '£' + n.toFixed(2);
function useBy(long) { const d = new Date(); d.setFullYear(d.getFullYear() + 1); return d.toLocaleDateString('en-GB', long ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }); }
function fill(root) {
  const w = words(), e = E(), p = pro(w.who);
  const total = w.has ? w.amtN + e.GIFT_FEE : e.PRICE;
  const time = new Date().toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(' ', '');
  const pairs = [
    ['Happy Mother’s day Mum, open this somewhere with a bit of floor x', `${w.head} ${w.W}, open this somewhere with a bit of floor x`],
    ['Sam, Jess and Dad have something', `${w.M} has something`], ['Sam, Jess and Dad sent', `${w.M} sent`], ['Sam, Jess and Dad', w.M],
    ['Jess and Dad', 'Just you'], ['Sun 11 May, 8am', 'Not set'], ['Sam · 1 of 3', `${w.M} · ${w.occ}`],
    ['For Mum · Mother’s day', [w.who ? 'For ' + w.who : '', w.occ].filter(Boolean).join(' · ')],
    ['Mother’s day · 8:14am', `${w.occ} · ${time}`], ['Sam · Mother’s day', `${w.M} · ${w.occ}`],
    ['use by 11 Nov 2027', 'use by ' + useBy(true)], ['use by 11 Nov', 'use by ' + useBy(false)],
    ['[PRICE]', w.has ? 'Included' : money(e.PRICE)], ['[FEE]', money(e.GIFT_FEE)], ['[TOTAL]', money(total)], ['[GIFT-CODE]', e.giftCode || 'DEMO-0000'],
    ['Life size · 0:24', `Life size · ${w.dur}`],
  ];
  if (w.has) pairs.push(
    ['Add the coffee · £12.99', `Add the ${w.gw[0]} · ${money(w.amtN + e.GIFT_FEE)}`],
    ['£10 to spend', `${w.amt} to spend`], ['£10.00', money(w.amtN)],
    ['£10 COFFEE FOR MUM', `${w.amt} ${w.gw[0]} for ${w.W}`.toUpperCase()],
    ['£10 coffee', `${w.amt} ${w.gw[0]}`], ['To spend on coffee', e.GIFT_FOR[w.g] || 'To spend on ' + w.gw[0]],
    ['lots of coffee places', 'lots of ' + w.gw[1]], ['Where your coffee works', `Where your ${w.gw[0]} works`],
    ['Search coffee places', 'Search ' + w.gw[1]], ['Coffee place', w.gw[2]], ['Coffee’s on me', w.gw[3]],
    [/£10(?![.\d])/g, w.amt]);
  // the occasion tiles on Who's it for? keep their own names
  if (root.dataset.key !== 'q3fjy3') pairs.push(['Mother’s day', w.occ]);
  pairs.push([/\bMum\b/g, w.W], [/\bSam\b/g, w.M]);
  if (p === 'he') pairs.push([/\bShe\b/g, 'He'], [/\bshe\b/g, 'he'], [/\bher\b/g, 'his']);
  if (p === 'they') pairs.push([/\bshe knows\b/g, 'they know'], [/\bShe opens\b/g, 'They open'], [/\bshe opens\b/g, 'they open'], [/\bShe\b/g, 'They'], [/\bshe\b/g, 'they'], [/\bher\b/g, 'their']);
  swapText(root, pairs);
  // the sender's initial on the little round avatars
  qa(root, 'span,div').forEach(x => { if (x.childElementCount === 0 && x.textContent === 'S') x.textContent = (w.M[0] || 'S').toUpperCase(); });
  if (w.has) qa(root, 'img[src="ui/img/g-coffee.svg"]').forEach(i => { i.src = `ui/img/g-${w.g}.svg`; });
}
// photo slots in the mock-ups were stand-ins: the camera, the room or a still of the video
function photos(root, how) {
  qa(root, 'img[data-photo]').forEach(i => {
    if (how === 'still' && S.still) { i.src = S.still; i.style.objectPosition = '50% 35%'; i.removeAttribute('data-photo'); }
    else i.remove();
  });
}

// ---------- state ----------
const S = { key: '', mode: 'send', still: '', dur: 0, blob: null, mirror: false, prep: 'idle', prepErr: '', afterName: null, sent: false, watchNext: false, askedSize: false };
window.UI = {};

function show(key) {
  stopRevVideo();
  S.key = key; stage.hidden = false;
  const root = mount(stage, key);
  fill(root);
  photos(root, 'still');
  stage.style.background = getComputedStyle(root).backgroundColor; barColour(stage.style.background);
  (WIRE[key] || (() => {}))(root);
  if (key === 'qg1sva' || key === 'yl1v6k') verTag(root);
  return root;
}
function verTag(root) {
  const v = document.createElement('div'); v.className = 'uiver';
  v.textContent = VER + (FREE ? ' · free test mode' : '');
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
  const show_ = () => { const cm = +r.value, tin = Math.round(cm / 2.54); b.textContent = `${cm} cm · ${Math.floor(tin / 12)} ft ${tin % 12} in`; };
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
function redraw() { if (S.key && stage.hidden === false) show(S.key); }

// ---------- sender ----------
const WIRE = {};
WIRE.yl1v6k = () => {};
WIRE.qg1sva = r => {
  on(r, 'Let’s get started', () => show('q3fjy3'));
  on(r, 'See how it works', () => show('c7ucrw'));
  on(r, 'Sign in', () => toast('Signing in comes later. You don’t need it to test.'));
};
WIRE.c7ucrw = r => { on(r, 'Back', () => show('qg1sva')); on(r, 'Let’s make one', () => show('q3fjy3')); };
WIRE.q3fjy3 = r => {
  const e = E(), st = e.st;
  const inp = r.querySelector('input'); inp.value = $('who').value.trim() || 'Mum'; $('who').value = inp.value;
  inp.addEventListener('focus', () => inp.select());
  const tip = txtHas(r, 'It sets the envelope');
  inp.addEventListener('input', () => { $('who').value = inp.value; if (tip) tip.textContent = `It sets the envelope and card ${inp.value.trim() || 'they'} open${pro(inp.value) === 'they' ? '' : 's'}.`; });
  inp.dispatchEvent(new Event('input'));
  const pick = async () => {
    if (!('contacts' in navigator) || !navigator.contacts.select) { toast('This phone doesn’t let websites open your contacts. Type their name instead.'); return; }
    try { const [c] = await navigator.contacts.select(['name'], { multiple: false }); const n = c && c.name && c.name[0]; if (n) { inp.value = n.split(/\s+/)[0]; inp.dispatchEvent(new Event('input')); } } catch {}
  };
  qa(r, 'button').filter(b => /Pick from contacts/.test(b.getAttribute('aria-label') || T(b))).forEach(b => on(r, b, pick));
  // occasion tiles: the chosen one gets the coral edge and the tick
  const tiles = qa(r, 'button[aria-pressed]'), first = tiles.find(t => t.getAttribute('aria-pressed') === 'true');
  const tick = first && first.querySelector(':scope > div'), edge = first && first.style.borderColor;
  const sel = t => tiles.forEach(x => { const y = x === t; x.setAttribute('aria-pressed', y); x.style.borderColor = y ? edge : 'transparent'; if (y && tick) x.prepend(tick); });
  if (!OCC_BY_NAME_KEY(st.occ)) st.occ = 'mothersday';
  sel(tiles.find(t => OCC_BY_NAME[T(t)] === st.occ) || first);
  tiles.forEach(t => on(r, t, () => { st.occ = OCC_BY_NAME[T(t)] || st.occ; sel(t); }));
  on(r, 'Back', () => show('qg1sva'));
  on(r, 'Next: record your message', () => { if (!inp.value.trim()) { inp.focus(); toast('Who’s it for? Add their name first.'); return; } $('who').value = inp.value.trim(); show('lckmo2'); });
};
const OCC_BY_NAME_KEY = k => Object.values(OCC_BY_NAME).includes(k);
WIRE.lckmo2 = r => {
  on(r, 'Back', () => show('q3fjy3'));
  on(r, 'Turn on camera and mic', () => openCamera());
  on(r, 'Upload a video instead', () => $('uipick').click());
};

// ---------- camera: dottio's own camera screen (Sam chose this design, 17 Dec) ----------
// Same header and step bar as the screens around it, the camera in a rounded window on
// the cream page, and every control on a solid deck underneath, never over your face.
const cap = $('cap'), camui = $('camui'), cv = $('cv');
let camState = '', camT0 = 0, camTimer = 0, idea = null, ideaPage = 0, CV = null;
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
  tick: '<path d="M6 12.5l4 4 8-9"/>',
};
const svg = (n, sz = 24, c = '#2B1A3A', w = 2) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
// ways in, written for who it's for and the occasion. A start, never a script.
function ideaList() {
  const w = words(), W = w.who || 'Hey', o = E().st.occ;
  const first = {
    birthday: ['A birthday wish', `Happy birthday, ${W}! This year I really hope…`, 'gift'],
    bigbirthday: ['A big birthday wish', `Happy birthday, ${W}! I can’t believe it’s…`, 'gift'],
    mothersday: ['Why she’s the best', `${W}, I just wanted to say thank you for…`, 'heart'],
    fathersday: ['Why he’s the best', `${W}, I just wanted to say thank you for…`, 'heart'],
    christmas: ['A Christmas memory', `Do you remember the Christmas when…`, 'gift'],
    newbaby: ['Hello to the baby', `Hello, little one! I can’t wait to…`, 'smile'],
    wedding: ['A wish for you both', `I knew you two were right together when…`, 'heart'],
    anniversary: ['A wish for you both', `I knew you two were right together when…`, 'heart'],
    getwell: ['Something to lift them', `${W}, I’m thinking of you, and I wanted to say…`, 'smile'],
    toughweek: ['Something to lift them', `${W}, I know it’s been a hard week, so…`, 'smile'],
    thanks: ['Say what they did', `${W}, thank you so much for…`, 'heart'],
    newhome: ['Their new place', `Congratulations on the new place! I can’t wait to…`, 'smile'],
  }[o];
  const L = [
    ['A memory you share', `${W}, I keep thinking about the time we…`, 'heart'],
    ['Why you wish you were there', `If I could be with you today, I’d…`, 'clock'],
    ['Something to look forward to', `Next time I see you, we’re going to…`, 'arrow'],
    ['What you love about them', `The thing I love most about you is…`, 'heart'],
    ['A bit of your news', `Guess what happened this week…`, 'chat'],
    ['Something you never say', `I don’t say it enough, but…`, 'smile'],
  ];
  if (first) L.unshift(first);
  return L;
}
const PASTEL = ['#FBE8EC', '#E3F3FB', '#FEF3D6', '#E4F3E9', '#EFE7F7'];
function openCamera() {
  stage.hidden = true; camState = '';
  try { localStorage.setItem('arcard-ok', '1'); } catch {}
  if (window.CNT == null) window.CNT = 5;
  E().openFilm();
  buildCam();
  clearInterval(camTimer); camTimer = setInterval(camTick, 120); camTick();
}
function camReset() { clearInterval(camTimer); camui.innerHTML = ''; CV = null; cv.style.cssText = ''; }
UI.camClosed = () => { camReset(); show('lckmo2'); };
function buildCam() {
  camui.innerHTML = `<div class="art"><div class="cv2">
    <div class="cv2-hd"><button type="button" class="cv2-back" aria-label="Back">${svg('back', 22, '#2B1A3A', 2.2)}</button>
      <div class="cv2-prog"><div class="cv2-bars"><i class="on"></i><i></i><i></i></div><small>Step 1 of 3 · Record</small></div></div>
    <div class="cv2-vf"><i class="cr a"></i><i class="cr b"></i><i class="cr c"></i><i class="cr d"></i>
      <button type="button" class="cv2-chip" hidden></button>
      <div class="cv2-big" hidden><small>START WITH</small><p></p></div>
      <div class="cv2-num" hidden></div>
      <div class="cv2-pill" role="status"><span class="dot"></span><span class="t"></span></div></div>
    <div class="cv2-deck">
      <div class="cv2-ready"><div class="cv2-seg" role="radiogroup" aria-label="Who's being filmed"><button type="button" data-m="self">Me</button><button type="button" data-m="helper">Someone else</button></div>
        <div class="cv2-row"><button type="button" class="cv2-tool t-timer"><span class="ic">${svg('timer')}<b class="badge"></b></span>Timer</button>
          <button type="button" class="cv2-shut" aria-label="Start recording"><i></i></button>
          <button type="button" class="cv2-tool t-idea"><span class="ic">${svg('spark')}</span>Ideas</button></div></div>
      <div class="cv2-count" hidden><p></p><button type="button" class="cv2-cancel">Cancel</button></div>
      <div class="cv2-rec" hidden><div class="cv2-recbar"><span class="now">0:00</span><div class="track"><i></i></div><span class="max">0:30</span></div>
        <button type="button" class="cv2-shut stop" aria-label="Stop recording"><i></i></button></div>
    </div></div></div>`;
  const art = camui.firstElementChild, r = art.firstElementChild; fitArt(art);
  const q = s => r.querySelector(s);
  CV = { r, vf: q('.cv2-vf'), pill: q('.cv2-pill'), chip: q('.cv2-chip'), big: q('.cv2-big'), num: q('.cv2-num'), ready: q('.cv2-ready'), count: q('.cv2-count'), rec: q('.cv2-rec'), seg: q('.cv2-seg'), timer: q('.t-timer'), ideaB: q('.t-idea'), back: q('.cv2-back') };
  CV.back.onclick = () => { if (!cap.classList.contains('rec')) $('cClose').click(); };
  qa(r, '.cv2-shut').forEach(b => b.onclick = () => $('shut').click());
  q('.cv2-cancel').onclick = () => $('shut').click();
  qa(CV.seg, 'button').forEach(b => b.onclick = () => { if (E().filmMode === b.dataset.m) return; const m = $('cmode').querySelector(`[data-m="${b.dataset.m}"]`); if (m) m.click(); buzz(6); setTimeout(syncCam, 80); });
  CV.timer.onclick = timerSheet;
  CV.ideaB.onclick = ideaSheet;
  CV.chip.onclick = () => { idea = null; buzz(6); syncCam(); };
  syncCam();
}
// the live camera sits exactly in the window. What you see is what's recorded.
function placeVid() {
  if (!CV) return;
  const f = fitOf(), k = f ? f.k : 1;
  // the window takes the camera's own shape, so nothing it sees is cut off (head and feet
  // matter most). It is as big as the space between the header and the controls allows.
  if (cv.videoWidth && f) {
    const a = cv.videoWidth / cv.videoHeight, aH = f.H - 72 - 206, aW = 366;
    let w = Math.min(aW, aH * a), h = w / a;
    Object.assign(CV.vf.style, { left: (390 - w) / 2 + 'px', top: 72 + (aH - h) / 2 + 'px', width: w + 'px', height: h + 'px', right: 'auto', bottom: 'auto' });
  }
  const b = CV.vf.getBoundingClientRect();
  cv.style.cssText = `position:absolute;left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;inset:auto;border-radius:${30 * k}px;object-fit:cover;z-index:0`;
  cv.style.left = b.left + 'px'; cv.style.top = b.top + 'px';
}
addEventListener('resize', () => setTimeout(placeVid, 50));
function syncCam() {
  if (!CV) return;
  const e = E(), helper = e.filmMode === 'helper';
  qa(CV.seg, 'button').forEach(b => { const on = b.dataset.m === (helper ? 'helper' : 'self'); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  CV.timer.style.visibility = helper ? 'hidden' : '';
  CV.timer.querySelector('.badge').textContent = (window.CNT || 5) + 's';
  CV.ideaB.classList.toggle('sel', !!idea);
  CV.chip.hidden = !idea || camState !== 'ready';
  if (idea) CV.chip.innerHTML = `Starting with: ${idea[0].toLowerCase()} ${svg('x', 16)}`;
}
function camTick() {
  if (cap.style.display !== 'block' || !CV) return;
  const s = cap.classList.contains('rec') ? 'rec' : cap.classList.contains('cnt') ? 'cnt' : 'ready';
  if (s !== camState) { camState = s; camT0 = performance.now(); CV.r.dataset.s = s; CV.ready.hidden = s !== 'ready'; CV.count.hidden = s !== 'cnt'; CV.rec.hidden = s !== 'rec'; CV.back.style.opacity = s === 'rec' ? '.35' : ''; syncCam(); }
  placeVid();
  updateCam();
}
// engine flags, in plain words
function flagWords(t, helper) {
  if (!t) return '';
  if (/feet/i.test(t)) return helper ? 'Step back so their feet are in' : 'Step back so your feet are in';
  if (/head/i.test(t)) return helper ? 'Tilt up so their head is in' : 'Step back so your head is in';
  if (/edge/i.test(t)) return helper ? 'Keep them in the middle' : 'Move to the middle';
  return t;
}
function setPill(text, tone) {
  CV.pill.hidden = !text; if (!text) return;
  CV.pill.querySelector('.t').textContent = text; CV.pill.dataset.tone = tone || 'wait';
}
function updateCam() {
  const e = E(), helper = e.filmMode === 'helper';
  const ins = cap.classList.contains('inshot'), flag = cap.classList.contains('flag') ? flagWords($('cwarn').textContent, helper) : '';
  if (camState === 'ready') {
    CV.big.hidden = true; CV.num.hidden = true;
    if (flag) setPill(flag, 'wait');
    else if (ins) setPill(helper ? 'They’re all in. Tap record' : 'You’re all in', 'ok');
    else setPill(helper ? 'Get them head to toe, then tap record' : 'Prop me up, then step back', 'wait');
  }
  if (camState === 'cnt') {
    const n = $('cnum').textContent || '';
    CV.num.hidden = !n; CV.num.innerHTML = n ? `${n}<em>.</em>` : '';
    CV.big.hidden = !idea; if (idea) CV.big.querySelector('p').textContent = idea[1];
    CV.count.querySelector('p').textContent = n ? `Recording starts in ${n}` : 'Get ready';
    if (flag) setPill(flag, 'wait'); else setPill(ins ? (helper ? 'They’re all in' : 'You’re all in') : (helper ? 'Get them head to toe' : 'Walk into place, head to toe'), ins ? 'ok' : 'wait');
  }
  if (camState === 'rec') {
    CV.big.hidden = true; CV.num.hidden = true;
    const s = Math.min(30, (performance.now() - camT0) / 1000);
    CV.rec.querySelector('.now').textContent = mmss(s);
    CV.rec.querySelector('.track i').style.width = (s / 30 * 100) + '%';
    if (flag) setPill(flag, 'flag'); else setPill('Recording', 'rec');
  }
}
function timerSheet() {
  buzz(6);
  const c = document.createElement('div'); c.className = 'cv2-opts';
  const draw = () => {
    const v = window.SOUND !== false;
    c.innerHTML = `<div class="cv2-seg wide" role="radiogroup" aria-label="Countdown">${[5, 10].map(n => `<button type="button" data-n="${n}" class="${(window.CNT || 5) === n ? 'on' : ''}">${n} seconds</button>`).join('')}</div>
      <button type="button" class="cv2-switch" role="switch" aria-checked="${v}"><span><b>Count me in out loud</b><small>So you know when to start, even from across the room.</small></span><i></i></button>`;
    qa(c, '[data-n]').forEach(b => b.onclick = () => { window.CNT = +b.dataset.n; buzz(6); draw(); syncCam(); });
    c.querySelector('.cv2-switch').onclick = () => { E().setVoice(window.SOUND === false); buzz(6); draw(); };
  };
  draw();
  sheet(camui, { title: 'Time to get into place', body: 'How long before recording starts once you tap.', content: c, yes: 'Done' });
}
function ideaSheet() {
  buzz(6);
  const L = ideaList(), w = words();
  let pick = idea ? L.findIndex(x => x[1] === idea[1]) : -1;
  const c = document.createElement('div'); c.className = 'cv2-ideas';
  const draw = () => {
    const start = (ideaPage * 3) % L.length, page = [0, 1, 2].map(i => (start + i) % L.length);
    if (!page.includes(pick)) pick = page[0];
    c.innerHTML = page.map((i, j) => `<button type="button" class="cv2-idea${i === pick ? ' sel' : ''}" data-i="${i}" style="background:${PASTEL[(start + j) % PASTEL.length]}"><span class="ii">${svg(L[i][2], 20)}</span><span class="tx"><b>${L[i][0]}</b><span>“${L[i][1]}”</span></span><span class="tk">${svg('tick', 14, '#fff', 3)}</span></button>`).join('') + `<button type="button" class="cv2-more">Show me different ones</button>`;
    qa(c, '.cv2-idea').forEach(b => b.onclick = () => { pick = +b.dataset.i; buzz(6); draw(); });
    c.querySelector('.cv2-more').onclick = () => { ideaPage++; pick = -1; buzz(6); draw(); };
  };
  draw();
  sheet(camui, { title: 'Not sure what to say', q: true, body: `Pick a way in${w.who ? ` for ${w.who}` : ''}. Then just talk, there’s no script.`, content: c, yes: 'Start with this', onYes: () => { idea = L[pick]; syncCam(); } });
}

// ---------- happy with this one? ----------
let revV = null;
function stopRevVideo() { if (revV) { revV.pause(); revV = null; } }
UI.review = (blob, dur, mirror) => {
  camReset();
  S.blob = blob; S.dur = dur || 0; S.mirror = !!mirror; S.prep = 'busy'; S.prepErr = ''; S.still = ''; S.askedSize = false;
  E().makeTwin(blob, dur);
  if (S.url) URL.revokeObjectURL(S.url);
  S.url = URL.createObjectURL(blob);
  grabStill(S.url, mirror);
  show('wdp2rt');
};
function grabStill(url, mirror) {
  const v = document.createElement('video'); Object.assign(v, { src: url, muted: true, playsInline: true });
  v.onloadeddata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 3); };
  v.onseeked = () => {
    const c = document.createElement('canvas'), k = Math.min(1, 480 / v.videoHeight); c.width = v.videoWidth * k; c.height = v.videoHeight * k;
    const x = c.getContext('2d'); if (mirror) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(v, 0, 0, c.width, c.height);
    S.still = c.toDataURL('image/jpeg', 0.8); if (!S.dur && isFinite(v.duration)) S.dur = v.duration;
    if (['rscs9n', '6cekde', 'oz27y0'].includes(S.key)) redraw();
  };
}
WIRE.wdp2rt = r => {
  const img = r.querySelector('img[data-photo]') || null;
  const box = qa(r, 'div').find(x => x.style.height === '500px');
  if (box && S.url) {
    box.innerHTML = '';
    const v = document.createElement('video'); v.src = S.url; v.playsInline = true; v.loop = true; v.setAttribute('playsinline', '');
    v.style.cssText = 'width:100%;height:100%;object-fit:cover;object-position:50% 40%' + (S.mirror ? ';transform:scaleX(-1)' : '');
    box.append(v); revV = v;
    const play = el(r, 'Play');
    const sync = () => { if (play) play.style.visibility = v.paused ? '' : 'hidden'; };
    v.onplay = v.onpause = sync;
    on(r, play, () => { v.muted = false; v.play().catch(() => {}); });
    v.onclick = () => { if (v.paused) v.play().catch(() => {}); else v.pause(); };
    v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
    sync();
  }
  const d = txt(r, '0:24'); if (d) d.textContent = S.dur ? mmss(S.dur) : '';
  // trimmed chip and the sizing row only once the clip is ready
  const chip = txtHas(r, 'trimmed · Undo'), chipBox = chip && chip.closest('div');
  const tr = E().trim, trimmed = S.prep === 'done' && E().video && tr && (tr.tin > 0.3 || tr.tout < E().video.dur - 0.3);
  if (chipBox) { chipBox.style.display = trimmed ? '' : 'none'; chipBox.onclick = () => { buzz(); E().untrim(); chipBox.style.display = 'none'; toast('Put back as recorded'); }; }
  const size = el(r, 'Sized automatically');
  if (size) {
    const b = size.querySelector('b,strong') || txt(size, 'Sized automatically'), sub = txtHas(size, 'Everyone in shot');
    const st = E().st;
    if (S.prep === 'busy') { if (b) b.textContent = 'Sizing you up…'; if (sub) sub.textContent = 'Working out how tall everyone is.'; }
    else if (S.prep === 'done' && !st.hAuto) { if (b) b.textContent = 'Set the height'; if (sub) sub.textContent = 'We couldn’t measure this one. Tap to set it.'; }
    on(r, size, () => sizeSheet(stage));
  }
  on(r, 'Back to camera', () => openCamera());
  on(r, 'Retake', () => openCamera());
  on(r, 'Use this one', () => { stopRevVideo(); show(E().st.gift === 'none' ? '6cekde' : 'mhi5sw'); });
  on(r, 'Try it in my room', () => preview());
};
UI.prepDone = (ok, err) => {
  S.prep = ok ? 'done' : 'fail'; S.prepErr = err || '';
  if (!ok) { if (!['q5vrb8'].includes(S.key) && S.key !== 'wdp2rt') toast('Your video needs another go'); if (S.key === 'wdp2rt' || S.key === 'q5vrb8') { if (S.key === 'q5vrb8') show('wdp2rt'); errSheet(S.prepErr); } return; }
  if (S.key === 'wdp2rt') { const t = revV && revV.currentTime; redraw(); if (revV && t) revV.currentTime = t; }
  if (S.key === 'q5vrb8') magicDone();
  if (S.waitPreview) { S.waitPreview = false; preview(); }
};
function preview() {
  if (S.prep === 'fail') { errSheet(S.prepErr); return; }
  if (!E().ready) { S.waitPreview = true; toast('Getting it ready. One moment…', 4000); return; }
  S.mode = 'preview'; S.back = S.key; stopRevVideo(); E().preview();
}

// ---------- pick a treat ----------
WIRE.mhi5sw = r => {
  const e = E(), st = e.st;
  if (st.gift === 'none' || !GW[st.gift]) st.gift = 'coffee';
  if (!e.AMTS[st.amt]) st.amt = 10;
  const gifts = ['Coffee', 'Flowers', 'Spa', 'Dinner'].map(n => el(r, n));
  const amts = ['£5', '£10', '£20'].map(n => el(r, n));
  let gi = 0, ai = 1;
  const setG = i => { choose(gifts[gi], gifts[i]); gi = i; };
  const setA = i => { choose(amts[ai], amts[i]); ai = i; };
  setG(['coffee', 'flowers', 'spa', 'dinner'].indexOf(st.gift)); setA([5, 10, 20].indexOf(+st.amt));
  // the card and the button follow the choice
  const big = r.querySelector('img[src^="ui/img/g-"]');
  const amtEl = qa(r, 'span').find(x => x.style.fontSize === '54px'), forEl = amtEl && amtEl.nextElementSibling;
  const fee = txtHas(r, 'to spend + '), add = el(r, 'Add the ');
  const upd = () => {
    const w = words();
    if (big) big.src = `ui/img/g-${w.g}.svg`;
    if (amtEl) amtEl.textContent = w.amt; if (forEl) forEl.textContent = e.GIFT_FOR[w.g];
    if (fee) fee.textContent = `${w.amt} to spend + ${money(e.GIFT_FEE)} gift fee`;
    if (add) add.lastChild.nodeValue = `Add the ${w.gw[0]} · ${money(w.amtN + e.GIFT_FEE)}`;
  };
  ['coffee', 'flowers', 'spa', 'dinner'].forEach((g, i) => on(r, gifts[i], () => { st.gift = g; setG(i); upd(); }));
  [5, 10, 20].forEach((a, i) => on(r, amts[i], () => { st.amt = a; setA(i); upd(); }));
  on(r, 'More', () => toast('More treats come with the gift card partner.'));
  on(r, 'Back', () => show('wdp2rt'));
  on(r, 'No gift this time', () => { st.gift = 'none'; show('6cekde'); });
  on(r, add, () => show('0xrcvy'));
  upd();
};
WIRE['0xrcvy'] = r => {
  const n = txtHas(r, 'Go and treat yourself x'), cnt = txt(r, '48 / 120');
  if (n) {
    const w = words();
    if (!$('gnote').value) $('gnote').value = `${w.head}, ${w.W}. Go and treat yourself x`;
    n.textContent = $('gnote').value; n.contentEditable = 'plaintext-only'; n.spellcheck = true; n.style.outline = 'none'; n.style.minHeight = '1.4em';
    const c = () => { if (n.textContent.length > 120) n.textContent = n.textContent.slice(0, 120); $('gnote').value = n.textContent; if (cnt) cnt.textContent = `${n.textContent.length} / 120`; };
    n.addEventListener('input', c); c();
    const box = n.parentElement; if (box) box.onclick = () => n.focus();
    qa(r, 'button').filter(b => /on me|Treat yourself/.test(T(b))).forEach(b => on(r, b, () => { n.textContent = (n.textContent.trim() ? n.textContent.trim() + ' ' : '') + T(b); c(); }));
  }
  on(r, 'Back', () => show('mhi5sw'));
  on(r, 'Change the gift', () => show('mhi5sw'));
  on(r, 'Next: anyone joining in?', () => show('rscs9n'));
};

// ---------- ready ----------
function readyCommon(r) {
  on(r, 'Try in my room', () => preview());
  const join = txtHas(r, 'Just you'); if (join) { const row = join.closest('div[style*="display: flex"]') || join.parentElement; row.style.cursor = 'pointer'; row.onclick = () => toast('Adding friends and family comes later.'); }
  const rem = txtHas(r, 'Not set'); if (rem) { const row = rem.closest('div[style*="display: flex"]') || rem.parentElement; row.onclick = () => toast('Reminders come later.'); }
}
WIRE.rscs9n = r => {
  readyCommon(r);
  on(r, 'Back', () => show('0xrcvy'));
  on(r, 'Change', () => show('mhi5sw'));
  on(r, 'Continue', () => toPay());
};
WIRE['6cekde'] = r => {
  readyCommon(r);
  on(r, 'Back', () => show('mhi5sw'));
  on(r, 'Add', () => { E().st.gift = 'coffee'; E().st.amt = 10; show('mhi5sw'); });
  on(r, 'Pay £2.99 and send', () => toPay());
};
function toPay() { if (!$('fname').value.trim()) { nameSheet(() => show('fq1l4v')); return; } show('fq1l4v'); }
WIRE.fq1l4v = r => {
  const w = words();
  if (!w.has) {
    [txtHas(r, `${w.amt} ${w.gw[0]} for`) || txtHas(r, 'coffee for'), txt(r, 'Gift service')].forEach(x => { const row = x && x.closest('div'); if (row) row.style.display = 'none'; });
    const t = txtHas(r, 'The gift is bought when you pay'); if (t) t.textContent = 'Prices to be confirmed.';
  }
  const pay = el(r, 'Pay with Apple Pay');
  if (pay && android) pay.lastChild.nodeValue = 'Pay with Google Pay';
  const sub = txtHas(r, 'Google Pay on Android'); if (sub) sub.textContent = 'Test only. Nothing is charged.';
  on(r, pay, () => { buzz([10, 40, 10]); show('q5vrb8'); });
  // tapping above the sheet goes back
  const back = r.firstElementChild; if (back) back.onclick = e => { if (e.target === back) show(w.has ? 'rscs9n' : '6cekde'); };
  const av = qa(r, 'span,div').find(x => x.childElementCount === 0 && x.textContent.length === 1 && x.textContent === (w.M[0] || '').toUpperCase());
  void av;
};
let magicT = 0;
WIRE.q5vrb8 = r => {
  const w = words();
  if (!w.has) { const im = r.querySelector('img[src$="loader.webp"]'); if (im) im.src = 'ui/img/loader-nogift.webp'; const g = txt(r, '✓ Gift'); if (g) g.style.display = 'none'; }
  clearTimeout(magicT); S.magicAt = performance.now();
  magicT = setTimeout(() => { if (S.prep === 'done') magicDone(); }, 2600);
};
function magicDone() { if (S.key !== 'q5vrb8') return; if (performance.now() - S.magicAt < 2500) return; show('oz27y0'); }
WIRE.oz27y0 = r => {
  const send = el(r, 'Send to ');
  on(r, send, async () => { S.sent = false; await E().sendCard(); });
  if (S.sent && send) send.lastChild.nodeValue = 'Send it again';
  on(r, 'Remind me', () => toast('Reminders come later.'));
  on(r, 'Close', () => show(words().has ? 'rscs9n' : '6cekde'));
};
UI.sent = () => { S.sent = true; if (S.key === 'oz27y0') redraw(); toast(`Sent. We’ll tell you when ${words().W} opens it.`, 3500); };

// upload a video instead of recording
const up = Object.assign(document.createElement('input'), { type: 'file', accept: 'video/*', id: 'uipick', hidden: true });
document.body.append(up);
up.onchange = () => { const f = up.files[0]; up.value = ''; if (f) UI.review(f, 0, false); };

// ---------- receiving ----------
WIRE.fbpm56 = r => {
  // one sender: one avatar
  const av = qa(r, 'span,div').filter(x => x.childElementCount === 0 && /^[A-Z]$/.test(x.textContent));
  av.slice(1).forEach(x => x.remove());
  const w = words();
  if (!w.who) { const f = txtHas(r, 'For '); if (f && !f.textContent.trim()) f.remove(); }
  const go = el(r, 'Turn on camera');
  if (S.recvLoading) { go.disabled = true; go.lastChild.nodeValue = S.recvMsg || 'Getting it ready…'; go.style.opacity = '.6'; }
  on(r, go, () => { if (S.recvLoading) { if (S.recvMsg) location.reload(); return; } stage.hidden = true; E().open(); });
  on(r, 'Watch without the camera', () => watch());
  if (S.mode === 'preview') {
    const x = document.createElement('button'); x.type = 'button'; x.className = 'uiback'; x.setAttribute('aria-label', 'Back'); x.innerHTML = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
    x.onclick = () => { S.mode = 'send'; show(S.back || 'rscs9n'); }; r.append(x);
  }
};
UI.recvOpen = () => { S.recvLoading = false; show('fbpm56'); };
UI.noAR = () => { toast('This phone can’t put them in your room, so here they are on screen.', 4000); setTimeout(watch, 800); };
UI.arEnded = () => { arStop(); if (S.watchNext) { S.watchNext = false; watch(); return; } show('fbpm56'); };
UI.thanks = () => { arStop(); const wv = $('watch'); wv.hidden = true; show('g6sajz'); };
WIRE.g6sajz = r => {
  const w = words(), e = E();
  if (!w.has) { const g = txtHas(r, 'coffee gift') || txtHas(r, ' gift'); const card = g && g.closest('div[style*="border-radius"]'); if (card) card.style.display = 'none'; }
  on(r, 'Copy', () => { navigator.clipboard && navigator.clipboard.writeText(e.giftCode || ''); toast('Code copied'); });
  on(r, 'Add to wallet', () => toast('Adding to your wallet comes later.'));
  on(r, 'Where to use it', () => { S.whereBack = 'g6sajz'; show('qigfmg'); });
  on(r, 'Say thank you', async () => { const t = `Thank you ${w.M}! I loved my dottio x`; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Copied. Paste it in a message.'); } } catch {} });
  on(r, 'Save the video', () => { const b = $('tSave'); if (b && !b.hidden) b.click(); else { const src = e.video && e.video.src; if (!src) return toast('Nothing to save yet.'); const a = Object.assign(document.createElement('a'), { href: src, download: 'dottio.webm' }); a.click(); } });
  on(r, 'Watch again', () => watch());
  on(r, 'Send one back', () => { location.href = location.pathname + '?v=82' + (FREE ? '&free=1' : ''); });
  on(r, 'Close', () => { if (S.mode === 'preview') { S.mode = 'send'; show(S.back || 'rscs9n'); } else show('fbpm56'); });
};
WIRE.qigfmg = r => {
  const back = () => S.whereBack === 'ar' ? arShow('h2bd78') : show(S.whereBack || 'g6sajz');
  on(r, 'Back', back); on(r, 'Back to my gift', back);
  const [a, b] = [el(r, 'Near me'), el(r, 'A to Z')];
  on(r, a, () => choose(b, a)); on(r, b, () => choose(a, b));
  const inp = r.querySelector('input'); if (inp) inp.readOnly = true;
};

// watch without the camera: the person plays on screen with the in-room controls
function watch() {
  stage.hidden = true; E().watch();
  const wv = $('watch'); wv.classList.add('uiw');
  wv.querySelectorAll('.art').forEach(x => x.remove());
  const host = document.createElement('div'); host.className = 'uihost'; wv.append(host);
  const r = mount(host, 'bjcb2b'); r.style.background = 'transparent'; photos(r); fill(r); arCommon(r, true); oneLine(r);
  const v = $('wv');
  on(r, 'Play again', () => { v.currentTime = 0; v.play().catch(() => {}); });
  on(r, 'Pause', () => { if (v.paused) v.play().catch(() => {}); else v.pause(); });
  on(r, 'Close', () => { v.pause(); wv.hidden = true; host.remove(); if (S.mode === 'preview') { S.mode = 'send'; show(S.back || 'rscs9n'); } else show('fbpm56'); });
  on(r, 'More', () => toast('Moving and resizing work in the room.'));
  clearInterval(S.wt); S.wt = setInterval(() => { if (wv.hidden) { clearInterval(S.wt); host.remove(); return; } progress(r, v); }, 200);
}

// ---------- in the room (inside the AR overlay, so it shows over the camera) ----------
const ov = $('ov'), arui = $('arui');
let arKey = '', arTimer = 0, arSub = '', hideProblemUntil = 0;
function arStop() { clearInterval(arTimer); arTimer = 0; arKey = ''; arui.innerHTML = ''; }
function arCommon(r, watching) {
  if (r.dataset.key !== 'qigfmg') r.style.background = 'transparent';
  photos(r);
  const q = txtHas(r, '“'); if (q && q.closest('span')) q.closest('span').style.display = 'none';   // no captions yet
  on(r, 'Captions', () => toast('Captions come later.'));
  if (!watching) {
    on(r, 'Close', () => E().exitAR());
    on(r, 'Play again', () => { unmute(); $('bAgain').click(); });
    on(r, 'Pause', () => { unmute(); E().pause(); });
    on(r, 'More', () => moreSheet());
    on(r, 'Watch without the camera', () => { S.watchNext = true; E().exitAR(); });
    on(r, 'Watch without camera', () => { S.watchNext = true; E().exitAR(); });
  }
}
const unmute = () => { const b = $('bUnmute'); if (b && !b.hidden) b.click(); };
function progress(r, v) {
  if (!v) return;
  const segs = r.querySelector('.uisegs'); if (!segs) return;
  const tr = E().trim, a = v === $('wv') ? 0 : (tr ? tr.tin : 0), b = v === $('wv') ? (v.duration || 1) : (tr ? tr.tout : v.duration || 1);
  segs.firstElementChild.firstElementChild.style.width = Math.max(0, Math.min(100, (v.currentTime - a) / (b - a) * 100)) + '%';
}
// one person: one progress line instead of three
function oneLine(r) {
  const segs = qa(r, 'div').find(x => x.childElementCount === 3 && [...x.children].every(c => c.childElementCount === 1 && !T(c)));
  if (segs) { segs.classList.add('uisegs'); [...segs.children].slice(1).forEach(c => c.remove()); segs.firstElementChild.firstElementChild.style.width = '0%'; }
}
function arShow(key) {
  arKey = key; const r = mount(arui, key); fill(r); arCommon(r);
  if (key === 'bjcb2b') oneLine(r);
  if (key === 'rlx1uc') {
    // the real envelope is on the floor in 3D, so the drawn one and its label go
    qa(r, 'div').filter(x => /perspective/.test(x.style.transform) || (x.style.top === '616px')).forEach(x => x.remove());
  }
  if (key === 'h2bd78') {
    const w = words(), n = txtHas(r, 'Go and treat yourself x');
    if (n) { if (w.note) n.textContent = w.note; else (n.closest('div[style*="border-radius"]') || n).style.display = 'none'; }
    on(r, 'Copy', () => { $('gCopy').click(); toast('Code copied'); });
    on(r, 'Show at the till', b => { const till = b.dataset.till !== '1'; b.dataset.till = till ? '1' : ''; b.lastChild.nodeValue = till ? 'Done' : 'Show at the till'; const c = txt(r, E().giftCode || 'DEMO-0000'); if (c) c.style.fontSize = till ? '30px' : ''; });
    on(r, 'Add to wallet', () => toast('Adding to your wallet comes later.'));
    const sw = txt(r, 'See where'); if (sw) on(r, sw, () => { S.whereBack = 'ar'; arShow('qigfmg'); });
    on(r, 'Back to the room', () => { $('gClose').click(); arKey = ''; });
    on(r, 'Close', () => { $('gClose').click(); arKey = ''; });
    if (!w.has) { const card = txtHas(r, 'To spend'); void card; }
  }
  if (key === 'qigfmg') WIRE.qigfmg(r);
  if (key === 'h2bd78' || key === 'qigfmg') r.style.pointerEvents = 'auto';   // full panels
  if (key === 'wr099c' || key === 'ubxmuq') arWords(r);
  return r;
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
function arWords(r) {
  const h = r.querySelector('h2'), p = h && h.nextElementSibling, me = words().M;
  if (arKey === 'ubxmuq') {
    const pr = problem() || [, 'Tilt your phone down a little', 'We need to see a bit of floor so Sam can stand on it. A clear patch about two steps away is perfect.'];
    arSub = pr[0];
    if (h) h.textContent = pr[1]; if (p) p.textContent = pr[2].replace(/\bSam\b/g, me);
    const again = el(r, 'Try again') || el(r, 'Put them here anyway');
    const any = !$('bAnyway').hidden;
    if (again) { again.textContent = any ? `Put ${me} here anyway` : 'Try again'; on(r, again, () => { if (!$('bAnyway').hidden) $('bAnyway').click(); else { hideProblemUntil = performance.now() + 4000; arKey = ''; } }); }
  } else {
    const t = $('tip').textContent.trim(); arSub = t;
    if (h && t && t !== SAY.look) { h.textContent = t.replace(/\.$/, ''); if (p) p.textContent = t === SAY.ok || t === SAY.find || t === SAY.edge ? `${me} is on the way. They’ll appear on the floor by themselves in a moment.` : ''; }
  }
}
function arTick() {
  if (ov.style.display !== 'block' && !document.querySelector('#ov.finding, #ov.playing, #ov.nudging')) return;
  stage.hidden = true;
  const gift = $('gcard').classList.contains('on');
  let k;
  if (arKey === 'qigfmg' && gift) k = 'qigfmg';
  else if (gift) k = 'h2bd78';
  else if (ov.classList.contains('nudging') && !ov.classList.contains('playing')) k = 'rlx1uc';
  else if (ov.classList.contains('playing')) k = 'bjcb2b';
  else if (ov.classList.contains('finding')) k = problem() && performance.now() > hideProblemUntil ? 'ubxmuq' : 'wr099c';
  else k = ov.classList.contains('nudging') ? 'rlx1uc' : 'bjcb2b';
  if (k !== arKey) arShow(k);
  else if ((k === 'wr099c' || k === 'ubxmuq') && ($('tip').textContent.trim() !== arSub)) arShow(k);
  if (k === 'bjcb2b') progress(arui.querySelector('.art > div'), E().video);
}
UI.gift = () => { arTick(); };
function moreSheet() {
  const c = document.createElement('div'); c.className = 'uimore';
  c.innerHTML = '<button type="button" data-b="bMove">Move them</button><button type="button" data-b="size">Change their size</button><button type="button" data-b="bSound">Sound on or off</button>';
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
  S.mode = 'recv'; S.recvLoading = true; show('yl1v6k');
  // the engine reports a failed load on its old button
  new MutationObserver(() => { const t = $('oOpen').textContent; if (S.recvLoading && /Try again|expired|Not quite/i.test(t)) { S.recvMsg = t; toast(t === 'Try again' ? 'We couldn’t open it just now. Tap to try again.' : t, 8000); stage.onclick = () => location.reload(); } }).observe($('oOpen'), { childList: true, characterData: true, subtree: true });
} else {
  show('yl1v6k');
  setTimeout(() => { if (S.key === 'yl1v6k') show('qg1sva'); }, 1400);
}
// for the automated checks
window.__ui = { show, S, words, arShow, sizeSheet, nameSheet, toast };
