// dottio test app: every page is a page of the walkthrough, copied as is (ui/walk2.js, made by ui/gen/walk.py). This file only
// puts in the real names, numbers and video, and wires the buttons to the engine in app.js (window.ENG): camera, recording,
// cut-out and sending. The card itself, everywhere, is ui/card23.js: live on the stage (stage23.js), as pictures (cardpics.js).
import { WALK2 } from './walk2.js?v=181';
import { wirePhotos } from './photos23.js?v=181';
import { cardPics, cardView, frontAt } from './cardpics.js?v=181';
import { coloursFor, envTones } from './palette23.js?v=181';

const VER = 'v181';
const $ = id => document.getElementById(id);
const E = () => window.ENG;
const qa = (r, s) => [...r.querySelectorAll(s)];
const T = el => (el.textContent || '').replace(/\s+/g, ' ').trim();
const buzz = (p = 8) => { try { navigator.vibrate && navigator.vibrate(p); } catch {} };
const QS = new URLSearchParams(location.search);
try { localStorage.removeItem('dt-route'); } catch {}   // the trial cards are gone: nobody stays stuck on one
const FREE = (() => { try { return !!localStorage.getItem('arcard-free'); } catch { return false; } })();
const android = /[?&]os=android/i.test(location.search) ? true : /[?&]os=ios/i.test(location.search) ? false : /Android/i.test(navigator.userAgent);   // ?os=android or ?os=ios to preview the other platform

// ---------- drawing a mock-up page ----------
const stage = $('stage');
// Fill the phone: scale to the screen's width and let the page grow to the screen's full
// height (the mock-ups pin their buttons to the bottom, so they move down with it). Only a
// screen shorter than the mock-up's shape scales down to fit and leaves thin side margins.
// The main button never falls off a short phone (Sam, Dec 21): the bar that holds it stays pinned to the bottom edge while the
// page scrolls behind it. On a tall phone nothing moves. The walkthrough draws the bar at the foot of a 780 point page; here
// it rides up by exactly the amount the page runs past the screen, with a soft page-coloured fade behind it.
let PIN = null;
function pinBar(root) {
  // a sheet may still be sliding up: measure everything where it will come to rest, then let it carry on
  const mv = root && root.isConnected ? root.getAnimations({ subtree: true }).filter(a => a.playState === 'running' && a.effect && isFinite(a.effect.getComputedTiming().endTime)).map(a => [a, a.currentTime]) : [];
  mv.forEach(([a]) => { try { a.currentTime = a.effect.getComputedTiming().endTime - .01; } catch {} });
  try { pinBarAt(root); } finally { mv.forEach(([a, t]) => { try { a.currentTime = t; } catch {} }); }
}
function pinBarAt(root) {
  PIN = null; if (!root || !root.isConnected) return;
  qa(root, '[data-pinback]').forEach(n => n.remove()); qa(root, '[data-pinned]').forEach(n => { n.style.translate = ''; delete n.dataset.pinned; });
  const f = fitOf(); if (!f) return;
  const vh0 = (window.visualViewport && visualViewport.height) || innerHeight, pins = [];
  const prims = qa(root, 'button').filter(b => (/253, ?181, ?47/.test(getComputedStyle(b).backgroundColor) || /^Pay with/.test((b.textContent || '').trim())) && b.getBoundingClientRect().width > 150 && getComputedStyle(b).pointerEvents !== 'none' && getComputedStyle(b).opacity !== '0' && b.getBoundingClientRect().bottom > vh0 + 0.5 && covered(b) === false);
  prims.forEach(prim => { const p = pinOne(root, prim, f); if (p) pins.push(p); });
  if (pins.length) PIN = () => pins.forEach(p => p());
}
function covered(b) {   // a button under a sheet or dialog is not the one in play
  const root = b.closest('[data-key]'); if (!root) return false;
  const top = n => { while (n.parentElement && n.parentElement !== root) n = n.parentElement; return n; };
  const sheets = [...root.children].filter(c => !c.dataset.pinback && getComputedStyle(c).position === 'absolute' && !/rgba?\(0, ?0, ?0, ?0\)|transparent/.test(getComputedStyle(c).backgroundColor) && c.getBoundingClientRect().top > 40 && c.getBoundingClientRect().height > 100);
  const sheet = sheets.pop(); return !!sheet && top(b) !== sheet;
}
function pinOne(root, prim, f) {
    let bar = prim.parentElement;
  while (bar && bar !== root) { const cs = getComputedStyle(bar); if ((cs.position === 'absolute' || cs.position === 'sticky') && bar.getBoundingClientRect().height < 230 * f.k) break; bar = bar.parentElement; }
  if (!bar || bar === root) bar = prim;   // no bar of its own: the button itself rides up
  if (getComputedStyle(bar).position === 'sticky') { root.style.overflow = 'clip'; return null; }   // these ones just need the page not to be a scroller of its own
  const rootBg = getComputedStyle(root).backgroundColor, clear = c => /rgba?\(0, ?0, ?0, ?0\)|transparent/.test(c);
  // some pages lay a full sheet of colour over the page (the lilac behind the envelope): the bar takes the colour that is really behind it
  const full = qa(root, 'div').filter(n => n !== bar && !n.contains(bar) && !clear(getComputedStyle(n).backgroundColor) && getComputedStyle(n).opacity > .5 && n.offsetWidth >= 388 && n.offsetHeight >= root.offsetHeight * .95 && !n.closest('.wDimIn')).pop();
  const bgc = full ? getComputedStyle(full).backgroundColor : clear(rootBg) ? '#FFFCF8' : rootBg;
  const back = document.createElement('div'); back.setAttribute('aria-hidden', 'true'); back.dataset.pinback = '1'; bar.dataset.pinned = '1';
  const op = bar.offsetParent || root, opr = op.getBoundingClientRect(), opk = op === root ? f.k : (opr.width / (op.offsetWidth || opr.width) || f.k);
  const topArt = (bar.getBoundingClientRect().top - opr.top) / opk - 18, hArt = 600;
  back.style.cssText = `position:absolute;left:0;right:0;top:${topArt}px;height:${hArt}px;pointer-events:none;opacity:0;z-index:8;background:linear-gradient(to bottom,rgba(255,255,255,0),${bgc} 18px)`;
  op.append(back); bar.style.zIndex = Math.max(9, +getComputedStyle(bar).zIndex || 0);
  const nb = bar.getBoundingClientRect().bottom + stage.scrollTop;
  const fn = () => {
    const k = fitOf().k, vh = (window.visualViewport && visualViewport.height) || innerHeight;
    const sh0 = Math.max(0, nb - stage.scrollTop - vh), sh = sh0 > 0.5 ? sh0 + 14 : 0, px = (-sh / k).toFixed(1) + 'px';
    bar.style.translate = '0 ' + px; back.style.translate = '0 ' + px; back.style.opacity = sh > 0.5 ? '1' : '0';
  };
  fn(); return fn;
}
stage.addEventListener('scroll', () => { if (PIN) PIN(); }, { passive: true });
addEventListener('resize', () => { if (PIN) setTimeout(() => { const r = stage.querySelector('[data-key]'); if (r) pinBar(r); }, 60); });
// Touch targets (audit Dec 20): every tappable thing gets at least a 44 point reach, without changing how it looks.
// A see-through pad around the small ones adds the missing reach (Apple 44 pt, Android 48 dp).
function hitAreas(root) {
  const f = fitOf(); if (!f || !root || !root.isConnected) return; const MIN = 44;
  qa(root, 'button,a,[role=button],[role=tab],[role=radio],input:not([type=hidden])').forEach(e => {
    if (e.dataset.hit || getComputedStyle(e).pointerEvents === 'none') return;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) return;
    const dx = Math.max(0, (MIN - r.width) / 2) / f.k, dy = Math.max(0, (MIN - r.height) / 2) / f.k; if (dx < 0.5 && dy < 0.5) return;
    e.dataset.hit = '1'; if (e.tagName === 'INPUT') return;
    if (getComputedStyle(e).position === 'static') e.style.position = 'relative';
    if (getComputedStyle(e).overflow !== 'visible') e.style.overflow = 'visible';   // or the pad would be clipped
    e.style.setProperty('--hx', -dx.toFixed(1) + 'px'); e.style.setProperty('--hy', -dy.toFixed(1) + 'px'); e.classList.add('uihit');
  });
}
function fitOf() {
  const vv = window.visualViewport, w = (vv && vv.width) || innerWidth || document.documentElement.clientWidth, h = (vv && vv.height) || innerHeight || document.documentElement.clientHeight;
  if (!w || !h) return null;
  const k = w / 390, H = h / k;
  return { k, H };
}
// these pages place their own parts for the screen's real height (the card has to sit exactly where the live one will be)
const FULL = ['landing', 'prevopen', 'whatis', 'rcam', 'frame', 'ph_add'];
function fitArt(a) {
  if (!a) return;
  const f = fitOf(); if (!f) { requestAnimationFrame(() => fitArt(a)); return; }
  // pages never shrink to fit: on a short phone the page scrolls (spacing spec). The camera
  // and AR layers always fill the screen, their controls pinned top and bottom.
  const over = a.parentElement && a.parentElement.id !== 'stage'; let H = over || FULL.includes(a.dataset.wk) ? f.H : Math.max(780, f.H);
  if (over) a.style.transform = `scale(${f.k})`; else { a.style.transform = 'none'; a.style.zoom = f.k; }
  // the computer page (80) is a phone-sized column in the middle of the screen, not a giant page
  if (a.dataset.wk === 'desktop') { const z = Math.min(f.k, innerHeight / 780); a.style.zoom = z; a.style.width = '390px'; a.style.margin = '0 auto'; a.style.height = '780px'; if (a.firstElementChild) a.firstElementChild.style.height = '780px'; stage.style.background = '#FFFCF8'; return; }
  if (!over) H = FULL.includes(a.dataset.wk) ? Math.ceil(H) : Math.floor(H * 2) / 2 - (H <= f.H ? 1 : 0);   // never a hair taller than the screen (pages that never scroll cover it to the last pixel)
  a.style.height = H + 'px';
  const r = a.firstElementChild; if (r) r.style.height = H + 'px';
  if (!over) stage.style.overflowY = H * f.k <= innerHeight + 1.2 ? 'hidden' : 'auto';
}
// a sheet sits at the bottom of the screen, not at the bottom of a page that runs on below it; with the keyboard up it sits on top of that
function sitLow(el) {
  const a = el.closest('.art'); if (!a || !a.parentElement || a.parentElement.id !== 'stage') return;
  const put = () => {
    if (!el.isConnected) { removeEventListener('resize', put); stage.removeEventListener('scroll', put); if (window.visualViewport) visualViewport.removeEventListener('resize', put); fitArt(stage.querySelector('.art')); return; }
    const f = fitOf(), vh = (window.visualViewport && visualViewport.height) || innerHeight, up = parseFloat(a.style.height) - (stage.scrollTop + vh) / f.k;
    el.style.bottom = Math.max(0, up) + 'px'; if (up > 1) stage.style.overflowY = 'hidden';
  };
  put(); addEventListener('resize', put); stage.addEventListener('scroll', put, { passive: true }); if (window.visualViewport) visualViewport.addEventListener('resize', put);
  el.sitDone = put;
}
function fitAll() { document.querySelectorAll('.art').forEach(fitArt); }
addEventListener('resize', fitAll);
if (window.visualViewport) visualViewport.addEventListener('resize', fitAll);
addEventListener('pageshow', fitAll);
// every screen is drawn from the walkthrough
function mount(host, key) {
  const wk = WALK2[key];
  // the walkthrough scopes some rules to its own section (#howvideo .hvCard): scope them to this screen instead
  const html = wk.split('#' + key + ' ').join(`.art[data-wk="${key}"] `);
  host.innerHTML = `<div class="art w" data-wk="${key}">${html}</div>`;
  // some screens start with their own <style>: the page is the first real element after it
  const art = host.firstElementChild, root = [...art.children].find(x => x.tagName !== 'STYLE') || art.firstElementChild;
  root.dataset.key = key;
  standIns(art);
  fitArt(art);
  return root;
}
// RULE (Sam, Dec 20): every person and photo in the walkthrough is a stand-in. In the app they never show: each one starts
// hidden, and only the user's own picture or video (camera, video still, cut-out, standard picture) is put in its place.
const STAND = /room_portrait|room_wide|sender2?-cut|dan-cam|dan-cut|tom-cut|group-cam|group3?-cut|framed|w\/cc-|w\/card-|photos(-se)?\.jpg/;
function standIns(art) {
  qa(art, 'img').forEach(i => { if (STAND.test(i.getAttribute('src') || '')) { i.dataset.standin = '1'; i.dataset.was = i.getAttribute('src'); i.style.visibility = 'hidden'; } });
  qa(art, '[style*="url("]').forEach(x => { if (STAND.test(x.getAttribute('style'))) x.style.backgroundImage = 'none'; });
  qa(art, 'style').forEach(st => { if (STAND.test(st.textContent)) st.textContent = st.textContent.replace(/url\((["']?)[^)"']*(?:room_portrait|room_wide|sender2?-cut|dan-cam|group-cam|photos)[^)"']*\1\)/g, 'none'); });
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
function useBy(long) { const d = new Date(), y = d.getFullYear(); d.setFullYear(y + 1); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(long || d.getFullYear() !== y ? { year: 'numeric' } : {}) }); }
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
  if (/^(ly3_sent|lyh_wait|notify)$/.test(key)) pairs.push([/\bGran\b/g, w.W]);
  if (p === 'he') pairs.push([/\bShe\b/g, 'He'], [/\bshe\b/g, 'he'], [/\bher\b/g, 'his']);
  if (p === 'they') pairs.push([/\bshe knows\b/g, 'they know'], [/\bShe opens\b/g, 'They open'], [/\bshe opens\b/g, 'they open'], [/\bShe\b/g, 'They'], [/\bshe\b/g, 'they'], [/\bher\b/g, 'their']);
  swapText(root, pairs);
  // the sender's initial on the little round avatars
  qa(root, 'span,div').forEach(x => { if (x.childElementCount === 0 && x.textContent === 'S') x.textContent = (w.M[0] || 'S').toUpperCase(); });
  qa(root, 'img[src*="dottio-gift-"]').forEach(i => { if (!i.closest('button')) i.src = GIMG(w.g); });
}
// ---------- state ----------
const S = { key: '', mode: 'send', still: '', dur: 0, blob: null, mirror: false, prep: 'idle', prepErr: '', afterName: null, sent: false };
window.UI = {};

function show(key) {
  document.body.classList.add('uiup');
  stopRevVideo(); clearTimeout(S.savedT);
  const fresh = key !== S.key; S.key = key; stage.hidden = false; if (fresh) stage.scrollTop = 0;   // every page starts at its top
  const draw = key === 'ready' && !words().has && WALK2.ready0 ? 'ready0' : key === 'home' ? (sentList().length ? (ST.n ? 'ly3_home' : 'home') : 'home0') : key === 'stamps' ? stampKey() : key === 'received' && !gotList().length ? 'received0'
    : key === 'sentdone' ? (askNotify() ? (S.notifyAskedThis = true, 'notify') : ST.n > 1 ? 'ly3_sent' : 'sentdone') : key === 'pay' && ST.free > 0 ? (words().has ? 'ly3_pay' : 'lyh_free') : android && key === 'signin' ? 'a_signin' : android && key === 'pay' ? 'a_pay' : key;
  const root = mount(stage, draw);
  measureText(root);
  fill(root);
  stdPic(root); paintCards(root);
  fitText(root); fitPage(root); motion(root);
  stage.style.background = getComputedStyle(root).backgroundColor; barColour(stage.style.background);
  (WIRE[draw] || WIRE[key] || (() => {}))(root);
  playBadges(root, key); androidBack(root); requestAnimationFrame(() => { hitAreas(root); requestAnimationFrame(() => pinBar(root)); setTimeout(() => { if (!root.isConnected) return; const an = root.getAnimations({ subtree: true }).filter(a => a.effect && a.effect.getTiming().iterations !== Infinity && a.playState === 'running'); Promise.allSettled(an.map(a => a.finished)).then(() => requestAnimationFrame(() => pinBar(root))); }, 120); setTimeout(() => { if (root.isConnected) pinBar(root); }, 1400); });
  if (key === 'welcome' || key === 'launch') verTag(root);
  return root;
}

// the round play button on a video card: where the video is the message itself (Enola's opening screens) it is dropped, because "Open my message" is what plays it;
// on the sender's screens it plays the clip full screen
const PLAY_D = 'M8 5.5v13l10.5-6.5z';
function playBadges(root, key) {
  const bs = qa(root, 'span').filter(x => x.querySelector(`path[d="${PLAY_D}"]`));
  // Mum's opening card (and its copies behind What's dottio and the camera pop-up, and the sender's preview of it) has no play button: Open my message is the only thing to press
  if (['prevopen', 'landing', 'whatis', 'rcam', 'chat'].includes(key)) { bs.forEach(b => b.remove()); return; }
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
  const close = () => { bg.remove(); sh.remove(); if (sh.sitDone) sh.sitDone(); };
  bg.onclick = () => { close(); onNo && onNo(); };
  if (yes) sh.querySelector('.uiyes').onclick = () => { buzz(); if (onYes && onYes() === false) return; close(); };
  if (no) sh.querySelector('.uino').onclick = () => { buzz(); close(); onNo && onNo(); };
  root.append(bg, sh); sitLow(sh);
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
// the sender's name, once, before paying (the real app has sign in)
function nameSheet(then) {
  const c = document.createElement('div'); c.className = 'uiname';
  c.innerHTML = `<input type="text" autocomplete="given-name" placeholder="Your first name" maxlength="30">`;
  const i = c.querySelector('input'); i.value = $('fname').value;
  sheet(stage, { title: 'What’s your name', q: true, body: `So ${$('who').value.trim() || 'they'} know${pro($('who').value) === 'they' ? '' : 's'} it’s from you.`, content: c, yes: 'Continue', no: 'Not now', onYes: () => { const v = i.value.trim(); if (!v) { i.focus(); return false; } $('fname').value = v; then && setTimeout(then, 50); } });
  setTimeout(() => i.focus(), 300);
}
// Edit note: a pop-up with the note in a text box, right over the Ready screen. Save updates the note there, nothing replays.
const NOTE_MAX = 80;   // what the server keeps: anything longer would lose its end on the way
function noteSheet(onSave) {
  const MAX = NOTE_MAX, c = document.createElement('div');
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
  on(r, 'Make someone’s day', () => show('who'));
  on(r, 'See how it works', () => show('howvideo'));
  on(r, 'Sign in', () => { const l = sentList(); if (l.length) show('home'); else toast('Nothing sent from this phone yet. Make your first one.'); });
};
// "See how it works": the explainer plays over the blurred welcome (walkthrough screen 3)
WIRE.howvideo = r => {
  const v = r.querySelector('.hvCard video'), tip = r.querySelector('.hvSoundTip'), end = r.querySelector('.hvEnd');
  const onI = r.querySelector('.hvOn'), offI = r.querySelector('.hvOff');
  qa(r, '.hvBg button, .hvBg a').forEach(b => { b.tabIndex = -1; });
  const snd = m => { v.muted = m; if (onI) onI.style.display = m ? 'none' : ''; if (offI) offI.style.display = m ? '' : 'none'; if (tip) tip.style.opacity = m ? 1 : 0; };
  // the tap that opened it lets it play with sound; if the phone says no, it plays quietly with "Tap for sound"
  v.muted = false; v.play().then(() => snd(false)).catch(() => { snd(true); v.play().catch(() => {}); });
  r.querySelector('.hvMute').onclick = () => { buzz(); snd(!v.muted); };
  r.querySelector('.hvCard').onclick = () => { if (v.muted) snd(false); else if (v.paused) v.play(); else v.pause(); };
  v.addEventListener('ended', () => { end.classList.add('on'); if (tip) tip.style.opacity = 0; });
  v.addEventListener('play', () => { end.classList.remove('on'); if (tip) tip.style.opacity = v.muted ? 1 : 0; });
  r.querySelector('.hvAgain').onclick = ev => { ev.preventDefault(); buzz(); v.currentTime = 0; v.play(); };
  r.querySelector('.hvClose').onclick = () => { buzz(); v.pause(); show('welcome'); };
  r.querySelector('.hvGo').onclick = () => { buzz(); v.pause(); show('who'); };
};
WIRE.who = r => {
  const e = E(), st = e.st;
  const inp = r.querySelector('input'); inp.maxLength = 20; inp.placeholder = 'Mum, Jess, Grandad…';
  inp.enterKeyHint = 'done'; inp.autocapitalize = 'words'; inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); inp.blur(); } });   // 119: done puts the keyboard away, the occasion still needs picking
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
  msg.style.cssText = 'font-size:13px;font-weight:700;color:#D22F4A;padding:0 0 0 20px;margin:2px 0 -8px;max-height:0;overflow:hidden;opacity:0;transition:max-height .25s cubic-bezier(.05,.7,.1,1),opacity .2s';
  msg.textContent = 'Who’s the lucky one? Add their name.';   // walkthrough: whoerr
  pill.after(msg);
  const clearName = () => { pill.style.borderColor = okEdge; msg.style.maxHeight = '0'; msg.style.opacity = '0'; };
  const flagName = () => {
    pill.style.borderColor = '#F2475F'; msg.style.maxHeight = '24px'; msg.style.opacity = '1'; inp.focus();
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
  on(r, 'Upload a video instead', () => { $('who').value = inp.value.trim(); $('uipick').click(); });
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
  const W = $('who').value.trim() || 'them', o = E().st.occ, her = 'you';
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
// camera or mic blocked: the walkthrough's "Your camera's off." screen
UI.camOff = () => { camReset(); show('camoff'); };
WIRE.camoff = r => {
  on(r, 'Back', () => show('who')); on(r, 'Close', () => show('who'));
  // a web page can't open the phone's settings; trying again asks once more where the browser allows it
  on(r, 'Open Settings', () => openCamera());
  on(r, 'Upload a video instead', () => $('uipick').click());
};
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
  const rc = btn.getBoundingClientRect(), seg = CV && CV.me && CV.me.parentElement ? CV.me.parentElement.getBoundingClientRect() : rc, top_ = Math.min(rc.top, seg.top);
  const pop = document.createElement('div'); cdPop = pop;
  pop.setAttribute('role', 'radiogroup'); pop.setAttribute('aria-label', 'Countdown before filming');
  // walkthrough screen "timer": one dark pill of three, just above the controls on the right
  pop.style.cssText = `position:fixed;z-index:5;right:${Math.max(10, innerWidth - rc.right - 6)}px;bottom:${innerHeight - top_ + 10}px;pointer-events:auto;display:flex;gap:4px;padding:6px;border-radius:28px;background:rgba(43,26,58,.88);opacity:0;transform:translateY(8px) scale(.96);transform-origin:100% 100%;transition:opacity .18s ease,transform .3s cubic-bezier(.34,1.45,.64,1);font-family:'DM Sans',system-ui,sans-serif;zoom:${parseFloat(getComputedStyle(camui.firstElementChild || camui).zoom) || 1}`;
  const row = pop;
  const paint = () => [...row.children].forEach(b => { const y = +b.dataset.v === (window.CNT || 3); b.setAttribute('aria-checked', y); b.style.background = y ? '#fff' : 'transparent'; b.style.color = y ? '#2B1A3A' : '#fff'; });
  [3, 5, 10].forEach(v => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.v = v; b.setAttribute('role', 'radio'); b.textContent = v + ' s';
    b.style.cssText = 'min-width:56px;height:40px;padding:0 14px;border:none;border-radius:20px;font:inherit;font-size:15px;font-weight:700;cursor:pointer;transition:background .15s,color .15s';
    b.onclick = e => { e.stopPropagation(); window.CNT = v; buzz(8); paint(); syncCam(); pop.dataset.picked = '1'; clearTimeout(cdT); cdT = setTimeout(() => closeCountdown(), 700); };
    row.append(b);
  });
  paint(); camui.append(pop);
  requestAnimationFrame(() => requestAnimationFrame(() => { pop.style.opacity = '1'; pop.style.transform = 'none'; }));
  cdT = setTimeout(() => closeCountdown(), 3500);
  cdAway = e => { const live = camui.querySelector('[data-cdbtn]'); if (cdPop && !pop.contains(e.target) && !(live && live.contains(e.target))) closeCountdown(); };
  document.addEventListener('pointerdown', cdAway, true);
}
function buildCam() {
  // the canvas screen for the state we're in, drawn over the live camera
  const k = camKey(camState);
  const r = mount(camui, k); fill(r); 
  r.style.background = 'transparent'; const bg = r.firstElementChild; if (bg) bg.style.background = 'transparent';
  qa(r, 'img[data-standin]').forEach(i => { i.remove(); });   // the live camera sits behind: never a stand-in photo
  qa(r, 'div').forEach(d => { if (/#3B2B4A/i.test(d.style.background || '') || d.style.backgroundColor === 'rgb(59, 43, 74)') d.style.background = 'transparent'; });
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
    camTip(r, ideasB);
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
const seen = k => { try { return !!localStorage.getItem('dt-' + k); } catch { return true; } };
const markSeen = k => { try { localStorage.setItem('dt-' + k, '1'); } catch {} };
function camTip(r, ideasB) {
  if (seen('camtip')) return;
  const m = (WALK2.camfirst || '').match(/<div style="position: absolute; left: 14px; bottom: 206px;[\s\S]*?<\/span><\/div>/); if (!m) return;
  const h = document.createElement('div'); h.innerHTML = m[0]; const tip = h.firstElementChild; r.firstElementChild ? r.firstElementChild.append(tip) : r.append(tip);
  tip.style.pointerEvents = 'auto'; tip.style.cursor = 'pointer'; tip.setAttribute('role', 'button');
  tip.animate([{ opacity: 0, transform: 'translateY(8px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 500, easing: 'cubic-bezier(.34,1.45,.64,1)', fill: 'backwards' });
  const away = ev => { document.removeEventListener('pointerdown', away, true); markSeen('camtip'); const toIdeas = ev && tip.contains(ev.target); tip.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' }).onfinish = () => tip.remove(); if (toIdeas && ideasB) setTimeout(() => ideasB.click(), 0); };
  document.addEventListener('pointerdown', away, true);
}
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
  if (/feet/i.test(t)) return '';   // framed: waist up is perfect, feet don't matter
  if (/head/i.test(t)) return helper ? 'Tilt up a bit, we’ve lost their head' : 'Step back a bit, we’ve lost your head';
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
  S.blob = blob; S.dur = dur || 0; S.mirror = !!mirror; S.prep = 'busy'; S.prepErr = ''; S.still = ''; S.std = ''; S.sent = false; S.photos = S.photos || [];
  E().setCover('');
  E().makeTwin(blob, dur);
  if (S.url) URL.revokeObjectURL(S.url);
  S.url = URL.createObjectURL(blob); S.trimmed = false; S.noteShown = false; S.trimNote = ''; S.auto = null; S.thumbs = null; S.ed = null; E().framing = null;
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
    const r = stage.querySelector('[data-key]'); if (r) { stdPic(r); }
  };
}
WIRE.review = r => {
  // full screen: the video plays once, "Watch again" when it ends, tap anywhere to pause
  const pic = r.querySelector('img[src*="room_portrait"]'), box = pic ? pic.parentElement : r.children[0], again = el(r, 'Watch again');
  // the walkthrough's "Start and end trimmed | Edit" bar: shown once the auto-trim has cut something
  const tbar = qa(r, 'div').find(x => qa(x, 'span').some(sp => /trimmed$/.test(T(sp))) && x.style.zIndex === '6');
  if (tbar) { tbar.style.display = 'none'; tbar.style.cursor = 'pointer'; tbar.setAttribute('role', 'button'); tbar.setAttribute('aria-label', 'Edit'); tbar.onclick = ev => { ev.stopPropagation(); buzz(); openEdit(); }; }
  if (tbar && S.trimmed && S.trimNote) { const lab = qa(tbar, 'span').find(sp => /trimmed$/.test(T(sp))); if (lab) lab.textContent = S.trimNote; tbar.style.display = 'flex'; }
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
  const retake = () => openCamera();   // as many times as they like
  on(r, 'Back', () => { if (S.backTo === 'ready') { S.backTo = ''; show('ready'); } else retake(); });
  on(r, 'Retake', retake);
  // nothing trimmed (yet): a plain Edit pill top right, the same dark round style as Back (Sam, v117)
  const bk = el(r, 'Back');
  if (bk && bk.parentElement && bk.parentElement.parentElement) {
    const tb = document.createElement('button'); tb.type = 'button'; tb.setAttribute('aria-label', 'Edit'); tb.className = 'uiEditPill';
    tb.style.cssText = bk.getAttribute('style') + ';position:absolute;width:auto;justify-content:center;padding:0 18px;border-radius:22px;font:700 14px \'DM Sans\',system-ui,sans-serif;right:16px;top:' + (bk.parentElement.style.top || '56px');
    tb.textContent = 'Edit';
    bk.parentElement.parentElement.append(tb);
    on(r, tb, () => openEdit());
    if (S.trimmed && S.trimNote) tb.remove();
  }
  on(r, 'Love it, use this', () => { stopRevVideo(); const back = S.backTo; S.backTo = ''; show(back === 'ready' ? 'ready' : 'saved'); });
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
  const r = stage.firstElementChild; if (!r) return;
  const tbar = qa(r, 'div').find(x => x.getAttribute('role') === 'button' && x.getAttribute('aria-label') === 'Edit'); if (!tbar) return;
  S.noteShown = true; S.trimmed = true; S.dur = t.tout - t.tin;
  const d = qa(r, 'span,div').find(x => /^\d:\d\d$/.test(T(x)) && !x.children.length); if (d) d.textContent = mmss(S.dur);
  if (revV.currentTime < t.tin) revV.currentTime = t.tin;
  const pill = r.querySelector('.uiEditPill'); if (pill) pill.remove();
  const lab = qa(tbar, 'span').find(sp => /trimmed$/.test(T(sp))); S.trimNote = `${a && z ? 'Start and end' : a ? 'Start' : 'End'} trimmed`; if (lab) lab.textContent = S.trimNote;
  tbar.style.display = 'flex';
  tbar.animate([{ opacity: 0, transform: 'translateX(12px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.34,1.45,.64,1)' });
}
UI.prepDone = (ok, err) => {
  S.prep = ok ? 'done' : 'fail'; S.prepErr = err || '';
  const making = S.key === 'making' || S.key === 'making0';
  if (!ok && making && /server|fetch|network|timed? ?out|upload/i.test(String(err || ''))) { show('upfail'); return; }
  if (!ok) { if (!making && S.key !== 'review') toast('Your video needs another go'); if (S.key === 'review' || making) { if (making) show('review'); errSheet(S.prepErr); } return; }
  // auto framing: as soon as the take is ready the standard cut-out is framed and cut, so every later screen has it
  makeCovers().catch(e2 => console.warn('pictures', e2));
  if (making) magicDone();
  if (S.editWait && S.key === 'review') { const t = S.editWait; S.editWait = null; openEdit(t); }
  else reviewNote();
};
// 19a and 19b: the photos, picked up and moved by hand. From the last page's Edit it goes back there
WIRE.ph_add = r => {
  const back = S.backTo === 'ready' ? 'ready' : '';
  wirePhotos(r, { list: S.photos || (S.photos = []), fit: fitOf, editing: !!back, back: () => { S.backTo = ''; show(back || 'saved'); }, next: () => { S.backTo = ''; show(back || 'gift'); }, toast, buzz });
};
WIRE.saved = r => {
  on(r, 'Back', () => show('review'));
  on(r, 'Next: add some photos', () => show('ph_add'));
  on(r, 'Just the message this time', () => { E().st.gift = 'none'; toFrame(); });
};

// ---------- pick a treat ----------
WIRE.gift = r => {
  const e = E(), st = e.st;
  if (st.gift === 'none' || !GW[st.gift]) st.gift = 'coffee';
  if (!(Number.isInteger(+st.amt) && +st.amt >= 5 && +st.amt <= 100)) st.amt = 10;
  // a short phone: a shorter gift card (the walkthrough's small Android page), so the treats and the amounts are both on screen
  const face = txtHas(r, 'To spend on'), gc = face && face.parentElement.parentElement;
  if (gc && fitOf().H < 720) {
    const [logo, ring, words3] = gc.children; gc.style.height = '114px'; Object.assign(logo.style, { left: '20px', top: '14px' }); Object.assign(ring.style, { right: '16px', top: '16px', width: '56px', height: '56px' });
    Object.assign(ring.firstElementChild.style, { width: '38px', height: '38px' }); Object.assign(words3.style, { left: '20px', bottom: '12px' }); words3.firstElementChild.style.fontSize = '34px';
  }
  const gifts = ['Coffee', 'Flowers', 'Spa', 'Dinner'].map(n => el(r, n));
  const grp = r.querySelector('[role=radiogroup][aria-label="Amount"]');
  // the page text fill swaps '£10' for the chosen amount everywhere, so find the quick picks by position and put their labels back
  const amts = [...grp.children].filter(c => c.tagName === 'BUTTON').slice(0, 3);
  amts.forEach((b, i) => { const t = [...b.childNodes].find(n => n.nodeType === 3); if (t) t.nodeValue = ['£5', '£10', '£20'][i]; });
  const MIN = 5, MAX = 100, valid = n => Number.isInteger(n) && n >= MIN && n <= MAX;
  const onS = amts[1].getAttribute('style'), offS = amts[0].getAttribute('style');
  // Other: a fourth segment (walkthrough screens 21 and 22)
  let other = [...grp.children].find(c => c.tagName === 'BUTTON' && T(c) === 'Other');   // drawn on the walkthrough's screen 20 now
  if (!other) { other = document.createElement('button'); other.type = 'button'; other.setAttribute('role', 'radio'); other.textContent = 'Other'; amts[2].after(other); }
  // its box: £ and the amount, a hint under it, or the error in coral
  const box = document.createElement('div'); box.style.cssText = 'padding:0 20px 0;display:none';
  box.innerHTML = `<label style="display:flex;align-items:center;height:48px;border-radius:24px;border:2px solid #2B1A3A;padding:0 20px;box-sizing:border-box;gap:4px;background:#fff"><span style="font-size:17px;font-weight:700;color:#5E5268">£</span><input inputmode="numeric" pattern="[0-9]*" enterkeyhint="done" maxlength="3" aria-label="Amount in pounds" style="flex:1;min-width:0;border:none;outline:none;background:transparent;padding:0;font:700 17px 'DM Sans',system-ui,sans-serif;color:#2B1A3A"></label><div class="hint" style="font-size:13px;color:#5E5268;padding:6px 0 0 20px">Any amount from £${MIN} to £${MAX}</div>`;
  grp.parentElement.after(box);
  const inp = box.querySelector('input'), edge = box.firstElementChild, hint = box.querySelector('.hint');
  let gi = 0, otherOn = false, lastOk = valid(+st.amt) ? +st.amt : 10;
  const setG = i => { choose(gifts[gi], gifts[i]); gi = i; };
  const quick = [5, 10, 20];
  const paint = () => {
    amts.forEach((b, i) => { const y = !otherOn && +st.amt === quick[i]; b.setAttribute('style', y ? onS : offS); b.setAttribute('aria-checked', y); });
    other.setAttribute('style', otherOn ? onS : offS); other.setAttribute('aria-checked', otherOn);
    box.style.display = otherOn ? '' : 'none';
    const jm = el(r, 'Just the message this time'); if (jm) jm.style.display = otherOn ? 'none' : '';   // as on walkthrough screens 21 and 22
  };
  const big = r.querySelector('img[src*="dottio-gift-"]');
  const amtEl = qa(r, 'span').find(x => /^£\d+$/.test(T(x))), forEl = amtEl && amtEl.nextElementSibling;
  const fee = txtHas(r, 'to spend + '), add = el(r, 'Add the ');
  const addS = add && add.getAttribute('style');
  const gcardOf = () => { let c = big; while (c && c !== r && !/gradient/.test(c.getAttribute('style') || '')) c = c.parentElement; return c !== r ? c : null; };
  const upd = () => {
    const w = words();
    if (big) big.src = GIMG(w.g);
    if (amtEl) amtEl.textContent = w.amt; if (forEl) forEl.textContent = e.GIFT_FOR[w.g];
    if (fee) fee.textContent = `${w.amt} to spend + ${money(e.GIFT_FEE)} gift fee`;
    if (add) { add.lastChild.nodeValue = `Add the ${w.gw[0]} for ${money(w.amtN + e.GIFT_FEE)}`; add.disabled = false; add.setAttribute('style', addS); }
    edge.style.borderColor = '#2B1A3A'; hint.textContent = `Any amount from £${MIN} to £${MAX}`; hint.style.cssText = 'font-size:13px;color:#5E5268;padding:6px 0 0 20px';
    const cardEl = gcardOf(); if (cardEl) { cardEl.style.filter = ''; cardEl.style.opacity = ''; }
    S.badAmt = false;
  };
  // walkthrough screen 22: coral edge, the reason under it, no total, the button waits
  const badAmt = n => {
    edge.style.borderColor = '#F2475F';
    hint.textContent = !inp.value ? `Pick £${MIN} to £${MAX}.` : n > MAX ? `That’s over £${MAX}. Pick £${MIN} to £${MAX}.` : `That’s under £${MIN}. Pick £${MIN} to £${MAX}.`;
    hint.style.cssText = 'font-size:13px;font-weight:700;color:#D22F4A;padding:6px 0 0 20px';
    if (fee) fee.textContent = 'Pick an amount to see the total';
    if (amtEl) amtEl.textContent = inp.value ? '£' + n : '£0'; const cardEl = gcardOf(); if (cardEl) { cardEl.style.filter = 'grayscale(1)'; cardEl.style.opacity = '.45'; }
    if (add) { add.lastChild.nodeValue = `Add the ${words().gw[0]}`; add.disabled = true; add.style.background = '#EDE8F0'; add.style.color = '#A79DB0'; }
    S.badAmt = true;
  };
  const setA = i => { st.amt = quick[i]; lastOk = quick[i]; otherOn = false; paint(); upd(); };
  inp.addEventListener('input', () => {
    inp.value = inp.value.replace(/\D/g, '').slice(0, 3);
    const n = +inp.value;
    if (inp.value && valid(n)) { st.amt = n; lastOk = n; upd(); } else badAmt(n);
  });
  inp.addEventListener('keydown', k => { if (k.key === 'Enter') inp.blur(); });
  on(r, other, () => { otherOn = true; inp.value = String(+st.amt); paint(); upd(); inp.focus(); inp.select(); });
  setG(['coffee', 'flowers', 'spa', 'dinner'].indexOf(st.gift));
  if (quick.includes(+st.amt)) setA(quick.indexOf(+st.amt)); else { otherOn = true; inp.value = String(st.amt); paint(); upd(); }
  ['coffee', 'flowers', 'spa', 'dinner'].forEach((g, i) => on(r, gifts[i], () => { st.gift = g; setG(i); if (S.badAmt) badAmt(+inp.value); else upd(); }));
  quick.forEach((a, i) => on(r, amts[i], () => setA(i)));
  on(r, 'More', () => toast('More treats come with the gift card partner.'));
  on(r, 'Back', () => show('ph_add'));
  on(r, 'Just the message this time', () => { st.gift = 'none'; toFrame(); });
  on(r, add, () => { if (S.badAmt) { inp.focus(); return; } show('tuck'); });
};
WIRE.tuck = r => {
  tintEnvelope(r);
  const n = txtHas(r, 'Go and treat yourself x');
  if (n) {
    if (!S.noteSet) { $('gnote').value = 'Go and treat yourself x'; S.noteSet = true; }
    n.textContent = $('gnote').value; n.contentEditable = 'plaintext-only'; n.spellcheck = true; n.style.outline = 'none'; n.style.minHeight = '1.4em';
    const c = () => { if (n.textContent.length > NOTE_MAX) n.textContent = n.textContent.slice(0, NOTE_MAX); $('gnote').value = n.textContent; };
    n.addEventListener('input', c); c();
    n.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); n.blur(); } });
  }
  on(r, 'Back', () => show('gift'));
  on(r, 'Swap the gift', () => show('gift'));
  on(r, 'See ', () => { if (n) n.blur(); toFrame(); });
};

// ---------- the card: its words, the sender inside it, and its pictures ----------
const loadImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const defHead = () => `${words().head}, ${words().W}`;
const headNow = () => (E().st.words || defHead()).trim();
// the front's two parts: the greeting, and the name on its own line
function headOf() { const full = headNow().replace(/[.]+$/, ''), cut = full.lastIndexOf(', '); return { o: cut > 0 ? full.slice(0, cut) : full, n: cut > 0 ? full.slice(cut + 2) : '' }; }
// the head comes over the card's top edge only when all of it is in the clip, and never for three or more people
const headOut = () => { const s = E().stats; return !!(s && (s.headTop != null ? s.headTop : s.top) > .02 && !(s.heads >= 3)); };
// the sender's cut-out as the card holds it, 560 x 672: the same sums as the engine's window (startWindow in app.js), so a still
// and the moving picture line up. im: another picture of the same clip (Framing's live one), f: a framing not saved yet
function personRaw(im, f) {
  const e = E(), cs = e.cutStill, s = e.stats || {}; if (!cs) return null;
  const W = 560, H = 672, { bb } = cs, src = im || cs.c, hk = headOut() ? .036 : .2, off = s.bot > .95; let bot = off ? -.01 : .5, top = (1 - hk * bot) / (1 - hk), cx = bb.x + bb.w / 2;
  if (off && s.wid > .93) { const V0 = top - bot, V1 = Math.max(V0 * .6, Math.min(V0, src.width / bb.h * (H / W))); if (V1 < V0 - .001) { top = 1 + hk * V1; bot = top - V1; cx = src.width / 2; } }
  const px = H / (top - bot), k = px / bb.h, z = f || e.framing || { dx: 0, dy: 0, s: 1 }, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.translate(W / 2 + z.dx * W, H / 2 + z.dy * H); x.scale(z.s, z.s); x.translate(-W / 2, -H / 2); x.imageSmoothingQuality = 'high';
  x.drawImage(src, W / 2 - cx * k, (top - 1) * px - bb.y * k, src.width * k, src.height * k); return c;
}
// the pictures are made once and kept until the words, the occasion or the person change
const CP = { front: '', open: '', kf: '', ko: '', job: null };
async function cardPic(open = S.mode !== 'recv') {
  const occ = E().st.occ, head = headOf(), raw = open ? personRaw() : null, kf = [occ, head.o, head.n].join('|'), ko = raw ? [occ, S.url, JSON.stringify(E().framing), headOut()].join('|') : CP.ko;
  if (CP.kf === kf && CP.ko === ko) return CP;
  if (CP.job) { await CP.job; return cardPic(open); }
  CP.job = cardPics({ occ, head, raw: CP.ko === ko ? null : raw, inside: !headOut() }).then(p => {
    const old = [p.front && CP.front, p.open && CP.open].filter(Boolean);
    if (p.front) CP.front = p.front; if (p.open) CP.open = p.open; CP.kf = kf; CP.ko = ko; paintCards(); setTimeout(() => old.forEach(u => URL.revokeObjectURL(u)), 4000);
  }).catch(e => { console.warn('card picture', e); CP.kf = kf; CP.ko = ko; });
  await CP.job; CP.job = null; return CP;
}
// put them where the walkthrough draws its card. Until one is ready its place stays empty: never the stand-in
function paintCards(root) {
  const r = root || stage.querySelector('[data-key]'); if (!r) return;
  qa(r, 'img[data-was*="w/cc-"]').forEach(i => {
    const front = /cc-front/.test(i.dataset.was), u = front ? CP.front : CP.open; i.alt = front ? `The front of the card: ${headNow()}` : 'The card, stood open';
    if (!u) { i.style.visibility = 'hidden'; return; } if (i.getAttribute('src') !== u) i.src = u; i.style.visibility = '';
  });
}
// everything that shows the finished clip: the sender on their own backdrop (Saved), the card's pictures, and the closed card
// that goes with the link
async function makeCovers() {
  S.std = await makeStandard(); const r = stage.querySelector('[data-key]'); if (r) stdPic(r);
  await cardPic(); const u = CP.front && await linkPicture(); if (u) E().setCover(u);
}
async function linkPicture() {
  const i = await loadImg(CP.front); if (!i) return ''; const c = document.createElement('canvas'); c.width = c.height = 800; const x = c.getContext('2d');
  x.fillStyle = '#FCEFF3'; x.fillRect(0, 0, 800, 800); const w = 620, h = w * i.height / i.width; x.drawImage(i, 90, 400 - h / 2 + 8, w, h); return c.toDataURL('image/jpeg', .9);
}
// the sender on the plain backdrop, for the Saved page
// until the cut-out is ready it's a still from their own video, so the picture is never an empty box
function stdPic(root) { qa(root, 'img[data-was*="framed"]').forEach(im => { const u = S.std || S.still; if (u) { im.src = u; im.style.objectFit = 'cover'; im.style.objectPosition = S.std ? '' : '50% 30%'; im.style.visibility = ''; } else im.style.visibility = 'hidden'; }); }
async function makeStandard() {
  const e = E(), W = 660, H = 857;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const bg = await loadImg('ui/img/w/neutral-bg.jpg'); if (bg) x.drawImage(bg, 0, 0, W, H); else { x.fillStyle = '#E9E1E6'; x.fillRect(0, 0, W, H); }
  const cs = e.cutStill;
  if (cs) {
    // head near the top (7%), cut about mid-thigh, never at a joint
    const { c: im, bb } = cs, tall = bb.h / bb.w > 2.2, span = tall ? bb.h * 0.62 : bb.h;
    const k = (H * 0.96) / span, dw = im.width * k, cx = (bb.x + bb.w / 2) * k, f = e.framing || { dx: 0, dy: 0, s: 1 };
    x.save(); x.translate(W / 2 + f.dx * W, H / 2 + f.dy * H); x.scale(f.s, f.s); x.translate(-W / 2, -H / 2);
    x.shadowColor = 'rgba(20,8,30,.28)'; x.shadowBlur = 14 * 2.2; x.shadowOffsetY = 8 * 2.2;
    x.drawImage(im, W / 2 - cx, H * 0.07 - bb.y * k, dw, im.height * k); x.restore();
  } else if (S.still) { const st = await loadImg(S.still); if (st) { const k = Math.max(W / st.width, H / st.height); x.drawImage(st, (W - st.width * k) / 2, (H - st.height * k) * 0.3, st.width * k, st.height * k); } }
  return c.toDataURL('image/jpeg', 0.88);
}
// the envelope the gift goes into is the one that comes out of the card: the walkthrough draws Mother's Day's, the others take
// their own card's dark tone
function tintEnvelope(r) {
  const O = coloursFor(E().st.occ), t = envTones(O); if (O.paper === 'flowers') return;
  const to = { '#B64660': t.body, '#C34E66': t.face, '#BA4860': t.side, '#CB5B76': t.flap, '#9E3850': t.body, '#F8E3E9': t.line2 };
  qa(r, '.wTkStage svg [fill], .wTkStage svg [stroke]').forEach(n => ['fill', 'stroke'].forEach(a => { const v = n.getAttribute(a); if (to[v]) n.setAttribute(a, to[v]); }));
}

// ---------- 24: here's their card ----------
// the card says who it is from, so the name is asked once here (the real app knows it from sign in)
function toFrame() { if ($('fname').value.trim()) show('frame'); else nameSheet(() => show('frame')); }
WIRE.frame = r => {
  const img = r.querySelector('img[data-was*="cc-front"]'), pill = qa(r, 'span').find(x => T(x) === 'Change the words'), H = fitOf().H;
  // the card has the room between the words above and the buttons below: bigger screens keep the drawing's sizes, short ones shrink it
  const spare = H - 780, py = spare > 0 ? 606 + spare / 2 : Math.min(606, H - 30 - 56 - 14 - 44), w = Math.min(334, (py - 12 - 182) * 334 / 362);
  pill.style.top = py + 'px'; Object.assign(img.style, { width: w + 'px', left: (390 - w) / 2 + 'px', top: Math.min(216 + Math.max(0, spare) / 2, py - 14 - w * 362 / 334) + 'px', cursor: 'pointer' });
  cardPic();
  const change = () => {
    if (r.querySelector('.uish')) return; buzz();
    headSheet(headNow(), defHead(), async v => { E().st.words = v || ''; img.style.transition = 'opacity .18s'; img.style.opacity = '.35'; await cardPic(); await img.decode().catch(() => {}); img.style.opacity = '1'; });
  };
  [img, pill].forEach(x => { x.setAttribute('role', 'button'); x.tabIndex = 0; x.style.cursor = 'pointer'; x.onclick = change; x.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); change(); } }; });
  pill.setAttribute('aria-label', 'Change the words');
  on(r, 'Back', () => show(words().has ? 'tuck' : 'gift'));
  on(r, 'That’s so ', async b => { b.disabled = true; await makeCovers().catch(() => {}); show('ready'); });
};

// ---------- ready ----------
const COUNT = ['no', 'one', 'two', 'three', 'four'];
// Ready's real words, also on the Ready page under the sign-in and pay sheets
function readyFill(r) {
  const gift = txt(r, 'Gift and note'), box = gift && gift.parentElement.parentElement;
  if (box && !words().has) {   // under the pay sheet too, no treat shows as the invitation to add one
    const h = document.createElement('div'); h.innerHTML = WALK2.ready0; const add = qa(h, 'span').find(x => T(x) === 'Add a treat for Mum'), b = add && add.parentElement.parentElement.parentElement;
    if (b) { add.textContent = `Add a treat for ${words().W}`; box.replaceWith(b); }
  }
  const w = words(), e = E(), tr = e.trim, n = (S.photos || []).length, len = tr && e.video ? mmss(Math.max(1, tr.tout - tr.tin)) : w.dur;
  const q = txtHas(r, '“Go and treat yourself x”'); if (q) q.textContent = w.note ? `“${w.note}”` : 'No note added';
  const l = txtHas(r, ' and four photos'); if (l) l.textContent = n ? `${len} and ${COUNT[n]} photo${n > 1 ? 's' : ''}` : `${len} message`;
  qa(r, 'span').filter(x => !x.children.length && T(x) === defHead()).forEach(x => { x.textContent = headNow(); x.dataset.front = '1'; });
  cardPic();
}
WIRE.ready = r => {
  const w = words(), e = E();
  readyFill(r);
  on(r, 'Back', () => show('frame'));
  on(r, 'Preview it first', () => { newPreview(); show('prevopen'); });
  const pay = el(r, 'Pay ');
  if (pay) { pay.lastChild.nodeValue = `Pay ${money((w.has ? w.amtN : 0) + e.GIFT_FEE)}`; on(r, pay, () => toPay()); }
  const FONT = "'DM Sans',system-ui,sans-serif", esc = t => String(t).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
  const edits = qa(r, 'span').filter(x => T(x) === 'Edit');
  const asBtn = (x, label, fn) => { if (!x) return; x.setAttribute('role', 'button'); x.setAttribute('aria-label', label); x.tabIndex = 0; x.style.cursor = 'pointer'; x.style.pointerEvents = 'auto'; x.onclick = ev => { ev.stopPropagation(); buzz(); fn(); }; x.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); x.click(); } }; };
  asBtn(edits[0], 'Edit your card', () => editWhat(r));
  if (w.has) {
    // the gift box's Edit: the gift, or the note
    asBtn(edits[1], 'Edit your gift and note', () => {
      const c = document.createElement('div'); c.style.cssText = 'display:flex;flex-direction:column;gap:10px'; let sh;
      [{ t: 'Change gift', sub: esc(`£${w.amtN} ${GW[w.g][0]}`), go: () => show('gift') },
        { t: 'Edit your note', sub: esc($('gnote').value.trim() ? `“${$('gnote').value.trim()}”` : 'No note added'), go: () => noteSheet(() => redraw()) }].forEach(rw => {
        const b = document.createElement('button'); b.type = 'button';
        b.style.cssText = `display:flex;align-items:center;gap:14px;width:100%;text-align:left;background:#fff;border:1.5px solid #E6E1EA;border-radius:18px;padding:14px 16px;color:#2B1A3A;font-family:${FONT}`;
        b.innerHTML = `<span style="flex:1;min-width:0"><span style="display:block;font:800 16px ${FONT}">${rw.t}</span><span style="display:block;font:500 14px ${FONT};color:#5E5268;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px">${rw.sub}</span></span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9A8FA3" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
        b.onclick = () => { buzz(); sh.close(); setTimeout(rw.go, 0); }; c.append(b);
      });
      sh = sheet(stage, { title: 'Edit your gift and note', content: c });
    });
  } else {
    const pick = qa(r, 'div').find(x => T(x) === 'Pick a treat' && !x.querySelector('div'));
    asBtn(pick, 'Pick a treat', () => { e.st.gift = 'coffee'; e.st.amt = e.st.amt || 10; show('gift'); });
  }
};
// 25a, "What shall we change?": the walkthrough's own sheet, over the page
function editWhat(r) {
  const h = document.createElement('div'); h.innerHTML = WALK2.editwhat; const sh = [...h.querySelectorAll('div')].find(x => x.style.zIndex === '92'), dim = [...h.querySelectorAll('div')].find(x => x.style.zIndex === '91'); if (!sh || !dim) return;
  const close = () => { dim.remove(); sh.remove(); if (sh.sitDone) sh.sitDone(); }, rows = qa(sh, 'button'); dim.className = 'uish-bg'; sh.classList.add('uiup'); sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', 'What shall we change?'); dim.onclick = close; swipeDown(sh, close);
  const n = (S.photos || []).length; if (!n) rows[1].querySelectorAll('span span')[2].textContent = 'Add up to four, with a few words on each';
  const say = [...rows[2].querySelectorAll('span')].find(x => /^“/.test(T(x)) && !x.children.length); if (say) say.textContent = `“${headNow()}”`;
  const go = [() => { S.backTo = 'ready'; show('review'); }, () => { S.backTo = 'ready'; show('ph_add'); }, () => headSheet(headNow(), defHead(), async v => { E().st.words = v || ''; qa(r, '[data-front]').forEach(x => { x.textContent = headNow(); }); await makeCovers().catch(() => {}); })];
  rows.forEach((b, i) => { b.onclick = () => { buzz(); close(); go[i](); }; }); r.append(dim, sh); sitLow(sh); rows[0].focus({ preventScroll: true });
}

WIRE.ready0 = WIRE.ready;
// small text pop-up for the words on the card
function headSheet(cur, def, onSave) {
  const MAX = 60, c = document.createElement('div');
  c.innerHTML = `<textarea maxlength="${MAX}" aria-label="Words on the card" placeholder="${def.replace(/"/g, '&quot;')}" style="min-height:84px"></textarea><div class="uicount"></div>`;
  const t = c.querySelector('textarea'), n = c.querySelector('.uicount');
  t.value = cur; const cnt = () => { n.textContent = `${t.value.length} / ${MAX}`; n.classList.toggle('over', t.value.length >= MAX); }; cnt(); t.addEventListener('input', cnt);
  sheet(stage, { title: 'Change the words', content: c, yes: 'Save', no: 'Cancel', onYes: () => { const v = t.value.trim().slice(0, MAX); onSave(v && v !== def ? v : null); } });
  setTimeout(() => { t.focus(); t.setSelectionRange(t.value.length, t.value.length); }, 300);
}
function toPay() { if (!S.signed) show('signin'); else show('pay'); }
// the sheets that slide over Ready: tap the dimmed page above to go back
function overSheet(r) {
  readyFill(r);
  const sheetEl = r.querySelector('.wSheetUp'), dim = r.querySelector('.wDimIn');
  if (dim) { dim.style.cursor = 'pointer'; dim.onclick = () => show('ready'); }
  if (sheetEl) { swipeDown(sheetEl, () => show('ready')); requestAnimationFrame(() => sitLow(sheetEl)); }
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
    const t = txtHas(r, 'gift is bought'); if (t) for (const n of t.childNodes) if (n.nodeType === 3) n.nodeValue = n.nodeValue.replace(/ [^.]* gift is bought straight away\./, '');
    const inFee = txt(r, 'In the gift fee'); if (inFee) inFee.textContent = money(E().PRICE);
  }
  const terms = qa(r, 'u').find(x => T(x) === 'terms'); if (terms) { terms.setAttribute('role', 'button'); terms.tabIndex = 0; terms.style.cursor = 'pointer'; terms.onclick = () => toast('The full terms come with the real app.'); }
  const pay = qa(r, 'button').filter(b => /^Pay with/.test(T(b))).pop();
  if (pay && android) pay.innerHTML = 'Pay with Google Pay';
  const card = txtHas(r, 'Apple Pay, Visa'); if (card && android) card.textContent = card.textContent.replace('Apple Pay', 'Google Pay');
  const me = $('fname').value.trim() || 'you'; swapText(r, [[/Signed in as \S+/, `Signed in as ${me}`]]); const av = qa(r, 'span').find(x => T(x) === 'S' && !x.children.length); if (av) av.textContent = me[0].toUpperCase();
  on(r, pay, () => { buzz([10, 40, 10]); E().startPaid(); S.freeUsing = r.dataset.key === 'ly3_pay'; show(w.has ? 'making' : 'making0'); });
};
WIRE.ly3_pay = WIRE.pay;
WIRE.lyh_free = r => { overSheet(r); on(r, 'Send it free', b => { b.disabled = true; buzz([10, 40, 10]); S.freeUsing = true; show('making0'); }); };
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
  ST.add(e.st.occ); S.lastFree = !!S.freeUsing; if (S.freeUsing) { ST.used = ST.used + 1; S.freeUsing = false; }
}
WIRE.sent = r => {
  // two buttons side by side (walkthrough 34): WhatsApp first, any other app second
  const wa = qa(r, 'button').find(b => /on WhatsApp$/.test(b.getAttribute('aria-label') || '')), other = qa(r, 'button').find(b => /another way$/.test(b.getAttribute('aria-label') || ''));
  const nm = words().W;
  if (wa) { wa.setAttribute('aria-label', `Send to ${nm} on WhatsApp`); on(r, wa, async () => { S.sent = false; await E().sendCard('whatsapp'); }); }
  if (other) { other.setAttribute('aria-label', `Send to ${nm} another way`); on(r, other, async () => { S.sent = false; await E().sendCard(); }); }
  const send = el(r, 'Send to ');
  if (send && !wa) on(r, send, async () => { S.sent = false; await E().sendCard(); });
  if (S.sent && send && !wa) send.lastChild.nodeValue = 'Send it again';
  on(r, 'Remind me', () => toast('Reminders come with the real app.'));
  on(r, 'Close', () => show('home'));
};
// once it's shared: the card packs itself up and goes (35a), then "Sent" (36). A cancelled share never gets here
UI.sent = () => {
  S.notifyAskedThis = false; const first = !S.sent; if (first) saveSent(); S.sent = true; S.sentAt = Date.now();
  if (S.key !== 'sent') { show('sentdone'); return; }   // shared again from the Sent page: nothing to replay
  const e = E(), w = words();
  const go = () => import('./sendoff.js?v=181').then(m => m.sendOff({ E: e, w, occ: e.st.occ, head: headOf(), raw: personRaw(), inside: !headOut(), photos: S.photos || [], giftIcon: w.has ? GIMG(w.g) : '', giftLine: e.GIFT_FOR[w.g] || 'To spend on ' + w.gw[0], cover: () => { stage.hidden = true; }, buzz })).catch(err => console.warn('send-off', err)).then(() => { barColour('#FFFCF8'); show('sentdone'); });
  // WhatsApp opens over this page: the send-off waits until they are back
  if (!document.hidden && document.hasFocus()) { setTimeout(() => { if (!document.hidden) go(); else back(); }, 350); } else back();
  function back() { let done = false; const f = () => { if (done || document.hidden) return; done = true; document.removeEventListener('visibilitychange', f); removeEventListener('focus', f); setTimeout(go, 250); }; document.addEventListener('visibilitychange', f); addEventListener('focus', f); setTimeout(f, 4000); }
};

function sentBase(r) {
  const w = words(), e = E();
  on(r, 'Close', () => show('home'));
  on(r, 'See my dottios', () => show('home'));
  on(r, 'Send another one', () => newSend());
  const again = qa(r, 'span').find(x => T(x) === 'Share the link again');
  if (again) { again.setAttribute('role', 'button'); again.tabIndex = 0; again.style.cursor = 'pointer'; again.onclick = async () => { buzz(); await e.sendCard(); }; }
  const paid = txtHas(r, 'Paid £'); if (paid) paid.textContent = S.lastFree ? (w.has ? `Paid ${money(w.amtN)} with ${android ? 'Google Pay' : 'Apple Pay'}. Your stamp card paid the fee.` : 'Sent free with your stamp card.') : `Paid ${money((w.has ? w.amtN : 0) + e.GIFT_FEE)} with ${android ? 'Google Pay' : 'Apple Pay'}. Receipt sent to your email.`;
};
function newSend(who, occ) {
  const e = E(); S.full = 0; S.pvTake = ''; S.quick = false; S.prep = 'idle'; S.sent = false; S.photos = []; S.noteSet = false; S.still = ''; S.std = ''; S.backTo = ''; e.st.words = ''; $('gnote').value = '';
  e.st.gift = 'coffee'; e.st.amt = 10; S.nameTyped = !!who; $('who').value = who || ''; if (occ) { e.st.occ = occ; S.occSet = true; }
  show('who');
}
const MASCOT = { mothersday: 'm-mothers-day', fathersday: 'm-fatehrs-day', birthday: 'm-birthday', bigbirthday: 'm-birthday', thanks: 'm-heart', treat: 'm-gift-card', anniversary: 'm-heart', wedding: 'm-celebrate', newbaby: 'm-happy', christmas: 'm-celebrate', getwell: 'm-heart', toughweek: 'm-heart', newhome: 'm-happy', justbecause: 'm-wave', congrats: 'm-celebrate' };
WIRE.home = r => {
  const l = sentList(), cur = l[0], rest = l.slice(1);
  const when = t => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const clock = t => new Date(t).toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit' });
  const gl = x => x.gift ? `£${x.amt} ${GW[x.gift][0]}` : 'No gift';
  // the newest one: what we know on this phone (watched and opened come from the server in the real app)
  const wty = qa(r, 'button').find(b => T(b) === 'Watch the thank-you'), card = wty && wty.parentElement, top = card && qa(card, 'div').find(x => x.style.fontSize === '17px' && !x.children.length);
  if (card && cur) {
    const im = card.querySelector('img'); if (im) im.src = `ui/img/w/${MASCOT[cur.occ] || 'm-wave'}.svg`;
    top.textContent = `${cur.who}, ${OCC_NAME[cur.occ] || ''}`.replace(/, $/, '');
    const g = top && top.nextElementSibling; if (g) g.textContent = gl(cur);
    const opt = qa(card, 'button').find(b => /^Options/.test(b.getAttribute('aria-label') || '')); if (opt) { opt.setAttribute('aria-label', `Options for ${cur.who}’s dottio`); opt.onclick = () => { buzz(); toast('Options come with the real app.'); }; }
    const w1 = txt(card, 'Watched twice'); if (w1) { w1.textContent = 'Sent'; w1.nextElementSibling.textContent = `${when(cur.t)} ${clock(cur.t)}`; }
    const g1 = txt(card, 'Gift opened'); if (g1) { g1.textContent = `Waiting for ${cur.who} to watch`; g1.nextElementSibling.textContent = ''; const ic = g1.previousElementSibling; if (ic) ic.outerHTML = '<span aria-hidden="true" style="width: 22px; height: 22px; border-radius: 50%; border: 2.5px solid #D9D2DE; box-sizing: border-box; display: block; flex: none"></span>'; }
    const ty = txt(card, 'Thank-you video'); if (ty) ty.parentElement.remove();
    const wt = qa(card, 'button').find(b => T(b) === 'Watch the thank-you'); if (wt) wt.remove();
  }
  const early = qa(r, 'h2').find(h => T(h) === 'Earlier'), list = early && early.parentElement.nextElementSibling;
  if (list) {
    const tpl = list.children[0]; [...list.children].forEach(c => c.remove());
    rest.forEach(x => {
      const row = tpl.cloneNode(true); list.append(row);
      const im = row.querySelector('img'); if (im) im.src = `ui/img/w/${MASCOT[x.occ] || 'm-wave'}.svg`;
      const sp = row.querySelectorAll('span'); sp[0].textContent = `${x.who}, ${OCC_NAME[x.occ] || ''}`; sp[1].textContent = `Sent ${when(x.t)}`;
      const b = row.querySelector('button'); if (b) b.onclick = () => { buzz(); newSend(x.who, x.occ); };
    });
    if (!rest.length) { early.parentElement.remove(); list.remove(); }
  }
  tabs(r); on(r, 'Home', () => {});
};
WIRE.ly3_home = r => { WIRE.home(r); stampRow(r, stampRowOf(r), true); };
// nothing sent yet: the walkthrough's home0 (next occasion coming up)
WIRE.home0 = r => {
  tabs(r); on(r, 'Home', () => {});
  // the next big day, worked out from today (the walkthrough shows Father's Day as the example)
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const sunday = (y, m, n) => { const d = new Date(y, m, 1); d.setDate(1 + (7 - d.getDay()) % 7 + 7 * (n - 1)); return d; };
  const easter = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e2 = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e2 + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); };
  const days = [];
  for (const y of [now.getFullYear(), now.getFullYear() + 1]) {
    const md = easter(y); md.setDate(md.getDate() - 21);   // UK Mother's Day: three weeks before Easter
    days.push({ d: md, occ: 'mothersday', name: 'Mother’s Day', who: 'Mum' }, { d: sunday(y, 5, 3), occ: 'fathersday', name: 'Father’s Day', who: 'Dad' }, { d: new Date(y, 11, 25), occ: 'christmas', name: 'Christmas', who: '' });
  }
  const next = days.filter(x => x.d >= now).sort((a, b) => a.d - b.d)[0];
  const n = Math.round((next.d - now) / 864e5), inT = n === 0 ? 'is today' : n === 1 ? 'is tomorrow' : `is in ${n} days`;
  swapText(r, [['Father’s Day is in 12 days', `${next.name} ${inT}`], ['Be there for Dad,', next.who ? `Be there for ${next.who},` : 'Be there for someone,'], ['Start one for Dad', next.who ? `Start one for ${next.who}` : 'Start one']]);
  const start = qa(r, 'button').find(b => /^Start one/.test(T(b))); if (start) on(r, start, () => newSend(next.who, next.occ));
  on(r, 'Send something else', () => newSend());
};

// upload a video instead of recording
const up = Object.assign(document.createElement('input'), { type: 'file', accept: 'video/*', id: 'uipick', hidden: true });
document.body.append(up);
up.onchange = () => { const f = up.files[0]; up.value = ''; if (f) UI.review(f, 0, false); };

// ---------- opening the card: the sender's preview (27 to 29) and the real thing (62 to 67) ----------
// The closed card on these pages sits exactly where the live one will be, so opening it has no cut: the page melts away round it.
const dimOf = r => r.querySelector('.wDimIn');
// Each new take previewed in full costs a paid cut-out, so a dottio has three. After that a new take is previewed on the phone's own
// cut-out, and the dark bar says so. The same take again never counts, and what they receive is always the full quality (Pay asks for it).
const FULL_PREVIEWS = 3;
function newPreview() {
  if (S.pvTake !== S.url) { S.pvTake = S.url; S.quick = (S.full || 0) >= FULL_PREVIEWS; if (!S.quick) S.full = (S.full || 0) + 1; }
  if (!S.quick) E().startPaid();
}
const theirs = () => words().who ? words().who + '’s' : 'their';
function quickBar(b) {
  if (!S.quick || !b) return; const [t, u] = qa(b, 'span').filter(x => !x.children.length && T(x)), y = theirs(), Y = y[0].toUpperCase() + y.slice(1);
  if (t) t.textContent = `A quick preview of ${y} card`; if (u) u.textContent = `${Y} will be neater round the edges`;
}
function layCard(r) {
  const img = r.querySelector('img[data-was*="cc-front"]'); if (!img) return; const pv = S.mode === 'preview', H = r.clientHeight || fitOf().H, at = frontAt(390, H), wrap = img.parentElement.parentElement;
  r.insertBefore(img, wrap); wrap.remove(); Object.assign(img.style, { position: 'absolute', left: at.left + 'px', top: at.top + 'px', width: at.width + 'px', height: at.height + 'px' });
  const h = r.querySelector('h1'), box = h && h.parentElement; if (box) { box.style.top = at.top + at.k * 343 + 16 + 'px'; box.classList.add('lcT'); }
  const logo = r.querySelector('svg[aria-label="dottio"]'), lb = logo && logo.parentElement; if (lb) { lb.style.top = Math.min(pv ? 112 : 54, at.top - 34) + 'px'; lb.classList.add('lcT'); }
  const btns = el(r, 'Open my card'); if (btns) btns.parentElement.classList.add('lcT');
  // the preview's own bar stays up all the way through
  if (pv && S.key !== 'prevopen') { const h2 = document.createElement('div'); h2.innerHTML = WALK2.prevopen; const b = h2.querySelector('.wBanner'); b.style.animation = 'none'; b.dataset.key = 'prevopen'; fill(b); quickBar(b); (dimOf(r) || r.lastElementChild).before(b); }
}
WIRE.prevopen = r => { S.mode = 'preview'; S.film23 = false; layCard(r); quickBar(r.querySelector('.wBanner')); cardPic(); on(r, 'Open my card', () => show('rcam')); on(r, 'What’s dottio?', () => show('whatis')); };
WIRE.landing = r => {
  layCard(r); const go = el(r, 'Open my card');
  if (S.recvLoading && go) { go.disabled = true; go.lastChild.nodeValue = S.recvMsg || 'Getting it ready…'; go.style.opacity = '.6'; }
  on(r, go, () => { if (S.recvLoading) { if (S.recvMsg) location.reload(); return; } show('rcam'); });
  on(r, 'What’s dottio?', () => show('whatis'));
};
WIRE.whatis = r => {
  layCard(r); const back = () => { const b = S.whatBack; S.whatBack = ''; show(b || (S.mode === 'preview' ? 'prevopen' : 'landing')); };
  qa(r, 'button').filter(b => T(b) === 'Open my card').forEach(b => on(r, b, () => S.whatBack ? back() : show('rcam')));
  const dim = dimOf(r), sh = r.querySelector('.wSheetUp'); if (dim) { dim.style.cursor = 'pointer'; dim.onclick = back; } if (sh) swipeDown(sh, back);   // outside the sheet: back to the card
};
// 64: one question, nothing chosen in advance. No = no filming code is even loaded
WIRE.rcam = r => {
  layCard(r); qa(r, 'button, a').forEach(b => { if (!b.closest('.wPop')) { b.style.pointerEvents = 'none'; b.tabIndex = -1; } });   // the page under it is only a picture now
  const pop = r.querySelector('.wPop'); if (pop) pop.style.top = Math.max(S.mode === 'preview' ? 104 : 20, Math.min(132, r.clientHeight - pop.offsetHeight - 24)) + 'px';
  const under = el(r, 'Open my card'); if (pop && under && !pop.contains(under) && pop.getBoundingClientRect().bottom > under.getBoundingClientRect().top) under.style.visibility = 'hidden';   // a short phone: no slivers of the button round the question
  const go = (cam, film) => { S.film23 = film; S.cam23 = cam; openCard(cam); };
  on(r, 'Yes, film it for me', () => go(true, true));
  on(r, 'No, just let me watch', () => go(true, false));
  on(r, 'No camera? Watch on a backdrop', () => go(false, false));
};
// this tap unlocks the sound, and on an iPhone asks for the motion sensor in the same go, for the tilt
async function openCard(cam) {
  const e = E(), stageJs = import('./stage23.js?v=181'); stageJs.catch(() => {});
  try { const v = e.video; if (v && v.paused) { v.muted = false; const p = v.play(); if (p) p.then(() => v.pause()).catch(() => {}); } } catch {}
  try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().catch(() => {}); } catch {}
  if (S.prep === 'fail') { errSheet(S.prepErr); return; }
  // the question goes, and the card is alone on its page
  const r = stage.querySelector('[data-key]'), pop = r.querySelector('.wPop'), dim = dimOf(r);
  [pop, dim].forEach(n => { if (!n) return; n.style.pointerEvents = 'none'; n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }); });
  const wait = setTimeout(() => { const b = el(r, 'Open my card'); if (b) { b.lastChild.nodeValue = 'Getting it ready…'; b.style.opacity = '.6'; const a = b.nextElementSibling; if (a) a.style.visibility = 'hidden'; } }, 200);
  const failed = msg => { clearTimeout(wait); toast(msg, 3500); show(S.mode === 'preview' ? 'prevopen' : 'landing'); };
  // the sender can get here before their own clip is cut out
  for (let i = 0; S.mode === 'preview' && !e.ready && S.prep !== 'fail' && i < 240; i++) await new Promise(ok => setTimeout(ok, 250));
  if (S.mode === 'preview' && !e.ready) { failed('Your video needs another go'); return; }
  let stream = null;
  if (cam) { try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false }); } catch (err) { console.warn('camera', err); } }
  const stopCam = () => stream && stream.getTracks().forEach(t => t.stop());
  if (S.key !== 'rcam') { stopCam(); clearTimeout(wait); return; }   // they went back while it was getting ready
  if (!e.win.can) { stopCam(); failed('Still getting it ready. Try again in a moment.'); return; }
  $('ov').style.display = 'none';
  const w = words(), pv = S.mode === 'preview';
  try {
    (await stageJs).openStage23({
      E: e, w, occ: e.st.occ, stream, mode: pv ? 'preview' : 'recv', quick: pv && S.quick, film: !!(S.film23 && stream), photos: S.photos || [], buzz, android,
      head: headOf(), inside: !headOut(), giftIcon: GIMG(w.g), giftLine: e.GIFT_FOR[w.g] || 'To spend on ' + w.gw[0], code: e.giftCode, useBy: useBy(false),
      // the live card is ready: the words on the page fade, then it takes its picture's place
      take: () => { clearTimeout(wait); qa(r, '.lcT').forEach(n => n.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards', easing: 'ease-out' })); return new Promise(ok => setTimeout(ok, 270)); },
      hide: () => { stage.hidden = true; barColour('#2B1A3A'); },
      thank: async k => { const t = k === 'love' ? `Love it ${w.M}! Thank you x` : `Thank you ${w.M}! I loved my dottio x`; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Copied. Paste it in a message.'); } return true; } catch { return false; } },
      onExit: why => {
        if (why === 'back') { sendOneBack(); return; }
        if (!pv) { show('landing'); if (why === 'fail') toast('This phone couldn’t play it here. Try again.', 3500); return; }
        S.mode = 'send';
        if (why === 'send') { show('ready'); toPay(); return; }
        if (why === 'again') { S.backTo = 'ready'; openCamera(); return; }
        show('ready'); if (why === 'fail') toast('This phone couldn’t play it here. Try again.', 3500);
      },
    });
  } catch (err) { console.warn('card', err); stopCam(); if (pv) S.mode = 'preview'; failed('This phone couldn’t play it here. Try again.'); }
}
// the engine is ready to show this dottio
UI.recvOpen = async () => {
  if (S.mode !== 'recv') return;
  saveGot(); await Promise.race([cardPic(false), new Promise(ok => setTimeout(ok, 4000))]);   // the first thing Mum sees is the card itself
  S.recvLoading = false; if (S.key === 'desktop') return; show('landing');
};

// ---------- stamps (walkthrough 38 to 53): every dottio sent earns one, ten fill a card, the next one's on us ----------
// Kept on this phone in the test (the real app keeps the card on the server and only stamps once the payment clears).
const OCC_ART = { mothersday: 'a-mothers-day', fathersday: 'a-fathers-day', birthday: 'a-birthday', bigbirthday: 'a-birthday-2', thanks: 'a-heart', anniversary: 'a-anniversary', wedding: 'a-wedding', newbaby: 'a-new-baby', christmas: 'a-christmas', getwell: 'a-get-well-soon', toughweek: 'a-heart', newhome: 'a-moving-home', treat: 'a-gift-card', justbecause: 'a-wave', congrats: 'a-birthday-2' };
const ST = {
  get all() { try { return JSON.parse(localStorage.getItem('dt-stamps') || '[]'); } catch { return []; } },
  set all(v) { try { localStorage.setItem('dt-stamps', JSON.stringify(v.slice(-400))); } catch {} },
  get used() { try { return +localStorage.getItem('dt-freeused') || 0; } catch { return 0; } },
  set used(v) { try { localStorage.setItem('dt-freeused', String(v)); } catch {} },
  get n() { return this.all.length; },
  get onCard() { const n = this.n; return n % 10 || (n && this.free > 0 ? 10 : 0); },   // a full card stays full until its free one is used or a new one starts
  get free() { return Math.floor(this.n / 10) - this.used; },
  add(occ) { const a = this.all; a.push({ occ, t: Date.now() }); this.all = a; },
};
const NUMW = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const dayOf = t => new Date(t).getDate();
const stampSub = k => k >= 10 ? 'Your next one’s on us' : k === 9 ? 'One more and it’s on us' : `${10 - k} more and one’s on us`;
// one stamp: the occasion's art, a postmark with the day
function stampSvg(svg, s) {
  if (!svg || !s) return;
  const art = `ui/img/w/${OCC_ART[s.occ] || 'a-wave'}.svg`;
  svg.querySelectorAll('image').forEach(im => im.setAttribute('href', art));
  const d = new Date(s.t); svg.setAttribute('aria-label', `${OCC_NAME[s.occ] || 'dottio'}, ${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`);
  const tx = svg.querySelector('text'); if (tx) tx.textContent = dayOf(s.t);
}
// the row under the ticks on Sent (38) and on Home (45)
function stampRow(r, row, home) {
  if (!row) return;
  const k = ST.onCard, last = ST.all.slice(-(k || 1));
  if (home) {
    const svgs = qa(row, 'svg[role=img]'), recent = last.slice(-svgs.length);
    svgs.forEach((sv, i) => { const s = recent[i]; if (s) stampSvg(sv, s); else sv.parentElement.style.display = 'none'; });
    const t2 = qa(row, 'span').find(x => /of 10/.test(T(x)) && !x.children.length); if (t2) t2.textContent = k >= 10 ? '10 of 10. Your next one’s on us' : `${k} of 10. ${stampSub(k)}`;
    if (!k) row.parentElement.remove();
  } else {
    stampSvg(row.querySelector('svg[role=img]'), ST.all[ST.n - 1]);
    const t1 = qa(row, 'span').find(x => /^Stamped/.test(T(x)) && !x.children.length), t2 = t1 && t1.nextElementSibling;
    if (t1) t1.textContent = `Stamped. That’s ${k} of 10`; if (t2) t2.textContent = stampSub(k);
  }
  row.style.cursor = 'pointer'; row.setAttribute('role', 'button'); row.tabIndex = 0; row.setAttribute('aria-label', 'Open your stamp card');
  row.onclick = () => { buzz(); S.cardBack = S.key; show('stamps'); };
}
const stampRowOf = r => { const t = qa(r, 'span').find(x => /^Stamped\.|^Stamp card$/.test(T(x))); let row = t; while (row && row.parentElement && !/border-radius: 20px/.test(row.getAttribute('style') || '')) row = row.parentElement; return row && row !== r ? row : null; };
// the card itself: 46 (n of 10), 49 (one to go), 50 (full), 51 (fresh card with a free one waiting)
function stampKey() { const k = ST.onCard, f = ST.free; return k >= 10 ? 'ly3_full' : f > 0 ? 'lyh_more' : k === 9 ? 'ly3_nine' : 'ly3_card'; }
WIRE.stamps = r => {
  const k = ST.onCard, f = ST.free, mine = ST.all.slice(ST.n - k);
  const back = r.querySelector('svg path[d="M15 5l-7 7 7 7"]'); const bk = back && back.closest('span');
  if (bk) { bk.setAttribute('role', 'button'); bk.setAttribute('aria-label', 'Back'); bk.tabIndex = 0; bk.style.cursor = 'pointer'; bk.onclick = () => { buzz(); show(S.cardBack === 'ly3_sent' || S.cardBack === 'sentdone' ? 'sentdone' : 'home'); }; }
  const grid = qa(r, 'div').find(x => /repeat\(5/.test(x.style.gridTemplateColumns));
  if (grid) {
    const kids = [...grid.children], stampT = kids.find(x => x.tagName.toLowerCase() === 'svg' && x.getAttribute('aria-label') !== 'Free one'), emptyT = kids.find(x => x.tagName.toLowerCase() === 'div'), freeT = kids[9];
    grid.innerHTML = '';
    for (let i = 0; i < 10; i++) {
      let n;
      if (i < mine.length && i < 9) { n = stampT.cloneNode(true); stampSvg(n, mine[i]); n.style.transform = `rotate(${[-4, 3, -2, 5, -3, 2, -5, 4, -1][i]}deg)`; }
      else if (i === 9) n = freeT.cloneNode(true);
      else if (emptyT) { n = emptyT.cloneNode(true); n.textContent = i + 1; }
      if (n) grid.append(n);
    }
  }
  const cnt = qa(r, 'span').find(x => /^\d+ of 10$/.test(T(x))); if (cnt) cnt.textContent = `${k} of 10`;
  const say = qa(r, 'div').find(x => !x.children.length && /down|go!|on us\.|Four to go/.test(T(x)));
  if (say && k < 9) say.textContent = k === 0 ? 'Your first stamp is one dottio away!' : `${NUMW[k]} down. ${NUMW[10 - k]} to go!`;
  if (say && f > 0 && k < 10) say.textContent = k ? `A fresh card. ${NUMW[k]} down already!` : 'A fresh card, ready to go!';
  const fw = qa(r, 'span,div').find(x => /free ones? waiting$/.test(T(x)) && !x.children.length); if (fw) fw.textContent = f > 1 ? `${f} free ones waiting` : '1 free one waiting';
  // what's coming up next (the same UK calendar as Home)
  const nx = nextDay(), nh = qa(r, 'span,div').find(x => / is next$/.test(T(x)) && !x.children.length), nd = nh && nh.nextElementSibling;
  if (nh && nx) { nh.textContent = `${nx.name} is next`; if (nd) nd.textContent = `${nx.who ? nx.who + ', ' : ''}${nx.d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}`; }
  on(r, 'Start one', () => newSend(nx && nx.who, nx && nx.occ));
  on(r, 'Start a dottio', () => newSend());
  on(r, 'Start my free one', () => newSend());
  on(r, 'Use it', () => newSend());
  on(r, 'Save it for later', () => show('home'));
  on(r, 'How it works', () => sheet(stage, { title: 'How stamps work', body: 'Every dottio you send earns a stamp. Ten fill the card and your next one’s on us. It doesn’t run out, and it’s only used when that dottio is sent.', yes: 'Got it' }));
};
// the next big day in the UK calendar (Home before your first one, and the stamp card)
function nextDay() {
  const now = new Date(); now.setHours(0, 0, 0, 0);
  const sunday = (y, m, n) => { const d = new Date(y, m, 1); d.setDate(1 + (7 - d.getDay()) % 7 + 7 * (n - 1)); return d; };
  const easter = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e2 = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e2 + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(y, mo - 1, da); };
  const days = [];
  for (const y of [now.getFullYear(), now.getFullYear() + 1]) {
    const md = easter(y); md.setDate(md.getDate() - 21);
    days.push({ d: md, occ: 'mothersday', name: 'Mother’s Day', who: 'Mum' }, { d: sunday(y, 5, 3), occ: 'fathersday', name: 'Father’s Day', who: 'Dad' }, { d: new Date(y, 11, 25), occ: 'christmas', name: 'Christmas', who: '' });
  }
  return days.filter(x => x.d >= now).sort((a, b) => a.d - b.d)[0];
}

// ---------- Sent (36 to 41): the full celebration the first time, a wave after that; the stamp lands; one ask for notifications ----------
function sentFill(r) {
  sentBase(r);
  if (!words().has) {   // no treat in this one: nothing to say about opening it
    const row = txt(r, 'Gift opened'), t = txtHas(r, 'watches it and opens the gift'); if (row) row.parentElement.style.display = 'none'; if (t) t.textContent = t.textContent.replace(' and opens the gift', '');
  }
  let row = stampRowOf(r);
  if (!row && ST.n) {   // the first screen (36) has no stamp row in the drawing: the same row as 38, under the ticks
    const m = (WALK2.ly3_sent || '').match(/<div style="margin: 14px 24px 0; display: flex; align-items: center; gap: 12px; padding: 10px 14px 10px 10px; border-radius: 20px;[\s\S]*?<path d="M9 5l7 7-7 7"\/><\/svg><\/div>/);
    const again = qa(r, 'span').find(x => T(x) === 'Share the link again'), at = again && again.closest('div[style*="justify-content: center"]');
    if (m && at) { const h = document.createElement('div'); h.innerHTML = m[0]; row = h.firstElementChild; at.before(row); }
  }
  stampRow(r, row, false);
}
WIRE.sentdone = sentFill; WIRE.ly3_sent = sentFill; WIRE.dl_wave = sentFill;
WIRE.notify = r => {
  sentFill(r);
  const done = () => { show('sentdone'); };
  on(r, 'Yes, let me know', async () => { markSeen('notify'); try { if (window.Notification && Notification.permission === 'default') await Notification.requestPermission(); } catch {} done(); });
  on(r, 'Not now', () => { try { localStorage.setItem('dt-notify-no', String((+localStorage.getItem('dt-notify-no') || 0) + 1)); } catch {} done(); });
};
const askNotify = () => { if (!window.Notification || Notification.permission !== 'default' || seen('notify')) return false; let no = 0; try { no = +localStorage.getItem('dt-notify-no') || 0; } catch {} if (no >= 2) return false; if (no === 1 && S.notifyAskedThis) return false; return true; };

// ---------- Received (57, 58) and your account (59) ----------
const gotList = () => { try { return JSON.parse(localStorage.getItem('dt-got') || '[]'); } catch { return []; } };
function saveGot() {
  const w = words(), u = location.href.split('#')[0]; let l = gotList().filter(x => x.u !== u);
  l.unshift({ u, from: w.M, occ: E().st.occ, gift: w.has ? w.g : '', amt: w.has ? w.amtN : 0, t: Date.now() });
  try { localStorage.setItem('dt-got', JSON.stringify(l.slice(0, 30))); } catch {}
}
function tabs(r) {
  on(r, 'Your account', () => show('account'));
  on(r, 'Make a new dottio', () => newSend());
  on(r, 'Home', () => show('home'));
  on(r, 'Received', () => show('received'));
}
async function pasteLink(inp) {
  let t = inp && inp.value.trim();
  if (!t) { try { t = (await navigator.clipboard.readText()).trim(); if (inp) inp.value = t; } catch {} }
  const m = t && t.match(/[?&]card=([A-Za-z0-9_-]+)/);
  if (m) { location.href = `${location.origin}${location.pathname}?card=${m[1]}`; return; }
  if (inp) { inp.style.boxShadow = 'inset 0 0 0 2px #F2475F'; let line = inp.parentElement.parentElement.querySelector('.uiPasteErr'); if (!line) { line = document.createElement('div'); line.className = 'uiPasteErr'; line.style.cssText = 'margin-top:6px;font-size:13px;font-weight:600;color:#D22F4A'; inp.parentElement.after(line); } line.textContent = 'That doesn’t look like a dottio link. Paste the whole link.'; }
}
WIRE.received = r => {
  tabs(r);
  const l = gotList(), first = txt(r, 'Sam, Mother’s Day') || qa(r, 'div').find(x => /, Mother’s Day$/.test(T(x)) && !x.children.length);
  let card = first; while (card && card.parentElement && !qa(card, 'button').some(b => T(b) === 'Watch')) card = card.parentElement;
  if (card && card !== r) {
    const host = card.parentElement, tpl = card;
    l.forEach((x, i) => {
      const c = i ? tpl.cloneNode(true) : tpl; if (i) host.insertBefore(c, tpl.nextSibling);
      const im = c.querySelector('img'); if (im) im.src = `ui/img/w/${MASCOT[x.occ] || 'm-wave'}.svg`;
      const nm = qa(c, 'div,span').find(z => !z.children.length && /, /.test(T(z))); if (nm) nm.textContent = `${x.from}, ${OCC_NAME[x.occ] || 'dottio'}`;
      const g = qa(c, 'div,span').find(z => !z.children.length && /inside$/.test(T(z))); if (g) g.textContent = x.gift ? `£${x.amt} ${GW[x.gift][0]} inside` : `Opened ${new Date(x.t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
      const b = qa(c, 'button').find(z => T(z) === 'Watch'); if (b) b.onclick = () => { buzz(); location.href = x.u; };
    });
  }
  const inp = r.querySelector('input'); if (inp) { inp.readOnly = false; inp.addEventListener('keydown', e => { if (e.key === 'Enter') pasteLink(inp); }); }
  on(r, 'Paste', () => pasteLink(inp));
};
WIRE.received0 = WIRE.received;
WIRE.account = r => {
  const me = $('fname').value.trim(), l = sentList();
  on(r, 'Back', () => show('home'));
  swapText(r, [['Signed in with Apple, no password', S.signed ? `Signed in with ${android ? 'Google' : 'Apple'}, no password` : 'Signs in when you send your first dottio']]);
  const nm = qa(r, 'div,span').find(x => !x.children.length && (T(x) === words().M || T(x) === 'Sam')); if (nm) nm.textContent = me || 'You';
  const rem = qa(r, 'span,div').find(x => !x.children.length && /, Gran$/.test(T(x))); if (rem) rem.textContent = 'Mother’s Day, Father’s Day, birthdays';
  const av = qa(r, 'span,div').find(x => !x.children.length && /^[A-Z]$/.test(T(x))); if (av) av.textContent = (me || 'You')[0].toUpperCase();
  const row = t => qa(r, 'button').find(b => T(b).startsWith(t));
  const count = (b, n) => { const c = b && qa(b, 'span').find(x => /^\d+$/.test(T(x))); if (c) { if (n) c.textContent = n; else c.remove(); } };
  count(row('My videos'), 0); count(row('Sent dottios'), l.length);
  swapText(r, [['Mother’s Day, Father’s Day, Gran', 'Mother’s Day, Father’s Day, birthdays']]);
  const mail = s => { location.href = `mailto:hello@dottio.co.uk?subject=${encodeURIComponent(s)}`; };
  on(r, row('My videos'), () => sheet(stage, { title: 'My videos', body: 'Videos you save to use again will show up here.', yes: 'OK' }));
  on(r, row('Sent dottios'), () => show('home'));
  on(r, row('Reminders'), () => sheet(stage, { title: 'Reminders', body: 'We’ll nudge you before Mother’s Day, Father’s Day and the birthdays you add. Reminders arrive with the app.', yes: 'OK' }));
  on(r, row('Help and contact'), () => mail('dottio help'));
  on(r, row('Privacy and terms'), () => show('r_privacy'));
  on(r, 'Sign out', () => { S.signed = false; show('home'); });
  on(r, 'Delete my account', () => sheet(stage, { title: 'Delete your account', q: true, body: 'This deletes your account, your clips and the dottios you’ve sent from this phone. It can’t be undone.', yes: 'Delete my account', no: 'Keep it', onYes: () => { try { ['arcard-sent', 'dt-stamps', 'dt-freeused', 'dt-got'].forEach(k => localStorage.removeItem(k)); } catch {} S.signed = false; show('home'); } }));
};
WIRE.r_privacy = r => { on(r, 'Got it', () => show(S.mode === 'recv' ? 'landing' : 'account')); on(r, 'Close', () => show('account')); on(r, 'Back', () => show('account')); };

// ---------- Mum's turn: "Send one back" (68) and "On its way to Sam" (70) ----------
function sendOneBack() {
  const w = words(); buzz();
  location.href = `${location.origin}${location.pathname}?back=${encodeURIComponent(w.M)}`;
}
// ---------- Mum's link when it can't open yet (78, 79) or is opened on a computer (80) ----------
UI.recvFail = kind => {
  S.recvLoading = false; S.recvFailKind = kind;
  if (S.key === 'desktop') return;   // the computer page stays; "watch it here" says what happened
  if (kind === 'gone') { show('expired'); return; }
  // still being wrapped up, or the signal dipped: a short wait, and the page carries on by itself
  S.recvFailed = true; show('notready');
  clearTimeout(S.retryT); S.retryT = setTimeout(() => location.reload(), 15000);
};
WIRE.notready = r => { on(r, 'What’s dottio?', () => { S.whatBack = 'notready'; show('whatis'); }); };
WIRE.expired = r => {
  const w = words(), name = w.M && w.M !== 'Someone' ? w.M : '';
  if (!name) swapText(r, [[/Ask Someone to send it again/, 'Ask them to send it again'], [/Someone can send it again in a tap\./, 'They can send it again in a tap.']]);
  on(r, 'Ask ', async () => { const t = `Hi${name ? ' ' + name : ''}! The dottio you sent me has been tidied away. Could you send it again? x`; try { if (navigator.share) await navigator.share({ text: t }); else { await navigator.clipboard.writeText(t); toast('Copied. Paste it in a message.'); } } catch {} });
  on(r, 'Make your own dottio', () => { location.href = location.origin + location.pathname; });
  on(r, 'Get in touch', () => { location.href = 'mailto:hello@dottio.co.uk?subject=' + encodeURIComponent('My dottio link'); });
};
const onComputer = () => matchMedia('(pointer: fine)').matches && !matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) > 600;
function qrSvg(svg, text) {
  const q = window.qrcode && window.qrcode(0, 'M'); if (!q || !svg) return;
  q.addData(text); q.make(); const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  svg.setAttribute('viewBox', `0 0 ${n} ${n}`); svg.innerHTML = `<path d="${d}"/>`;
}
const loadQR = () => window.qrcode ? Promise.resolve() : new Promise(ok => { const s = document.createElement('script'); s.src = 'vendor/qrcode.js'; s.onload = ok; s.onerror = ok; document.head.append(s); });
WIRE.desktop = r => {
  const svg = r.querySelector('svg[aria-label^="QR code"]');
  loadQR().then(() => qrSvg(svg, location.href.split('#')[0]));
  on(r, 'Or watch it here instead', () => { if (S.recvFailKind) { const k = S.recvFailKind; S.recvFailKind = ''; UI.recvFail(k); } else show('landing'); });
};

// ---------- sending trouble (75, 76) ----------
addEventListener('offline', () => { if (['making', 'making0', 'sent'].includes(S.key)) { S.beforeOff = S.key; show('nosignal'); } });
addEventListener('online', () => { if (S.key === 'nosignal') show(S.beforeOff || 'making'); });
WIRE.nosignal = r => {
  const w = words(); if (!w.has) { const g = qa(r, 'span').find(x => /Gift$/.test(T(x))); if (g) g.remove(); }
};
WIRE.upfail = r => {
  on(r, 'Try again', () => { S.prep = 'busy'; E().makeTwin(S.blob, S.dur); show(words().has ? 'making' : 'making0'); });
  on(r, 'Save it and send later', () => show('ready'));
  on(r, 'Get in touch', () => { location.href = 'mailto:hello@dottio.co.uk?subject=' + encodeURIComponent('A dottio that didn’t send'); });
};

// ---------- Android (82 to 88) and the system Back gesture ----------
WIRE.a_signin = r => WIRE.signin(r);
WIRE.a_pay = r => WIRE.pay(r);
// Android's own back arrow in place of the chevron, everywhere
function androidBack(root) {
  if (!android) return;
  qa(root, 'path[d="M15 5l-7 7 7 7"], path[d="M15 18l-6-6 6-6"]').forEach(p => p.setAttribute('d', 'M20 12H5M11 5l-7 7 7 7'));
}
// Back (gesture, button or key) closes the top sheet first, then steps back like the screen's own Back or Close
history.replaceState({ dt: 1 }, '');
history.pushState({ dt: 2 }, '');
addEventListener('popstate', () => {
  let go = null;
  const bg = document.querySelector('.uish-bg');
  if (bg) go = () => bg.click();
  else if (cap.style.display === 'block' && $('cClose')) go = () => $('cClose').click();
  else if (!stage.hidden && stage.querySelector('.art')) { const b = qa(stage.querySelector('.art'), 'button,[role=button]').find(x => /^(Back|Close)$/.test(x.getAttribute('aria-label') || '')); if (b) go = () => b.click(); }
  if (go) { history.pushState({ dt: 2 }, ''); go(); } else history.back();   // nothing to step back to: leave as normal
});

// the keyboard (119 to 122): whatever you're typing in stays in view above it
document.addEventListener('focusin', ev => {
  const t = ev.target; if (!t.closest || !t.closest('#stage') || !t.matches('input, textarea, [contenteditable]') || t.closest('.uish')) return;   // sheets move themselves
  setTimeout(() => { try { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch {} }, 350);
});

// ---------- Edit video (walkthrough 17 and 18): Trim | Framing ----------
// Opens from the review's Edit and from Ready's "Trim your video". Nothing changes until Save.
const vidDur = () => { const v = E().video; return (v && v.dur) || S.dur || 0; };
function openEdit(tab = 'edit') {
  const e = E();
  if (!e.ready || !e.trim) { S.editWait = tab; toast('Getting your clip ready…', 3000); return; }
  if (revV) revV.pause();
  S.auto = S.auto || { ...e.trim };   // the automatic cut, kept for this clip
  S.ed = { tin: e.trim.tin, tout: e.trim.tout, f: { ...(e.framing || { dx: 0, dy: 0, s: 1 }) } };
  S.editFrom = S.key === 'framing' || S.key === 'edit' ? S.editFrom : S.key;
  if (!S.thumbs) makeThumbs();
  show(tab);
}
function editBack(saved) {
  S.ed = null;
  if (S.editFrom === 'ready') { show('ready'); return; }
  show('review');
  if (saved) setTimeout(() => { const t = E().trim; if (t && revV) { revV.currentTime = t.tin; revV.play().catch(() => {}); } }, 60);
}
async function editSave() {
  const e = E(), d = S.ed; if (!d) return editBack(false);
  e.setTrim(d.tin, d.tout);
  const f0 = JSON.stringify(e.framing || null); e.framing = d.f; const moved = JSON.stringify(e.framing || null) !== f0;
  const a = S.auto || { tin: 0, tout: vidDur() };
  S.trimmed = d.tin > 0.05 || d.tout < vidDur() - 0.05; S.dur = d.tout - d.tin; S.noteShown = true;
  S.trimNote = S.trimmed ? `${d.tin > 0.05 && d.tout < vidDur() - 0.05 ? 'Start and end' : d.tin > 0.05 ? 'Start' : 'End'} trimmed` : '';
  void a;
  if (moved) { try { await makeCovers(); } catch {} }
  editBack(true);
}
// small pictures along the filmstrip, taken once per clip
function makeThumbs() {
  if (!S.url) return;
  const url = S.url, v = document.createElement('video'); Object.assign(v, { src: url, muted: true, playsInline: true, preload: 'auto' });
  const out = []; let i = 0; const N = 10;
  v.onloadedmetadata = () => { const d = isFinite(v.duration) ? v.duration : vidDur(); const next = () => { if (i >= N || S.url !== url) { S.thumbs = out; if (S.key === 'edit') stripPaint(); return; } v.currentTime = Math.min(d - 0.05, (i + 0.5) / N * d); }; v.onseeked = () => { const c = document.createElement('canvas'), k = 120 / v.videoHeight; c.width = Math.round(v.videoWidth * k); c.height = 120; const x = c.getContext('2d'); if (S.mirror) { x.translate(c.width, 0); x.scale(-1, 1); } x.drawImage(v, 0, 0, c.width, c.height); out.push(c.toDataURL('image/jpeg', 0.7)); i++; next(); }; next(); };
}
let stripPaint = () => {};
WIRE.edit = r => {
  const d = S.ed; if (!d) { show('review'); return; }
  const D = vidDur(), a = S.auto || { tin: 0, tout: D };
  on(r, 'Close', () => editBack(false));
  editTabs(r, 'edit');
  // the clip itself, in the card
  const pic = r.querySelector('img[src*="framed"]'), card = pic && pic.parentElement, badge = card && card.querySelector('span');
  let v = null;
  if (card && S.url) {
    v = document.createElement('video'); Object.assign(v, { src: S.url, playsInline: true }); v.setAttribute('playsinline', '');
    v.style.cssText = 'width:100%;height:100%;object-fit:cover;object-position:50% 20%;display:block' + (S.mirror ? ';transform:scaleX(-1)' : '');
    pic.replaceWith(v); v.onloadedmetadata = () => { v.currentTime = d.tin; };
    const sync = () => { if (badge) badge.style.opacity = v.paused ? '1' : '0'; };
    v.onplay = v.onpause = sync;
    v.ontimeupdate = () => { if (!v.paused && v.currentTime >= d.tout - 0.03) { v.pause(); v.currentTime = d.tin; } };
    card.style.cursor = 'pointer'; card.setAttribute('role', 'button'); card.setAttribute('aria-label', 'Play the trimmed clip');
    card.onclick = () => { buzz(6); if (v.paused) { if (v.currentTime < d.tin || v.currentTime >= d.tout - 0.05) v.currentTime = d.tin; v.muted = false; v.play().catch(() => { v.muted = true; v.play().catch(() => {}); }); } else v.pause(); };
    if (badge) badge.style.transition = 'opacity .2s';
  }
  // the filmstrip and its yellow handles
  const strip = qa(r, 'div').find(x => x.style.gap === '2px' && x.children.length >= 8), wrap = strip && strip.parentElement;
  const box = wrap && qa(wrap, ':scope > div').find(x => /FDB52F|253, 181, 47/.test(x.style.border || x.style.borderColor));
  const times = wrap && qa(wrap, 'span').filter(x => /^\d:\d\d$/.test(T(x)));
  const msg = qa(r, 'p').find(p => /handles/.test(T(p)));
  const cells = strip ? [...strip.children] : [];
  stripPaint = () => {
    if (S.key !== 'edit' || !strip) return;
    cells.forEach((c, i) => { const th = S.thumbs && S.thumbs[Math.min(S.thumbs.length - 1, Math.floor(i / cells.length * S.thumbs.length))]; c.style.background = th ? `url(${th}) center / cover` : 'rgba(255,255,255,.08)'; const mid = (i + 0.5) / cells.length * D; c.style.opacity = mid >= d.tin && mid <= d.tout ? '1' : '.45'; });
  };
  if (box) { box.style.bottom = 'auto'; box.style.height = '70px'; }   // round the pictures only, clear of the times under them
  const paint = () => {
    if (box && D) { box.style.left = (d.tin / D * 100) + '%'; box.style.right = ((1 - d.tout / D) * 100) + '%'; }
    if (times && times.length === 2) { times[0].textContent = mmss(d.tin); times[1].textContent = mmss(d.tout); }
    stripPaint();
  };
  if (msg) {
    const cutA = Math.round(a.tin), cutZ = Math.round(D - a.tout);
    msg.textContent = cutA >= 1 && cutZ >= 1 ? (cutA === cutZ ? `We snipped ${cutA} s off each end. Drag the yellow handles to change it.` : `We snipped ${cutA} s off the start and ${cutZ} s off the end. Drag the yellow handles to change it.`)
      : cutA >= 1 ? `We snipped ${cutA} s off the start. Drag the yellow handles to change it.` : cutZ >= 1 ? `We snipped ${cutZ} s off the end. Drag the yellow handles to change it.` : 'Drag the yellow handles to cut the start or the end.';
  }
  if (box && wrap) {
    box.style.cursor = 'ew-resize'; box.style.touchAction = 'none'; wrap.style.touchAction = 'none';
    let grab = null;
    const tOf = ev => { const rc = strip.getBoundingClientRect(); return Math.max(0, Math.min(1, (ev.clientX - rc.left) / rc.width)) * D; };
    wrap.addEventListener('pointerdown', ev => { if (!D) return; const t = tOf(ev); grab = Math.abs(t - d.tin) <= Math.abs(t - d.tout) ? 'a' : 'b'; try { wrap.setPointerCapture(ev.pointerId); } catch {} move(ev); if (v) v.pause(); });
    const move = ev => { if (!grab) return; const t = tOf(ev); if (grab === 'a') d.tin = Math.min(t, d.tout - 1); else d.tout = Math.max(t, d.tin + 1); paint(); if (v) v.currentTime = grab === 'a' ? d.tin : d.tout; };
    wrap.addEventListener('pointermove', move);
    const up = () => { if (grab) buzz(6); grab = null; };
    wrap.addEventListener('pointerup', up); wrap.addEventListener('pointercancel', up);
  }
  paint();
  on(r, 'Save', () => { if (v) v.pause(); editSave(); });
  on(r, 'Keep the whole thing', () => { if (v) v.pause(); d.tin = 0; d.tout = D; editSave(); });
};
function editTabs(r, now) {
  const tabs = qa(r, '[role=tablist] span');
  tabs.forEach(t => { t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', String((T(t) === 'Trim') === (now === 'edit'))); t.tabIndex = 0; t.style.cursor = 'pointer';
    t.onclick = () => { const to = T(t) === 'Trim' ? 'edit' : 'framing'; if (to !== now) { buzz(6); r.querySelectorAll('video').forEach(x => x.pause()); show(to); } }; });
}
// Framing: drag to move, pinch to zoom, snaps to a good crop. The same numbers move the person in Mum's frame.
WIRE.framing = r => {
  const d = S.ed; if (!d) { show('review'); return; }
  on(r, 'Close', () => editBack(false));
  editTabs(r, 'framing');
  // the real open card, live, with them in it exactly as it will be sent
  const img = r.querySelector('img[data-was*="cc-open"]'), win = img && img.parentElement; if (!win) return;
  const R = Math.min(2, devicePixelRatio || 1), c = document.createElement('canvas'); c.style.cssText = 'display:block;width:310px;height:360.5px;touch-action:none;cursor:grab';
  img.replaceWith(c); qa(win, ':scope > div').forEach(x => { x.style.pointerEvents = 'none'; });   // the crop box sits over the picture: touches go through to it
  const cs = E().cutStill; let liveCut = null, alive = true, view = null, asked = false;
  const paint = () => { asked = false; if (view && c.isConnected) { const p = personRaw(liveCut, d.f); if (p) view.draw(p); } };
  const draw = () => { if (!asked) { asked = true; requestAnimationFrame(paint); } };
  cardView(c, { occ: E().st.occ, head: headOf(), inside: !headOut() }, 310 / 350 * R).then(v => { if (!c.isConnected) { v.drop(); return; } view = v; draw(); }).catch(err => {
    console.warn('framing', err); const x = (c.width = 620, c.height = 721, c.getContext('2d')); view = { draw: p => { x.fillStyle = coloursFor(E().st.occ).deep; x.fillRect(0, 0, 620, 721); x.drawImage(p, 34, 0, 552, 662); }, drop() {} }; draw();
  });
  const letGo = new MutationObserver(() => { if (!c.isConnected) { letGo.disconnect(); alive = false; if (view) view.drop(); view = null; } }); letGo.observe(stage, { childList: true });
  // the cut-out video, looping inside the trimmed part, moving as they drag or pinch
  if (cs && S.url) {
    const lv = document.createElement('video'); Object.assign(lv, { src: S.url, muted: true, loop: false, playsInline: true }); lv.setAttribute('playsinline', '');
    const tmp = document.createElement('canvas'), mk = document.createElement('canvas'), mx = mk.getContext('2d'), tx = tmp.getContext('2d');
    tmp.width = cs.c.width; tmp.height = cs.c.height; let lastF = null;
    const a0 = (d.tin || 0), b0 = (d.tout || vidDur());
    lv.onloadedmetadata = () => { lv.currentTime = a0; lv.play().catch(() => {}); };
    const step = () => {
      if (!alive || !r.isConnected) { try { lv.pause(); } catch {} return; }
      if (lv.currentTime >= b0 - 0.03 || lv.ended) { lv.currentTime = a0; lv.play().catch(() => {}); }
      const mm = lv.readyState >= 2 && E().maskAt(lv.currentTime);
      if (mm && mm.f !== lastF) {
        lastF = mm.f; mk.width = mk.height = mm.MS; const id = mx.createImageData(mm.MS, mm.MS); for (let i = 0; i < mm.MS * mm.MS; i++) id.data[i * 4 + 3] = mm.f.m[i]; mx.putImageData(id, 0, 0);
        tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, tmp.width, tmp.height); tx.drawImage(lv, 0, 0, tmp.width, tmp.height);
        tx.globalCompositeOperation = 'destination-in'; tx.drawImage(mk, 0, 0, tmp.width, tmp.height);
        liveCut = tmp; draw();
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const clamp = () => { const f = d.f; f.s = Math.max(1, Math.min(1.8, f.s)); f.dx = Math.max(-0.3, Math.min(0.3, f.dx)); f.dy = Math.max(-0.3, Math.min(0.3, f.dy)); };
  const snap = () => { const f = d.f, from = { ...f }; const S0 = [1, 1.15, 1.3, 1.5].find(z => Math.abs(z - f.s) < 0.07); if (S0) f.s = S0; if (Math.abs(f.dx) < 0.04) f.dx = 0; if (Math.abs(f.dy) < 0.04) f.dy = 0;
    if (JSON.stringify(from) !== JSON.stringify(f)) { buzz(6); const to = { ...f }, t0 = performance.now(); const step = now => { const p = Math.min(1, (now - t0) / 220), e2 = 1 - Math.pow(1 - p, 3); f.dx = from.dx + (to.dx - from.dx) * e2; f.dy = from.dy + (to.dy - from.dy) * e2; f.s = from.s + (to.s - from.s) * e2; draw(); if (p < 1) requestAnimationFrame(step); else Object.assign(f, to); }; requestAnimationFrame(step); } };
  const pts = new Map(); let base = null;
  const startBase = () => { const p = [...pts.values()]; base = { f: { ...d.f }, p: p.map(q => ({ ...q })), dist: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 }; };
  c.addEventListener('pointerdown', ev => { try { c.setPointerCapture(ev.pointerId); } catch {} pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY }); startBase(); c.style.cursor = 'grabbing'; });
  c.addEventListener('pointermove', ev => {
    if (!pts.has(ev.pointerId) || !base) return; pts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    const rc = c.getBoundingClientRect(), p = [...pts.values()];
    if (p.length > 1 && base.dist) { d.f.s = base.f.s * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / base.dist; }
    else { d.f.dx = base.f.dx + (p[0].x - base.p[0].x) / rc.width; d.f.dy = base.f.dy + (p[0].y - base.p[0].y) / rc.height; }
    clamp(); draw();
  });
  const up = ev => { pts.delete(ev.pointerId); c.style.cursor = 'grab'; if (pts.size) startBase(); else { base = null; snap(); } };
  c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', ev => { ev.preventDefault(); d.f.s *= ev.deltaY < 0 ? 1.05 : 1 / 1.05; clamp(); draw(); clearTimeout(c._t); c._t = setTimeout(snap, 250); }, { passive: false });
  on(r, 'Save', () => editSave());
  on(r, 'Back to auto', () => { buzz(); d.f = { dx: 0, dy: 0, s: 1 }; draw(); });
};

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
  S.mode = 'recv'; S.recvLoading = true; show(onComputer() ? 'desktop' : 'launch');
  // the engine reports a failed load on its old button
  new MutationObserver(() => { const t = $('oOpen').textContent; if (S.recvLoading && /Try again|expired|Not quite/i.test(t)) { S.recvMsg = t; toast(t === 'Try again' ? 'We couldn’t open it just now. Tap to try again.' : t, 8000); stage.onclick = () => location.reload(); } }).observe($('oOpen'), { childList: true, characterData: true, subtree: true });
} else if (QS.get('back')) {
  show('launch');
  setTimeout(() => newSend(QS.get('back').slice(0, 20), 'thanks'), 900);
} else {
  show('launch');
  setTimeout(() => { if (S.key === 'launch') show('welcome'); }, 1400);
}
// for the automated checks
window.__ui = { show, S, words, toast, CP, cardPic, WALK2 };
