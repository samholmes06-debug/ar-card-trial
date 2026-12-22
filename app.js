import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { XREstimatedLight } from './vendor/XREstimatedLight.js';
import { FontLoader } from './vendor/FontLoader.js';
import { TextGeometry } from './vendor/TextGeometry.js';
import { DOT, DOTX, DOTG, GIC } from './dot.js?v=95';
import { judgeSpot, bodyPoints, inPoly, SAY, chooseSpot, floorFrom } from './place.js?v=130';
import { FRAMES, drawFrame, drawPhoto, drawBackdropPerson, frameLayout } from './frames.js?v=95';
import { estimateHeight, onChair } from './size.js?v=101';
import { steadyTrim } from './trim.js?v=114';
import { cleanVoice, prefetchClean } from './clean.js?v=95';
import { meterBox, meterAvg, meterLight, sideLight, lightModel, roomSH, viewerLight, senderLight, shIrr, senderFix, senderFixAll, noiseSigma, grainFor, voiceGain } from './real.js?v=98';
const SENDER = senderLight();
import { startDepth, bodyShape, roomDepth, depthState } from './depth.js?v=97';
import { TUNE, buildTune } from './tune.js?v=95';
import { PLANT, findSoles, findTops, senderCamera, plan as plantPlan, footPoints } from './plant.js?v=95';
const dSvg = x => `<svg viewBox="-10 -10 260 260">${x}</svg>`;
const fstop = (el, t) => { el.textContent = t; const s = document.createElement('span'); s.className = 'fs'; s.textContent = '.'; el.append(s); };

const $ = id => document.getElementById(id);

// The app's name lives here only, until one is chosen.
const BRAND = 'dottio';
document.querySelectorAll('[data-brand]').forEach(el => el.textContent = BRAND);

// ---------- choices ----------
const OCC = {
  birthday:    { name: 'Birthday',        icon: 'M4 20h16M5 20v-7h14v7M8 13v-3M12 13v-3M16 13v-3M8 6.5v.5M12 6.5v.5M16 6.5v.5', cols: [0xFFB82E, 0xFF5A4E, 0xFFE9E1, 0xFFFCF8], snow: false },
  christmas:   { name: 'Christmas',       icon: 'M12 3l6 9h-4l5 7H5l5-7H6zM12 19v2', cols: [0xC8102E, 0x0F7A3D, 0xFFB82E, 0xFFFCF8], snow: true },
  wedding:     { name: 'Wedding',         icon: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z', cols: [0xFF5A4E, 0xFFE9E1, 0xFFFCF8, 0xC8324A], snow: false },
  newbaby:     { name: 'New baby',        icon: '', cols: [0x9ED8F5, 0xFFE9E1, 0xFFFCF8, 0xFFB82E], snow: false },
  newhome:     { name: 'New home',        icon: '', cols: [0xFFB82E, 0xFF5A4E, 0xFFE9E1, 0xFFFCF8], snow: false },
  congrats:    { name: 'Congrats',        icon: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-2.9-5.3 2.9 1.2-6-4.5-4.1 6-.7z', cols: [0xFFB82E, 0x3E2A4B, 0xFFFCF8, 0xFF5A4E], snow: false },
  thanks:      { name: 'Thank you',       icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 14s1.5 2 4 2 4-2 4-2M9 9.5v.5M15 9.5v.5', cols: [0xFFE9E1, 0xFFB82E, 0xFFFCF8, 0x3E2A4B], snow: false },
  mothersday:  { name: 'Mother’s day',    icon: '', cols: [0xFF5A4E, 0xFFB82E, 0xFFE9E1], snow: false },
  fathersday:  { name: 'Father’s day',    icon: '', cols: [0xFF5A4E, 0xFFB82E, 0xFFE9E1], snow: false },
  anniversary: { name: 'Anniversary',     icon: '', cols: [0xFF5A4E, 0xFFB82E, 0xFFE9E1], snow: false },
  getwell:     { name: 'Get well soon',   icon: '', cols: [0xFF5A4E, 0xFFB82E, 0xFFE9E1], snow: false },
  bigbirthday: { name: 'Big birthday',    icon: '', cols: [0xFF5A4E, 0xFFB82E, 0xFFE9E1], snow: false },
  treat:       { name: 'Just a treat',    icon: '', cols: [0xFF5A4E, 0xFFB82E, 0xFFE9E1], snow: false },
  toughweek:   { name: 'Tough week',      icon: '', cols: [0xFF5A4E, 0xFFB82E, 0xFFE9E1], snow: false },
  justbecause: { name: 'Just because',    icon: 'M12 3a5 5 0 0 1 5 5c0 4-5 7-5 7s-5-3-5-7a5 5 0 0 1 5-5zM12 15c-1 3 1 4 0 6', cols: [0xFF5A4E, 0xFFB82E, 0xFFE9E1], snow: false },
};
const SCN = { garland: { name: 'Balloon garland' }, shimmer: { name: 'Shimmer wall' }, number: { name: 'Big number' }, lights: { name: 'Fairy lights' }, none: { name: 'Nothing' } };
const st = { group: null, grpSeen: false, frame: null, occ: 'birthday', scn: 'none', num: '', items: [], fx: new Set(), height: 1.7, gift: 'coffee', amt: 10 };
// group cards: friends add their own part from a link, and everyone stands together in the room
const QS = new URLSearchParams(location.search);
// dottio decision (Dec 2026): the AR moment is realistic only. The person, a soft shadow and
// a real-looking envelope on the floor. No mascots, confetti, props, scenes or effects in
// the room. ?fx=1 brings the old extras back for comparison.
const REAL = QS.get('fx') !== '1';
if (QS.get('free')) { try { localStorage.setItem('arcard-free', QS.get('free') === '0' ? '' : '1'); } catch {} }
const FREE = (() => { try { return !!localStorage.getItem('arcard-free'); } catch { return !!QS.get('free'); } })();
if (FREE) { const v = document.getElementById('ver'); if (v) v.textContent += ', free test mode'; }
const G = { id: null, key: null, mine: null, card: null, parts: [], on: false, mem: [], k: 0, join: QS.get('join'), recv: QS.get('card') };

// ---------- gift (demo) ----------
const GIFTS = {
  none:   { name: 'No gift',     sub: 'Just me, that\'s enough', icon: 'M12 7a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8 22v-8l-2-1 2-5h8l2 5-2 1v8' },
  flowers: { name: 'Flowers', sub: 'Florists', icon: '' },
  spa:    { name: 'Spa',         sub: 'Spa days',                 icon: '' },
  coffee: { name: 'Coffee',      sub: 'Cafés near them',          icon: 'M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1.5a2.5 2.5 0 0 1 0 5H17M8 3v3M12 3v3' },
  shop:   { name: 'Shopping',    sub: 'Lots of high-street shops', icon: 'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2' },
  dinner: { name: 'Dinner out',  sub: 'Restaurants',              icon: 'M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M16 3c-2 2-2 7 0 9v9' },
  cinema: { name: 'Cinema',      sub: 'A film night',             icon: 'M4 7h16v12H4zM4 11h16M8 7l2 4M13 7l2 4' },
  books:  { name: 'Books',       sub: 'Bookshops',                icon: 'M4 5a2 2 0 0 1 2-2h5v17H6a2 2 0 0 0-2 2zM20 5a2 2 0 0 0-2-2h-5v17h5a2 2 0 0 1 2 2z' },
};
const AMTS = { 5: '£5', 10: '£10', 20: '£20' };
// prices are placeholders until the costings are done (Dec 2026): every dottio £2.99,
// a gift adds a £2.99 gift fee instead (the dottio is included), all in one payment
const amtT = () => AMTS[st.amt] || '£' + st.amt;
const PRICE = 2.99, GIFT_FEE = 2.99, money = n => '£' + n.toFixed(2);
const GIFT_FOR = { flowers: 'To spend on flowers', spa: 'For a spa day', coffee: 'To spend on coffee', shop: 'To spend at the shops', dinner: 'For dinner out', cinema: 'For a film night', books: 'To spend on books' };


function chips(el, map, isOn, onTap) {
  const draw = () => {
    el.innerHTML = Object.entries(map).map(([k, v]) => typeof v === 'string'
      ? `<button class="chip" data-k="${k}" aria-pressed="${isOn(k)}">${v}</button>`
      : `<button class="tile" data-k="${k}" aria-pressed="${isOn(k)}">${DOT[k] ? `<svg class="dt" viewBox="-10 -10 260 260" aria-hidden="true">${DOT[k][0]}</svg>` : `<svg viewBox="0 0 24 24" fill="none" stroke="#2D1838" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${v.icon}"/></svg>`}${v.name}</button>`).join('');
  };
  el.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { onTap(b.dataset.k); draw(); } });
  draw();
}
chips($('occ'), OCC, k => st.occ === k, k => { st.occ = k; });
{
  // gift step (canvas "Pick a treat for Mum."): one big gift card, round icons, three amounts
  const gEl = $('gft'), STEPS = Object.keys(AMTS).map(Number);
  const drawAmt = dir => {
    const b = $('gVal'); b.textContent = amtT(); b.className = ''; if (dir) { void b.offsetWidth; b.className = dir; }
    $('gAmts').innerHTML = STEPS.map(n => `<button role="radio" data-a="${n}" aria-checked="${n === st.amt}">${AMTS[n]}</button>`).join('');
    const g = GIFTS[st.gift] ? st.gift : 'coffee';
    $('gnext').textContent = editFromGo && ready ? `Done, ${money(st.amt + GIFT_FEE)}` : `Add the ${GIFTS[g].name.toLowerCase()} for ${money(st.amt + GIFT_FEE)}`;
    $('gFee').textContent = `${amtT()} to spend + ${money(GIFT_FEE)} gift fee`;
  };
  const drawG = () => {
    if (!GIFTS[st.gift] || st.gift === 'none') st.gift = 'coffee';
    gEl.innerHTML = Object.entries(GIFTS).filter(([k]) => k !== 'none').map(([k, v]) => `<button class="gic" role="radio" data-k="${k}" aria-checked="${st.gift === k}"><i><svg viewBox="0 0 100 100" aria-hidden="true">${GIC[k] || ''}</svg></i>${v.name}</button>`).join('');
    $('gBigIc').innerHTML = GIC[st.gift] || ''; $('gWhere').textContent = GIFT_FOR[st.gift] || '';
    const who = $('who').value.trim();
    fstop($('gH'), who ? `Pick a treat for ${who}` : 'Pick a treat');
    $('gS').textContent = `${who ? 'They open' : 'They open'} it in their room, right after your message.`;
    $('gSkip').textContent = editFromGo && ready ? 'Remove the gift' : 'No gift this time';
    drawAmt();
  };
  gEl.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b || b.dataset.k === st.gift) return; st.gift = b.dataset.k; buzz(8); drawG(); });
  $('gAmts').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const n = +b.dataset.a; if (n === st.amt) return; const d = n > st.amt ? 'up' : 'down'; st.amt = n; buzz(6); drawAmt(d); });
  $('gSkip').onclick = () => { buzz(6); st.gift = 'none'; giftNext(); };
  let before = null;
  window.drawGift = () => { before = { gift: st.gift, amt: st.amt, note: $('gnote').value }; if (!amtT()) st.amt = 10; drawG(); };
  $('gBack').onclick = () => {
    if (editFromGo && ready) { if (before) { st.gift = before.gift; st.amt = before.amt; $('gnote').value = before.note; } editFromGo = false; go('s-go'); }
    else if (revBlob) review(revBlob, revDur, revMirror); else go('s-cam');
  };
}
// height: worked out automatically from the video (see autoSize and size.js). The presets
// and slider stay as a backup for when the video can't tell, or the guess looks wrong.
const hName = m => Math.abs(m - 1.7) < 0.005 ? 'Grown-up' : Math.abs(m - 1.2) < 0.005 ? 'Child' : Math.abs(m - 0.9) < 0.005 ? 'Little one' : '';
function setHeight(m) {
  st.height = Math.min(2.1, Math.max(0.6, m));
  const cm = Math.round(st.height * 100), tin = Math.round(cm / 2.54);
  $('hval').innerHTML = `${cm} cm<small>${Math.floor(tin / 12)} ft ${tin % 12} in</small>`;
  $('hslide').value = cm;
  $('hpres').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', Math.abs(+b.dataset.h - st.height) < 0.005));
  const mm = st.height >= 1 ? st.height.toFixed(2).replace(/0$/, '') + ' m' : cm + ' cm';
  $('dHeight').textContent = hName(st.height) ? `${hName(st.height)}, ${mm}` : `Height ${mm}`;
  try { localStorage.setItem('arcard-h', st.height); } catch {}
}
{ let h = 1.7; try { h = +localStorage.getItem('arcard-h') || 1.7; } catch {} setHeight(h); }

// ---------- video + cut-out ----------
const MS = 256;               // mask size
// pro: false = cut out on the phone (MediaPipe); 'sbs' = Colab tool video (colour left, mask right);
// 'alpha' = full-quality cut-out from our server (a .webm whose background is see-through)
let pro = false;
const vW = () => pro === 'sbs' ? video.videoWidth / 2 : video.videoWidth;

// Full-quality cut-out server (Cloudflare Worker -> fal.ai). Empty = cut out on the phone only.
const CUTOUT_SERVER = 'https://twin-cutout.twintrial.workers.dev';
// Add ?model=bria or ?model=birefnet to the page address to try another cut-out model.
const CUTOUT_MODEL = new URLSearchParams(location.search).get('model') || '';
let thumbs = [], peaks = null, peaksDur = 1, srcFile = null, video = null, frames = [], stats = null, ready = false, trim = { tin: 0, tout: 30 };
const msg = t => $('msg').textContent = t || '';
const startBtn = $('start'), nextBtn = $('next4');
function go(id) {
  if (id === 's-go' && st.group && !st.grpSeen && !G.join && !G.recv && ready) { st.grpSeen = true; id = 's-grp'; }
  if (id === 's-go' && G.join) id = 's-jdone';
  if (id === 's-go' && G.recv) id = 's-open';
  document.querySelectorAll('.scr').forEach(x => { const on = x.id === id; if (on && !x.classList.contains('on')) { x.classList.remove('enter'); void x.offsetWidth; x.classList.add('enter'); clearTimeout(x._en); x._en = setTimeout(() => x.classList.remove('enter'), 1600); } x.classList.toggle('on', on); });
  scrollTo(0, 0);
  if (id === 's-welcome') $('dWel').innerHTML = dSvg(DOTX.wave);
  if (id === 's-how') { $('dHow1').innerHTML = dSvg(DOTX.wave); $('dHow2').innerHTML = dSvg(DOTG.gift); $('dHow3').innerHTML = dSvg(DOTX.aww); }
  if (id === 's-cam') { $('dCam').innerHTML = dSvg(DOTX.wave); const w = $('who').value.trim(); $('camS').textContent = `${w || 'They'}'ll see you standing right there in their room.`; $('camM').textContent = `So ${w || 'they'} can hear your voice, not just see it.`; }
  if (id === 's-thanks') { $('dThx').innerHTML = dSvg(DOTX.aww); $('dBack').innerHTML = dSvg(DOTX.wave); }
  if (id === 's-who') drawWho();
  if (id === 's-gift' && window.drawGift) window.drawGift();
  if (id === 's-go') { summary(); $('dGo').innerHTML = dSvg(DOTX.aww); askKid(); }
  if (id === 's-deco') openDeco(); else closeDeco();
  grpScreen(id);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); });
nextBtn.onclick = () => go('s-go');
const giftNext = () => { editFromGo = false; toReady(); };
// Ready needs the clip finished. If it's still being prepared (or someone went out of shot
// and there's a choice to make), show that screen first; it carries on to Ready by itself.
function toReady() { if (ready && $('oos').hidden) go('s-go'); else go('s-you'); }
$('gnext').onclick = () => { buzz(8); tuckGift(giftNext); };
// "Gift added": the gift card slides into the same cream envelope they'll open later, the
// flap shuts with a little buzz, and Dot looks pleased. Like Apple Wallet sliding a new card
// in, you see the money go somewhere, so you know it worked. Then straight on, no extra tap.
function tuckGift(then) {
  const back = editFromGo && ready, el = $('tuck');
  $('tkIc').innerHTML = GIC[st.gift] || ''; $('tkAmt').textContent = amtT();
  fstop($('tkT'), `${amtT()} ${GIFTS[st.gift].name.toLowerCase()} gift tucked in`);
  const who = $('who').value.trim();
  fstop($('tkT'), `${amtT()} ${GIFTS[st.gift].name.toLowerCase()} tucked in${who ? ' for ' + who : ''}`);
  $('tkGo').textContent = 'Next'; $('tkS').textContent = '';
  $('gnoteL').innerHTML = `Add a note${who ? ' for ' + who : ''} <small>(optional)</small>`; noteCount();
  tuckThen = then;
  $('tkDot').innerHTML = dSvg(DOTX.aww);
  ['tkVeil', 'tkStage', 'tkEnv', 'tkFlap', 'tkCard', 'tkDot', 'tkCap', 'tkSh', 'tkBot'].forEach(id => $(id).getAnimations().forEach(a => a.cancel()));
  el.hidden = false; $('gnext').disabled = true;
  const A = (id, kf, o) => $(id).animate(kf, Object.assign({ fill: 'both' }, o));
  const OUT = 'cubic-bezier(.22,1,.36,1)', IO = 'cubic-bezier(.65,0,.35,1)', SPRING = 'cubic-bezier(.34,1.5,.64,1)';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    A('tkVeil', [{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    A('tkCard', [{ transform: 'translateY(14px)' }, { transform: 'translateY(14px)' }], { duration: 1 });
    A('tkFlap', [{ transform: 'rotateX(0deg)', zIndex: 3 }, { transform: 'rotateX(0deg)', zIndex: 3 }], { duration: 1 });
  } else {
    A('tkVeil', [{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    // the envelope rises in, open
    A('tkStage', [{ transform: 'translateY(46px) scale(.9)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: SPRING });
    // the gift card arrives above it, then slides down inside
    A('tkCard', [{ transform: 'translateY(-150px) rotate(-5deg)', opacity: 0, offset: 0 }, { transform: 'translateY(-126px) rotate(-2deg)', opacity: 1, offset: .32 }, { transform: 'translateY(-118px) rotate(0deg)', opacity: 1, offset: .45 }, { transform: 'translateY(14px)', opacity: 1 }], { duration: 900, delay: 80, easing: IO });
    // the flap folds over and shuts
    A('tkFlap', [{ transform: 'rotateX(180deg)', zIndex: 0 }, { transform: 'rotateX(90deg)', zIndex: 0, offset: .5 }, { transform: 'rotateX(90deg)', zIndex: 3, offset: .501 }, { transform: 'rotateX(0deg)', zIndex: 3 }], { duration: 340, delay: 960, easing: IO });
    // a little press as it seals, and the shadow tightens
    A('tkEnv', [{ transform: 'none' }, { transform: 'scale(.97) translateY(2px)', offset: .35 }, { transform: 'none' }], { duration: 380, delay: 1260, easing: SPRING });
    A('tkSh', [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.9)', offset: .35 }, { transform: 'scaleX(1)' }], { duration: 380, delay: 1260 });
    A('tkDot', [{ transform: 'scale(0) rotate(-12deg)', opacity: 0 }, { transform: 'scale(1) rotate(0deg)', opacity: 1 }], { duration: 420, delay: 1330, easing: SPRING });
    A('tkCap', [{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 360, delay: 1300, easing: OUT });
    A('tkBot', [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, delay: 1550, easing: OUT });
  }
  setTimeout(() => buzz(12), reduce ? 100 : 1290);
}
// they carry on when they're ready: Film my message, or go back and change the gift
let tuckThen = null;
function closeTuck(next) {
  const el = $('tuck'); if (el.hidden) return;
  if (next) next();
  const f = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-in' });
  f.onfinish = () => { el.hidden = true; $('gnext').disabled = false; };
}
$('tkGo').onclick = () => { buzz(8); const t = tuckThen; tuckThen = null; closeTuck(t); };
$('tkBack').onclick = () => { buzz(6); tuckThen = null; closeTuck(null); };
const noteCount = () => { $('gnoteN').textContent = `${$('gnote').value.length} / 120`; };
$('gnote').addEventListener('input', noteCount);
$('tkChips').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; buzz(6); const n = $('gnote'); n.value = (n.value.trim() ? n.value.trim() + ' ' : '') + b.textContent; noteCount(); });

$('occNext').onclick = () => { editFromGo = false; buzz(8); go('s-cam'); };
$('camGo').onclick = () => { buzz(8); openFilm(); };
function drawWho() { document.querySelectorAll('#s-who .ctile').forEach(b => b.setAttribute('aria-checked', String(st.group !== null && (b.dataset.g === 'true') === st.group))); $('whoNext').disabled = st.group === null; }
document.querySelectorAll('#s-who .ctile').forEach(b => b.onclick = () => { st.group = b.dataset.g === 'true'; buzz(8); drawWho(); });
$('whoNext').onclick = () => { buzz(8); go('s-gift'); };
const FILM_T = { birthday: ['Say happy birthday to', 'Happy birthday to'], wedding: ['Say congratulations to', 'Congratulations to'], newbaby: ['Welcome the new baby with', 'Welcome baby, from'], newhome: ['Wish a happy new home to', 'Happy new home to'], christmas: ['Wish a merry Christmas to', 'Merry Christmas to'], congrats: ['Say congratulations to', 'Congratulations to'], thanks: ['Say thank you to', 'Thank you to'], justbecause: ['Say hello to', 'Hello to'] };
const FILM_W = { birthday: 'birthday ', wedding: 'wedding ', newbaby: 'new baby ', newhome: 'new home ', christmas: 'Christmas ', congrats: 'congratulations ', thanks: 'thank-you ', justbecause: '' };
const filmLabel = () => { const w = $('who').value.trim(), t = FILM_T[st.occ] || FILM_T.justbecause; return w ? [t[0] + ' ' + w, t[1] + ' ' + w] : ['Record your ' + (FILM_W[st.occ] || '') + 'message', 'Your message']; };
const IDEAS = {
  birthday: ['Wish them a happy birthday', 'Share a favourite memory', 'Tell them why you\'re proud of them'],
  christmas: ['Say what you wish you were doing together', 'Share a Christmas memory', 'Tell them what you\'re grateful for this year'],
  wedding: ['Wish them a lifetime of happiness', 'Share how you knew they were right together', 'Give them one piece of advice'],
  newbaby: ['Say hello to the baby', 'Tell them what you\'re most excited about', 'Promise them something, like the first babysit'],
  newhome: ['Wish them happy times in the new place', 'Ask when you\'re invited round', 'Tell them what you\'ll miss about the old one'],
  congrats: ['Say how proud you are', 'Tell them what you knew they could do', 'Ask how they\'re going to celebrate'],
  thanks: ['Say exactly what they did', 'Tell them how much it helped', 'Say what you\'d love to do for them'],
  justbecause: ['Say what made you think of them today', 'Tell them something you\'ve never said', 'Just say hello and how you are'],
};
function drawIdeas(open) {
  const ul = $('cIdeas'), b = $('cIdea');
  ul.innerHTML = (IDEAS[st.occ] || IDEAS.justbecause).map(t => `<li>${t}</li>`).join('');
  ul.hidden = !open; $('chS').hidden = open; b.setAttribute('aria-expanded', open); b.textContent = open ? 'Hide ideas' : 'Need an idea?';
}
$('cIdea').onclick = () => { buzz(6); drawIdeas($('cIdeas').hidden); };
function openFilm() { st.grpSeen = false; $('cGTag').hidden = true; drawIdeas(false); fstop($('chT'), filmLabel()[0]); filmIntro = true; go('s-you'); $('prev').classList.remove('done'); $('pst').textContent = ''; $('pnote').textContent = ''; $('pb').style.width = '0'; $('mkerr').hidden = true; setMode(filmMode === 'self' ? 'self' : 'helper'); }
$('mkAgain').onclick = () => openFilm();
// "See an example": a few seconds of what the person gets, because nobody can picture
// a life-size message in their room from words alone
$('wEx').onclick = () => { const v = $('exv'); if (!v.src) v.src = 'example.mp4'; $('exw').hidden = false; v.currentTime = 0; v.play().catch(() => {}); };
const exClose = () => { $('exv').pause(); $('exw').hidden = true; };
// the link only shows once a real example clip has been added to the site
fetch('example.mp4', { method: 'HEAD' }).then(r => { $('wEx').hidden = !r.ok; }).catch(() => {});
$('exX').onclick = exClose; $('exGo').onclick = () => { exClose(); go('s-occ'); };
// ---------- frames: the card cover is a still of the person in a printed-card frame ----------
const frameKey = () => st.frame || st.occ;
const cardTitle = () => { const who = $('who').value.trim(), h = HEAD[st.occ] || 'Hello'; return who ? `${h}, ${who}` : h; };
const cardFrom = () => { const me = $('fname').value.trim(); return me ? `from ${me}` : ''; };
let still = null, coverKey = '', cutS = null, cutS2 = null;
const fontsP = Promise.all([document.fonts.load("800 40px 'Bricolage Grotesque'"), document.fonts.load("500 20px 'DM Sans'")]).catch(() => {});
async function grabStill() {
  const b = srcOriginal || srcFile; if (!b) return null;
  if (still && still.b === b && still.t === trim.tin) return still;
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = URL.createObjectURL(b);
  try {
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; setTimeout(no, 6000); });
    const t = Math.min((v.duration || 1) - 0.05, trim.tin + Math.max(0.2, (trim.tout - trim.tin) * 0.35));
    await new Promise(ok => { v.onseeked = ok; v.currentTime = Math.max(0, t); setTimeout(ok, 2500); });
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d').drawImage(v, 0, 0);
    const fx = stats ? stats.cx : 0.5, fy = stats ? (stats.top + stats.bot) / 2 : 0.5;
    still = { b, t: trim.tin, c, fx, fy };
  } catch (e) { console.warn('still', e); } finally { URL.revokeObjectURL(v.src); }
  return still;
}
function bbOf(c) {
  if (c.bb !== undefined) return c.bb;
  const w = 96, h = Math.max(8, Math.round(96 * c.height / c.width)), t = document.createElement('canvas'); t.width = w; t.height = h;
  const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data; let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 100) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; }
  if (x1 < 0 || y1 - y0 < h * 0.25) return c.bb = null;
  const px = 0.02, kx = c.width / w, ky = c.height / h;
  const X0 = Math.max(0, (x0 - px * w) * kx), Y0 = Math.max(0, (y0 - px * h) * ky), X1 = Math.min(c.width, (x1 + 1 + px * w) * kx), Y1 = Math.min(c.height, (y1 + 1 + px * h) * ky);
  return c.bb = { x: X0, y: Y0, w: X1 - X0, h: Math.min(c.height, y1 * ky + ky * 0.4) - Y0 };
}
const cutNow = () => cutS2 || cutS;
function renderFrame(k, W, H, s) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const L = drawFrame(g, W, H, k, cardTitle(), cardFrom());
  const cs = cutNow(), bb = cs && bbOf(cs);
  if (bb) drawBackdropPerson(g, L, k, cs, bb);
  else if (s) drawPhoto(g, L, s.c, s.c.width, s.c.height, s.fx, s.fy); else { g.fillStyle = '#E9E1E6'; g.beginPath(); g.roundRect(L.x, L.y, L.w, L.h, L.r); g.fill(); }
  return c;
}
// a full-quality still of the person from the server's cut-out
async function bgStill(file) {
  const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.src = URL.createObjectURL(file);
  try {
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; setTimeout(no, 8000); });
    const t = Math.min((v.duration || 1) - 0.05, Math.max(0.1, (video && video.dur ? video.dur : v.duration) * 0.35));
    await new Promise(ok => { v.onseeked = ok; v.currentTime = t; setTimeout(ok, 3000); });
    const vw = v.videoWidth, vh = v.videoHeight, H = Math.min(1100, vh), W = Math.round(H * vw / vh), c = document.createElement('canvas'); c.width = W; c.height = H;
    c.getContext('2d').drawImage(v, 0, 0, W, H);
    if (bbOf(c)) { cutS2 = c; coverKey = ''; refreshCover(); }
  } catch (e) { console.warn('bgStill', e); } finally { URL.revokeObjectURL(v.src); }
}
let customCover = false;
async function refreshCover() {
  if (customCover) return;
  const key = [frameKey(), cardTitle(), cardFrom(), srcOriginal || srcFile ? twinJob : 0, trim.tin, cutS2 ? 2 : cutS ? 1 : 0].join('|');
  if (key === coverKey && coverURL) return; coverKey = key;
  await fontsP; const s = await grabStill(); if (key !== coverKey) return;
  if (!s) return;
  { const k = Math.min(1, 720 / s.c.width), c = document.createElement('canvas'); c.width = s.c.width * k | 0; c.height = s.c.height * k | 0; c.getContext('2d').drawImage(s.c, 0, 0, c.width, c.height); coverURL = c.toDataURL('image/jpeg', 0.86); }
  $('gcover').style.backgroundImage = `url(${coverURL})`; $('gcover').style.backgroundPosition = `${Math.round(s.fx * 100)}% ${Math.max(0, Math.round(s.fy * 100 - 20))}%`;
  $('rtsImg').src = coverURL;
}
let fKeys = [], fImgs = {}, fi = 0, fBusy = false;
async function openFrames() {
  $('fsheet').hidden = false; buzz(6);
  fKeys = Object.keys(FRAMES); fi = Math.max(0, fKeys.indexOf(frameKey()));
  $('fdots').innerHTML = fKeys.map((k, j) => `<i data-j="${j}" role="button" aria-label="${FRAMES[k].name}"></i>`).join('');
  await fontsP; const s = await grabStill();
  fImgs = {}; fKeys.forEach(k => { fImgs[k] = renderFrame(k, 480, 800, s).toDataURL('image/jpeg', 0.88); });
  fShow(fi, 0);
}
function fShow(j, dir) {
  const k = fKeys[j], img = $('fimg');
  const set = () => { img.src = fImgs[k]; $('fnm').firstChild.textContent = FRAMES[k].name; $('fdots').querySelectorAll('i').forEach((d, n) => d.classList.toggle('on', n === j)); };
  fi = j; st.frame = k === st.occ ? null : k; summary();
  if (!dir) { set(); return; }
  fBusy = true;
  const out = img.animate([{ transform: img.style.transform || 'none', opacity: 1 }, { transform: `translateX(${-dir * 110}%)`, opacity: 0 }], { duration: 180, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
  out.onfinish = () => { set(); const inn = img.animate([{ transform: `translateX(${dir * 110}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)', fill: 'forwards' }); inn.onfinish = () => { inn.cancel(); out.cancel(); img.style.transform = ''; fBusy = false; }; };
}
const fGo = d => { const j = fi + d; if (j < 0 || j >= fKeys.length || fBusy) { if (!fBusy) { $('fimg').animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-d * 14}px)` }, { transform: 'translateX(0)' }], { duration: 220 }); } return; } buzz(8); fShow(j, d); };
{ const st0 = $('fstage'); let x0 = null, dx = 0;
  st0.addEventListener('pointerdown', e => { x0 = e.clientX; dx = 0; st0.setPointerCapture(e.pointerId); });
  st0.addEventListener('pointermove', e => { if (x0 === null || fBusy) return; dx = e.clientX - x0; $('fimg').style.transform = `translateX(${dx * 0.6}px)`; });
  const end = () => { if (x0 === null) return; const d = dx; x0 = null; $('fimg').style.transform = ''; if (Math.abs(d) > 50) fGo(d < 0 ? 1 : -1); };
  st0.addEventListener('pointerup', end); st0.addEventListener('pointercancel', end); }
$('fdots').addEventListener('click', e => { const d = e.target.closest('[data-j]'); if (!d || fBusy) return; const j = +d.dataset.j; if (j !== fi) { buzz(8); fShow(j, j > fi ? 1 : -1); } });
const fClose = () => { $('fsheet').hidden = true; };
$('fDone').onclick = fClose; $('fBack').onclick = fClose;
const hClose = () => { $('hsheet').hidden = true; summary(); };
$('hDone').onclick = hClose; $('hbg').onclick = hClose;
const HEAD = { birthday: 'Happy birthday', wedding: 'Congratulations', newbaby: 'Welcome, little one', newhome: 'Happy new home', christmas: 'Merry Christmas', congrats: 'Congratulations', thanks: 'Thank you', justbecause: 'Hello' };
let coverURL = '', editFromGo = false;
// card cover: the Decorate preview on a warm plum backdrop, cropped to a card shape
function makeCover(src) {
  const W = 540, H = 780, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const bg = g.createRadialGradient(W / 2, H * 0.45, 40, W / 2, H * 0.5, H * 0.75); bg.addColorStop(0, '#6a4378'); bg.addColorStop(0.55, '#3a2147'); bg.addColorStop(1, '#1f1028');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const glow = g.createRadialGradient(W / 2, H * 0.86, 10, W / 2, H * 0.86, W * 0.5); glow.addColorStop(0, 'rgba(255,184,46,.28)'); glow.addColorStop(1, 'rgba(255,184,46,0)');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  const sw = src.width, sh = src.height, k = Math.max(W / sw, H / sh) * 1.12, dw = sw * k, dh = sh * k;
  g.drawImage(src, (W - dw) / 2, H - dh * 0.97, dw, dh);
  return c.toDataURL('image/jpeg', 0.86);
}
function summary() {
  const who = $('who').value.trim(), h = HEAD[st.occ] || 'Hello', me = $('fname').value.trim();
  $('gHead').textContent = who ? `${h}, ${who}` : h + '!';
  const d = Math.max(0, trim.tout - trim.tin), dur = `${Math.floor(d / 60)}:${String(Math.round(d % 60)).padStart(2, '0')}`;
  $('gFrom').textContent = `from ${me || 'you'}`;
  $('cFrame').textContent = (FRAMES[frameKey()] || FRAMES.justbecause).name;
  $('cTrim').textContent = dur; $('gLen').textContent = `Life size, ${dur}`;
  refreshCover();
  fstop($('goH'), who ? `Ready for ${who}` : 'Ready to send');
  const gift = st.gift !== 'none' && GIFTS[st.gift];
  $('cGiftIc').innerHTML = gift ? GIC[st.gift] || '' : '';
  $('cGift').textContent = gift ? `${amtT()} ${GIFTS[st.gift].name.toLowerCase()}${who ? ' for ' + who : ''}` : `Add a ${AMTS[10]} coffee? ${money(10 + GIFT_FEE)}`;
  $('cGiftS').textContent = gift ? 'Works at lots of places' : 'Tucked into the envelope they open';
  $('cGiftA').textContent = gift ? 'Change' : 'Add';
  $('cHeight').textContent = (st.height >= 1 ? st.height.toFixed(2).replace(/0$/, '') + ' m' : Math.round(st.height * 100) + ' cm');
  $('cHeightS').textContent = st.hAuto && (Math.abs(st.height - st.hAuto.height) < 0.01 || (st.hAuto.child && Math.abs(st.height - st.hAuto.child) < 0.01)) ? 'Sized automatically' : 'Set by you';
  const tot = billHTML($('bill'));
  $('pay').textContent = `Pay ${money(tot)} and send`; $('pay').disabled = !ready;
  $('sendT').textContent = who ? `Send to ${who}` : 'Send it';
  thxRow();
}
// what they pay, one payment (placeholders until the costings are done)
function billHTML(el) {
  const who = $('who').value.trim(), gift = st.gift !== 'none' && GIFTS[st.gift];
  const rows = gift ? [['dottio message, life size', 'Included'], [`${amtT()} ${GIFTS[st.gift].name.toLowerCase()}${who ? ' for ' + who : ''}`, money(st.amt)], ['Gift fee', money(GIFT_FEE)]] : [['dottio message, life size', money(PRICE)]];
  const tot = gift ? st.amt + GIFT_FEE : PRICE;
  el.innerHTML = rows.map(r => `<div><span>${r[0]}</span><span>${r[1]}</span></div>`).join('') + `<div class="tot"><span>Total</span><span>${money(tot)}</span></div>`;
  return tot;
}
function thxRow() {
  const who = $('who').value.trim() || 'they', me = $('fname').value.trim(), ph = $('fphone').value.trim(), call = $('fcall').value.trim();
  $('thxT').textContent = 'Add your name'; fstop($('tsT'), 'Add your name');
  $('tsS').textContent = `Your name goes with your message. Add your number and ${who === 'they' ? 'they' : who} can ring or message you straight after.`;
  $('thxS').textContent = me ? `From ${me}${ph || call ? ', with your number' : ''}` : 'So they know who it’s from';
  $('gthx').classList.toggle('on', !!me);
  $('pvRing').textContent = `Ring ${$('fname').value.trim() || 'you'}`;
}
{ try { const c = JSON.parse(localStorage.getItem('arcard-me') || '{}'); $('fname').value = c.n || ''; $('fphone').value = c.p || ''; $('fcall').value = c.c || ''; } catch {} }
$('gthx').onclick = () => { $('tsheet').hidden = false; };
let afterSign = null;
const tsClose = () => { $('tsheet').hidden = true; const then = afterSign; afterSign = null; if (then && $('fname').value.trim()) setTimeout(then, 0); try { localStorage.setItem('arcard-me', JSON.stringify({ n: $('fname').value.trim(), p: $('fphone').value.trim(), c: $('fcall').value.trim() })); } catch {} summary(); };
$('tsDone').onclick = tsClose; $('tsbg').onclick = () => { afterSign = null; tsClose(); };
// Send: in the trial there's no server copy of the card yet, so this shares the video
// itself through the phone's share sheet (WhatsApp first on most phones). The real app
// sends a link that opens the card in their room.
let sendVia = '';
// WhatsApp send (Sam, Dec 20): opens WhatsApp's chat picker with the same words and link typed in. A browser can't tell if
// WhatsApp is installed, so wa.me is tried and the ordinary share sheet is the fall-back.
async function shareOut(text, url) {
  if (sendVia === 'whatsapp') {
    try { const w = window.open('https://wa.me/?text=' + encodeURIComponent(url ? text + ' ' + url : text), '_blank', 'noopener'); if (w) return; } catch {}
  }
  if (navigator.share) await navigator.share(url ? { text, url } : { text }); else { await navigator.clipboard.writeText(url || text); $('msg2').textContent = 'Link copied.'; }
}
async function sendCard(via) {
  sendVia = via === 'whatsapp' ? 'whatsapp' : '';
  if (!$('fname').value.trim()) { afterSign = () => sendCard(via); $('tsheet').hidden = false; setTimeout(() => $('fname').focus(), 350); return; }
  if (G.id) return sendGroup();
  // dottio: send a link that opens straight into the room (same server card as a group,
  // with one person). Falls back to sharing the video file if the server can't be reached.
  if (CUTOUT_SERVER && !FREE) { try { if (await sendLink()) { showSent(); return; } } catch (e) { if (e && e.name === 'AbortError') return; console.warn('link send', e); } }
  const b = srcOriginal || srcFile; if (!b) return;
  const who = $('who').value.trim(), me = $('fname').value.trim(), h = HEAD[st.occ] || 'Hello';
  // the chat words from the walkthrough's Sent screen (no floor any more: it plays in a frame)
  const hh = { mothersday: 'Happy Mother’s Day', fathersday: 'Happy Father’s Day', anniversary: 'Happy anniversary', getwell: 'Get well soon', bigbirthday: 'Happy birthday', toughweek: 'Thinking of you', treat: 'A little treat for you' }[st.occ] || h;
  const text = `${hh}${who ? ' ' + who : ''}! Open this when you have a minute x`;
  const type = b.type || 'video/mp4', f = new File([b], 'message' + (/webm/.test(type) ? '.webm' : '.mp4'), { type });
  buzz(10);
  try {
    if (sendVia === 'whatsapp') await shareOut(text);
    else if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], text });
    else if (navigator.share) await navigator.share({ text });
    else saveBlob(b, 'message');
    showSent();
  } catch (e) { if (!e || e.name !== 'AbortError') console.warn(e); }
}
function showSent() {
  const who = $('who').value.trim();
  $('scov').src = coverURL || ''; fstop($('sentH'), who ? `Sent to ${who}` : 'Sent');
  $('dSent').innerHTML = dSvg(DOTX.aww); const cf = $('cfx'); cf.innerHTML = '';
  const cols = ['#F5476A', '#FFB82E', '#9ED8F5', '#B79AE0', '#5FAF7E', '#FF7A8E'];
  for (let n = 0; n < 46; n++) { const i = document.createElement('i'); if (n % 3 === 0) i.className = 'sq'; i.style.cssText = `left:${Math.random() * 100}%;background:${cols[n % cols.length]};--r:${(Math.random() * 900 - 450) | 0}deg;animation-duration:${(2.4 + Math.random() * 2.2).toFixed(2)}s;animation-delay:${(Math.random() * 0.9).toFixed(2)}s`; cf.appendChild(i); }
  $('rts').hidden = true; buzz([10, 40, 10]);
  if (window.UI && UI.sent) return UI.sent();
  $('sentov').hidden = false;
}
$('sentBack').onclick = () => { $('sentov').hidden = true; };
$('sentAgain').onclick = () => { $('sentov').hidden = true; location.reload(); };
$('send').onclick = sendCard;
// Pay (pretend in the trial) > Making the magic happen > Ready to send, as on the screens canvas
function openPay() {
  const me = $('fname').value.trim(), who = $('who').value.trim();
  if (!me) { afterSign = openPay; $('tsheet').hidden = false; setTimeout(() => $('fname').focus(), 350); return; }
  fstop($('payT'), who ? `Pay for ${who}'s dottio` : 'Pay for your dottio');
  $('paySig').textContent = `Sending as ${me}`;
  const tot = billHTML($('pbill')); $('payGo').lastChild.textContent = `Pay ${money(tot)} with Google Pay`;
  $('paysh').hidden = false; buzz(6);
}
$('pay').onclick = () => { if (ready) openPay(); };
$('paybg').onclick = () => { $('paysh').hidden = true; };
$('payGo').onclick = () => {
  buzz([10, 40, 10]); $('paysh').hidden = true;
  const m = $('magic'); $('dMagic').innerHTML = dSvg(st.gift !== 'none' ? DOTG.gift : DOTX.aww);
  ['mg1', 'mg2', 'mg3'].forEach(id => $(id).className = ''); $('mg2').hidden = st.gift === 'none'; $('mgB').style.width = '0';
  m.hidden = false;
  const steps = [[500, 'mg1', 35], [1200, 'mg2', 65], [1900, 'mg3', 100]];
  steps.forEach(([t, id, w]) => setTimeout(() => { $(id).className = 'ok'; $('mgB').style.width = w + '%'; }, t));
  setTimeout(() => { m.hidden = true; openRTS(); }, 2600);
};
function openRTS() {
  const who = $('who').value.trim(), me = $('fname').value.trim(), h = HEAD[st.occ] || 'Hello';
  fstop($('rtsH'), who ? `Ready to send to ${who}` : 'Ready to send');
  $('rtsS').textContent = `Send it from your own chat, so ${who || 'they'} know${who ? 's' : ''} it's really from you. This is what ${who ? 'they' : 'they'}'ll get:`;
  $('rtsMsg').textContent = `${h}${who ? ' ' + who : ''}, open this somewhere with a bit of floor x`;
  $('rtsL').textContent = `${me || 'Someone'} sent you a dottio`;
  $('rtsImg').src = coverURL || '';
  $('rtsGoT').textContent = who ? `Send to ${who}` : 'Send it';
  $('rts').hidden = false;
}
$('rtsGo').onclick = () => sendCard();
$('rtsX').onclick = $('rtsLater').onclick = () => { $('rts').hidden = true; };
$('gTry').onclick = () => startBtn.click();
['fname', 'fphone', 'fcall'].forEach(id => $(id).addEventListener('input', thxRow));
$('gcover').onclick = () => startBtn.click();
const watchOriginal = () => {
  const b = srcOriginal || srcFile; if (!b) return;
  const wv = $('wv'); if (wv.dataset.u) URL.revokeObjectURL(wv.dataset.u);
  wv.dataset.u = URL.createObjectURL(b); wv.src = wv.dataset.u; wv.currentTime = 0; wv.muted = false;
  $('watch').hidden = false; wv.play().catch(() => {}); wv.onended = () => { $('watch').hidden = true; };
};
$('wX').onclick = () => { $('wv').pause(); $('watch').hidden = true; };
document.querySelector('.grows').addEventListener('click', e => {
  const b = e.target.closest('[data-edit]'); if (!b) return; const k = b.dataset.edit;
  if (k === 'gift') { editFromGo = true; go('s-gift'); return; }
  if (k === 'frame') return openFrames();
  if (k === 'height') { $('hsheet').hidden = false; return; }
  if (k === 'trim') return openEditor();
});

// ---------- trim editor ----------
// A full-screen editor: big preview with sound, a strip of frames and the sound wave,
// and two handles to drag. Dragging a handle shows that exact moment.
const fmt = t => (Math.round(t * 10) / 10).toFixed(1) + 's';
const ed = $('edit'), edV = $('edv'), tl = $('tl'), strip = $('strip'), wave = $('wave');
function showTrim() {
  $('trim').hidden = false; trimLabel();
  const cut = trim.tin > 0.3 || trim.tout < video.dur - 0.3;
  $('trimNote').textContent = cut ? 'We guessed where your message starts and ends. Check it and drag to adjust.' : 'Check the start and end of your message.';
  loadPeaks();
}
function trimLabel() { $('tlen').textContent = `Keeping ${fmt(trim.tin)} to ${fmt(trim.tout)} (${fmt(trim.tout - trim.tin)})`; }

async function loadPeaks() {
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const buf = await ac.decodeAudioData(await srcFile.arrayBuffer());
    const ch = buf.getChannelData(0), n = 400, step = Math.floor(ch.length / n), pk = new Float32Array(n);
    let mx = 1e-6;
    for (let i = 0; i < n; i++) { let m = 0; for (let j = i * step; j < (i + 1) * step; j += 16) { const v = Math.abs(ch[j]); if (v > m) m = v; } pk[i] = m; if (m > mx) mx = m; }
    for (let i = 0; i < n; i++) pk[i] /= mx;
    peaks = pk; peaksDur = buf.duration || video.dur; ac.close(); findTalk(); if (ed.classList.contains('on')) drawTimeline();
  } catch (e) { peaks = null; }
}
// Trim editor, modelled on the trimmers in Photos, TikTok and CapCut: a dark full-screen
// view, a filmstrip inside a yellow bracket, the picture follows your finger while you
// drag, the ends snap to where you start and stop talking, and letting go plays that bit.
let guess = null, talk = null, loopMode = 'loop', edRaf = 0, seekBusy = false, seekWant = null;
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
function findTalk() {
  talk = null; if (!peaks) return;
  const sorted = Array.from(peaks).sort((a, b) => a - b), floor = sorted[Math.floor(sorted.length * 0.2)];
  const thr = floor + 0.22 * (1 - floor), n = peaks.length;
  let a = -1, b = -1;
  for (let i = 0; i < n; i++) if (peaks[i] > thr) { if (a < 0) a = i; b = i; }
  if (a < 0 || b - a < n * 0.05) return;
  talk = { a: Math.max(0, a / n * peaksDur - 0.15), b: Math.min(video.dur, (b + 1) / n * peaksDur + 0.25) };
}
function openEditor() {
  guess = guess || { ...trim };
  $('edvw').classList.toggle('pro', pro === 'sbs');
  edV.src = video.src; edV.muted = false; edV.playsInline = true; edV.loop = false;
  ed.classList.add('on'); document.body.style.overflow = 'hidden';
  requestAnimationFrame(() => requestAnimationFrame(() => { ed.classList.add('up'); drawTimeline(); placeHandles(); }));
  edV.onloadedmetadata = () => { edV.currentTime = trim.tin; playFrom(trim.tin, 'loop'); };
  cancelAnimationFrame(edRaf); edRaf = requestAnimationFrame(edTick);
}
function closeEditor() {
  edV.pause(); ed.classList.remove('up'); cancelAnimationFrame(edRaf);
  setTimeout(() => { ed.classList.remove('on'); document.body.style.overflow = ''; }, 320);
  stats = measure(trim.tin, trim.tout) || stats; trimLabel();
  if (window.UI && UI.trimDone) UI.trimDone();
  if ($('s-go').classList.contains('on')) summary();
}
$('edDone').onclick = closeEditor;
$('edReset').onclick = () => { if (guess) { trim = { ...guess }; placeHandles(); playFrom(trim.tin, 'loop'); buzz(8); } };
function setPlayIcon() { $('bigplay').classList.toggle('show', edV.paused && !dragging); }
async function playFrom(t, mode) {
  loopMode = mode; edV.currentTime = t;
  try { await edV.play(); } catch {} setPlayIcon();
}
edV.onplay = edV.onpause = setPlayIcon;
$('edvw').onclick = () => { if (edV.paused) playFrom(edV.currentTime >= trim.tout - 0.05 || edV.currentTime < trim.tin ? trim.tin : edV.currentTime, 'loop'); else edV.pause(); };
function edTick() {
  edRaf = requestAnimationFrame(edTick);
  if (!edV.paused && edV.currentTime >= trim.tout) {
    if (loopMode === 'loop') edV.currentTime = trim.tin; else { edV.pause(); edV.currentTime = trim.tout; }
  }
  if (!dragging) placeHead(edV.currentTime);
  if (pro === 'sbs' && edV.videoWidth) {
    // full-quality file: show just the colour half
    const c = $('edc'), r = devicePixelRatio, W = c.clientWidth * r, H = c.clientHeight * r;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const vw = edV.videoWidth / 2, vh = edV.videoHeight, k = Math.min(W / vw, H / vh), x = c.getContext('2d');
    x.clearRect(0, 0, W, H); x.drawImage(edV, 0, 0, vw, vh, (W - vw * k) / 2, (H - vh * k) / 2, vw * k, vh * k);
  }
}
function xOf(t) { return t / video.dur * 100 + '%'; }
function drawTimeline() {
  const W = strip.clientWidth, H = strip.clientHeight, d = video.dur, r = devicePixelRatio;
  strip.width = W * r; strip.height = H * r;
  const x = strip.getContext('2d'); x.scale(r, r);
  if (thumbs.length) {
    const tw = H * thumbs[0].c.width / thumbs[0].c.height, n = Math.ceil(W / tw);
    x.save(); x.beginPath(); x.roundRect ? x.roundRect(0, 0, W, H, 8) : x.rect(0, 0, W, H); x.clip();
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * tw / W * d; let best = thumbs[0];
      for (const th of thumbs) if (Math.abs(th.t - t) < Math.abs(best.t - t)) best = th;
      x.drawImage(best.c, i * tw, 0, tw, H);
    }
    x.restore();
  }
  // coral marks where someone went out of shot
  x.fillStyle = 'rgba(255,90,78,.9)';
  for (const o of outs) x.fillRect(o.a / d * W, H - 5, Math.max(3, (o.b - o.a) / d * W), 5);
  wave.width = W * r; wave.height = wave.clientHeight * r;
  const wx = wave.getContext('2d'), WH = wave.height; wx.clearRect(0, 0, wave.width, WH);
  if (peaks) {
    const bars = Math.floor(W / 4), bw = wave.width / bars;
    for (let i = 0; i < bars; i++) {
      const t = (i + 0.5) / bars * d, k = Math.min(peaks.length - 1, Math.floor(t / peaksDur * peaks.length));
      const h = Math.max(2 * r, peaks[k] * WH * 0.92), on = talk && t >= talk.a && t <= talk.b;
      wx.fillStyle = on ? '#FFB82E' : 'rgba(255,255,255,.45)';
      const bx = i * bw + bw * 0.2, bwid = bw * 0.6;
      wx.beginPath(); wx.roundRect ? wx.roundRect(bx, (WH - h) / 2, bwid, h, bwid / 2) : wx.rect(bx, (WH - h) / 2, bwid, h); wx.fill();
    }
  } else { wx.fillStyle = 'rgba(255,255,255,.45)'; wx.font = `${12 * r}px DM Sans, sans-serif`; wx.fillText('Sound wave not available on this phone', 4, WH / 2 + 4 * r); }
}
function placeHandles() {
  $('sel').style.left = xOf(trim.tin); $('sel').style.width = ((trim.tout - trim.tin) / video.dur * 100) + '%';
  $('dimL').style.width = xOf(trim.tin); $('dimR').style.left = xOf(trim.tout);
  $('edLen').textContent = 'Keeping ' + fmt(trim.tout - trim.tin);
}
function placeHead(t) { $('phead').style.left = xOf(t); $('edNow').textContent = fmt(Math.max(0, t - trim.tin)) + ' / ' + fmt(trim.tout - trim.tin); }
// seek smoothly while dragging: only ask for a new frame once the last one has arrived
function seekTo(t) { seekWant = t; if (!seekBusy) { seekBusy = true; edV.currentTime = t; } }
edV.onseeked = () => { seekBusy = false; if (seekWant != null && Math.abs(seekWant - edV.currentTime) > 0.03) seekTo(seekWant); else seekWant = null; };
let dragging = null, snapped = null;
tl.addEventListener('pointerdown', e => {
  const h = e.target.closest('.hdl');
  dragging = h ? h.id : 'scrub';
  if (h) { h.classList.add('grab'); buzz(6); }
  tl.setPointerCapture(e.pointerId); edV.pause(); move(e);
});
tl.addEventListener('pointermove', e => dragging && move(e));
function release() {
  if (!dragging) return;
  const was = dragging; dragging = null; snapped = null;
  document.querySelectorAll('.hdl').forEach(h => h.classList.remove('grab')); $('bub').classList.remove('show');
  // let go: play it back so you can hear the cut
  if (was === 'hOut') playFrom(Math.max(trim.tin, trim.tout - 2.5), 'stop');
  else if (was === 'hIn') playFrom(trim.tin, 'loop');
  else setPlayIcon();
}
tl.addEventListener('pointerup', release); tl.addEventListener('pointercancel', release);
function move(e) {
  const r = tl.getBoundingClientRect(), d = video.dur, pxT = d / r.width;
  let t = Math.min(d, Math.max(0, (e.clientX - r.left) / r.width * d));
  const bub = $('bub'); let label = '';
  if (dragging === 'hIn' || dragging === 'hOut') {
    // magnet: pull the end towards where talking starts/stops, or back to our guess
    const pts = [];
    if (talk) pts.push([dragging === 'hIn' ? talk.a : talk.b, dragging === 'hIn' ? 'Talking starts' : 'Talking ends']);
    if (guess) pts.push([dragging === 'hIn' ? guess.tin : guess.tout, 'Our guess']);
    let hit = null;
    for (const [p, l] of pts) if (Math.abs(p - t) < 14 * pxT) { hit = [p, l]; break; }
    if (hit) { t = hit[0]; label = hit[1]; if (snapped !== hit[0]) { snapped = hit[0]; buzz(12); } } else snapped = null;
    if (dragging === 'hIn') t = trim.tin = Math.min(t, trim.tout - 1);
    else t = trim.tout = Math.max(t, trim.tin + 1);
    placeHandles();
  }
  seekTo(t); placeHead(t); setPlayIcon();
  bub.textContent = label ? `${label}  ${fmt(t)}` : fmt(t); bub.style.left = xOf(t); bub.classList.add('show');
}
addEventListener('resize', () => ed.classList.contains('on') && (drawTimeline(), placeHandles()));

let segmenterP = null;
// The model returns a mask the size of its input, so feed it a small MS x MS copy of the frame.
const segC = document.createElement('canvas'); segC.width = segC.height = MS;
const segX = segC.getContext('2d', { willReadFrequently: true });
// Keep the frame's real shape when shrinking it for the model (squashing a tall video
// into a square made people standing further back hard to find), then map the
// result back so the mask always covers the whole frame.
const segOut = new Float32Array(MS * MS);
function segFrame(seg, src, ts, cb, r) {
  const sw = r ? r.sw : (src.videoWidth || src.width), sh = r ? r.sh : (src.videoHeight || src.height);
  const a = sw / sh, dw = a < 1 ? Math.round(MS * a) : MS, dh = a < 1 ? MS : Math.round(MS / a);
  const dx = (MS - dw) / 2, dy = (MS - dh) / 2;
  segX.fillStyle = '#808080'; segX.fillRect(0, 0, MS, MS);
  if (r) segX.drawImage(src, r.sx, r.sy, r.sw, r.sh, dx, dy, dw, dh); else segX.drawImage(src, dx, dy, dw, dh);
  try {
    seg.segmentForVideo(segC, ts, res => {
      const m = res && res.confidenceMasks && res.confidenceMasks[0];
      if (!m) { segStat('no mask'); return; }
      // the mask can come back at a different size on some phones: sample it at any size
      const mw = m.width, mh = m.height, pp = m.getAsFloat32Array(); // chance each pixel is the person
      for (let y = 0; y < MS; y++) {
        const row = Math.min(mh - 1, Math.floor((dy + (y + 0.5) / MS * dh) / MS * mh)) * mw;
        for (let x = 0; x < MS; x++) segOut[y * MS + x] = pp[row + Math.min(mw - 1, Math.floor((dx + (x + 0.5) / MS * dw) / MS * mw))];
      }
      segRuns++; { let mx = 0; for (let i = 0; i < pp.length; i += 7) if (pp[i] > mx) mx = pp[i]; segMax = mx; } segStat('');
      cb(segOut);
    });
  } catch (e) { segStat('error: ' + (e && e.message || e)); throw e; }
}
let segRuns = 0, segErr = '', segMode = '', segMax = 0;
function segStat(e) { if (e) segErr = e; const el = $('cdbg'); if (el) el.textContent = `cut-out ${segMode}: ${segErr || (segRuns ? 'running (' + segRuns + '), seen ' + Math.round(segMax * 100) + '%' : 'starting')}`; }
function getSegmenter() {
  if (!segmenterP) segmenterP = (async () => {
    const { FilesetResolver, ImageSegmenter } = await import('./vendor/vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(new URL('./vendor/wasm', location.href).href);
    const opts = d => ({
      baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite', delegate: d },
      runningMode: 'VIDEO', outputConfidenceMasks: true, outputCategoryMask: false,
    });
    const make = async d => { const sg = await ImageSegmenter.createFromOptions(fs, opts(d)); const t = document.createElement('canvas'); t.width = t.height = MS; t.getContext('2d').fillRect(0, 0, MS, MS); let ok = false; sg.segmentForVideo(t, 1, r => { ok = !!(r && r.confidenceMasks && r.confidenceMasks[0] && r.confidenceMasks[0].getAsFloat32Array().length); }); if (!ok) throw new Error(d + ' gave no mask'); segTs = Math.max(segTs, 2); return sg; };
    // The phone's graphics chip path can hand back blank masks on some Android phones
    // (it ran, but never saw anyone), so use the processor: slower, but dependable.
    try { segMode = 'CPU'; return await make('CPU'); }
    catch (e) { segMode = 'GPU'; return await make('GPU'); }
  })();
  return segmenterP;
}

for (const id of ['pick', 'proPick']) $(id).addEventListener('change', e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  closeCam();
  revBlob = null;
  if (id === 'proPick' || /_cutout/i.test(f.name || '')) prepare(f, 0, 'sbs');
  else if ($('s-cam').classList.contains('on') || $('s-you').classList.contains('on')) { bgPrep = true; makeTwin(f, 0); go('s-gift'); }
  else makeTwin(f, 0);
});

// Send the video to our server for a full-quality cut-out, then load it.
// If the server can't be reached, fall back to the quick cut-out on the phone.
// The full-quality cut-out runs on the server in the background. Meanwhile the quick
// on-phone cut-out gets you straight into Decorate, and the full one swaps in when it lands.
const bg = { tok: 0, state: 'idle', p: 0, file: null };
// Cut-out cost rule (Sam, 21 Dec): small previews use the free on-phone cut-out. The paid cut-out runs once per take,
// only when the sender taps Preview it first or Pay. Edits to a take reuse it; only a new take needs a new one.
let paidBlob = null, paidTok = 0;
function startPaid() {
  if (!CUTOUT_SERVER || !paidBlob || paidTok === twinJob) return;
  paidTok = twinJob; bgCutout(paidBlob, twinJob);
}
async function makeTwin(blob, knownDur) {
  const tok = ++twinJob; srcOriginal = null; bg.file = null; paidBlob = blob; paidTok = 0; bg.state = 'idle';
  bgUI('idle');
  await prepare(blob, knownDur);
}
async function bgCutout(blob, tok) {
  if (FREE) { bg.tok = tok; bg.state = 'fail'; bg.err = 'test mode'; bgUI(); return; }
  bg.tok = tok; bg.state = 'run'; bg.p = 0.03; bg.id = null; bgUI();
  try {
    if (blob.size > 80 * 1024 * 1024) throw new Error('too big');
    const id = await new Promise((ok, no) => {
      const x = new XMLHttpRequest();
      x.open('POST', CUTOUT_SERVER + '/cutout' + (CUTOUT_MODEL ? '?model=' + encodeURIComponent(CUTOUT_MODEL) : ''));
      x.setRequestHeader('Content-Type', blob.type || 'video/mp4');
      x.upload.onprogress = e => { if (e.lengthComputable && tok === twinJob) { bg.p = 0.03 + 0.25 * e.loaded / e.total; bgUI(); } };
      x.onload = () => { let r = {}; try { r = JSON.parse(x.responseText); } catch {} x.status === 200 && r.id ? ok(r.id) : no(new Error(r.error || 'server ' + x.status)); };
      x.onerror = () => no(new Error('network'));
      x.send(blob);
    });
    bg.id = id; if (window.onBgId) onBgId();
    const t0 = Date.now(); let res;
    for (;;) {
      if (tok !== twinJob) return;
      await new Promise(r => setTimeout(r, 3000));
      res = await (await fetch(CUTOUT_SERVER + '/cutout/' + id)).json();
      const el = (Date.now() - t0) / 1000;
      // most take about a minute: ease towards 90% so it never looks stuck at the end
      bg.p = 0.28 + 0.62 * (1 - Math.exp(-el / 45)); bgUI();
      if (res.status === 'done') break;
      if (res.status === 'failed') throw new Error(res.error || 'failed');
      if (res.error) throw new Error(res.error);
      if (el > 600) throw new Error('timeout');
    }
    const v = await (await fetch(res.url)).blob();
    if (tok !== twinJob) return;
    bg.p = 0.97; bgUI();
    bg.file = new File([v], 'twin.' + (/webm/.test(v.type) ? 'webm' : 'mp4'), { type: v.type || 'video/webm' }); bgStill(bg.file);
    trySwap();
  } catch (e) {
    if (tok !== twinJob) return;
    console.error(e); bg.state = 'fail'; bg.err = e.message; bgUI();
  }
}
// swap the full-quality twin in, keeping the trim, scene and props exactly as they are
async function trySwap() {
  if (!bg.file || !ready || session) return;
  const f = bg.file, tok = bg.tok; bg.file = null;
  const v = document.createElement('video');
  Object.assign(v, { src: URL.createObjectURL(f), muted: true, playsInline: true, loop: false, crossOrigin: 'anonymous' }); v.setAttribute('playsinline', '');
  try { await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('video')); }); }
  catch (e) { console.error(e); bg.state = 'fail'; bg.err = 'video'; bgUI(); return; }
  if (tok !== twinJob || session) { if (tok === twinJob) bg.file = f; return; }
  const old = video, t = old.currentTime, playing = !old.paused;
  v.dur = isFinite(v.duration) ? Math.min(v.duration, old.dur + 0.5) : old.dur;
  srcOriginal = srcFile; video = v; pro = 'alpha';
  v.muted = old.muted; v.currentTime = Math.min(t, v.dur - 0.05); old.pause();
  if (decoOn) { rebuild(); if (playing) v.play().catch(() => {}); }
  bg.state = 'done'; bg.p = 1; bgUI();
}
let toastT = 0;
function bgUI() {
  const run = bg.state === 'run', pct = Math.round(bg.p * 100) + '%';
  $('bgPill').hidden = !run; $('bgB').style.width = pct;
  if (bg.state === 'done' || bg.state === 'fail') {
    if (!bg.told) {
      bg.told = true;
      $('bgToastT').textContent = bg.state === 'done' ? 'Full quality ready' : (bg.err === 'daily limit reached' ? 'Full quality is used up today, so this is the quick version' : (bg.err === 'test mode' ? 'Test mode: using the free cut-out' : 'Couldn’t finish full quality, so this is the quick version'));
      $('bgToast').classList.toggle('warn', bg.state === 'fail');
      $('bgToast').hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { $('bgToast').hidden = true; }, 3200);
      if (bg.state === 'done') buzz(10);
    }
  } else bg.told = false;
  // "See it in my room" waits for the full-quality twin
  const sb = $('start');
  if (run) { sb.disabled = true; sb.textContent = `Finishing in full quality, ${pct}`; sb.classList.add('wait'); }
  else { if (sb.classList.contains('wait')) { sb.disabled = false; sb.textContent = 'Preview in your room'; sb.classList.remove('wait'); } }
}
let twinJob = 0, srcOriginal = null;

function drawDot() { const d = DOT[st.occ] || DOT.justbecause, v = '-10 -10 260 260', g = x => `<svg viewBox="${v}">${x}</svg>`; $('dotw').innerHTML = `<i class="dsh"></i><div class="dj"><div class="dg">${g(d[0])}</div><div class="da">${g(d[1])}</div><div class="de">${g(DOTX.err)}</div></div>`; $('prev').classList.remove('err'); }
$('dWel').innerHTML = dSvg(DOTX.wave); $('dThx').innerHTML = dSvg(DOTX.aww); $('s-welcome').classList.add('enter'); setTimeout(() => $('s-welcome').classList.remove('enter'), 1600);
// ---------- automatic sizing ----------
// Measure the gap between the pupils in a few frames (MediaPipe face landmarks, on the
// phone) and let size.js turn it into the person's real height. Works on any phone: it
// only needs the video, not a depth camera. If it can't tell, the height stays as it was
// and the slider is there as before.
let faceP = null;
function getFaces() {
  if (!faceP) faceP = (async () => {
    const { FilesetResolver, FaceLandmarker } = await import('./vendor/vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(new URL('./vendor/wasm', location.href).href);
    const opts = d => ({ baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task', delegate: d }, runningMode: 'IMAGE', numFaces: 4 });
    try { return await FaceLandmarker.createFromOptions(fs, opts('CPU')); } catch (e) { return await FaceLandmarker.createFromOptions(fs, opts('GPU')); }
  })();
  return faceP;
}
// Body tracking (33 points per person): tells standing from sitting or crouching, so
// size.js can work out child or grown-up from body shape instead of asking.
let poseP = null;
function getPose() {
  if (!poseP) poseP = (async () => {
    const { FilesetResolver, PoseLandmarker } = await import('./vendor/vision_bundle.mjs');
    const fs = await FilesetResolver.forVisionTasks(new URL('./vendor/wasm', location.href).href);
    const opts = d => ({ baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task', delegate: d }, runningMode: 'IMAGE', numPoses: 4 });
    try { return await PoseLandmarker.createFromOptions(fs, opts('CPU')); } catch (e) { return await PoseLandmarker.createFromOptions(fs, opts('GPU')); }
  })();
  return poseP;
}
// straight legs (hip-knee-ankle close to a straight line) on the biggest person in the frame
function standingIn(r, W, H) {
  const ps = (r && r.landmarks) || []; if (!ps.length) return null;
  const big = ps.reduce((a, b) => (Math.max(...b.map(p => p.y)) - Math.min(...b.map(p => p.y))) > (Math.max(...a.map(p => p.y)) - Math.min(...a.map(p => p.y))) ? b : a);
  const ang = (a, b, c) => { const v1 = [(a.x - b.x) * W, (a.y - b.y) * H], v2 = [(c.x - b.x) * W, (c.y - b.y) * H]; const d = Math.hypot(...v1) * Math.hypot(...v2); return d ? Math.acos(Math.max(-1, Math.min(1, (v1[0] * v2[0] + v1[1] * v2[1]) / d))) * 180 / Math.PI : 0; };
  const seen = i => (big[i].visibility ?? 1) > 0.5;
  if (![23, 24, 25, 26, 27, 28].every(seen)) return null;
  return ang(big[23], big[25], big[27]) > 155 && ang(big[24], big[26], big[28]) > 155;
}
// what the height sheets say about where the height came from
const H_NOTE = { wait: 'Measuring them from the video…', auto: 'Sized automatically from the video. Change it if it looks wrong.', fail: 'We couldn’t measure them in this video, so please set their height.', off: 'So they stand life-size in the room.' };
function hNote(k, why) {
  st.hState = k;
  const t = H_NOTE[k] + (room.dbg && why ? ` (${why})` : '');
  for (const id of ['hsub', 'zsub']) { const el = $(id); if (el) el.textContent = t; }
}
async function autoSize(file, s, tok) {
  st.hAuto = null; st.askKid = false; st.askH = false;
  if (G.on || QS.get('autosize') === '0') { hNote('off'); return; }
  hNote('wait');
  const fail = why => { if (tok !== twinJob) return; console.warn('autosize:', why); hNote('fail', why); st.askH = true; if ($('s-go').classList.contains('on')) askKid(); };
  try {
    const fl = await getFaces();
    const pl = await getPose().catch(() => null);
    const v = document.createElement('video');
    Object.assign(v, { src: URL.createObjectURL(file), muted: true, playsInline: true, crossOrigin: 'anonymous' }); v.setAttribute('playsinline', '');
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('video')); });
    const sbs = pro === 'sbs', W = sbs ? v.videoWidth / 2 : v.videoWidth, H = v.videoHeight;
    const c = document.createElement('canvas'), k = Math.min(1, 720 / H); c.width = Math.round(W * k); c.height = Math.round(H * k);
    const x = c.getContext('2d', { willReadFrequently: true }), faces = [], faceLen = [], standing = [];
    const hc = document.createElement('canvas'); hc.width = hc.height = 256;
    const a = trim.tin + 0.3, b = Math.max(a + 0.1, trim.tout - 0.3), N = 10;
    for (let i = 0; i < N; i++) {
      if (tok !== twinJob) return;
      v.currentTime = a + (b - a) * i / (N - 1);
      await new Promise(r => { v.onseeked = r; setTimeout(r, 1500); });
      x.drawImage(v, 0, 0, W, H, 0, 0, c.width, c.height);
      const r = fl.detect(c), f = [];
      let len = 0;
      for (const lm of (r && r.faceLandmarks) || []) {
        const p = lm[468], q = lm[473];   // the two iris centres
        if (p && q) f.push(Math.hypot((p.x - q.x) * W, (p.y - q.y) * H));
        if (lm[10] && lm[152]) len = Math.max(len, Math.hypot((lm[10].x - lm[152].x) * W, (lm[10].y - lm[152].y) * H));   // forehead to chin
      }
      let pr = null; try { pr = pl ? pl.detect(c) : null; } catch {}
      // Head to toe, two metres back, a face is small in the picture and the face finder (made
      // for selfies) often misses it. So find each head from the body first, cut a close-up of it
      // from the full-size video, and measure the eyes there.
      if (!f.length && pr && pr.landmarks) {
        for (const b of pr.landmarks) {
          const n = b[0], e1 = b[7], e2 = b[8], s1 = b[11], s2 = b[12];
          if (!n || (n.visibility ?? 1) < 0.4) continue;
          const side = Math.max(Math.hypot((e1.x - e2.x) * W, (e1.y - e2.y) * H) * 2.6, Math.hypot((s1.x - s2.x) * W, (s1.y - s2.y) * H) * 0.9, H * 0.035);
          const sx = Math.max(0, Math.min(W - side, n.x * W - side / 2)), sy = Math.max(0, Math.min(H - side, n.y * H - side * 0.55));
          hc.getContext('2d').drawImage(v, sx, sy, side, side, 0, 0, 256, 256);
          const rr = fl.detect(hc);
          const lm = rr && rr.faceLandmarks && rr.faceLandmarks[0]; if (!lm) continue;
          const u = side / 256 * 256;   // crop units back to video pixels
          if (lm[468] && lm[473]) f.push(Math.hypot(lm[468].x - lm[473].x, lm[468].y - lm[473].y) * u);
          if (lm[10] && lm[152]) len = Math.max(len, Math.hypot(lm[10].x - lm[152].x, lm[10].y - lm[152].y) * u);
        }
      }
      faces.push(f); faceLen.push(len);
      try { standing.push(pr ? standingIn(pr, W, H) : null); } catch { standing.push(null); }
    }
    URL.revokeObjectURL(v.src);
    if (tok !== twinJob) return;
    const est = estimateHeight({ personPx: (s.bot - s.top) * H, faces, faceLen, standing });
    console.log('autosize', est);
    if (!est.ok) return fail(est.why + (est.n != null ? ', faces in ' + est.n + ' of 10 frames' : ''));
    st.hAuto = est; setHeight(est.height); summary(); heightChanged(); hNote('auto', `${Math.round(est.ipd)}px eye gap`);
    // child or grown-up is worked out from body shape; only ask when it can't tell (old screens only)
    if (est.kid == null && est.child && !window.UI) { st.askKid = true; if ($('s-go').classList.contains('on')) askKid(); }
  } catch (e) { fail(e && e.message || 'error'); }
}
// One question, only when the video can't tell a child from a grown-up sitting or crouching
function askKid() {
  // couldn't measure: open the height sheet once so they set it, rather than quietly keeping an old height
  if (st.askH) { st.askH = false; $('hkid').hidden = true; $('hsheet').hidden = false; return; }
  if (!st.askKid || !st.hAuto || !st.hAuto.child) return;
  st.askKid = false; $('hkid').hidden = false; $('hsheet').hidden = false;
}
$('hkid').addEventListener('click', e => {
  const b = e.target.closest('[data-kid]'); if (!b || !st.hAuto) return; buzz(8);
  setHeight(b.dataset.kid === '1' ? st.hAuto.child : st.hAuto.height); heightChanged();
  $('hkid').hidden = true; hClose();
});

async function prepare(file, knownDur, isPro) {
  pro = isPro || false; stdy = null;
  msg(''); ready = false; frames = []; cutS = null; cutS2 = null; coverKey = ''; stats = null; thumbs = []; peaks = null; talk = null; guess = null; srcFile = pro === 'alpha' && srcOriginal ? srcOriginal : file;
  nextBtn.disabled = true; nextBtn.textContent = 'Getting it ready…';
  const stay = bgPrep; bgPrep = false; if (!stay) go('s-you'); $('prev').classList.remove('done', 'err'); $('prev').classList.add('busy'); $('mkerr').hidden = true; fstop($('pst'), 'Making it look real'); $('pb').style.width = '0';
  clearTimeout(makeTwin.nt); makeTwin.nt = setTimeout(() => { if ($('prev').classList.contains('busy')) fstop($('pst'), 'Wrapping it up…'); }, 4500);
  $('pnote').textContent = 'Getting it ready'; drawDot();
  if (video) { video.pause(); URL.revokeObjectURL(video.src); }
  video = document.createElement('video');
  Object.assign(video, { src: URL.createObjectURL(file), muted: true, playsInline: true, loop: false, crossOrigin: 'anonymous' });
  video.setAttribute('playsinline', '');
  try {
    const [seg] = await Promise.all([pro ? null : getSegmenter(), new Promise((ok, no) => { video.onloadeddata = ok; video.onerror = () => no(new Error('video')); })]);
    video.dur = isFinite(video.duration) ? video.duration : (knownDur || 30);
    if (video.dur > 40) throw new Error('long');
    $('saveRec').style.display = pro === 'sbs' ? 'none' : 'block';
    $('saveRec').href = srcOriginal && pro === 'alpha' ? URL.createObjectURL(srcOriginal) : video.src; $('saveRec').download = 'my-message.' + (/mp4/.test(file.type) ? 'mp4' : 'webm');
    await cutOut(seg);
    if (!pro) { st.lit = litList.length ? senderFixAll(litList) : null; console.log('sender light fix', st.lit); }
    scanFrames();
    if (frames.filter(f => f.box).length < frames.length * 0.3) throw new Error('noperson');
    trim = autoTrim() || { tin: 0, tout: video.dur };
    findOut(); skips = [];
    stats = measure(trim.tin, trim.tout) || measure();
    if (!stats) throw new Error('noperson');
    autoSize(file, stats, twinJob); measureVoice(file);
    showTrim();
    video.loop = false; video.muted = false; userMuted = false; idle = null; video.currentTime = 0; video.pause();
    ready = true;
    $('pst').textContent = 'Got you'; $('pb').style.width = '100%';
    $('pnote').textContent = '';
    $('prev').classList.remove('busy'); $('prev').classList.add('done'); heightNudge = true;
    showOut();
    // straight on to Decorate, unless someone went out of shot and there's a choice to make
    if ($('oos').hidden) setTimeout(() => { if (ready && $('s-you').classList.contains('on')) go('s-go'); }, 1100);
    nextBtn.disabled = false; nextBtn.textContent = 'Next: decorate';
    trySwap();
    if (window.UI && UI.prepDone) UI.prepDone(true);
  } catch (err) {
    console.error(err);
    $('pst').textContent = 'Hmm, that didn\'t work'; $('prev').classList.remove('busy'); $('prev').classList.add('err'); $('mkerr').hidden = false;
    nextBtn.textContent = 'Record yourself first';
    if (window.UI && UI.prepDone) UI.prepDone(false, err && err.message);
    console.error(err); $('pnote').textContent = 'Details: ' + (err && err.message || err) + (segErr ? ' / ' + segErr : '') + ` / frames ${frames.length}`;
    msg({ long: 'Keep it under 40 seconds, short and sweet works best.', noperson: 'We couldn\'t spot anyone in that video. Try recording them head to toe.', video: 'That video format couldn\'t be opened. Try another one.' }[err.message]
      || 'Hmm, something went wrong getting it ready. Check your internet and try again.');
  }
}

// How the sender was filmed (dim, backlit, colour cast), from the whole camera picture: only
// possible here, before the background is cut away. Sent with their part (st.lit).
let litT = -1, litList = [];
const litC = document.createElement('canvas');
function litSample(m) {
  try {
    const w = 64, h = Math.max(8, Math.round(64 * video.videoHeight / vW())); litC.width = w; litC.height = h;
    const x = litC.getContext('2d', { willReadFrequently: true }); x.drawImage(video, 0, 0, vW(), video.videoHeight, 0, 0, w, h);
    const px = x.getImageData(0, 0, w, h).data, mk = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) mk[j * w + i] = m[Math.min(MS - 1, (j * MS / h) | 0) * MS + Math.min(MS - 1, (i * MS / w) | 0)];
    litList.push(senderFix(px, mk, w, h).gain);
  } catch (e) { console.warn('lit', e); }
}
function cutOut(seg) {
  litT = -1; litList = [];
  return new Promise((done, fail) => {
    const pc = $('pc'), px = pc.getContext('2d');
    const mc = document.createElement('canvas'); mc.width = mc.height = MS;
    const mx = mc.getContext('2d'), img = mx.createImageData(MS, MS);
    pc.height = Math.round(pc.width * video.videoHeight / vW());
    const vw = vW(), vh = video.videoHeight;
    let last = -1, lastTs = 0, finished = false;
    const snap = t => {
      if (cutS || t < Math.min(0.9, (video.dur || 3) * 0.35)) return;
      const H = Math.min(900, vh), W = Math.round(H * vw / vh), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      if (pro === 'alpha') g.drawImage(video, 0, 0, vw, vh, 0, 0, W, H);
      else { g.drawImage(mc, 0, 0, W, H); g.globalCompositeOperation = 'source-in'; g.drawImage(video, 0, 0, vw, vh, 0, 0, W, H); }
      if (bbOf(c)) cutS = c;
    };
    const onFrame = (now, meta) => {
      if (finished) return;
      const t = meta.mediaTime;
      if (t - last >= 0.045) {
        last = t;
        if (!thumbs.length || t - thumbs[thumbs.length - 1].t >= 0.25) { const c = document.createElement('canvas'); c.height = 120; c.width = Math.round(120 * vw / vh); c.getContext('2d').drawImage(video, 0, 0, vw, vh, 0, 0, c.width, c.height); thumbs.push({ t, c }); }
        if (pro === 'alpha') {
          // the server's cut-out: the video itself is see-through outside the person
          mx.globalCompositeOperation = 'copy'; mx.drawImage(video, 0, 0, vw, vh, 0, 0, MS, MS);
          const d = mx.getImageData(0, 0, MS, MS).data, m = new Uint8Array(MS * MS);
          for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3];
          frames.push({ t, m });
          px.globalCompositeOperation = 'copy'; px.drawImage(video, 0, 0, vw, vh, 0, 0, pc.width, pc.height); snap(t);
        } else if (pro) {
          // the mask is already in the video (right half): just read it
          mx.globalCompositeOperation = 'copy'; mx.drawImage(video, vw, 0, vw, vh, 0, 0, MS, MS);
          const d = mx.getImageData(0, 0, MS, MS).data, m = new Uint8Array(MS * MS);
          for (let i = 0; i < m.length; i++) { m[i] = d[i * 4]; img.data[i * 4 + 3] = d[i * 4]; }
          frames.push({ t, m });
          mx.putImageData(img, 0, 0);
          px.globalCompositeOperation = 'copy'; px.drawImage(mc, 0, 0, pc.width, pc.height);
          px.globalCompositeOperation = 'source-in'; px.drawImage(video, 0, 0, vw, vh, 0, 0, pc.width, pc.height); snap(t);
        } else {
        lastTs = segTs = Math.max(segTs + 1, Math.round(performance.now()));
        segFrame(seg, video, lastTs, pp => {
          const m = new Uint8Array(MS * MS);
          for (let i = 0; i < m.length; i++) { const a = Math.round(pp[i] * 255); m[i] = a; img.data[i * 4 + 3] = a; }
          // steady the outline: blend a little of the previous frame in
          const prev = frames.length ? frames[frames.length - 1].m : null;
          if (prev) for (let i = 0; i < m.length; i++) m[i] = (m[i] * 0.65 + prev[i] * 0.35) | 0;
          frames.push({ t, m });
          if (t - litT >= 0.5) { litT = t; litSample(m); }
          // preview: video drawn only where the person is
          mx.putImageData(img, 0, 0);
          px.globalCompositeOperation = 'copy'; px.drawImage(mc, 0, 0, pc.width, pc.height);
          px.globalCompositeOperation = 'source-in'; px.drawImage(video, 0, 0, pc.width, pc.height); snap(t);
        });
        }
        fstop($('pst'), 'Making the magic happen');
        $('pb').style.width = Math.min(99, 100 * t / video.dur) + '%';
      }
      if (!video.ended && !finished) video.requestVideoFrameCallback(onFrame);
    };
    video.onended = () => { finished = true; video.onended = null; frames.sort((a, b) => a.t - b.t); frames.length ? done() : fail(new Error('noperson')); };
    if (!('requestVideoFrameCallback' in video)) return fail(new Error('old'));
    video.requestVideoFrameCallback(onFrame);
    video.play().catch(fail);
  });
}

// where the person is in the frame, so we can stand them on the floor at the right size
// Per frame: where the person is. Then pick the steady part of the video (whole body in
// shot, not walking towards or away from the camera) as the automatic trim.
function scanFrames() {
  for (const f of frames) {
    let top = -1, bot = -1, sx = 0, n = 0, lx = MS, rx = -1;
    for (let y = 0; y < MS; y++) {
      let c = 0;
      for (let x = 0; x < MS; x++) { if (f.m[y * MS + x] > 128) { c++; sx += x; n++; if (x < lx) lx = x; if (x > rx) rx = x; } }
      if (c > 2) { if (top < 0) top = y; bot = y; }
    }
    if (top < 0 || n < 150) { f.box = null; f.head = null; continue; }
    // how many heads: separate runs of the cut-out a little below the top (1 or 2 people break out of the trial frames, 3+ stay inside)
    f.box = { top, bot, cx: sx / n, wid: (rx - lx + 1) / MS, heads: 1, headTop: top };
    // The head is the top of the body column, not just the highest thing in the cut-out
    // (a toy or a bit of furniture behind them can sneak in). Find the body's middle from
    // the lower half, then the first rows with something solid above it.
    const xs = [];
    for (let y = Math.round((top + bot) / 2); y <= bot; y += 2) for (let x = 0; x < MS; x += 2) if (f.m[y * MS + x] > 128) xs.push(x);
    const bc = xs.length ? med(xs) : sx / n, band = MS * 0.11;
    let ht = -1;
    for (let y = top; y <= bot && ht < 0; y++) { let c = 0; for (let x = Math.max(0, Math.round(bc - band)); x <= Math.min(MS - 1, Math.round(bc + band)); x++) if (f.m[y * MS + x] > 128) c++; if (c > 3) ht = y; }
    if (ht < 0) ht = top;
    const hEnd = ht + Math.max(4, Math.round((bot - ht) * 0.06));
    let hx = 0, hn = 0;
    for (let y = ht; y <= hEnd; y++) for (let x = Math.max(0, Math.round(bc - band)); x <= Math.min(MS - 1, Math.round(bc + band)); x++) if (f.m[y * MS + x] > 128) { hx += x; hn++; }
    f.head = { x: hn ? hx / hn / MS : bc / MS, y: ht / MS };
    // heads are counted from the head's own top (not a speck of background above it), ignoring slivers narrower than ~1.5% of the picture
    { let heads = 0;
      for (const k of [0.06, 0.1]) {
        const y = Math.min(MS - 1, ht + Math.round((bot - ht) * k)); let runs = 0, len = 0, gap = 9, st = 0;
        for (let x = 0; x <= MS; x++) { const on = x < MS && f.m[y * MS + x] > 128; if (on) { if (len === 0) st = (gap >= 2) ? 1 : 0; len++; gap = 0; } else { if (len && st && len >= 4) runs++; if (len && !st) { /* continuation across a tiny gap */ } len = 0; gap++; } }
        heads = Math.max(heads, runs);
      }
      f.box.heads = Math.max(1, heads); f.box.headTop = ht; }
  }
  let last = null;
  for (const f of frames) { if (f.head) last = f.head; else f.head = last; }
  const first = frames.find(f => f.head);
  if (first) for (const f of frames) { if (!f.head) f.head = first.head; else break; }
}
const med = a => { const s = [...a].sort((p, q) => p - q); return s[s.length >> 1]; };
// Bits of the video where someone's feet or head went out of shot.
// Each frame gets f.out ('feet' | 'head' | ''), and we group them into stretches.
let outs = [], skips = [];
function findOut() {
  for (const f of frames) f.out = !f.box ? '' : f.box.bot >= MS - 2 ? 'feet' : f.box.top <= 1 ? 'head' : '';
  outs = []; let cur = null;
  for (const f of frames) {
    if (f.out) { if (cur && f.t - cur.b < 0.4) { cur.b = f.t; cur.kinds.add(f.out); } else { cur = { a: f.t, b: f.t, kinds: new Set([f.out]) }; outs.push(cur); } }
  }
  outs = outs.filter(o => o.b - o.a >= 0.4).map(o => ({ a: Math.max(0, o.a - 0.1), b: Math.min(video.dur, o.b + 0.15), what: o.kinds.has('head') ? (o.kinds.has('feet') ? 'head and feet' : 'head') : 'feet' }));
}
const outsInTrim = () => outs.filter(o => o.b > trim.tin && o.a < trim.tout);
function showOut() {
  const o = outsInTrim(), box = $('oos');
  if (!o.length) { box.hidden = true; return; }
  const secs = Math.max(1, Math.round(o.reduce((s, x) => s + Math.min(x.b, trim.tout) - Math.max(x.a, trim.tin), 0)));
  const what = o.some(x => x.what.includes('head')) ? (o.some(x => x.what.includes('feet')) ? 'Head or feet' : 'Your head') : 'Feet';
  $('oosT').textContent = `${what} went out of shot for ${secs} second${secs === 1 ? '' : 's'}`;
  $('oosS').textContent = 'For the most real look, retake it. Or cut that bit out.';
  box.hidden = false; box.classList.remove('done');
}
$('oosKeep').onclick = () => { skips = []; $('oos').classList.add('done'); $('oosS').textContent = 'Kept as recorded.'; buzz(8); setTimeout(() => go('s-go'), 600); };
$('oosCut').onclick = () => {
  // trim it off if it's at the start or end; skip over it if it's in the middle
  skips = [];
  for (const o of outsInTrim()) {
    if (o.a <= trim.tin + 0.5) trim.tin = Math.min(o.b, trim.tout - 1);
    else if (o.b >= trim.tout - 0.5) trim.tout = Math.max(o.a, trim.tin + 1);
    else skips.push({ a: o.a, b: o.b });
  }
  stats = measure(trim.tin, trim.tout) || stats; trimLabel(); buzz(8);
  $('oos').classList.add('done'); $('oosS').textContent = 'Done. That bit is cut out.';
  setTimeout(() => go('s-go'), 700);
};
$('oosAgain').onclick = () => { $('oos').hidden = true; openFilm(); };

function autoTrim() {
  const hs = frames.filter(f => f.box).map(f => f.box.bot - f.box.top);
  if (!hs.length) return null;
  const hm = med(hs);
  // Filmed like a normal video, so keep the whole time someone is in shot (people,
  // especially kids, move about). Only trim empty bits at the start and end.
  const good = frames.map(f => !!f.box);
  // longest run of frames with someone in shot, forgiving gaps shorter than a second
  let best = null, start = -1, lastGood = -1;
  for (let i = 0; i <= frames.length; i++) {
    const g = i < frames.length && good[i];
    if (g) { if (start < 0 || frames[i].t - frames[lastGood].t > 1) { if (start >= 0) consider(start, lastGood); start = i; } lastGood = i; }
  }
  if (start >= 0) consider(start, lastGood);
  function consider(a, b) { if (!best || frames[b].t - frames[a].t > frames[best[1]].t - frames[best[0]].t) best = [a, b]; }
  const empty = !best || frames[best[1]].t - frames[best[0]].t < 1 ? { tin: 0, tout: video.dur } : { tin: Math.max(0, frames[best[0]].t - 0.1), tout: Math.min(video.dur, frames[best[1]].t + 0.15) };
  // then also cut the walk into place at the start and the walk back to the phone at the end
  const st2 = steadyTrim(frames, video.dur, MS);
  if (/[?&]trimdbg/.test(location.search)) console.log('auto trim frames', JSON.stringify(frames.filter((f, i) => i % 3 === 0).map(f => [+f.t.toFixed(1), f.box ? f.box.top : null, f.box ? f.box.bot : null])), 'MS', MS);
  if (!st2) return empty;
  const r = { tin: Math.max(empty.tin, st2.tin), tout: Math.min(empty.tout, st2.tout) };
  console.log('auto trim', JSON.stringify(empty), '->', JSON.stringify(r));
  return r.tout - r.tin >= 1 ? r : empty;
}
function measure(tin = 0, tout = 1e9) {
  const all = frames.filter(f => f.box && f.t >= tin && f.t <= tout), full = all.filter(f => !f.out);
  const fs = full.length >= 3 ? full : all;
  if (fs.length < 3) return null;
  const bot = med(fs.map(f => f.box.bot));
  return { top: med(fs.map(f => f.box.top)) / MS, bot: (bot + 1) / MS, cx: med(fs.map(f => f.box.cx)) / MS, cropped: bot >= MS - 3, wid: med(fs.map(f => f.box.wid || 0)), heads: med(fs.map(f => f.box.heads || 1)), headTop: med(fs.map(f => f.box.headTop == null ? f.box.top : f.box.headTop)) / MS };
}


// ---------- guided filming: full-body outline ----------
const cap = $('cap'), cv = $('cv'), sil = $('sil'), ctip = $('ctip'), cnum = $('cnum'), ctime = $('ctime');
const BODY = 'M44.5 33 L44.5 40 L30 43 L22 47 L19 55 L17.5 95 L16.5 122 L15.5 140 L17.5 152 L23.5 152 L25.5 140 L25.5 122 L27 95 L28.5 62 L32.5 64 L34 97 L30.5 122 L32 182 L35.5 242 L28 248 L28 252 L46.5 252 L46.5 242 L47.5 182 L49 134 L50 132 L51 134 L52.5 182 L53.5 242 L53.5 252 L72 252 L72 248 L64.5 242 L68 182 L69.5 122 L66 97 L67.5 64 L71.5 62 L73 95 L74.5 122 L74.5 140 L76.5 152 L82.5 152 L84.5 140 L83.5 122 L82.5 95 L81 55 L78 47 L70 43 L55.5 40 L55.5 33 Z';
const GUIDE = { top: 0.11, bot: 0.86 };   // where head and feet should be, as a share of the frame height
let segTs = 0, camStream = null, facing = 'user', rec = null, chunks = [], recT0 = 0, checkTimer = 0, goodSince = 0, counting = false;

// Two ways to film: a friend holds the phone (back camera, best quality), or you prop it up
// and film yourself (front camera so you can see the screen; spoken coaching).
let filmMode = 'self';
let filmIntro = false;
function setMode(m) {
  filmMode = m; facing = m === 'self' ? 'user' : 'environment'; lensIdx = 0; voiceOn = m === 'self' && window.SOUND !== false;
  $('cmode').classList.toggle('me', m === 'self');
  $('cmode').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
  openCam();
}
$('cmode').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b && !rec && !counting && b.dataset.m !== filmMode) { buzz(8); flipBlur(); setMode(b.dataset.m); } });
function flipBlur() { cap.classList.add('flipping'); $('cFlip').classList.toggle('spin'); setTimeout(() => cap.classList.remove('flipping'), 450); }
// What we say depends on who's holding the phone.
const TIPS = {
  self: {
    start: 'Prop your phone up and step back, head to toe',
    none: 'Step back so we can see you head to toe', feet: 'Step back until we can see your feet',
    head: 'Step back a little, we can\'t see your head', side: 'Move towards the middle', small: 'Come a little closer',
    ready: 'Tap record. You get 10 seconds to get in place', dark: 'It\'s a bit dark. Turn on a light or face a window',
    backlit: 'The light is behind you. Turn so you face the window or lamp', many: 'We can see more than one person. Just you in shot works best',
    shake: '',
  },
  helper: {
    start: 'Get them head to toe',
    none: 'Point the camera at them, head to toe', feet: 'Step back or tilt down, their feet are cut off',
    head: 'Step back or tilt up, their head is cut off', side: 'Keep them in the middle', small: 'Get a little closer',
    ready: 'Tap record', dark: 'It\'s a bit dark. Turn on a light, or have them face a window',
    backlit: 'The light is behind them. Swap sides so the light is behind you', many: 'There\'s more than one person in shot. Just them works best',
    shake: 'Hold the phone steady, or rest your elbows on something',
  },
};
const tipT = k => TIPS[filmMode][k];
$('cClose').onclick = () => { closeCam(); if (window.UI && UI.camClosed) return UI.camClosed(); if (!$('prev').classList.contains('busy')) go(ready ? 's-go' : 's-cam'); };
$('goBack').onclick = () => { editFromGo = true; go('s-gift'); };
$('cVoice').onclick = () => { voiceOn = !voiceOn; $('cVoice').textContent = voiceOn ? 'Voice on' : 'Voice off'; if (!voiceOn && 'speechSynthesis' in window) speechSynthesis.cancel(); lastSaid = ''; };
$('cLens').onclick = () => { if (rec || !backCams.length) return; lensIdx = (lensIdx + 1) % backCams.length; openCam(); };
$('cFlip').onclick = () => { if (rec || counting) return; flipBlur(); facing = facing === 'user' ? 'environment' : 'user'; lensIdx = 0; cap.className = facing === 'user' ? 'mirror' : ''; openCam(); };
// A friend filming: records straight away, like the normal camera. Filming yourself: 10 seconds to get in place.
// One-time check before filming someone else: a light version of the consent
// step card and photo apps use when children may be in shot.
const consentOK = () => { try { return !!localStorage.getItem('arcard-ok'); } catch { return true; } };
const consentYes = () => { try { localStorage.setItem('arcard-ok', '1'); } catch {} $('cOk').hidden = true; buzz(8); startRec(); };
$('cOkY').onclick = consentYes; $('cOkN').onclick = consentYes;
$('shut').onclick = () => (buzz(15), 0) || rec ? stopRec() : (!counting && filmMode === 'helper' && !consentOK()) ? ($('cOk').hidden = false) : counting ? (counting = false, cap.classList.remove('cnt'), ctip.textContent = 'Cancelled. Tap record when you\'re ready') : filmMode === 'helper' ? startRec() : countdown(window.CNT || 10);
addEventListener('resize', () => cap.style.display === 'block' && drawGuide());

// Chrome on Android reads width/height in the camera sensor's own (landscape) terms,
// so the same request can come back portrait or landscape depending on the phone.
// We try both and keep the one that's tallest on screen: a landscape picture would be
// cropped, which is what made it look zoomed in.
let backCams = [], lensIdx = 0;
// The phone's own noise reduction differs from phone to phone (and some barely have one), so
// it's switched off and the app cleans the voice itself, the same way on every phone (clean.js).
// ?clean=0 records the raw sound (no cleaning at all), for comparing.
const CLEAN = QS.get('clean') || 'dfn3';
const MIC = CLEAN === '0' || !window.AudioWorkletNode ? true : { echoCancellation: false, noiseSuppression: false, autoGainControl: true, channelCount: 1 };
let voice = null;
async function getCam(extra) {
  const tries = [{ width: { ideal: 1920 }, height: { ideal: 1080 } }, { width: { ideal: 1080 }, height: { ideal: 1920 } }, {}];
  const portraitScreen = innerHeight > innerWidth;
  let best = null, bestScore = -1;
  for (const t of tries) {
    let st;
    try { st = await navigator.mediaDevices.getUserMedia({ video: { ...extra, ...t }, audio: MIC }); } catch (e) { if (!best && t === tries[tries.length - 1]) throw e; continue; }
    const s = st.getVideoTracks()[0].getSettings();
    const w = s.width || 0, h = s.height || 0, portrait = h > w, square = h === w;
    // how much of the camera's picture survives the crop to the screen's shape
    const score = (square ? 1.5 : portrait === portraitScreen ? 2 : 1) * Math.max(w, h);
    if (score > bestScore) { if (best) best.getTracks().forEach(x => x.stop()); best = st; bestScore = score; } else st.getTracks().forEach(x => x.stop());
    if (!square && portrait === portraitScreen) break;
  }
  return best;
}
async function openCam() {
  if (CLEAN !== '0') prefetchClean();
  stopStream();
  cap.style.display = 'block'; cap.className = (facing === 'user' ? 'mirror' : '') + (filmIntro ? ' intro' : ''); filmIntro = false;
  ctip.textContent = ''; cnum.textContent = ''; ctime.textContent = ''; ctime.className = 'ctime'; $('cbarI').style.width = '0'; $('cbar').className = 'cbar';
  const extra = facing === 'environment' && backCams[lensIdx] ? { deviceId: { exact: backCams[lensIdx].deviceId } } : { facingMode: facing };
  try { camStream = await getCam(extra); if (CLEAN !== '0') { const st = camStream; cleanVoice(st).then(v => {
      if (camStream !== st) { if (v) v.stop(); return; }
      if (voice) voice.stop(); voice = v;
      // model not available: let the phone's own noise reduction do what it can instead
      if (!v) st.getAudioTracks().forEach(t => t.applyConstraints({ noiseSuppression: true, echoCancellation: true }).catch(() => {}));
    }); } }
  catch (e) { closeCam(); if (window.UI && UI.camOff) { UI.camOff(e); return; } msg('We need your camera and microphone to record you. Allow them in Chrome and try again.'); return; }
  // widest view the lens allows: some phones start the selfie camera slightly zoomed in
  try { const t = camStream.getVideoTracks()[0], c = t.getCapabilities && t.getCapabilities(); if (c && c.zoom && c.zoom.min < (t.getSettings().zoom || 1)) await t.applyConstraints({ advanced: [{ zoom: c.zoom.min }] }); } catch {}
  cv.srcObject = camStream; await cv.play().catch(() => {});
  await new Promise(r => cv.videoWidth ? r() : cv.onloadedmetadata = r);
  drawGuide();
  ctip.textContent = ''; warn('');
  $('cVoice').textContent = voiceOn ? 'Voice on' : 'Voice off';
  lastSaid = '';
  // some phones have a wide-angle lens on the back: offer to switch to it
  try {
    const devs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput' && /back|rear|environment/i.test(d.label));
    if (devs.length) backCams = devs;
  } catch {}
  $('cLens').style.display = facing === 'environment' && backCams.length > 1 ? '' : 'none';
  $('cLens').textContent = `Lens ${lensIdx + 1} of ${backCams.length}`;
  segStat('loading'); segErr = 'loading';
  getSegmenter().then(seg => { segErr = ''; segStat(''); clearInterval(checkTimer); checkTimer = setInterval(() => { try { check(seg); } catch (e) { segStat('error: ' + e.message); } }, 120); }).catch(e => segStat('failed to load: ' + (e && e.message || e)));
}
function stopStream() { clearInterval(checkTimer); haveSm = false; warn(''); { const c = $('bodyv'); c.getContext('2d').clearRect(0, 0, c.width, c.height); } cap.classList.remove('found'); if (camStream) camStream.getTracks().forEach(t => t.stop()); camStream = null; if (voice && !rec) { voice.stop(); voice = null; } }
function closeCam() { if (rec) { rec.onstop = null; rec.stop(); rec = null; } counting = false; stopStream(); cap.style.display = 'none'; }

// The camera may hand us a landscape picture. We show it filling the screen and
// record exactly the part you see, so the outline always matches the recording.
function cropRect() {
  const vw = cv.videoWidth, vh = cv.videoHeight, sa = cv.clientWidth && cv.clientHeight ? cv.clientWidth / cv.clientHeight : innerWidth / innerHeight;
  let sw = vw, sh = vh;
  if (vw / vh > sa) sw = vh * sa; else sh = vw / sa;
  return { sx: (vw - sw) / 2, sy: (vh - sh) / 2, sw, sh };
}
function drawGuide() {
  cv.style.objectFit = 'cover';
  const W = innerWidth, H = innerHeight;
  sil.setAttribute('viewBox', `0 0 ${W} ${H}`); sil.setAttribute('preserveAspectRatio', 'none');
  const bh = (GUIDE.bot - GUIDE.top) * H, k = bh / 254, bx = W / 2 - 50 * k, by = GUIDE.top * H;
  sil.innerHTML = `<g transform="translate(${bx} ${by}) scale(${k})">
    <path d="M37.5 18 a12.5 16 0 1 0 25 0 a12.5 16 0 1 0 -25 0" style="stroke-width:${3 / k}px;stroke-dasharray:${10 / k} ${7 / k}"/>
    <path d="${BODY}" style="stroke-width:${3 / k}px;stroke-dasharray:${10 / k} ${7 / k}"/></g>`;
}

// The outline is a guide, not a test: anywhere in the frame is fine as long as we can see
// you head to toe, big enough, and not cut off at the sides. The cut-out measures you
// afterwards, so a phone propped at a slight angle still works.
let lastSaid = '', saidAt = 0, voiceOn = true, tilt = null;
// No spoken guidance (Sam: no guidance voice). Kept as a no-op so callers stay simple.
function say(t) {
  return;
  if (!voiceOn || !('speechSynthesis' in window) || t === lastSaid || performance.now() - saidAt < 2500) return;
  lastSaid = t; saidAt = performance.now();
  const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; u.rate = 1;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
addEventListener('deviceorientation', e => { if (e.beta != null) tilt = e.beta; });
function tiltTip() {
  // upright portrait phone reads about 90 degrees
  if (tilt == null || innerWidth > innerHeight) return '';
  if (tilt < 70) return 'Your phone is leaning back. Stand it more upright, or prop it against something';
  if (tilt > 110) return 'Your phone is leaning forward. Tilt it back a little';
  return '';
}
// Who's in shot: a smoothed copy of the cut-out mask, split into separate people.
const smM = new Float32Array(MS * MS), tmpM = new Float32Array(MS * MS), lab = new Int32Array(MS * MS);
let haveSm = false;
function smoothMask(pp) {
  // steady it over time, then soften it a little so the traced line isn't jagged
  if (!haveSm) { smM.set(pp); haveSm = true; } else for (let i = 0; i < smM.length; i++) smM[i] = smM[i] * 0.45 + pp[i] * 0.55;
  for (let y = 0; y < MS; y++) for (let x = 0; x < MS; x++) {
    let s = 0, n = 0;
    for (let j = -1; j <= 1; j++) { const yy = y + j; if (yy < 0 || yy >= MS) continue; for (let i = -1; i <= 1; i++) { const xx = x + i; if (xx < 0 || xx >= MS) continue; s += smM[yy * MS + xx]; n++; } }
    tmpM[y * MS + x] = s / n;
  }
  return tmpM;
}
// group the person pixels into separate blobs: the biggest is you, any other big one is another person
function blobs(m) {
  lab.fill(0); const out = []; const q = new Int32Array(MS * MS);
  for (let i = 0; i < m.length; i++) {
    if (m[i] <= 0.5 || lab[i]) continue;
    const id = out.length + 1; let h = 0, t = 0, n = 0; q[t++] = i; lab[i] = id;
    while (h < t) { const k = q[h++]; n++; const x = k % MS, y = (k / MS) | 0;
      if (x > 0 && !lab[k - 1] && m[k - 1] > 0.5) { lab[k - 1] = id; q[t++] = k - 1; }
      if (x < MS - 1 && !lab[k + 1] && m[k + 1] > 0.5) { lab[k + 1] = id; q[t++] = k + 1; }
      if (y > 0 && !lab[k - MS] && m[k - MS] > 0.5) { lab[k - MS] = id; q[t++] = k - MS; }
      if (y < MS - 1 && !lab[k + MS] && m[k + MS] > 0.5) { lab[k + MS] = id; q[t++] = k + MS; } }
    out.push({ id, n });
  }
  out.sort((a, b) => b.n - a.n);
  return out;
}
// every other check: where everyone's head, hands and feet are, in the part of the picture on screen
let poseL = null, poseN = 0, poseLast = null, poseSeen = false;
const wheelchair = () => { try { return localStorage.getItem('arcard-wc') === '1'; } catch { return false; } };
function poseFlag(crop) {
  if (!poseL) { getPose().then(p => { poseL = p; }).catch(() => { poseL = false; }); return null; }
  if (poseL === false) return null;
  if (poseN++ % 2 === 0) { try { poseLast = poseL.detect(cv); } catch { poseLast = null; } }
  const ps = (poseLast && poseLast.landmarks) || []; poseSeen = ps.length > 0;
  if (!ps.length) return null;
  const vw = cv.videoWidth, vh = cv.videoHeight, X = p => (p.x * vw - crop.sx) / crop.sw, Y = p => (p.y * vh - crop.sy) / crop.sh, vis = p => (p.visibility ?? 1) > 0.5;
  let judged = false;
  for (const b of ps) {
    if (!vis(b[23]) && !vis(b[24])) continue;   // no hips seen: not enough of them to judge
    judged = true;
    if ([27, 28, 29, 30, 31, 32].some(i => Y(b[i]) > 0.985)) return 'feet';
    // no ankles seen: cut off, or tucked behind the knees when kneeling. The outline decides.
    if (![27, 28].some(i => vis(b[i]))) return 'feet?';
    if ([0, 7, 8].some(i => Y(b[i]) < 0.03) || !vis(b[0])) return 'head';
    if (b.some((p, i) => i < 29 && vis(p) && (X(p) < 0.01 || X(p) > 0.99))) return 'edge';
    // sitting on a chair: both knees bent, thighs nearly flat, and the hips well up off the floor
    // (more than 0.6 of a torso above the ankles). Sitting or kneeling on the floor is fine:
    // they're on the same floor as Mum's. Only the seat would vanish, so ask them to stand,
    // never blocking, and once someone says they use a wheelchair we stop asking.
    if (!wheelchair() && onChair(b, vw, vh, vis)) return 'sit';
  }
  return judged ? '' : null;
}
function warn(t) { const w = $('cwarn'); w.hidden = !t; w.textContent = t || ''; }
// light: how bright you are compared with what's behind you
const lumC = document.createElement('canvas'); lumC.width = lumC.height = 48;
const lumX = lumC.getContext('2d', { willReadFrequently: true });
function lightCheck(m, r) {
  lumX.drawImage(cv, r.sx, r.sy, r.sw, r.sh, 0, 0, 48, 48);
  const d = lumX.getImageData(0, 0, 48, 48).data; let ps = 0, pn = 0, bs = 0, bn = 0;
  for (let y = 0; y < 48; y++) for (let x = 0; x < 48; x++) {
    const i = (y * 48 + x) * 4, L = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    const k = Math.min(MS - 1, Math.floor((y + 0.5) / 48 * MS)) * MS + Math.min(MS - 1, Math.floor((x + 0.5) / 48 * MS));
    if (m[k] > 0.6) { ps += L; pn++; } else if (m[k] < 0.2) { bs += L; bn++; }
  }
  if (pn < 20 || bn < 20) return '';
  const p = ps / pn, b = bs / bn;
  if (p < 55) return 'dark';
  if (b > 150 && b - p > 50) return 'backlit';
  return '';
}
// hand shake (when a friend holds the phone)
let shake = 0;
addEventListener('devicemotion', e => { const r = e.rotationRate; if (r && r.alpha != null) shake = shake * 0.9 + 0.1 * Math.hypot(r.alpha, r.beta, r.gamma); });
let lightBad = '', lightSince = 0;
// Film like a normal camera. In the background we keep an eye on who's in shot and
// only speak up (a small flag at the top) if someone's head or feet go out of the frame.
// Any number of people is fine: the cut-out keeps everyone.
let flagSince = 0, flagText = '';
function check(seg) {
  if (!camStream || cv.readyState < 2) return;
  segTs = Math.max(segTs + 1, Math.round(performance.now()));
  const crop = cropRect();
  segFrame(seg, cv, segTs, pp => {
    const m = smoothMask(pp), bl = blobs(m);
    // everyone big enough to be a person (ignores specks)
    const keep = new Set(bl.filter(o => o.n > 150).map(o => o.id));
    let top = MS, bot = -1, l = MS, r = -1, n = 0;
    for (let y = 0; y < MS; y++) for (let x = 0; x < MS; x++) { const k = y * MS + x; if (m[k] > 0.5 && keep.has(lab[k])) { n++; if (y < top) top = y; if (y > bot) bot = y; if (x < l) l = x; if (x > r) r = x; } }
    const them = filmMode === 'helper';
    let f = '';
    // body tracking finds heads and feet directly, so a dark floor or a sofa can't fool it;
    // the cut-out outline is the backup while it loads or if it finds no one
    let pf = poseFlag(crop);
    // feet not seen by body tracking: only "out of shot" if the outline really runs off the bottom
    if (pf === 'feet?') pf = n >= 200 && (bot + 1) / MS < 0.97 ? '' : 'feet';
    if (pf != null) { if (pf) f = them ? { feet: 'Feet out of shot. Step back or tilt down', head: 'Head out of shot. Step back or tilt up', edge: 'Someone\'s at the edge of the shot', sit: 'Ask them to stand up for this one' }[pf] : { feet: 'Your feet are out of shot. Step back', head: 'Your head is out of shot. Step back', edge: 'You\'re at the edge of the shot', sit: 'Please stand up for this one' }[pf]; }
    else if (n >= 200) {
      if ((bot + 1) / MS > 0.985) f = them ? 'Feet out of shot. Step back or tilt down' : 'Your feet are out of shot. Step back';
      else if (top / MS < 0.01) f = them ? 'Head out of shot. Step back or tilt up' : 'Your head is out of shot. Step back';
      else if (l <= 1 || r >= MS - 2) f = them ? 'Someone\'s at the edge of the shot' : 'You\'re at the edge of the shot';
    }
    // only show a flag once it's lasted a moment, so quick movements don't flash it
    if (f !== flagText) { flagText = f; flagSince = performance.now(); }
    const flag = flagText && performance.now() - flagSince > 600 ? flagText : '';
    let w = flag;
    if (!w && !rec && n >= 200) {
      const lb = lightCheck(m, crop);
      if (lb !== lightBad) { lightBad = lb; lightSince = performance.now(); }
      // keep it simple: only speak up when it's really too dark to film
      if (lightBad === 'dark' && performance.now() - lightSince > 900) w = tipT('dark');
    }
    warn(w);
    cap.classList.toggle('flag', !!flag); cap.classList.toggle('inshot', (n >= 200 || poseSeen) && (!f || pf === 'sit'));
    if (w && filmMode === 'self' && !rec) say(w);   // never talk over the recording
  }, crop);
}

// Tapping record gives you 10 seconds to walk into place. When we can already see you
// standing still, a short 3-2-1 is enough.
function speak(t) { return; if (voiceOn && 'speechSynthesis' in window) { speechSynthesis.cancel(); speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(t), { lang: 'en-GB' })); } }
function chime() {
  if (!voiceOn) return;
  try { const ac = new (window.AudioContext || window.webkitAudioContext)(), t = ac.currentTime;
    [880, 1318.5].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = 'sine';
      g.gain.setValueAtTime(0.0001, t + i * 0.12); g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.12 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.5);
      o.connect(g).connect(ac.destination); o.start(t + i * 0.12); o.stop(t + i * 0.12 + 0.55); });
    setTimeout(() => ac.close(), 1200); } catch {}
}
async function countdown(secs = 3) {
  if (counting || rec || !camStream) return;
  counting = true; cap.classList.add('cnt');
  ctip.textContent = secs > 3 ? 'Walk into place. Recording starts in…' : 'Get ready…';
  if (secs > 3) speak(`${secs} seconds. Walk into place`);
  for (let n = secs; n > 0; n--) {
    cnum.textContent = n;
    if (n <= 3 || (n === 5 && secs > 5)) speak(String(n));
    if (n <= 3) buzz(6);
    await new Promise(r => setTimeout(r, 1000));
    if (!counting) { cnum.textContent = ''; return; }
  }
  cnum.textContent = ''; counting = false; cap.classList.remove('cnt'); chime(); startRec();
}
function startRec() {
  const type = ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    .find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t));
  const r = cropRect(), sc = Math.min(1, 1920 / r.sh), rc = document.createElement('canvas');
  rc.width = Math.round(r.sw * sc / 2) * 2; rc.height = Math.round(r.sh * sc / 2) * 2;
  const rx = rc.getContext('2d');
  const paint = () => { if (!rec) return; rx.drawImage(cv, r.sx, r.sy, r.sw, r.sh, 0, 0, rc.width, rc.height); cv.requestVideoFrameCallback(paint); };
  rx.drawImage(cv, r.sx, r.sy, r.sw, r.sh, 0, 0, rc.width, rc.height);
  const out = new MediaStream([...rc.captureStream(30).getVideoTracks(), ...(voice && voice.track.readyState === 'live' ? [voice.track] : camStream.getAudioTracks())]);
  try { rec = new MediaRecorder(out, type ? { mimeType: type, videoBitsPerSecond: 6e6 } : {}); }
  catch { msg('This phone can\'t record here. Use "Use a video" instead.'); return closeCam(); }
  chunks = []; rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.onstop = () => {
    const dur = (performance.now() - recT0) / 1000, blob = new Blob(chunks, { type: rec.mimeType });
    rec = null; const mirror = facing === 'user'; closeCam(); if (voice) { voice.stop(); voice = null; }
    saveDraft(blob, dur);
    review(blob, dur, mirror);
  };
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  cv.requestVideoFrameCallback(paint); rec.start(500); buzz(20); recT0 = performance.now(); cap.classList.add('rec'); cap.classList.remove('ok');
  ctip.textContent = '';
  // a quiet timer: turns green once it's a good length (10 to 20 seconds), amber near the end
  const tick = () => {
    if (!rec) return; const s = (performance.now() - recT0) / 1000;
    ctime.innerHTML = ''; ctime.append(Object.assign(document.createElement('span'), { className: 'cl', textContent: filmLabel()[1] }), `0:${String(Math.floor(s)).padStart(2, "0")}`);
    ctime.className = 'ctime' + (s >= 10 && s < 20 ? ' good' : s >= 25 ? ' late' : '');
    $('cbarI').style.width = Math.min(100, s / 30 * 100) + '%'; $('cbar').className = 'cbar' + (s >= 25 ? ' late' : s >= 10 ? ' good' : '');
    if (s >= 30) stopRec(); else requestAnimationFrame(tick);
  };
  tick();
}
// Watch it back before using it (Instagram, TikTok, Snapchat all do this): a fluffed
// take is redone straight away instead of after waiting for the cut-out.
let revBlob = null, revDur = 0, revMirror = false, bgPrep = false;
function review(blob, dur, mirror) {
  revBlob = blob; revDur = dur; revMirror = mirror; go('s-you');
  if (window.UI && UI.review) { UI.review(blob, dur, mirror); return; }
  $('revD').textContent = dur ? `0:${String(Math.round(Math.min(dur, 59))).padStart(2, '0')}` : '';
  const r = $('rev'), v = $('revV');
  r.className = mirror ? 'mirror' : ''; r.hidden = false;
  if (v.src) URL.revokeObjectURL(v.src);
  v.src = URL.createObjectURL(blob); v.muted = false; v.currentTime = 0;
  v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
  $('revT').textContent = "This is what they'll see";
}
function closeReview() { const v = $('revV'); v.pause(); $('rev').hidden = true; }
$('revAgain').onclick = () => { buzz(8); closeReview(); openFilm(); };
// Use this one: the clip is prepared in the background while they pick a gift
$('revUse').onclick = () => { buzz(8); closeReview(); bgPrep = true; makeTwin(revBlob, revDur); go('s-gift'); };

// Never lose a take: the last recording is kept on the phone (IndexedDB) until the card
// has been seen, so a phone call or a closed app doesn't throw it away. Like TikTok drafts.
const draftDB = () => new Promise((ok, no) => { const r = indexedDB.open('arcard', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function kv(op, val) {
  try {
    const db = await draftDB();
    return await new Promise((ok, no) => {
      const tx = db.transaction('kv', op === 'get' ? 'readonly' : 'readwrite'), os = tx.objectStore('kv');
      const r = op === 'get' ? os.get('draft') : op === 'del' ? os.delete('draft') : os.put(val, 'draft');
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
  } catch { return null; }
}
function saveDraft(blob, dur) { kv('put', { blob, dur, t: Date.now(), occ: st.occ, who: $('who').value, gift: st.gift, amt: st.amt, note: $('gnote').value }); }
const clearDraft = () => kv('del');
(async () => {
  const d = await kv('get');
  if (!d || !d.blob || Date.now() - d.t > 7 * 864e5) { if (d) clearDraft(); return; }
  const mins = Math.round((Date.now() - d.t) / 60000);
  $('draftS').textContent = (d.who ? `For ${d.who}, ` : '') + (mins < 60 ? `${Math.max(1, mins)} min ago` : mins < 1440 ? `${Math.round(mins / 60)} hours ago` : `${Math.round(mins / 1440)} days ago`);
  const v = $('draftV'); v.src = URL.createObjectURL(d.blob); v.currentTime = 0.5;
  $('draft').hidden = false;
  $('draftUse').onclick = () => {
    st.occ = OCC[d.occ] ? d.occ : (d.occ === 'anniversary' ? 'wedding' : st.occ); $('who').value = d.who || ''; st.gift = d.gift || st.gift; st.amt = d.amt || st.amt; $('gnote').value = d.note || '';
    document.querySelectorAll('#occ [data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === st.occ));
    $('draft').hidden = true; filmMode = 'helper'; makeTwin(d.blob, d.dur);
  };
  $('draftDel').onclick = () => { clearDraft(); $('draft').hidden = true; };
})();
function stopRec() { if (rec && rec.state === 'recording') { buzz([12, 60, 12]); rec.stop(); } }

// ---------- AR ----------
let xrOK = false, WINNEXT = false;
if (navigator.xr) navigator.xr.isSessionSupported('immersive-ar').then(s => { xrOK = s; }).catch(() => {});
// only said when someone actually tries to preview
function noAR() {
  if (window.UI && UI.noAR) UI.noAR(); $('msg2').textContent = 'This phone can\'t show it in the room yet. Try Chrome on an Android phone.'; }

startBtn.addEventListener('click', async () => { if (!ready) return; if (G.id) { if (!(await groupPrep(startBtn))) return; } else G.on = false; openEnvelopeScreen(); });

// ---------- receiver opening: a plain envelope that opens and lets the card out ----------
const EYE = { birthday: 'A birthday message', wedding: 'A wedding message', newbaby: 'A new baby message', newhome: 'A new home message', christmas: 'A Christmas message', congrats: 'A congratulations message', thanks: 'A thank-you message', justbecause: 'A message for you' };
let opening = false;
function openEnvelopeScreen() {
  const who = $('who').value.trim(), me = $('fname').value.trim();
  fstop($('oT'), me ? (who ? `${who}, ${me} has something for you` : `${me} has something for you`) : (who ? `${who}, there's something for you` : 'There\'s something for you'));
  $('ocam').textContent = `Next, we'll ask to use your camera to put ${me || 'them'} in your room. Nothing is recorded, and we'll never ask for card details.`;
  const from = G.on ? groupNames() : me; $('oAv').textContent = (from || '').trim()[0] || ''; $('oAv').hidden = !from;
  $('oFor').textContent = [who ? 'For ' + who : '', (OCC[st.occ] && OCC[st.occ].name) || ''].filter(Boolean).join(', ');
  $('ecard').style.backgroundImage = coverURL ? `url(${coverURL})` : '';
  opening = false;
  ['envl', 'ebody', 'ecard', 'eflap', 'ohd', 'opill', 'oOpen', 'obloom', 'oglow', 'eshadow'].forEach(id => { const el = $(id); el.getAnimations().forEach(x => x.cancel()); });
  $('envl').classList.remove('go'); $('oOpen').disabled = false; $('oOpen').textContent = 'Turn on camera';
  go('s-open');
  if (window.UI && UI.recvOpen) UI.recvOpen();
}
// Watch without the camera: for phones with no AR, or anyone who'd rather not. The person
// plays on a soft backdrop, then the gift and thanks screen as usual.
$('oWatch').onclick = () => {
  const src = G.on && G.mem[0] && G.mem[0].v ? G.mem[0].v.src : video && video.src; if (!src) return;
  const wv = $('wv'); wv.src = src; wv.currentTime = 0; wv.muted = false; $('watch').hidden = false; $('watch').classList.add('soft');
  wv.play().catch(() => { wv.muted = true; wv.play().catch(() => {}); });
  wv.onended = () => { $('watch').hidden = true; $('watch').classList.remove('soft'); showThanks(); };
};
async function openEnvelope() {
  if (opening) return; opening = true;
  // unlock sound while we still have the tap
  if (G.on) groupUnlock();
  else video.play().then(() => { video.pause(); video.currentTime = 0; }).catch(() => { video.muted = userMuted = true; });
  try { navigator.vibrate && navigator.vibrate(12); } catch {}
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const E = 'cubic-bezier(.65,0,.35,1)', OUT = 'cubic-bezier(.22,1,.36,1)', SPRING = 'cubic-bezier(.34,1.45,.64,1)';
  const env = $('envl'); env.classList.add('go');
  const A = (id, kf, o) => $(id).animate(kf, Object.assign({ fill: 'forwards' }, o));
  if (reduce) {
    A('obloom', [{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
  } else {
    // 1. a soft press, then the flap lifts towards you and folds back
    A('envl', [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(1px) scale(.965)', offset: .3 }, { transform: 'translateY(-6px) scale(1)' }], { duration: 420, easing: SPRING });
    A('eflap', [{ transform: 'rotateX(0deg)', zIndex: 3 }, { transform: 'rotateX(90deg)', zIndex: 3, offset: .5 }, { transform: 'rotateX(90deg)', zIndex: 0, offset: .501 }, { transform: 'rotateX(180deg)', zIndex: 0 }], { duration: 520, delay: 160, easing: E });
    // 2. the card glides up out of the envelope
    A('ecard', [{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-118px) scale(1.04)' }], { duration: 700, delay: 560, easing: OUT });
    // 3. words step back, envelope sinks away, the card comes forward into the light
    A('ohd', [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }], { duration: 380, delay: 520, easing: E });
    A('opill', [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 450 });
    A('oOpen', [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px)' }], { duration: 320, delay: 420, easing: E });
    A('ebody', [{ transform: 'none', opacity: 1 }, { transform: 'translateY(70px)', opacity: 0 }], { duration: 520, delay: 1080, easing: E });
    A('eflap', [{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 1080 });
    A('eshadow', [{ opacity: 1 }, { opacity: 0 }], { duration: 400, delay: 1000 });
    A('ecard', [{ transform: 'translateY(-118px) scale(1.04)', opacity: 1 }, { transform: 'translateY(-60px) scale(1.9)', opacity: 0 }], { duration: 700, delay: 1300, easing: 'cubic-bezier(.55,0,.6,1)' });
    A('oglow', [{ opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.8)' }], { duration: 900, delay: 900, easing: OUT });
    A('obloom', [{ opacity: 0 }, { opacity: 1 }], { duration: 650, delay: 1350, easing: 'ease-in' });
  }
  await new Promise(r => setTimeout(r, reduce ? 350 : 1600));
  if (!xrOK) { go('s-go'); return noAR(); }
  startAR().catch(e => {
    console.error(e); opening = false;
    // if the phone wants a fresh tap, offer one
    $('obloom').getAnimations().forEach(x => x.cancel());
    $('oOpen').getAnimations().forEach(x => x.cancel()); $('oOpen').textContent = 'Show me';
    $('oOpen').onclick = () => { startAR().catch(err => { $('oOpen').textContent = 'That didn\'t start. Tap to try again'; console.error(err); }); };
  });
}
$('envl').onclick = openEnvelope;
$('oOpen').onclick = openEnvelope;

// Keep the twin the same size and standing on the floor even when the person walks
// nearer or further from the camera, or their feet/head leave the shot for a bit.
// Feet in shot: stand the feet on the floor. Feet out of shot: keep the last size and
// hold the head where it was.
let stdy = null;
function steady(f) {
  if (!person || !f.box) return;
  const { W, H } = personPivot.userData, base = stats.bot - stats.top;
  const top = f.box.top / MS, bot = (f.box.bot + 1) / MS;
  if (!stdy) stdy = { k: 1, headY: null };
  if (!f.out) {
    const want = Math.max(0.6, Math.min(1.6, base / Math.max(0.05, bot - top)));
    stdy.k += (want - stdy.k) * 0.25;   // ease, so mask wobble doesn't make them pulse
    const k = stdy.k;
    person.scale.setScalar(k);
    person.position.set((0.5 - stats.cx) * W * k, H * k / 2 - (1 - bot) * H * k, 0);
    stdy.headY = person.position.y + (0.5 - top) * H * k;
  } else if (f.out === 'feet' && stdy.headY != null) {
    const k = stdy.k;
    person.scale.setScalar(k);
    person.position.set((0.5 - stats.cx) * W * k, stdy.headY - (0.5 - top) * H * k, 0);
  }
}
let arBase = 1.7, arSh = [], szT = 0, shadowCast = null, footShadow = null, body = null;
const SOFT = QS.get('shadow') !== 'full';
const RELIGHT = QS.get('relight') !== '0', blankN = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1);
blankN.needsUpdate = true;
let renderer, scene, camera, reticle, hitSrc, world, personPivot, person, maskTex, propsRoot, anim = [];
// Room meter: reads the real camera picture around where the person stands, so they can be
// made exactly as bright, as warm or cool, and as grainy as the room really looks on screen.
const meter = { ok: false, last: 0, noise: null, kS: 1, k: 1, sx: 0, sa: 0, col: new THREE.Vector3(1, 1, 1), rt: null, tex: null, sc: null, cam: null, px: null, bind: null, W: 36, H: 64 };
let roomLight = null, lightK = 1, placed = false, session = null, envelope = null, giftOpen = false, hinted = false, lastVT = 0, ctrl = null, giftCode = '', confettiReset = () => {}, searchT = 0;

function initThree() {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(innerWidth, innerHeight);
  renderer.xr.enabled = true;
  renderer.toneMapping = THREE.NeutralToneMapping;
  document.body.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'none';
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.01, 50);
  const pm = new THREE.PMREMGenerator(renderer);
  const roomEnv = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = roomEnv;
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.2); scene.add(hemi);
  const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(1, 3, 2); scene.add(d);
  // Read the real room's light through the phone (Chrome's light estimation) and use it
  // for the props, so they're lit like everything else around them.
  roomLight = new XREstimatedLight(renderer);
  roomLight.addEventListener('estimationstart', () => {
    scene.add(roomLight); hemi.visible = d.visible = false;
    if (roomLight.environment) scene.environment = roomLight.environment;
  });
  roomLight.addEventListener('estimationend', () => {
    scene.remove(roomLight); hemi.visible = d.visible = true; scene.environment = roomEnv;
  });

  ctrl = renderer.xr.getController(0); scene.add(ctrl);
  reticle = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.28, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.92, depthTest: false }));
  reticle.matrixAutoUpdate = false; reticle.visible = false; scene.add(reticle);
}

// The person's look, shared by one person and by everyone in a group: the cut-out's edges,
// the room's light on them (relight), grain like the room's camera, hidden behind furniture.
function personUniforms(vt, maskTex, vw, vh) {
  return { map: { value: vt }, mask: { value: maskTex }, tx: { value: new THREE.Vector2(1 / MS, 1 / MS) }, tint: { value: new THREE.Vector3(1, 1, 1) }, grain: { value: 0.012 }, gt: { value: 0 }, vtx: { value: new THREE.Vector2(1 / Math.max(1, vw), 1 / Math.max(1, vh)) }, ...occU,
      nTex: { value: blankN }, nInfo: { value: new THREE.Vector4(1, 1, 5, 0) }, nT: { value: 0 }, lDir: { value: new THREE.Vector3(0, 0.4, 1) }, lCol: { value: new THREE.Vector3(1, 1, 1) }, lAmt: { value: 0 },
      plantTex: { value: null }, camC: { value: new THREE.Vector3(0, 1, 2) }, pOff: { value: new THREE.Vector3() }, kneeUv: { value: 0.1 }, plantOn: { value: 0 },
      shR: { value: Array.from({ length: 9 }, (_, i) => new THREE.Vector3(i ? 0 : 1, i ? 0 : 1, i ? 0 : 1)) }, shS: { value: Array.from({ length: 9 }, (_, i) => new THREE.Vector3(i ? 0 : 1, i ? 0 : 1, i ? 0 : 1)) }, kDir: { value: new THREE.Vector3(0, 1, 0) }, kCol: { value: new THREE.Vector3() }, pRot: { value: new THREE.Matrix3() }, rlOn: { value: 0 } };
}
function personFS() {
  return `uniform sampler2D map; uniform sampler2D mask; uniform vec2 tx; uniform vec3 tint; uniform float grain; uniform float gt; uniform vec2 vtx; varying vec2 vUv; varying float vOccZ;
      uniform sampler2D nTex; uniform vec4 nInfo; uniform float nT; uniform vec3 lDir; uniform vec3 lCol; uniform float lAmt;
      uniform vec3 shR[9]; uniform vec3 shS[9]; uniform vec3 kDir; uniform vec3 kCol; uniform mat3 pRot; uniform float rlOn;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + gt) * 43758.5453); }
      ${OCC_DECL}
      float al(vec2 uv){
        #if defined(ALPHA)
        return texture2D(map, uv).a;
        #elif defined(PRO)
        return texture2D(map, vec2(0.5 + clamp(uv.x, 0.0, 1.0) * 0.5, uv.y)).r;
        #else
        return texture2D(mask, vec2(uv.x, 1.0 - uv.y)).r;
        #endif
      }
      // Light them from the room's lamp side. Which way each bit of body faces comes from two
      // places: the outline (edges turn away from us, works instantly on every phone) and, once
      // ready, the body shape worked out from the video by the depth model.
      vec2 bodyN(vec2 uv, float i){
        float c = mod(i, nInfo.x), r = floor(i / nInfo.x);
        vec2 q = vec2((c + uv.x) / nInfo.x, (r + 1.0 - uv.y) / nInfo.y);
        return texture2D(nTex, q).rg * 2.0 - 1.0;
      }
      vec3 shE(vec3 c[9], vec3 n){
        return max(c[0] + c[1] * n.y + c[2] * n.z + c[3] * n.x + c[4] * n.x * n.y + c[5] * n.y * n.z + c[6] * (3.0 * n.z * n.z - 1.0) + c[7] * n.x * n.z + c[8] * (n.x * n.x - n.y * n.y), vec3(0.0));
      }
      vec3 relight(vec3 c){
        if (lAmt < 0.01 && rlOn < 0.5) return c;
        // the outline: near an edge the body turns away. Many small steps, so the turn is a smooth
        // roll-off over the outer bit of the body (three big steps made hard light/dark bands and
        // jagged patches where an arm or the gap between the legs was caught)
        vec2 e = vec2(0.0075, 0.0042), ne = vec2(0.0);
        for (int k = 1; k <= 8; k++) {
          float f = float(k);
          ne -= vec2(al(vUv + vec2(e.x * f, 0.0)) - al(vUv - vec2(e.x * f, 0.0)), al(vUv + vec2(0.0, e.y * f)) - al(vUv - vec2(0.0, e.y * f))) * (1.0 - f / 9.0) * 0.45;
        }
        vec2 nd = vec2(0.0);
        if (nInfo.w > 0.5) {
          float fr = nT * nInfo.z, i0 = min(floor(fr), nInfo.w - 1.0), i1 = min(i0 + 1.0, nInfo.w - 1.0);
          nd = mix(bodyN(vUv, i0), bodyN(vUv, i1), fract(fr));
        }
        vec3 n = normalize(vec3(nd * 1.6 + ne * 1.1, 1.0));
        if (rlOn > 0.5) {
          // light arriving on this bit of them in the viewer's room, over the light it had in the
          // sender's room: the filmed colour times that ratio is how it would look here
          vec3 w = normalize(pRot * n);
          vec3 er = shE(shR, w) + kCol * 0.12 * log(1.0 + exp(dot(w, kDir) / 0.12));   // a soft edge where the lamp's light runs out, like cloth and skin, not a hard line
          vec3 es = shE(shS, n);
          return c * clamp(er / max(es, vec3(0.05)), vec3(0.06), vec3(5.0));
        }
        float lam = pow(clamp(dot(n, lDir) * 0.6 + 0.4, 0.0, 1.0), 2.0), lam0 = pow(clamp(lDir.z * 0.6 + 0.4, 0.0, 1.0), 2.0);
        vec3 k = 1.0 + lAmt * (lam - lam0) * lCol * 2.2;
        return c * max(k, vec3(0.45));
      }
      void main(){
        #if defined(ALPHA)
        vec4 t0 = texture2D(map, vUv); vec3 c0 = t0.rgb;
        float a = smoothstep(0.06, 0.94, t0.a);
        #elif defined(PRO)
        vec3 c0 = texture2D(map, vec2(vUv.x * 0.5, vUv.y)).rgb;
        float a = smoothstep(0.08, 0.92, texture2D(map, vec2(0.5 + vUv.x * 0.5, vUv.y)).r);
        #else
        vec3 c0 = texture2D(map, vUv).rgb;
        float s = 0.0, w = 0.0;
        for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) {
          vec2 uv = vUv + vec2(float(i) * tx.x * 1.6, float(j) * tx.y);
          vec3 c = texture2D(map, uv).rgb - c0;
          float k = exp(-dot(c, c) * 60.0) * exp(-float(i * i + j * j) * 0.12);
          s += k * texture2D(mask, vec2(uv.x, 1.0 - uv.y)).r; w += k;
        }
        float a = smoothstep(0.42, 0.68, s / w);
        #endif
        #if defined(ALPHA) || defined(PRO)
        // see-through edge pixels still carry some of the sender's room (a light halo round hair and
        // arms from a white wall): take their colour from just inside the person instead
        if (a < 0.98) {
          vec2 g = vec2(al(vUv + vec2(vtx.x * 2.0, 0.0)) - al(vUv - vec2(vtx.x * 2.0, 0.0)), al(vUv + vec2(0.0, vtx.y * 2.0)) - al(vUv - vec2(0.0, vtx.y * 2.0)));
          if (dot(g, g) > 1e-4) {
            vec2 q = vUv + normalize(g) * vtx * 3.0;
            #if defined(ALPHA)
            vec3 ci = texture2D(map, q).rgb;
            #else
            vec3 ci = texture2D(map, vec2(clamp(q.x, 0.0, 1.0) * 0.5, q.y)).rgb;
            #endif
            c0 = mix(ci, c0, smoothstep(0.55, 0.98, a));
          }
        }
        #endif
        a *= 1.0 - occAmt(vOccZ);   // hidden behind real things in the room
        if (a < 0.02) discard;
        // the video's colours are already sRGB: turn them into linear light first, or the
        // output step brightens them a second time and the person looks washed out
        c0 = sRGBTransferEOTF(vec4(c0, 1.0)).rgb;
        c0 *= tint;
        c0 = relight(c0);
        c0 = max(c0 + (hash(gl_FragCoord.xy) - 0.5) * grain * (0.35 + c0), 0.0);
        gl_FragColor = vec4(c0, a);
        #include <colorspace_fragment>
      }`;
}
// The soft shadow round everyone's feet, in one pass over the floor: a dark line where each sole
// meets it, and the room's glow partly blocked round each person (feet from plantTick).
function makeFloorPass(fg, hs) {
  const fmat = new THREE.ShaderMaterial({
    uniforms: { fp: { value: Array.from({ length: 32 }, () => new THREE.Vector2()) }, nfp: { value: 0 }, zA: { value: new THREE.Vector2(0, -1) },
      sg: { value: Array.from({ length: 6 }, () => new THREE.Vector4()) }, nsg: { value: 0 },
      op: { value: 1 }, soft: { value: SOFT ? 1 : 0 }, sc: { value: new THREE.Vector3(1, 1, 1) }, hs: { value: hs },
      bOp: { value: 0 }, bDir: { value: new THREE.Vector2(0, -1) }, bOff: { value: 0 }, bRz: { value: 0.15 }, bEdge: { value: 0.05 }, ...occU },
    vertexShader: VS_OCC,
    fragmentShader: `uniform vec2 fp[32]; uniform float nfp; uniform vec2 zA; uniform vec4 sg[6]; uniform float nsg;
      uniform float op; uniform float soft; uniform vec3 sc; uniform float hs; uniform float bOp; uniform vec2 bDir; uniform float bOff; uniform float bRz; uniform float bEdge;
      varying vec2 vUv; varying float vOccZ;
      ${OCC_DECL}
      // distance from p to a foot: the planted sole line, only a little way back (the flat picture of
      // the shoe doesn't cover the floor behind it the way a real shoe would, so a longer patch shows)
      float footD(vec2 p, vec2 f){ vec2 d = p - f; float t = clamp(dot(d, zA), 0.0, 0.03 * hs); return length(d - zA * t); }
      void main(){
        vec2 p = vOccW.xz;
        float dc = 1e3;
        for (int i = 0; i < 32; i++) { if (float(i) >= nfp) break; dc = min(dc, footD(p, fp[i])); }
        // the room's glow blocked by the body (true renders: about a quarter at the feet, a tenth half a
        // metre out, almost none past 1.5 m), measured from each person's feet and legs
        float db = dc, blob = 0.0;
        for (int j = 0; j < 6; j++) {
          if (float(j) >= nsg) break;
          vec2 c = sg[j].xy; float hw = sg[j].z;
          vec2 r = p - c; vec2 q = abs(vec2(dot(r, vec2(zA.y, -zA.x)), dot(r, zA))) - vec2(hw * 0.7, max(0.07 * hs, sg[j].w));
          db = min(db, max(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0), 0.0));
          // under a high light: the body seen from above (its middle is a little behind the toes), slid away from the light
          // (from the front foot back to the other foot, when one is stepped back)
          float rz = bRz + sg[j].w;
          vec2 b = r - bDir * bOff - zA * (0.05 * hs); vec2 e2 = vec2(dot(b, vec2(zA.y, -zA.x)) / hw, dot(b, zA) / rz);
          float m = min(hw, rz); blob = max(blob, 1.0 - smoothstep(-bEdge / m, bEdge / m, length(e2) - 1.0));
        }
        float o = soft > 0.5 ? 0.42 / (1.0 + (db / (0.2 * hs)) * (db / (0.2 * hs))) : 0.26 / (1.0 + (db / (0.36 * hs)) * (db / (0.36 * hs)));
        // a dark line hugging the sole, fading over about 1.5 cm
        float de = max(dc - 0.025 * hs, 0.0);
        float cc = exp(-de * de / (2.0 * 0.015 * 0.015 * hs * hs)) * (soft > 0.5 ? 0.65 : 0.8);
        float occ = 1.0 - occAmt(vOccZ);
        float a = o * op * occ; cc *= occ; float ba = blob * bOp * occ;
        if (a < 0.003 && cc < 0.003 && ba < 0.003) discard;
        // the floor keeps the light that isn't blocked (sc: the share of the floor's light that is
        // the room's glow, per colour; the rest is the main light)
        // soft: the round-the-feet shadow darkens all the floor's light (it stands in for every
        // shadow the body would throw), tinted by the room through the floor's own colour
        vec3 f = (1.0 - a * mix(sc, vec3(1.0), soft)) * (1.0 - cc) * (1.0 - ba * (1.0 - sc));
        gl_FragColor = vec4(pow(clamp(f, 0.0, 1.0), vec3(0.4545)), 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
  });
  const fsh = new THREE.Mesh(fg, fmat); fsh.position.y = 0.003; fsh.renderOrder = 1; fsh.frustumCulled = false;
  return fsh;
}
function buildWorld() {
  if (world) scene.remove(world);
  anim = [];
  world = new THREE.Group(); world.visible = false; scene.add(world);
  propsRoot = new THREE.Group(); world.add(propsRoot);
  const occ = OCC[st.occ];

  if (G.on) { person = null; personPivot = null; arBase = Math.max(...G.mem.map(m => m.height)); buildGroup(); } else {
  // --- the person: video on a card that always turns to face you ---
  const vt = new THREE.VideoTexture(video); vt.colorSpace = THREE.SRGBColorSpace;
  maskTex = new THREE.DataTexture(new Uint8Array(MS * MS), MS, MS, THREE.RedFormat, THREE.UnsignedByteType);
  maskTex.magFilter = maskTex.minFilter = THREE.LinearFilter; maskTex.needsUpdate = true;
  const mat = new THREE.ShaderMaterial({
    uniforms: personUniforms(vt, maskTex, vW(), video.videoHeight),
    vertexShader: VS_PERSON,
    // Edge-aware smoothing: the cut-out mask is low resolution, so each edge pixel looks at
    // its neighbours and trusts the ones whose colour matches its own. Edges snap to
    // real edges in the video instead of showing the mask's blocky steps.
    fragmentShader: personFS(),
    transparent: true, depthWrite: false, side: THREE.DoubleSide, defines: pro === 'alpha' ? { ALPHA: '' } : pro ? { PRO: '' } : {},
  });
  const s = stats, f = s.bot - s.top;
  const H = st.height / f, W = H * vW() / video.videoHeight;
  person = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 64, 96), mat); person.frustumCulled = false;
  person.position.set((0.5 - s.cx) * W, H / 2 - (1 - s.bot) * H, 0);
  person.renderOrder = 2;
  personPivot = new THREE.Group(); personPivot.add(person); world.add(personPivot);
  // without planting, the cut-out's soft edge stops just short of the soles: sink a touch so they
  // stand ON the floor. Planting finds the faint edge itself and puts every sole on the floor.
  personPivot.position.y = QS.get('plant') === '0' ? -0.012 : 0;
  personPivot.userData = { W, H }; arBase = st.height;
  plantSetup(vt, maskTex, pro, W, H, 1 - s.bot, person.position, mat.uniforms);
  if (body) { body.dispose(); body = null; }
  if (RELIGHT) { startDepth(); body = bodyShape(video, pro === 'alpha' ? 'alpha' : pro ? 'pro' : 'free'); }

  // Shadow where they touch the floor, made from their real feet, not a stock blob: a dark, tight
  // line right under each sole (contact) inside a wider, faint darkening (light blocked by their
  // body near the floor). It follows the feet: lift one and its shadow fades. A grey disc under
  // the person is what made them look like they were hovering.
  const fy = 1 - s.bot, PS = 5.0, fg = new THREE.PlaneGeometry(PS, PS); fg.translate(person.position.x, 0, 0); fg.rotateX(-Math.PI / 2);
  // Everything on the floor round their feet, in one pass, from where their feet really are once
  // planted (plantTick): a thin dark line where each sole meets the floor, the room's glow partly
  // blocked all round them, and, under a high light, the patch their body shades. Several people:
  // each gets their own.
  footShadow = makeFloorPass(fg, st.height / 1.7); world.add(footShadow); arSh = [footShadow];
  // the person's own shadow: their real outline, laid on the floor and thrown away from the
  // room's main light. Sharp at the feet and blurring as it stretches away, like a real shadow.
  // Made like a real shadow: every point of the person (the same flat card they're drawn on) is
  // pushed down onto the floor along the light's direction. Points at floor height don't move, so
  // the shadow always starts exactly at their soles, whichever side the light is on.
  // wider than the picture: a soft shadow spreads past the picture's own edges (someone standing at
  // the edge of the shot would otherwise get a shadow cut off by a straight line)
  const CW = 1.5, cg = new THREE.PlaneGeometry(W * CW, H, 96, 64);
  { const uv = cg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + (uv.getX(i) - 0.5) * CW); }
  const cmat = new THREE.ShaderMaterial({
    uniforms: { map: { value: vt }, mask: { value: maskTex }, softTex: { value: plant.rt ? plant.rt.texture : null }, hasSoft: { value: 0 }, asp: { value: H / W }, cH: { value: H }, op: { value: 0 }, sf: { value: 0.1 }, fy: { value: fy }, lw: { value: new THREE.Vector3(0, 1, 0) }, floorY: { value: 0 }, plantTex: mat.uniforms.plantTex, camC: mat.uniforms.camC, pOff: mat.uniforms.pOff, kneeUv: mat.uniforms.kneeUv, plantOn: mat.uniforms.plantOn, sc: { value: new THREE.Vector3(0.3, 0.3, 0.3) }, ...occU },
    vertexShader: PLANT_GLSL + `\n uniform vec3 lw; uniform float floorY; uniform float fy; uniform float cH; varying vec2 vUv; varying float vOccZ; varying vec3 vOccW;
      void main(){
        vUv = uv;
        // seen from a light at their side, a body is its depth wide, not zero: above the ankles, turn
        // the card to face the light (a little narrower), so a side light still throws a body shadow
        mat3 R = mat3(modelMatrix); float sc0 = length(R[0]); mat3 Rn = R / sc0;
        vec3 ll = transpose(Rn) * lw; float ph = atan(ll.x, ll.z);
        if (ph > 1.5708) ph -= 3.14159; if (ph < -1.5708) ph += 3.14159;
        float t = clamp((uv.y - fy) / max(0.05, 1.0 - fy), 0.0, 1.0), k = smoothstep(0.0, 0.06, t) * ph;
        // a body is about half as deep as it is wide; each person turns about their own middle
        // (plantTex alpha), so in a group nobody's shadow swings onto someone else's spot
        float wd = mix(1.0, 0.85, abs(sin(k)));
        float cx = plantOn > 0.5 ? texture2D(plantTex, vec2(clamp(uv.x, 0.0, 1.0), 0.5)).a : 0.0;
        vec3 pp = plantP(position, uv), dp = pp - position;
        float rx = position.x - cx;
        vec3 q = vec3(cx + rx * cos(k) * wd, position.y, position.z - rx * sin(k) * wd) + dp;
        vec4 w = modelMatrix * vec4(q, 1.0);
        vec3 l = normalize(vec3(lw.x, max(lw.y, 0.2), lw.z));   // never longer than about 5x their height
        vec3 p = w.xyz - l * max(w.y - floorY, 0.0) / l.y; p.y = floorY + 0.002;
        vec4 mv = viewMatrix * vec4(p, 1.0); vOccZ = -mv.z; vOccW = p; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform sampler2D map; uniform sampler2D mask; uniform sampler2D softTex; uniform float hasSoft; uniform float asp; uniform float op; uniform float sf; uniform float fy; uniform vec3 sc; varying vec2 vUv; varying float vOccZ;
      ${OCC_DECL}
      float al(vec2 uv){
        #if defined(ALPHA)
        return texture2D(map, uv).a;
        #elif defined(PRO)
        return texture2D(map, vec2(0.5 + uv.x * 0.5, uv.y)).r;
        #else
        return texture2D(mask, vec2(uv.x, 1.0 - uv.y)).r;
        #endif
      }
      float inb(vec2 u){ return step(0.0, u.x) * step(u.x, 1.0) * step(0.0, u.y) * step(u.y, 1.0); }
      void main(){
        // a lamp is a big light, not a point: the shadow is fairly sharp at the feet and goes
        // very soft and faint as it stretches away, so it never reads as a cut-out of the body
        float t = (vUv.y - fy) / max(0.05, 1.0 - fy);     // 0 at the soles, 1 at the top of the head
        if (t < -0.02) discard;
        // how blurred: the light's size times how far that bit of body is above the floor (sf: metres
        // of blur per metre of height, from the light's measured size and height)
        float r = 0.003 + sf * max(t, 0.0) * (1.0 - fy), rs = min(r, 0.012), s = 0.0;
        for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) { vec2 u = vUv + vec2(float(i) * rs * 0.5 * asp, float(j) * rs * 0.5); s += al(u) * inb(u); }
        s /= 25.0;
        if (hasSoft > 0.5 && r > 0.012) {
          // wide blur from the small outline's smaller copies: smooth, no streaks
          float lod = log2(max(1.0, r * 128.0)), b = 0.0;   // the outline copy is 256 rows tall
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) { vec2 u = vUv + vec2(float(i) * asp, float(j)) * r * 0.3; b += texture2D(softTex, u, lod).r * inb(u); }
          s = mix(s, b / 9.0, smoothstep(0.012, 0.04, r));
        }
        // a real shadow doesn't fade along its length, it only gets softer; a little fade hides the
        // flat card's limits at the head end
        float f = 1.0 - 0.15 * clamp(t, 0.0, 1.0);
        float a = smoothstep(0.05, 0.95, s) * op * f * (1.0 - occAmt(vOccZ));
        if (a < 0.006) discard;
        // in the shadow only the room's glow is left: bluish under a sunny sky, warm by a lamp
        gl_FragColor = vec4(pow(clamp(1.0 - a * (1.0 - sc), 0.0, 1.0), vec3(0.4545)), 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, side: THREE.DoubleSide, defines: pro === 'alpha' ? { ALPHA: '' } : pro ? { PRO: '' } : {},
  });
  const cast = new THREE.Mesh(cg, cmat); cast.renderOrder = 1; cast.frustumCulled = false; person.add(cast); arSh.push(cast);
  // the body's shadow from a high light: the body seen from above (shoulders wide, chest deep),
  // slid away from the light a little. Sharp under a bare bulb or the sun, a soft dark patch under
  // a big ceiling light. Drawn in the shadow's own frame: -z points away from the light.
  const bg = new THREE.PlaneGeometry(2.4, 2.4); bg.rotateX(-Math.PI / 2);
  const bmat = new THREE.ShaderMaterial({
    uniforms: { op: { value: 0 }, off: { value: 0 }, rz: { value: 0.15 }, hw: { value: 0.2 }, edge: { value: 0.05 }, sc: { value: new THREE.Vector3(0.05, 0.045, 0.04) }, ...occU },
    vertexShader: VS_OCC,
    fragmentShader: `uniform float op; uniform float off; uniform float rz; uniform float hw; uniform float edge; uniform vec3 sc; varying vec2 vUv; varying float vOccZ;
      ${OCC_DECL}
      void main(){
        vec2 p = vec2((vUv.x - 0.5) * 2.4, (0.5 - vUv.y) * 2.4 + off);
        float e = length(vec2(p.x / hw, p.y / rz)) - 1.0, m = min(hw, rz);
        float a = (1.0 - smoothstep(-edge / m, edge / m, e)) * op * (1.0 - occAmt(vOccZ));
        if (a < 0.004) discard;
        gl_FragColor = vec4(pow(clamp(1.0 - a * (1.0 - sc), 0.0, 1.0), vec3(0.4545)), 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, 
  });
  const blob = new THREE.Mesh(bg, bmat); blob.renderOrder = 1; blob.position.x = person.position.x;
  const castG = new THREE.Group(); castG.position.y = 0.002; castG.add(blob); world.add(castG); arSh.push(castG);
  shadowCast = { g: castG, m: cast, b: blob, op: 0 };
  }

  // the scene, sized to the person (a garland that frames an adult would swallow a child)
  sceneRoot = new THREE.Group(); sceneRoot.scale.setScalar(sceneK()); propsRoot.add(sceneRoot);
  if (!REAL && st.scn !== 'none') buildScene(sceneRoot, st.scn, st.occ);
  if (!REAL && st.fx.has('confetti')) confetti((PAL[st.occ] || PAL.birthday).concat([GOLD]), occ.snow);
  if (!G.on) measureHead();
  items3d = []; lastFrame = null; stdy = null;
  if (!REAL) for (const rec of st.items) addItem(rec);
  envelope = st.gift === 'none' ? null : makeEnvelope();
  if (envelope && G.on) envelope.position.set(0, 0, 0.55 + 0.1 * G.mem.length);
  giftOpen = false; hinted = false; leaveAsked = false; $('ov').classList.remove('nudging');
}

const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.05, ...o });

function confetti(cols, snow) {
  const N = snow ? 260 : 320;
  const geo = snow ? new THREE.SphereGeometry(0.012, 6, 4) : new THREE.PlaneGeometry(0.025, 0.014);
  const mat = snow ? new THREE.MeshBasicMaterial({ color: 0xffffff }) : new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 });
  const im = new THREE.InstancedMesh(geo, mat, N);
  const ps = [], o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    ps.push({ x: (Math.random() - 0.5) * 2.4, z: (Math.random() - 0.5) * 2.0, y: Math.random() * 2.6, v: (snow ? 0.18 : 0.35) + Math.random() * 0.25, r: Math.random() * 6, s: 1 + Math.random() * 3 });
    if (!snow) im.setColorAt(i, c.setHex(cols[i % cols.length]));
  }
  let lt = 0;
  confettiReset = () => ps.forEach(p => p.y = 1.4 + Math.random() * 1.6);
  anim.push(t => {
    const dt = Math.min(0.05, t - lt); lt = t;
    for (let i = 0; i < N; i++) {
      const p = ps[i]; p.y -= p.v * dt; if (p.y < 0) p.y = snow ? 2.6 : -9;
      o.position.set(p.x + Math.sin(t * 1.5 + p.r) * 0.05, p.y, p.z);
      o.rotation.set(t * p.s + p.r, t * p.s * 0.7, p.r); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
  });
  propsRoot.add(im);
}
function cake(cols) {
  const g = new THREE.Group();
  const wood = std(0xffffff, { roughness: 0.5 });
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.72, 16), wood); leg.position.y = 0.36; g.add(leg);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.02, 32), wood); foot.position.y = 0.01; g.add(foot);
  const topT = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.025, 40), wood); topT.position.y = 0.73; g.add(topT);
  const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 40), std(0xfff3e6, { roughness: 0.7 })); t1.position.y = 0.8; g.add(t1);
  const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 40), std(cols[0], { roughness: 0.6 })); t2.position.y = 0.91; g.add(t2);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.012, 8, 48).rotateX(Math.PI / 2), std(cols[1])); band.position.y = 0.76; g.add(band);
  const flames = [];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, x = Math.cos(a) * 0.07, z = Math.sin(a) * 0.07;
    const cd = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 8), std(cols[(i + 2) % cols.length])); cd.position.set(x, 0.995, z); g.add(cd);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffb030 })); fl.scale.y = 1.8; fl.position.set(x, 1.045, z); g.add(fl); flames.push(fl);
  }
  const pl = new THREE.PointLight(0xffa040, 0.6, 1.2); pl.position.y = 1.1; g.add(pl);
  anim.push(t => { flames.forEach((f, i) => f.scale.set(1, 1.6 + Math.sin(t * 17 + i * 2) * 0.3, 1)); pl.intensity = 0.5 + Math.sin(t * 13) * 0.12; });
  return g;
}
function presents(cols) {
  const g = new THREE.Group();
  [[0, 0.32, 0.26, 0.28, 0], [0.05, 0.2, 0.18, 0.2, 0.28], [-0.3, 0.22, 0.2, 0.24, 0]].forEach(([x, w, h, d, y], i) => {
    const b = new THREE.Group(); b.position.set(x, y + h / 2, i === 2 ? 0.12 : 0); b.rotation.y = i * 0.5; g.add(b);
    b.add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(cols[i % 2 ? 1 : 0], { roughness: 0.6 })));
    const rib = std(cols[2], { metalness: 0.6, roughness: 0.3 });
    b.add(new THREE.Mesh(new THREE.BoxGeometry(w + 0.004, h + 0.004, 0.03), rib));
    b.add(new THREE.Mesh(new THREE.BoxGeometry(0.03, h + 0.004, d + 0.004), rib));
    const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(0.03, 0.01, 40, 6, 2, 3), rib); bow.position.y = h / 2 + 0.02; b.add(bow);
  });
  return g;
}
// ---------- scenes and props ----------
// Styled like real party decor: loose garlands of mixed-size latex and chrome balloons,
// sequin shimmer walls with a neon sign, giant foil number balloons, fairy-light curtains.
// Balloons are drawn in batches (one draw call per colour) so phones keep up.
const seeded = a => () => (a = (a * 16807) % 2147483647) / 2147483647;
let rnd = seeded(7);
const BAL_G = (() => {
  const prof = [];
  for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * Math.PI, rr = Math.sin(a) * (1 - 0.18 * t) * (t > 0.9 ? 0.92 : 1); prof.push(new THREE.Vector2(Math.max(0.001, rr), -Math.cos(a) * 1.12 - 0.05 * t)); }
  const body = new THREE.LatheGeometry(prof, 32).rotateX(Math.PI), knot = new THREE.ConeGeometry(0.09, 0.14, 12).translate(0, -1.18, 0);
  return mergeGeo([body, knot]);
})();
function mergeGeo(gs) {
  const pos = [], nor = [], idx = []; let off = 0;
  for (let g of gs) {
    g = g.index ? g : g; const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
    const ix = g.index; for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + off);
    off += p.count;
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.setIndex(idx);
  return o;
}
const GOLD = 0xd9a84a, SILVER = 0xcfd3d8;
const matCache = new Map();
function balMat(col, kind) {
  const key = kind + col; if (matCache.has(key)) return matCache.get(key);
  const m = kind === 'chrome' ? new THREE.MeshPhysicalMaterial({ color: col, metalness: 1, roughness: 0.12, envMapIntensity: 1.4 })
    : kind === 'matte' ? new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.55, sheen: 0.6, sheenRoughness: 0.5 })
    : new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.3 });
  matCache.set(key, m); return m;
}
// collects balloons, then adds them to a parent as one instanced mesh per colour
function bunch() {
  const groups = new Map(), o = new THREE.Object3D();
  return {
    add(col, kind, x, y, z, s) {
      const key = kind + col; if (!groups.has(key)) groups.set(key, { col, kind, m: [] });
      o.position.set(x, y, z); o.rotation.set((rnd() - 0.5) * 0.8, rnd() * 6, (rnd() - 0.5) * 0.8); o.scale.setScalar(s); o.updateMatrix();
      groups.get(key).m.push(o.matrix.clone());
    },
    build(parent) {
      for (const g of groups.values()) {
        const im = new THREE.InstancedMesh(BAL_G, balMat(g.col, g.kind), g.m.length);
        g.m.forEach((m, i) => im.setMatrixAt(i, m)); im.computeBoundingSphere(); parent.add(im);
      }
    },
  };
}
function garlandOn(b, path, n, cols) {
  for (let i = 0; i < n; i++) {
    const p = path(i / (n - 1));
    const k = rnd() < 0.18 ? 'chrome' : rnd() < 0.3 ? 'matte' : 'latex';
    const c = k === 'chrome' ? (rnd() < 0.6 ? GOLD : SILVER) : cols[Math.floor(rnd() * cols.length)];
    const s = rnd() < 0.15 ? 0.17 + rnd() * 0.05 : rnd() < 0.5 ? 0.11 + rnd() * 0.03 : 0.055 + rnd() * 0.03;
    b.add(c, k, p.x + (rnd() - 0.5) * 0.22, p.y + (rnd() - 0.5) * 0.22, p.z + (rnd() - 0.5) * 0.25, s);
  }
}
const PAL = {
  birthday:    [0xf2a0b5, 0xf6cf8f, 0x9fcde8, 0xffffff, 0xc9dcb5],
  wedding:     [0xf6c1cc, 0xffffff, 0xe8a3a0, 0xb8324f],
  newbaby:     [0xbfe3f5, 0xffffff, 0xf6c1cc, 0xfff3d6],
  newhome:     [0xf6cf8f, 0xffffff, 0x9fcde8, 0xc9dcb5],
  christmas:   [0xb3122e, 0x1f6b3a, 0xffffff, 0xe6c27a],
  congrats:    [0xffffff, 0xe9d7b0, 0x2b3a5c, 0xf6cf8f],
  thanks:      [0xc9dcb5, 0xfff3e0, 0xf6c1cc, 0xe9d7b0],
  justbecause: [0xf6c1cc, 0xf8d5b8, 0xffffff, 0xe8a3a0],
};
const SIGN = { birthday: 'Happy Birthday', wedding: 'Just Married', newbaby: 'Welcome Baby', newhome: 'New Home', christmas: 'Merry Christmas', congrats: 'Congratulations', thanks: 'Thank you', justbecause: 'Thinking of you' };
function glowTex(col) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, col); g.addColorStop(0.25, col.replace('1)', '.5)')); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let numFont = null;
const numFontP = fetch('./vendor/numbers_bold.typeface.json').then(r => r.json()).then(j => numFont = new FontLoader().parse(j)).catch(() => {});
const signFontP = document.fonts ? document.fonts.load('140px Yellowtail').catch(() => {}) : Promise.resolve();

// builds the chosen scene into `root` (in metres, person standing at the origin, facing +z)
function buildScene(root, id, occ) {
  rnd = seeded(7);
  const cols = PAL[occ] || PAL.birthday, b = bunch();
  if (id === 'garland') {
    garlandOn(b, t => { const a = Math.PI * (1 - t); return new THREE.Vector3(Math.cos(a) * 0.78, 0.1 + Math.sin(a) * 1.75, -0.45); }, 120, cols);
    garlandOn(b, t => new THREE.Vector3(-0.85 + t * 0.15, 0.12 + t * 0.2, 0.05), 14, cols);
    garlandOn(b, t => new THREE.Vector3(0.8 - t * 0.1, 0.12 + t * 0.15, 0.1), 12, cols);
  }
  if (id === 'shimmer') {
    const N = 46 * 52, im = new THREE.InstancedMesh(new THREE.CircleGeometry(0.019, 10), new THREE.MeshPhysicalMaterial({ color: 0xe6c27a, metalness: 1, roughness: 0.18, side: THREE.DoubleSide }), N);
    const o = new THREE.Object3D(); let i = 0;
    for (let y = 0; y < 52; y++) for (let x = 0; x < 46; x++) { o.position.set(-0.9 + x * 0.04 + (y % 2) * 0.02, 0.02 + y * 0.045, -0.6); o.rotation.set((rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.9, 0); o.updateMatrix(); im.setMatrixAt(i++, o.matrix); }
    im.computeBoundingSphere(); root.add(im);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 2.37), new THREE.MeshStandardMaterial({ color: 0x6b5330 })); back.position.set(0, 1.18, -0.62); root.add(back);
    // sequins catch the light as you walk round: they're real metal reflecting the room
    const c = document.createElement('canvas'); c.width = 1400; c.height = 420; const x = c.getContext('2d');
    const txt = SIGN[occ] || SIGN.birthday, fs = Math.min(190, 190 * 13 / Math.max(13, txt.length));
    x.font = `${fs}px Yellowtail, cursive`; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const [bl, a] of [[60, .9], [30, .9], [12, 1]]) { x.shadowColor = '#ff4fa3'; x.shadowBlur = bl; x.fillStyle = a === 1 ? '#fff4fb' : '#ff7cc0'; x.fillText(txt, 700, 210); }
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.45), new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    sign.position.set(0, 2.05, -0.55); root.add(sign);
    anim.push(t => { sign.material.opacity = 0.93 + 0.07 * Math.sin(t * 9) * Math.sin(t * 2.3); });
    const soft = [0xf6c1cc, 0xffffff, 0xe8a3a0];
    garlandOn(b, t => new THREE.Vector3(-0.95 + t * 0.35, 0.12 + Math.sin(t * 3) * 0.25 + t * 0.4, -0.45), 26, soft);
    garlandOn(b, t => new THREE.Vector3(0.95 - t * 0.3, 0.12 + t * 0.3, -0.45), 20, soft);
  }
  if (id === 'number') {
    const n = (st.num || '').replace(/\D/g, '').slice(0, 3);
    if (n && numFont) {
      const geo = new TextGeometry(n, { font: numFont, size: 0.72, depth: 0.12, curveSegments: 12, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 8 });
      geo.computeBoundingBox(); geo.translate(-(geo.boundingBox.max.x + geo.boundingBox.min.x) / 2, 0, 0);
      const num = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xe0b25a, metalness: 1, roughness: 0.16, clearcoat: 0.6 }));
      const w = geo.boundingBox.max.x - geo.boundingBox.min.x;
      num.position.set(-0.45 - w / 2, 0.06, -0.2); num.rotation.y = 0.35; root.add(num);
    }
    root.add(bouquet(cols, 0.62, 0.05));
  }
  if (id === 'lights') {
    const pts = [], colA = [], base = [];
    for (let s = 0; s < 26; s++) {
      const x0 = -1.0 + s * 0.08, len = 1.7 + rnd() * 0.5, line = [];
      for (let k = 0; k <= 20; k++) line.push(new THREE.Vector3(x0 + Math.sin(k * 0.5 + s) * 0.01, 2.25 - k / 20 * len, -0.6));
      root.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(line), new THREE.LineBasicMaterial({ color: 0x222218, transparent: true, opacity: 0.3 })));
      for (let k = 1; k <= 12; k++) { const p = line[Math.round(k / 12 * 20)]; pts.push(p.x, p.y, p.z); const v = 0.75 + rnd() * 0.25; base.push(v, rnd() * 6); colA.push(v, v, v); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const ca = new THREE.Float32BufferAttribute(colA, 3); g.setAttribute('color', ca);
    const pm = new THREE.PointsMaterial({ map: glowTex('rgba(255,214,140,1)'), size: 0.22, sizeAttenuation: true, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    root.add(new THREE.Points(g, pm));
    anim.push(t => { for (let i = 0; i < ca.count; i++) { const v = base[i * 2] * (0.8 + 0.2 * Math.sin(t * 2 + base[i * 2 + 1])); ca.setXYZ(i, v, v, v); } ca.needsUpdate = true; });
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex('rgba(255,190,110,1)'), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    fl.position.set(0, 0.005, -0.2); root.add(fl);
  }
  b.build(root);
}

// ----- props. Each is built with its origin where it attaches: the base of a hat, the
// hand end of a balloon string, the floor under a cake.
const PROPS = {
  hat:      { name: 'Party hat', at: 'head' },
  crown:    { name: 'Crown', at: 'head' },
  santa:    { name: 'Santa hat', at: 'head' },
  balloon:  { name: 'Balloon', at: 'hand' },
  bouquet:  { name: 'Balloons', at: 'floor' },
  cake:     { name: 'Cake', at: 'floor' },
  presents: { name: 'Presents', at: 'floor' },
  confetti: { name: 'Confetti', at: 'fx' },
};
function partyHat(cols) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d');
  const hex = v => '#' + v.toString(16).padStart(6, '0'), a = hex(cols[0]), bcol = cols[3] === 0xffffff || cols[1] === 0xffffff ? '#fff6ea' : hex(cols[1]);
  for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? a : bcol; x.beginPath(); x.moveTo(i * 16 - 40, 256); x.lineTo(i * 16 + 40, 0); x.lineTo(i * 16 + 56, 0); x.lineTo(i * 16 - 24, 256); x.fill(); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const h = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 48, 1, true), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.4, clearcoat: 0.5, side: THREE.DoubleSide })); cone.position.y = 0.1; h.add(cone);
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 12, 48).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: 0.3 })); h.add(trim);
  const r = seeded(3), pm = new THREE.MeshStandardMaterial({ color: 0xfbe3b0, roughness: 1 }), sg = new THREE.SphereGeometry(0.012, 8, 6);
  for (let i = 0; i < 50; i++) { const t = new THREE.Mesh(sg, pm); t.position.set((r() - .5) * 0.05, 0.21 + (r() - .5) * 0.05, (r() - .5) * 0.05); h.add(t); }
  return h;
}
function crown() {
  const g = new THREE.Group(), gold = new THREE.MeshPhysicalMaterial({ color: 0xe0b25a, metalness: 1, roughness: 0.15, clearcoat: 0.5, side: THREE.DoubleSide });
  const geo = new THREE.CylinderGeometry(0.08, 0.075, 0.1, 80, 4, true), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = (p.getY(i) + 0.05) / 0.1;   // 0 at the bottom edge, 1 at the top
    const a = Math.atan2(p.getZ(i), p.getX(i)), tri = Math.abs(((a / (Math.PI * 2) * 7) % 1 + 1) % 1 - 0.5) * 2;
    p.setY(i, -0.05 + u * (0.08 + 0.05 * (1 - tri)));   // zigzag points on top
  }
  geo.computeVertexNormals(); const band = new THREE.Mesh(geo, gold); band.position.y = 0.05; g.add(band);
  const jm = [0xc8324a, 0x2b6fd6, 0x1f9a55], jg = new THREE.SphereGeometry(0.009, 12, 8);
  for (let k = 0; k < 7; k++) {
    const a = (k + 0.5) / 7 * Math.PI * 2;
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), gold); tip.position.set(Math.cos(a) * 0.08, 0.13, Math.sin(a) * 0.08); g.add(tip);
    const j = new THREE.Mesh(jg, new THREE.MeshPhysicalMaterial({ color: jm[k % 3], roughness: 0.05, clearcoat: 1, metalness: 0.1 })); j.position.set(Math.cos(a) * 0.082, 0.035, Math.sin(a) * 0.082); g.add(j);
  }
  return g;
}
function santaHat() {
  const h = new THREE.Group(), red = new THREE.MeshStandardMaterial({ color: 0xb3122e, roughness: 0.85 }), fur = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  // a soft cone that flops over to one side
  const geo = new THREE.ConeGeometry(0.085, 0.26, 32, 12, true), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.13, t = y / 0.26; p.setX(i, p.getX(i) + t * t * 0.09); p.setY(i, y - t * t * t * 0.07); }
  geo.computeVertexNormals(); h.add(new THREE.Mesh(geo, red));
  const trim = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.024, 14, 40).rotateX(Math.PI / 2), fur); trim.position.y = 0.01; h.add(trim);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), fur); pom.position.set(0.09, 0.17, 0); h.add(pom);
  return h;
}
function heldBalloon(cols) {
  const g = new THREE.Group(), b = new THREE.Mesh(BAL_G, balMat(cols[0], 'latex')); b.scale.setScalar(0.13); b.position.y = 0.62; g.add(b);
  const pts = [], geo = new THREE.BufferGeometry();
  for (let k = 0; k <= 40; k++) { const t = k / 40; pts.push(new THREE.Vector3(Math.sin(t * 18) * 0.012, t * 0.465, 0)); }
  geo.setFromPoints(pts); g.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: GOLD })));
  const ph = Math.random() * 6;
  anim.push(t => { b.position.x = Math.sin(t * 0.9 + ph) * 0.02; b.position.y = 0.62 + Math.sin(t * 1.3 + ph) * 0.012; b.rotation.z = -b.position.x * 2; });
  return g;
}
function bouquet(cols, x = 0, z = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const w = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 24), new THREE.MeshPhysicalMaterial({ color: GOLD, metalness: 1, roughness: 0.25 })); w.position.y = 0.04; g.add(w);
  [[-0.12, 1.45, -0.05, cols[0], 'latex'], [0.1, 1.62, 0.0, GOLD, 'chrome'], [0.0, 1.3, 0.08, cols[3 % cols.length], 'latex'], [0.2, 1.38, -0.08, cols[1], 'matte'], [-0.07, 1.7, -0.1, cols[2], 'latex']].forEach(([X, Y, Z, c, k]) => {
    const b = new THREE.Mesh(BAL_G, balMat(c, k)); b.scale.setScalar(0.15); b.position.set(X, Y, Z); b.rotation.z = -X * 1.2; g.add(b);
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.09, 0), new THREE.Vector3(X * 1.1, Y - 0.2, Z)]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 })));
  });
  return g;
}
function makeProp(type, cols, xmas) {
  if (type === 'hat') return partyHat(cols);
  if (type === 'crown') return crown();
  if (type === 'santa') return santaHat();
  if (type === 'balloon') return heldBalloon(cols);
  if (type === 'bouquet') return bouquet(cols);
  if (type === 'cake') return cake(cols);
  if (type === 'presents') return presents(cols);
  return null;
}
// where each prop goes when you first tap it: hats sized to this person's head, the
// balloon in their hand, floor things beside them
function defaultItem(type) {
  const at = PROPS[type].at, h = st.height;
  if (at === 'head') return { type, at, off: [0, -0.2 * headM, 0], s: 1, rot: type === 'santa' ? 0 : 0.12 };
  if (at === 'hand') return { type, at, off: [0.2 * h, 0.42 * h, 0.03], s: 1, rot: 0 };
  const side = st.items.filter(i => i.at === 'floor').length % 2 ? -1 : 1;
  return { type, at, off: [side * 0.6, 0, 0.12], s: 1, rot: 0 };
}

// ---------- decorate: live preview where you pick a scene and place props ----------
// Like the Tesla photo booth or Snapchat stickers: tap a prop to add it, drag it where you
// want, pinch to resize and twist to turn. Props on the head or in the hand stick to the
// person as they move; things on the floor stay put.
let heightNudge = false, headM = 0.16, items3d = [], sceneRoot = null, pcam = null, decoOn = false, sel = null;
function measureHead() {
  const ws = [];
  for (const f of frames) {
    if (!f.box || f.out || f.t < trim.tin || f.t > trim.tout) continue;
    const top = Math.round(f.head.y * MS), bot = f.box.bot, end = top + Math.round((bot - top) * 0.09), c = f.head.x * MS, lo = Math.max(0, Math.round(c - MS * 0.11)), hi = Math.min(MS - 1, Math.round(c + MS * 0.11));
    let wmax = 0;
    for (let y = top; y <= end; y++) { let l = MS, r = -1; for (let x = lo; x <= hi; x++) if (f.m[y * MS + x] > 128) { if (x < l) l = x; r = x; } if (r - l > wmax) wmax = r - l; }
    ws.push(wmax);
  }
  if (ws.length) headM = Math.max(0.1, Math.min(0.26, med(ws) / MS * personPivot.userData.W));
}
function addItem(rec) {
  const occ = OCC[st.occ], model = makeProp(rec.type, PAL[st.occ] || PAL.birthday, occ.snow);
  if (!model) return null;
  const g = new THREE.Group(); g.add(model); g.userData.rec = rec;
  (rec.at === 'floor' ? propsRoot : personPivot).add(g);
  items3d.push(g); placeItem(g); return g;
}
const anchorV = new THREE.Vector3();
function placeItem(g) {
  const r = g.userData.rec;
  if (r.at === 'floor') { g.position.set(r.off[0], 0, r.off[2]); g.rotation.set(0, r.rot, 0); g.scale.setScalar(r.s); return; }
  const f = lastFrame || frames.find(x => x.box); if (!f || !f.box) return;
  const { W, H } = personPivot.userData, k = person.scale.x;
  if (r.at === 'head') anchorV.set(person.position.x + (f.head.x - 0.5) * W * k, person.position.y + (0.5 - f.head.y) * H * k, 0);
  else anchorV.set(person.position.x + (f.box.cx / MS - 0.5) * W * k, person.position.y + (0.5 - (f.box.bot + 1) / MS) * H * k, 0);
  g.position.set(anchorV.x + r.off[0] * k, anchorV.y + r.off[1] * k, r.off[2]);
  g.rotation.set(0, 0, r.rot); g.scale.setScalar(r.s * k * (r.at === 'head' ? headM / 0.17 : 1));
}

// one step of the twin: show the right cut-out frame, keep them steady, move their props,
// and turn them to face whoever is looking
function updateTwin(t, cam) {
  for (const k of skips) if (video.currentTime > k.a && video.currentTime < k.b) video.currentTime = k.b;
  const vt = video.currentTime;
  let lo = 0, hi = frames.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (frames[m].t <= vt + 0.02) lo = m; else hi = m - 1; }
  const f = frames[lo];
  if (f !== lastFrame) {
    lastFrame = f; maskTex.image.data.set(f.m); maskTex.needsUpdate = true;
    steady(f);
    for (const g of items3d) if (g.userData.rec.at !== 'floor') placeItem(g);
  }
  cam.getWorldPosition(camPos);
  world.getWorldPosition(wp);
  personPivot.rotation.y = Math.atan2(camPos.x - wp.x, camPos.z - wp.z);
  for (const a of anim) a(t);
}

const dview = $('dview'), dDel = $('dDel'), dhint = $('dhint');
let thumbsDone = false;
async function openDeco() {
  if (!ready) return;
  if (!renderer) initThree();
  await Promise.all([numFontP, signFontP]);
  if (!thumbsDone) { makeThumbs(); thumbsDone = true; }
  buildWorld(); world.visible = true; world.position.set(0, 0, 0); propsRoot.rotation.set(0, 0, 0);
  dview.appendChild(renderer.domElement); renderer.domElement.style.display = 'block';
  decoOn = true; select(null); sizeDeco();
  video.muted = true; video.currentTime = trim.tin; video.play().catch(() => {});
  renderer.setAnimationLoop(decoLoop);
  drawTrays();
  if (heightNudge) { $('dHeight').classList.remove('nudge'); void $('dHeight').offsetWidth; $('dHeight').classList.add('nudge'); heightNudge = false; }
  $('dsheet').hidden = false;
  let seen = false; try { seen = !!localStorage.getItem('arcard-hint'); localStorage.setItem('arcard-hint', '1'); } catch {}
  dhint.classList.toggle('off', seen); clearTimeout(openDeco.ht); if (!seen) openDeco.ht = setTimeout(() => dhint.classList.add('off'), 7000);
}
function closeDeco() {
  if (!decoOn) return;
  decoOn = false; renderer.setAnimationLoop(null); video.pause(); video.muted = userMuted;
  renderer.domElement.style.display = 'none'; document.body.appendChild(renderer.domElement);
  renderer.setSize(innerWidth, innerHeight);
}
function sizeDeco() {
  const w = dview.clientWidth, h = dview.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false);
  pcam = pcam || new THREE.PerspectiveCamera(40, 1, 0.05, 50);
  pcam.aspect = w / h;
  // frame the person plus the scene around them, feet near the bottom
  const tall = Math.max(st.height * 1.18, st.scn === 'none' ? 0 : 2.3 * sceneK());
  const wide = st.scn === 'none' ? 1.2 : 2.1 * sceneK();
  const fovR = THREE.MathUtils.degToRad(pcam.fov), dist = Math.max(tall / 2 / Math.tan(fovR / 2), wide / 2 / Math.tan(fovR / 2) / pcam.aspect) * 1.05;
  pcam.position.set(0, tall * 0.5, dist); pcam.lookAt(0, tall * 0.47, 0); pcam.updateProjectionMatrix();
}
addEventListener('resize', () => decoOn && sizeDeco());
let lastT = 0;
function decoLoop(t) {
  t /= 1000; lastT = t;
  if (video.currentTime >= trim.tout - 0.03 || video.currentTime < trim.tin - 0.2 || video.ended) { video.currentTime = trim.tin; if (video.paused) video.play().catch(() => {}); }
  updateTwin(t, pcam);
  renderer.render(scene, pcam);
  if (sel) { // keep the Remove button just above the selected prop
    const b = new THREE.Box3().setFromObject(sel), p = new THREE.Vector3((b.min.x + b.max.x) / 2, b.max.y, (b.min.z + b.max.z) / 2).project(pcam);
    dDel.style.left = ((p.x + 1) / 2 * dview.clientWidth) + 'px'; dDel.style.top = Math.max(40, (1 - p.y) / 2 * dview.clientHeight - 6) + 'px';
  }
}
const sceneK = () => Math.max(0.6, Math.min(1.1, st.height / 1.7));

// trays with real previews of each scene and prop, drawn once with a small renderer
const thumbURL = {};
function makeThumbs() {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(144, 144, false); r.toneMapping = THREE.NeutralToneMapping; r.outputColorSpace = THREE.SRGBColorSpace;
  const sc = new THREE.Scene(), pmr = new THREE.PMREMGenerator(r); sc.environment = pmr.fromScene(new RoomEnvironment(), 0.04).texture;
  sc.add(new THREE.HemisphereLight(0xffffff, 0x8a7a6a, 0.8)); const d = new THREE.DirectionalLight(0xffffff, 1.5); d.position.set(1.5, 3, 2.5); sc.add(d);
  const cam = new THREE.PerspectiveCamera(35, 1, 0.01, 50), keep = anim; anim = [];
  const shot = (obj, key) => {
    sc.add(obj); obj.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(obj), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    const R = Math.max(s.x, s.y) * 0.62 + 0.001;
    cam.position.set(c.x, c.y + R * 0.15, c.z + R / Math.tan(THREE.MathUtils.degToRad(17.5)) * 1.05); cam.lookAt(c);
    for (const a of anim) a(0.3);
    r.render(sc, cam); thumbURL[key] = r.domElement.toDataURL('image/png'); sc.remove(obj);
  };
  const occ = st.occ;
  for (const id of Object.keys(SCN)) {
    if (id === 'none') continue;
    const g = new THREE.Group(); buildScene(g, id, occ);
    // a simple stand-in figure, so you can see the size of things
    const fig = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 1.2, 8, 16), new THREE.MeshStandardMaterial({ color: 0x9a8c96, roughness: 0.9 })); fig.position.y = 0.8; g.add(fig);
    shot(g, 's-' + id);
  }
  for (const id of Object.keys(PROPS)) {
    if (id === 'confetti') continue;
    const m = makeProp(id, PAL[occ] || PAL.birthday); if (m) shot(m, 'p-' + id);
  }
  thumbURL['p-confetti'] = confettiThumb();
  anim = keep; sc.environment.dispose(); pmr.dispose(); r.dispose();
  thumbOcc = occ;
}
let thumbOcc = '';
function confettiThumb() {
  const c = document.createElement('canvas'); c.width = c.height = 144; const x = c.getContext('2d'), r = seeded(5);
  const cols = (PAL[st.occ] || PAL.birthday).concat([GOLD]).map(v => '#' + v.toString(16).padStart(6, '0'));
  for (let i = 0; i < 70; i++) { x.save(); x.translate(r() * 144, r() * 144); x.rotate(r() * 6); x.fillStyle = cols[i % cols.length]; x.fillRect(-6, -3, 12, 6); x.restore(); }
  return c.toDataURL();
}
function drawTrays() {
  if (thumbOcc !== st.occ) makeThumbs();
  $('dScenes').innerHTML = Object.entries(SCN).map(([k, v]) => `<button data-k="${k}" aria-pressed="${st.scn === k}">${thumbURL['s-' + k] ? `<img alt="" src="${thumbURL['s-' + k]}">` : '<img alt="">'}${v.name}</button>`).join('');
  $('dProps').innerHTML = Object.entries(PROPS).map(([k, v]) => `<button data-k="${k}" aria-pressed="${k === 'confetti' ? st.fx.has('confetti') : st.items.some(i => i.type === k)}"><img alt="" src="${thumbURL['p-' + k] || ''}">${k === 'confetti' && OCC[st.occ].snow ? 'Snow' : v.name}</button>`).join('');
  $('dnumw').hidden = st.scn !== 'number';
}
$('dtabs').addEventListener('click', e => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  $('dtabs').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const props = b.dataset.t === 'props'; $('dProps').hidden = !props; $('dScenes').hidden = props;
  $('dnumw').hidden = props || st.scn !== 'number';
});
$('dScenes').addEventListener('click', e => {
  const b = e.target.closest('[data-k]'); if (!b) return;
  st.scn = b.dataset.k; buzz(8);
  if (st.scn === 'number' && !st.num) { $('dnum').focus(); }
  rebuild(); drawTrays();
});
$('dnum').addEventListener('input', () => { st.num = $('dnum').value.replace(/\D/g, '').slice(0, 3); rebuild(); });
$('dProps').addEventListener('click', e => {
  const b = e.target.closest('[data-k]'); if (!b) return;
  const k = b.dataset.k; buzz(8);
  if (k === 'confetti') { st.fx.has(k) ? st.fx.delete(k) : st.fx.add(k); rebuild(); drawTrays(); return; }
  const have = items3d.find(g => g.userData.rec.type === k);
  if (have) { select(have); return; }            // already there: just pick it so you can move it
  const rec = defaultItem(k); st.items.push(rec); select(addItem(rec)); drawTrays();
});
function rebuild() {
  if (!decoOn) return;
  const keepSel = sel && st.items.indexOf(sel.userData.rec);
  buildWorld(); world.visible = true; world.position.set(0, 0, 0); propsRoot.rotation.set(0, 0, 0);
  lastFrame = null; sel = null; sizeDeco();
  if (keepSel >= 0) select(items3d.find(g => g.userData.rec === st.items[keepSel]) || null); else select(null);
}
function select(g) {
  sel = g; dDel.hidden = !g;
}
dDel.onclick = () => {
  if (!sel) return;
  const rec = sel.userData.rec; st.items = st.items.filter(i => i !== rec);
  sel.parent.remove(sel); items3d = items3d.filter(x => x !== sel); select(null); drawTrays(); buzz(8);
};

// touch: one finger drags, two fingers pinch to resize and twist to turn
const ptrs = new Map(), rayD = new THREE.Raycaster(), ndc = new THREE.Vector2();
let drag = null;
function hitItem(x, y) {
  const r = dview.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1);
  rayD.setFromCamera(ndc, pcam);
  const hits = rayD.intersectObjects(items3d, true);
  for (const h of hits) { let o = h.object; while (o && !o.userData.rec) o = o.parent; if (o) return o; }
  return null;
}
function planePoint(x, y, plane) {
  const r = dview.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1);
  rayD.setFromCamera(ndc, pcam); const p = new THREE.Vector3(); return rayD.ray.intersectPlane(plane, p) ? p : null;
}
dview.addEventListener('pointerdown', e => {
  if (e.target === dDel) return;
  dview.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  dhint.classList.add('off');
  if (ptrs.size === 1) {
    const g = hitItem(e.clientX, e.clientY);
    select(g);
    if (g) {
      const wpos = g.getWorldPosition(new THREE.Vector3());
      const plane = g.userData.rec.at === 'floor' ? new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
        : new THREE.Plane().setFromNormalAndCoplanarPoint(pcam.getWorldDirection(new THREE.Vector3()).negate(), wpos);
      const p0 = planePoint(e.clientX, e.clientY, plane);
      drag = { g, plane, p0, off0: [...g.userData.rec.off] };
    } else drag = null;
  } else if (ptrs.size === 2 && sel) {
    const [a, b] = [...ptrs.values()];
    drag = { pinch: true, d0: Math.hypot(a.x - b.x, a.y - b.y), a0: Math.atan2(b.y - a.y, b.x - a.x), s0: sel.userData.rec.s, r0: sel.userData.rec.rot };
  }
});
dview.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return;
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (!drag) return;
  if (drag.pinch && ptrs.size === 2 && sel) {
    const [a, b] = [...ptrs.values()], r = sel.userData.rec;
    r.s = Math.max(0.4, Math.min(3, drag.s0 * Math.hypot(a.x - b.x, a.y - b.y) / drag.d0));
    r.rot = drag.r0 + (r.at === 'floor' ? 1 : -1) * (Math.atan2(b.y - a.y, b.x - a.x) - drag.a0);
    placeItem(sel);
  } else if (drag.g && ptrs.size === 1) {
    const p = planePoint(e.clientX, e.clientY, drag.plane); if (!p || !drag.p0) return;
    const d = p.clone().sub(drag.p0), r = drag.g.userData.rec;
    if (r.at === 'floor') { const l = d.applyQuaternion(propsRoot.getWorldQuaternion(new THREE.Quaternion()).invert()); r.off = [drag.off0[0] + l.x, 0, drag.off0[2] + l.z]; }
    else { const k = person.scale.x, l = d.applyQuaternion(personPivot.getWorldQuaternion(new THREE.Quaternion()).invert()); r.off = [drag.off0[0] + l.x / k, drag.off0[1] + l.y / k, drag.off0[2]]; }
    placeItem(drag.g);
  }
});
const endPtr = e => { ptrs.delete(e.pointerId); if (ptrs.size < 2 && drag && drag.pinch) drag = null; if (!ptrs.size) drag = null; };
dview.addEventListener('pointerup', endPtr); dview.addEventListener('pointercancel', endPtr);
dview.addEventListener('wheel', e => { if (!sel) return; e.preventDefault(); const r = sel.userData.rec; r.s *= Math.exp(-e.deltaY * 0.001); placeItem(sel); }, { passive: false });
$('dNext').onclick = () => { try { renderer.render(scene, pcam); coverURL = makeCover(renderer.domElement); } catch (e) { console.warn(e); } closeDeco(); go('s-go'); };
$('dTrim').onclick = () => openEditor();

let hRaf = 0;
const heightChanged = () => { cancelAnimationFrame(hRaf); hRaf = requestAnimationFrame(() => rebuild()); };
$('hpres').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (b) { buzz(8); setHeight(+b.dataset.h); heightChanged(); } });
$('hslide').addEventListener('input', () => { setHeight(+$('hslide').value / 100); heightChanged(); });

// ---------- the gift: a real paper envelope ----------
// Built to pass as a real object on their floor: true size (a gift-card envelope is about
// 16 x 11 cm), paper with fibres and creases that catch the room's own light (Chrome's light
// estimation feeds the reflections), a fine gold-foil edge, and a soft contact shadow that
// darkens and tightens as it lands. It falls the way paper does (slow, with a little sway,
// no bounce), lands with a quiet paper sound and a buzz, then waits. Tap and it comes up to
// you, the flap opens and the card slides out.
const EW = 0.165, ED = 0.115;
function paperTex(base, gold, kind) {
  const S = 512, c = document.createElement('canvas'); c.width = S; c.height = Math.round(S * ED / EW);
  const g = c.getContext('2d'), H = c.height;
  g.fillStyle = base; g.fillRect(0, 0, S, H);
  const r = seeded(kind === 'flap' ? 11 : 5);
  { const v = g.createRadialGradient(S * 0.4, H * 0.35, 10, S / 2, H / 2, S * 0.7); v.addColorStop(0, 'rgba(255,255,255,.05)'); v.addColorStop(1, 'rgba(0,0,0,.14)'); g.fillStyle = v; g.fillRect(0, 0, S, H); }
  // fibres: thousands of faint short strokes, lighter and darker than the paper
  for (let i = 0; i < 2600; i++) { const x = r() * S, y = r() * H, l = 2 + r() * 7, a = r() * Math.PI; g.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; g.lineWidth = 0.6 + r(); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  if (kind === 'back') {
    // the side flaps' folds and the bottom flap's edge, as on a real envelope back
    g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, H); g.quadraticCurveTo(S * 0.3, H * 0.52, S * 0.5, H * 0.46); g.quadraticCurveTo(S * 0.7, H * 0.52, S, H); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, H - 3); g.quadraticCurveTo(S * 0.3, H * 0.52 - 3, S * 0.5, H * 0.46 - 3); g.quadraticCurveTo(S * 0.7, H * 0.52 - 3, S, H - 3); g.stroke();
  }
  if (gold) { g.strokeStyle = gold; g.lineWidth = 3; if (kind === 'flap') { g.beginPath(); g.moveTo(6, 4); g.lineTo(S / 2, H * 0.98 - 6); g.lineTo(S - 6, 4); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function foilTex(kind) {
  // white where the gold foil is (shiny metal), black for paper
  const S = 512, c = document.createElement('canvas'); c.width = S; c.height = Math.round(S * ED / EW); const g = c.getContext('2d'), H = c.height;
  g.fillStyle = '#000'; g.fillRect(0, 0, S, H);
  if (kind === 'flap') { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(6, 4); g.lineTo(S / 2, H * 0.98 - 6); g.lineTo(S - 6, 4); g.stroke(); }
  return new THREE.CanvasTexture(c);
}
function cardTex() {
  const W = 640, H = Math.round(640 * (ED * 0.86) / (EW * 0.9)), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const who = $('who').value.trim();
  const draw = img => {
    g.fillStyle = '#FFFCF8'; g.fillRect(0, 0, W, H);
    const r = seeded(3); for (let i = 0; i < 1400; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.025)' : 'rgba(255,255,255,.4)'; g.fillRect(r() * W, r() * H, 1.4, 1.4); }
    if (img) g.drawImage(img, W / 2 - 52, 14, 104, 104);
    g.textAlign = 'center'; g.fillStyle = '#2D1838';
    g.font = "800 46px 'Bricolage Grotesque', sans-serif"; const tt = who ? `A gift for ${who}` : 'A gift for you', tw = g.measureText(tt).width;
    g.fillText(tt, W / 2 - 7, 164); g.fillStyle = '#F5476A'; g.fillText('.', W / 2 + tw / 2 + 7, 164);
    g.fillStyle = '#2D1838'; g.font = "800 92px 'Bricolage Grotesque', sans-serif"; g.fillText(amtT() || '', W / 2, 252);
    g.font = "600 28px 'DM Sans', sans-serif"; g.fillStyle = '#6B5A72'; g.fillText(`${(GIFTS[st.gift] || {}).name || ''} gift`, W / 2, 294);
    t.needsUpdate = true;
  };
  fontsP.then(() => draw(null));
  if (!REAL) try { const im = new Image(); im.onload = () => fontsP.then(() => draw(im)); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(dSvg(DOTG.gift).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" ')); } catch {}
  return t;
}
let paperAudio = null;
function giftSound() {
  // a soft paper landing (a short burst of filtered noise) and one quiet, warm note
  try {
    const ac = paperAudio = paperAudio || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    const n = ac.createBuffer(1, ac.sampleRate * 0.18, ac.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const src = ac.createBufferSource(); src.buffer = n; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.6;
    const gn = ac.createGain(); gn.gain.value = 0.22; src.connect(bp).connect(gn).connect(ac.destination); src.start();
    [[659.25, 0.05], [987.77, 0.035]].forEach(([f, v], i) => {
      const o = ac.createOscillator(), e = ac.createGain(); o.type = 'sine'; o.frequency.value = f;
      const t0 = ac.currentTime + 0.12 + i * 0.09; e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(v, t0 + 0.02); e.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6);
      o.connect(e).connect(ac.destination); o.start(t0); o.stop(t0 + 1.7);
    });
  } catch {}
}
function makeEnvelope() {
  const root = new THREE.Group(); root.position.set(-0.36, 0, 0.36); root.rotation.y = 0.35; propsRoot.add(root);
  const g = new THREE.Group(); root.add(g);            // g moves (falls, lifts); root stays on the floor spot
  const PLUM = '#EEDFC8', FLAPC = '#F8EFE2', T = 0.0035;   // the one cream envelope (body, flap), never by occasion
  const rr = (w, h, r) => { const sh = new THREE.Shape(); sh.moveTo(-w / 2 + r, -h / 2); sh.lineTo(w / 2 - r, -h / 2); sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); sh.lineTo(w / 2, h / 2 - r); sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); sh.lineTo(-w / 2 + r, h / 2); sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); sh.lineTo(-w / 2, -h / 2 + r); sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return sh; };
  const uvFix = geo => { geo.computeBoundingBox(); const bb = geo.boundingBox, p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (p.getY(i) - bb.min.y) / (bb.max.y - bb.min.y)); return geo; };
  const bodyGeo = uvFix(new THREE.ExtrudeGeometry(rr(EW, ED, 0.003), { depth: T, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 2, curveSegments: 6 }));
  bodyGeo.rotateX(-Math.PI / 2);
  const paper = (map, extra = {}) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.78, metalness: 0, bumpMap: map, bumpScale: 0.35, sheen: 0.2, sheenRoughness: 0.7, sheenColor: new THREE.Color('#7A5C8A'), envMapIntensity: 0.55, ...extra });
  const body = new THREE.Mesh(bodyGeo, paper(paperTex(PLUM, null, 'back'))); g.add(body);
  // the card inside, cream, peeks out only once it's opened
  const card = new THREE.Mesh(new THREE.PlaneGeometry(EW * 0.9, ED * 0.86).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: cardTex(), roughness: 0.9, side: THREE.DoubleSide }));
  card.position.y = T + 0.0004; card.visible = false; g.add(card);
  // the flap: a triangle with a rounded point, hinged on the far edge, foil edged
  const fs = new THREE.Shape(); fs.moveTo(-EW / 2, 0); fs.lineTo(EW / 2, 0); fs.lineTo(0.012, -ED * 0.6); fs.quadraticCurveTo(0, -ED * 0.62, -0.012, -ED * 0.6); fs.closePath();
  const flapGeo = uvFix(new THREE.ShapeGeometry(fs, 8));
  const flapMat = paper(paperTex(FLAPC, null, 'flap'), { side: THREE.DoubleSide });
  // metalnessMap is multiplied by metalness: paper stays 0, foil goes to 1
  const flap = new THREE.Mesh(flapGeo, flapMat); flap.rotation.x = -Math.PI / 2;
  const hinge = new THREE.Group(); hinge.position.set(0, T + 0.0009, -ED / 2); g.add(hinge); hinge.add(flap);
  // contact shadow: soft when it's in the air, dark and tight when it's on the floor
  // two layers, like a real shadow: a dark, tight line where paper meets floor, and a wider soft one
  const SW = 360, SH = Math.round(360 * ED * 2.2 / (EW * 1.9)), sc = document.createElement('canvas'); sc.width = SW; sc.height = SH; const sx = sc.getContext('2d');
  const iw = SW / 1.9, ih = SH / 2.2;
  sx.filter = 'blur(22px)'; sx.fillStyle = 'rgba(0,0,0,.5)'; sx.fillRect((SW - iw * 1.25) / 2, (SH - ih * 1.3) / 2, iw * 1.25, ih * 1.3);
  sx.filter = 'blur(3px)'; sx.fillStyle = 'rgba(0,0,0,.9)'; sx.fillRect((SW - iw) / 2, (SH - ih) / 2, iw, ih);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(EW * 1.9, ED * 2.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, opacity: 0 }));
  shadow.position.y = 0.002; root.add(shadow);
  // a soft gold light on the floor around it (breathes while it waits to be opened)
  const gc = document.createElement('canvas'); gc.width = gc.height = 128; { const x = gc.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,184,46,.9)'); gr.addColorStop(.45, 'rgba(255,184,46,.32)'); gr.addColorStop(1, 'rgba(255,184,46,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); }
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  glow.position.y = 0.004; root.add(glow);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.38), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.12; root.add(hit);
  const mats = [body.material, flapMat];
  const setOp = o => mats.forEach(m => { m.transparent = o < 1; m.opacity = o; });
  // states: hidden > falling > waiting > rising (to you) > open > back to the floor
  let mode = 'hidden', t0 = 0, from = null;
  const ease = k => 1 - Math.pow(1 - k, 3), inout = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const tmpQ = new THREE.Quaternion(), tmpV = new THREE.Vector3(), held = new THREE.Vector3(), heldQ = new THREE.Quaternion();
  root.userData = {
    hit,
    drop() { root.visible = true; mode = 'fall'; t0 = performance.now() / 1000; card.visible = false; hinge.rotation.x = 0; setOp(0); },
    open() { root.userData.nudge = 0; mode = 'rise'; t0 = performance.now() / 1000; from = { p: g.position.clone(), q: g.quaternion.clone() }; },
    back() { mode = 'return'; t0 = performance.now() / 1000; from = { p: g.position.clone(), q: g.quaternion.clone() }; },
    landed: 0, nudge: 0,
  };
  root.visible = false;
  anim.push(t => {
    const now = performance.now() / 1000, k = now - t0;
    if (mode === 'fall') {
      // paper falls slowly: it reaches a gentle top speed, sways and rocks a little, and
      // comes to rest flat without bouncing
      const D = REAL ? 0.6 : 1.05, u = Math.min(1, k / D), h = REAL ? 0 : 0.32 * (1 - ease(u));
      const sway = REAL ? 0 : (1 - u) * (1 - u);
      g.position.set(Math.sin(k * 7.5) * 0.018 * sway, h, Math.cos(k * 5.2) * 0.01 * sway);
      g.rotation.set(Math.sin(k * 8.5) * 0.32 * sway, Math.sin(k * 2) * 0.25 * sway, Math.cos(k * 7.1) * 0.26 * sway);
      setOp(Math.min(1, k / 0.18));
      shadow.material.opacity = 0.15 + 0.7 * u; shadow.scale.setScalar(1.6 - 0.6 * u);
      if (u >= 1) {
        mode = 'slide'; t0 = now; setOp(1); buzz(12); giftSound(); root.userData.landed = now;
      }
    } else if (mode === 'slide') {
      // a last little slide on the floor as the air under it escapes, and the flap lifts and settles
      const u = Math.min(1, k / 0.35);
      g.position.set(0.012 * ease(u), 0, 0.006 * ease(u)); g.rotation.set(0, 0.04 * ease(u), 0);
      hinge.rotation.x = -Math.sin(Math.min(1, k / 0.45) * Math.PI) * 0.12;
      shadow.material.opacity = 0.85;
      if (k > 0.45) { mode = 'wait'; hinge.rotation.x = 0; }
    } else if (mode === 'rise' || mode === 'held') {
      // it comes up off the floor and rests in front of your phone, as if you'd picked it up
      const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
      cam.getWorldPosition(held); cam.getWorldQuaternion(heldQ);
      tmpV.set(0, -0.03, -0.4).applyQuaternion(heldQ).add(held);
      g.parent.worldToLocal(tmpV);
      // face the phone, tilted up a little like it's held in your hands
      tmpQ.copy(g.parent.getWorldQuaternion(new THREE.Quaternion())).invert().multiply(heldQ).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - 0.25, 0, 0)));
      if (mode === 'rise') {
        const u = inout(Math.min(1, k / 0.75));
        g.position.lerpVectors(from.p, tmpV, u); g.quaternion.slerpQuaternions(from.q, tmpQ, u);
        shadow.material.opacity = 0.85 * (1 - u);
        if (k >= 0.75) { mode = 'held'; t0 = now; }
      } else {
        g.position.lerp(tmpV, 0.18); g.quaternion.slerp(tmpQ, 0.18);
        hinge.rotation.x = -inout(Math.min(1, k / 0.5)) * (Math.PI + 0.12);          // flap opens and drapes back
        const c = Math.max(0, Math.min(1, (k - 0.35) / 0.7)); card.visible = c > 0;
        card.position.set(0, T + 0.0004 + Math.min(1, c * 3) * 0.0016, -ED * 0.72 * ease(c));                  // card slides out over the flap
      }
    } else if (mode === 'return') {
      const u = inout(Math.min(1, k / 0.8));
      g.position.lerpVectors(from.p, tmpV.set(0.012, 0, 0.006), u); g.quaternion.slerpQuaternions(from.q, tmpQ.identity(), u);
      card.position.set(0, T + 0.002, -ED * 0.72); shadow.material.opacity = 0.85 * u;
      if (u >= 1) mode = 'rest';
    }
    // waiting for a tap: the light breathes; if they still haven't noticed after 6s, a small shake every few seconds
    { const n = root.userData.nudge, want = !REAL && n && mode === 'wait' ? 0.42 + 0.3 * Math.sin(now * 2.2) : 0;
      glow.material.opacity += (want - glow.material.opacity) * 0.08; glow.visible = glow.material.opacity > 0.01;
      if (!REAL && n && mode === 'wait') { const w = now - n - 6; if (w > 0) { const c = w % 3.2; g.rotation.z = c < 0.6 ? Math.sin(c * 38) * 0.07 * (1 - c / 0.6) : 0; } } }
    // the shadow leans away from the room's main light, if we know where it is
    if (roomLight && roomLight.parent && roomLight.directionalLight) { const d = roomLight.directionalLight.position; shadow.position.x = g.position.x - d.x * 0.012; shadow.position.z = g.position.z - d.z * 0.012; }
    else { shadow.position.x = g.position.x + 0.004; shadow.position.z = g.position.z + 0.005; }
  });
  giftCode = 'DEMO-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  return root;
}
const ray = new THREE.Raycaster();
function tapEnvelope(t) {
  if (!envelope || giftOpen || !envelope.visible) return false;
  ray.setFromXRController(ctrl);
  if (!ray.intersectObject(envelope.userData.hit, false).length) return false;
  openGift(); return true;
}
function openGift() {
  giftOpen = true; envelope.userData.open(); envelope.visible = false; buzz(8);   // the drawn envelope opens now, so the 3D one steps aside (never both) tip.parentElement.style.display = 'none'; $('ov').classList.remove('nudging');
  const who = $('who').value.trim();
  const from = G.on ? groupNames() : $('fname').value.trim() || 'Someone';
  $('gFor').textContent = `From ${from}`; $('gAv').textContent = from.trim()[0] || '';
  $('gOcc').textContent = (OCC[st.occ] && OCC[st.occ].name) || '';
  $('gAmt').textContent = amtT(); $('gWhat').textContent = GIFT_FOR[st.gift] || ''; $('gIc').innerHTML = GIC[st.gift] || ''; $('gcDot').innerHTML = '';
  const note = $('gnote').value.trim(); $('gNote').textContent = note; $('gNote').hidden = !note;
  $('gCode').textContent = giftCode; $('gWhere2').textContent = `Works at lots of ${(GIFTS[st.gift].name || '').toLowerCase()} places`;
  $('gClaim').textContent = 'Show at the till'; $('gClaim').disabled = false;
  setTimeout(() => { $('gcard').classList.add('on'); if (window.UI && UI.gift) UI.gift(); }, 1900);
}
// closing before claiming the gift: a clear box and button, once
let leaveAsked = false;
const lvHide = cb => { $('lvbg').classList.remove('on'); $('lvsheet').classList.remove('on'); setTimeout(() => { $('lvbg').hidden = true; $('lvsheet').hidden = true; cb && cb(); }, 420); };
$('lvOpen').onclick = () => lvHide(() => { if (envelope && !giftOpen) openGift(); });
$('lvLeave').onclick = () => lvHide(() => session && session.end());
$('lvbg').onclick = () => lvHide();
$('gClaim').onclick = () => { buzz(8); const c = $('gcard'); c.classList.toggle('till'); $('gClaim').textContent = c.classList.contains('till') ? 'Done' : 'Show at the till'; };
$('gCopy').onclick = async () => { buzz(8); try { await navigator.clipboard.writeText($('gCode').textContent); $('gCopy').textContent = 'Copied'; setTimeout(() => $('gCopy').textContent = 'Copy', 1800); } catch {} };
// "Where it works": the gift card partner's list. Placeholders until there is a partner.
const openWhere = () => { const g = GIFTS[st.gift] ? GIFTS[st.gift].name.toLowerCase() : 'gift';
  fstop($('wwT'), `Where your ${g} works`); $('wwL').innerHTML = [1, 2, 3, 4, 5].map(i => `<li><i></i><span><b>[${GIFTS[st.gift] ? GIFTS[st.gift].name : 'Gift'} place ${i}]</b><small>${i % 2 ? 'In store and in app' : 'In store'}</small></span><em>${(0.2 * i).toFixed(1)} mi</em></li>`).join('');
  $('where').hidden = false; };
$('gWhereB').onclick = $('tWhere').onclick = () => { buzz(6); openWhere(); };
$('wwX').onclick = () => { $('where').hidden = true; };
$('gClose').onclick = () => { $('gcard').classList.remove('on'); if (envelope && giftOpen) { envelope.visible = true; envelope.userData.back(); } };

// ---------- session ----------
const ov = $('ov'), tip = $('tip');
ov.addEventListener('beforexrselect', e => e.preventDefault());
buildTune(ov, () => {
  const s = {}, f = v => Math.round(v * 100) / 100;
  s.room = meter.ok ? f(meter.kS) : 'n/a';
  if (meter.ok) s.tint = [meter.col.x, meter.col.y, meter.col.z].map(f).join('/');
  const dl = roomLight && roomLight.parent && roomLight.directionalLight;
  s.light = dl && dl.intensity > 0 ? `${f(dl.intensity)} up ${f(dl.position.clone().normalize().y)}` : 'none';
  s.side = meter.ok ? f(meter.sx) : 'n/a';
  s.cast = shadowCast ? f(shadowCast.op) : 0;
  s.depth = room.depth ? 'sensor' : (occU.dOn.value > 1.5 ? 'AI ' + Math.round(ai.ms) + 'ms' : 'off');
  const d = depthState(); s.ai = d.ok ? d.ep : (d.failed ? 'failed' : 'loading');
  s.body = body ? `${body.ready}/${body.n}` : '-';
  return s;
});

async function startAR() {
  if (!renderer) initThree();
  buildWorld();
  placed = false;
  // the sound graph has to start from a tap, so set it up now (spatialTick places the voice)
  try { audioCtx = audioCtx || new AudioContext(); audioCtx.resume(); } catch {}
  // depth-sensing: the phone's depth camera, to hide them behind furniture and spot things in the way.
  // plane-detection: the shapes of the floor the phone has found.
  const base = { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay', 'light-estimation', 'camera-access'], domOverlay: { root: ov } };
  try {
    session = await navigator.xr.requestSession('immersive-ar', { ...base, optionalFeatures: [...base.optionalFeatures, 'depth-sensing', 'plane-detection'],
      depthSensing: { usagePreference: ['cpu-optimized'], dataFormatPreference: ['luminance-alpha', 'float32'] } });
  } catch (e) { console.warn('xr extras', e); session = await navigator.xr.requestSession('immersive-ar', base); }
  const ef = session.enabledFeatures || [];
  room.depth = ef.includes('depth-sensing') || (ef.length === 0 && 'depthUsage' in session);
  if (QS.get('occ') === 'ai') room.depth = false;   // test the depth model on a phone that has a sensor room.planes = ef.includes('plane-detection');
  room.floorY = null; room.ys = []; room.pick = null; room.stable = 0; room.n = 0; room.head = null; room.why = 'find'; room.whyT = 0; room.okN = 0; room.spot = null; room.verdict = null; occU.dOn.value = 0;
  ov.style.display = 'block'; tip.parentElement.style.display = ''; { const n = $('fname').value.trim(); tip.textContent = SAY.look; }
  floorLast = null; floorSteady = 0; autoPlace = true; bRecShown = null; $('bRec').hidden = true; $('recOk').hidden = true;
  $('tilt').hidden = false; $('bAnyway').hidden = true; $('more').hidden = true; $('bMore').setAttribute('aria-expanded', false); $('bUnmute').hidden = true; ov.classList.add('finding'); ov.classList.remove('playing', 'rec'); searchT = 0;
  renderer.xr.setReferenceSpaceType('local');
  await renderer.xr.setSession(session);
  const viewer = await session.requestReferenceSpace('viewer');
  hitSrc = await session.requestHitTestSource({ space: viewer });
  // four more rays around the middle one, to check there is a clear, flat patch of floor
  hitSide = [];
  // rays aimed below the middle of the view: they find the floor at the bottom of the picture
  // while you hold the phone up naturally
  try { for (const [yaw, pitch] of [[0, 15], [0, 30], [0, 45], [-20, 30], [20, 30]]) { const p = pitch * Math.PI / 180, y = yaw * Math.PI / 180; hitSide.push(await session.requestHitTestSource({ space: viewer, offsetRay: new XRRay({}, { x: Math.sin(y) * Math.cos(p), y: -Math.sin(p), z: -Math.cos(y) * Math.cos(p), w: 0 }) })); } } catch (e) { console.warn('down rays', e); hitSide = []; }
  session.addEventListener('select', place);
  session.addEventListener('end', () => {
    if (WINNEXT) { WINNEXT = false; stopARRec(); ov.style.display = 'none'; hitSrc = null; hitSide = []; session = null; renderer.setAnimationLoop(null); if (window.UI && UI.noSpace) UI.noSpace(); return; }
    // a call, the screen locking or switching apps ends the room view: if they were part way through
    // the message, go back to the start screen and carry on from the same moment next time,
    // instead of jumping to the end
    const cut = placed && !G.on && phase === 'msg' && video && video.currentTime < trim.tout - 0.6;
    if (cut) resumeAt = video.currentTime;
    stopARRec(); ov.style.display = 'none'; if (video) video.pause(); G.mem.forEach(m => m.v.pause()); hitSrc = null; hitSide = []; session = null; renderer.setAnimationLoop(null);
    $('gcard').classList.remove('on'); if (placed && !cut) showThanks(); else { go('s-go'); if (window.UI && UI.arEnded) UI.arEnded(); }
    if (!G.recv) setTimeout(trySwap, 300);
  });
  renderer.setAnimationLoop(render);
}

// ---------- window mode: the person in a framed window over the live camera ----------
// For when there is no floor space, a dark room, or a phone that can't do floor AR (iPhone in a
// browser). Same cut-out person and the same engine, drawn on a transparent canvas inside the
// card's window, cut off at the waist, with the room's own camera picture behind.
const WIN = { on: false, onEnd: null, auto: false };   // auto: the phone held the sound back until a touch
async function startWindow(o) {
  WIN.hold = false;
  if (G.on || !video) return false;
  if (!renderer) initThree();
  WIN.on = true; WIN.onEnd = o.onEnd || null; WIN.after = o.afterRender || null; buildWorld();
  world.visible = true; world.position.set(0, 0, 0); world.rotation.set(0, 0, 0); propsRoot.visible = false; if (envelope) envelope.visible = false;
  for (const m of arSh) m.visible = false; if (shadowCast && shadowCast.m) shadowCast.m.visible = false;
  scene.background = null;
  const W = o.w, H = o.h, h = st.height;
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(W, H, true);
  const cv = renderer.domElement; cv.style.cssText = 'display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  o.host.appendChild(cv);
  // waist up: a little room above the head, cut at about the belly button
  // a clip filmed waist up (the person runs off the bottom of the video) fills the window head to the cut, edge hidden
  const cutOff = stats && stats.bot > 0.95;
  const bot = cutOff ? -h * 0.01 : h * 0.5, fov = 30;
  // o.headK: where the top of the head sits, as a share of the picture's height from the top (the trial routes
  // draw the person taller than the window, so the head can break out over the frame's top edge)
  const hk = o.headK > 0 && o.headK < 0.6 ? o.headK : 0;
  const top = hk ? (h - hk * bot) / (1 - hk) : h * 1.07;
  let topW = top;
  camera.fov = fov; camera.aspect = W / H; camera.near = 0.05; camera.updateProjectionMatrix();
  // the sender's own framing (Edit video, Framing): zoom about the middle, then move the picture
  // o.fillSides (trial 23): someone filmed close, whose shoulders run off both sides of the video, is brought in until the
  // video's edges meet the edges of the picture, so there is never a straight cut down an arm in the middle of the card
  let bt = bot, mx = 0;
  if (o.fillSides && cutOff && stats.wid > 0.93) {
    const want = personPivot.userData.W * (H / W), V0 = top - bot, V1 = Math.max(V0 * 0.6, Math.min(V0, want));
    if (V1 < V0 - 0.001) { const tp = h + (hk || 0.066) * V1; bt = tp - V1; mx = person.position.x; topW = tp; }
  }
  const fz = st.framing || { dx: 0, dy: 0, s: 1 }, V = (topW - bt) / fz.s;
  const d = V / 2 / Math.tan(fov / 2 * Math.PI / 180), cy = (topW + bt) / 2 + fz.dy * V, cx = mx - fz.dx * V * (W / H);
  camera.position.set(cx, cy, d); camera.lookAt(cx, cy, 0);
  try { audioCtx = audioCtx || new AudioContext(); audioCtx.resume(); } catch {}
  placed = true; giftOpen = false;
  phase = 'msg'; video.muted = userMuted; video.currentTime = trim.tin;
  video.play().catch(() => { video.muted = true; WIN.auto = true; video.play().catch(() => {}); });
  renderer.setAnimationLoop(render);
  return true;
}
function winGift() {
  const from = $('fname').value.trim() || 'Someone';
  $('gFor').textContent = `From ${from}`; $('gAv').textContent = from.trim()[0] || '';
  $('gOcc').textContent = (OCC[st.occ] && OCC[st.occ].name) || '';
  $('gAmt').textContent = amtT(); $('gWhat').textContent = GIFT_FOR[st.gift] || ''; $('gIc').innerHTML = GIC[st.gift] || ''; $('gcDot').innerHTML = '';
  const note = $('gnote').value.trim(); $('gNote').textContent = note; $('gNote').hidden = !note;
  $('gCode').textContent = giftCode; $('gWhere2').textContent = `Works at lots of ${((GIFTS[st.gift] || {}).name || '').toLowerCase()} places`;
}
function stopWindow() {
  if (!WIN.on) return;
  WIN.on = false; renderer.setAnimationLoop(null); placed = false;
  if (video) video.pause();
  const cv = renderer.domElement; cv.style.display = 'none'; document.body.appendChild(cv);
}
// The envelope lands on the clearest bit of floor beside them (not on the ball pit or the sofa)
function pickEnvelopeSpot() {
  if (!envelope || !room.di || !room.view) return;
  world.updateMatrixWorld(true); const root = envelope, cands = [[-0.36, 0.36], [0.36, 0.36], [0, 0.55], [-0.55, 0.15], [0.55, 0.15], [-0.25, 0.7], [0.25, 0.7]];
  const wp0 = new THREE.Vector3(); propsRoot.getWorldPosition(wp0);
  let best = null;
  for (const [x, z] of cands) {
    const w = new THREE.Vector3(x, 0, z).applyMatrix4(propsRoot.matrixWorld);
    const pts = [[0, 0], [0.12, 0], [-0.12, 0], [0, 0.1], [0, -0.1]].map(([dx, dz]) => ({ x: w.x + dx, y: w.y + 0.03, z: w.z + dz, w: 1 }));
    const ss = depthSamples(room.view, pts); if (!ss) return;
    const used = ss.filter(Boolean); if (used.length < 3) continue;
    const bad = used.filter(s => s.real > 0 && s.real < s.exp - 0.12).length / used.length;
    if (!best || bad < best.bad - 0.001) best = { x, z, bad };
    if (bad === 0) break;
  }
  if (best) root.position.set(best.x, 0, best.z);
}
function place(auto) {
  if (placed) { if (auto !== true) tapEnvelope(); return; }
  if (!reticle.visible) return;
  // a tap on a spot that isn't clear: say why, and offer "Put them here anyway"
  if (auto !== true && auto !== 'force' && room.verdict && !room.verdict.ok) { buzz([8, 40, 8]); $('bAnyway').hidden = false; tip.parentElement.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 260 }); return; }
  // exactly where the ring is: never moved somewhere we haven't checked
  world.position.setFromMatrixPosition(reticle.matrix);
  const cam = renderer.xr.getCamera();
  const cp = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
  propsRoot.rotation.y = Math.atan2(cp.x - world.position.x, cp.z - world.position.z);
  world.visible = true; reticle.visible = false; placed = true; confettiReset(); clearDraft(); dbg(''); occU.dOn.value = room.di && QS.get('occ') !== '0' ? 1 : 0;
  $('tilt').hidden = true; $('bAnyway').hidden = true; ov.classList.remove('finding'); if (envelope) envelope.visible = false;
  tip.textContent = 'Walk round. They\'re really here.';
  setTimeout(() => { if (placed) tip.parentElement.style.display = 'none'; }, 2500);
  pickEnvelopeSpot(); playMessage(); setTimeout(szChip, 1200);
}


// size not right? adjust live in the room
function arSize(m) {
  setHeight(m);
  if (!personPivot) return;   // a group: each person keeps the height they were measured at
  const k = st.height / arBase;
  personPivot.scale.setScalar(k); arSh.forEach(s => s.scale.setScalar(k));
  $('zslide').value = Math.round(st.height * 100);
  const cm = Math.round(st.height * 100); $('zval').textContent = st.height >= 1 ? st.height.toFixed(2).replace(/0$/, '') + ' m' : cm + ' cm';
  $('zpres').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', Math.abs(+b.dataset.h - st.height) < 0.005));
}
function szOpen() { $('szchip').hidden = true; clearTimeout(szT); $('more').hidden = true; $('bMore').setAttribute('aria-expanded', false); arSize(st.height); $('szs').hidden = false; buzz(8); }
function szChip() { if (!placed || !$('szs').hidden) return; $('szchip').hidden = false; clearTimeout(szT); szT = setTimeout(() => { $('szchip').hidden = true; }, 9000); }
$('szchip').onclick = szOpen; $('bSize').onclick = szOpen;
$('zDone').onclick = () => { $('szs').hidden = true; buzz(8); };
$('zpres').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (b) { buzz(8); arSize(+b.dataset.h); } });
$('zslide').addEventListener('input', () => arSize(+$('zslide').value / 100));
$('bMove').onclick = () => { $('ov').classList.remove('nudging'); hinted = false; if (envelope) envelope.userData.nudge = 0; $('szchip').hidden = true; occU.dOn.value = 0; room.why = 'find'; room.okN = 0; $('more').hidden = true; $('bMore').setAttribute('aria-expanded', false); $('gcard').classList.remove('on'); placed = false; world.visible = false; tip.parentElement.style.display = ''; tip.textContent = 'Look where you’d like them, then tap'; autoPlace = false; room.stable = 0; room.pick = null; video.pause(); ov.classList.add('finding'); searchT = 0; };
$('bMore').onclick = () => { $('szchip').hidden = true; const open = $('more').hidden; $('more').hidden = !open; $('bMore').setAttribute('aria-expanded', open); buzz(6); };
// No floor found: stand them a conversation distance away, at a typical standing height below the phone
$('bAnyway').onclick = () => {
  if (reticle.visible) { place('force'); return; }
  const cam = renderer.xr.getCamera(), cp = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld);
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(cam.matrixWorld)); fwd.y = 0; if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, -1); fwd.normalize();
  reticle.matrix.makeTranslation(cp.x + fwd.x * 1.6, room.floorY != null ? room.floorY : cp.y - 1.4, cp.z + fwd.z * 1.6); reticle.visible = true; place('force');
};
$('bUnmute').onclick = () => { if (G.on) { userMuted = false; groupVol(); $('bUnmute').hidden = true; syncSound(); return; } userMuted = false; video.muted = false; video.play().catch(() => {}); $('bUnmute').hidden = true; syncSound(); };
$('bAgain').onclick = playMessage;

// ---------- the ending ----------
// The message plays once with sound. Then, like the idle loops avatar apps (HeyGen,
// Synthesia) use, they carry on standing there quietly: a silent loop of the stillest
// couple of seconds after they stop talking. The loop points are picked where the person's
// outline matches best, so the jump back can't be seen.
let phase = 'msg', idle = null, userMuted = false, resumeAt = null;
const inSkip = t => skips.some(k => t > k.a && t < k.b);
function playMessage() {
  if (G.on) return groupPlay();
  phase = 'msg'; video.muted = userMuted; video.currentTime = resumeAt != null ? Math.max(trim.tin, resumeAt - 1) : trim.tin; resumeAt = null; ov.classList.add('playing'); $('more').hidden = true; $('bMore').setAttribute('aria-expanded', false);
  if (envelope && !giftOpen) envelope.visible = false;
  video.play().catch(() => { video.muted = userMuted = true; video.play().catch(() => {}); syncSound(); });
}
function startIdle() {
  if (G.on) return groupEnd();
  phase = 'idle'; idle = idle || pickIdle(); ov.classList.remove('playing'); $('bUnmute').hidden = true;
  if (WIN.on && WIN.onEnd) WIN.onEnd();
  // the gift appears at their feet only once the message has finished
  if (envelope && !WIN.on && !envelope.visible && !giftOpen) setTimeout(() => { if (phase === 'idle' && envelope && !envelope.visible) envelope.userData.drop(); }, 600);
  if (arRec) setTimeout(() => { if (phase === 'idle') stopARRec(); }, 1500);
  // Stand there like a real person: mostly still (breathing), and now and then a small natural
  // movement from the end of their recording, at uneven times so it never reads as a loop
  video.muted = true; video.pause(); video.currentTime = idle.a;
  idle.mode = 'hold'; idle.until = performance.now() / 1000 + 3 + Math.random() * 3;
}
function idleTick(now) {
  if (idle.mode === 'hold') {
    if (now > idle.until) { idle.mode = 'move'; video.currentTime = idle.a; video.play().catch(() => {}); }
  } else if (video.currentTime >= idle.b || video.ended || video.currentTime < idle.a - 0.3) {
    video.pause(); video.currentTime = idle.a;
    idle.mode = 'hold'; idle.until = now + 5 + Math.random() * 5;
  }
}
function pickIdle() {
  const { tin, tout } = trim;
  let a0 = Math.max(tin, tout - 4);
  if (talk && talk.b > a0 && talk.b < tout - 1.5) a0 = talk.b;   // after the last words
  const fs = frames.filter(f => f.t >= a0 && f.t <= tout - 0.05 && f.box && !f.out && !inSkip(f.t));
  const fallback = { a: Math.max(tin, tout - 2.5), b: tout - 0.05 };
  if (fs.length < 12) return fallback;
  const st = 8, sub = f => { const o = new Float32Array((MS / st) ** 2); let k = 0; for (let y = 0; y < MS; y += st) for (let x = 0; x < MS; x += st) o[k++] = f.m[y * MS + x]; return o; };
  const sm = fs.map(sub);
  let best = null;
  for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
    const len = fs[j].t - fs[i].t; if (len < 1.5) continue;
    let d = 0; const p = sm[i], q = sm[j]; for (let k = 0; k < p.length; k++) d += Math.abs(p[k] - q[k]);
    const score = d / p.length - 0.004 * Math.min(len, 3);   // a slightly longer loop feels more natural
    if (!best || score < best.s) best = { s: score, a: fs[i].t, b: fs[j].t };
  }
  return best ? { a: best.a, b: best.b } : fallback;
}
const LIGHT = [[1, 'Light: normal'], [0.85, 'Light: dimmer'], [0.7, 'Light: dim'], [1.12, 'Light: brighter']];
let lightIdx = 0;
// brightness follows the room automatically (light estimation), so there's no Light button
$('bSound').onclick = () => { if (G.on) { userMuted = !userMuted; groupVol(); syncSound(); return; } userMuted = !userMuted; if (phase === 'msg') video.muted = userMuted; syncSound(); };
$('bExit').onclick = () => {
  if (envelope && envelope.visible && !giftOpen && hinted && !leaveAsked && st.gift !== 'none') { leaveAsked = true; buzz([18, 70, 18]); $('lvbg').hidden = false; $('lvsheet').hidden = false; void $('lvsheet').offsetWidth; $('lvbg').classList.add('on'); $('lvsheet').classList.add('on'); return; }
  session && session.end();
};

// ---------- say thanks: call or message the sender back ----------
function ukToIntl(n) {
  let d = (n || '').replace(/[^0-9+]/g, '');
  if (d.startsWith('+')) d = d.slice(1); else if (d.startsWith('00')) d = d.slice(2); else if (d.startsWith('0')) d = '44' + d.slice(1);
  return d.length >= 8 ? d : '';
}
function showThanks() {
  const name = G.on ? groupNames() : $('fname').value.trim() || 'them', num = ukToIntl($('fphone').value), link = '';
  fstop($('tTitle'), name === 'them' ? 'That was for you' : `That was from ${name}`);
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), okLink = false;
  $('tVideo').hidden = !(num && ios); if (num && ios) $('tVideo').href = `facetime:+${num}`;
  $('tWa').hidden = !num; if (num) $('tWa').href = `https://wa.me/${num}?text=${encodeURIComponent('Thank you for dropping in! That was lovely x')}`;
  $('tRing').hidden = !num; if (num) $('tRing').href = `tel:+${num}`;
  const can = !!num;
  $('tThanks').hidden = !can; $('tNone').hidden = can;
  const hasGift = st.gift !== 'none' && GIFTS[st.gift];
  $('tVch').hidden = !hasGift;
  if (hasGift) { $('tVchT').textContent = `${amtT()} ${GIFTS[st.gift].name.toLowerCase()} gift`; $('tVchC').textContent = giftCode; }
  $('tSave').hidden = !(arClip || (!G.recv && (srcOriginal || srcFile)));
  go('s-thanks');
  if (window.UI && UI.thanks) UI.thanks();
}
const tsHide = () => { $('tsBg').classList.remove('on'); $('tsSh').classList.remove('on'); setTimeout(() => { $('tsBg').hidden = true; $('tsSh').hidden = true; }, 420); };
$('tThanks').onclick = () => { buzz(8); $('tsBg').hidden = false; $('tsSh').hidden = false; void $('tsSh').offsetWidth; $('tsBg').classList.add('on'); $('tsSh').classList.add('on'); };
$('tsClose').onclick = tsHide; $('tsBg').onclick = tsHide;
$('tVchCopy').onclick = async () => { buzz(8); try { await navigator.clipboard.writeText($('tVchC').textContent); $('tVchCopy').textContent = 'Copied'; setTimeout(() => $('tVchCopy').textContent = 'Copy', 1800); } catch {} };
$('tAgain').onclick = () => G.recv ? openEnvelopeScreen() : go('s-go');
// Keep the message: the original video, with sound. Uses the phone's share sheet
// (Save to Photos / Files / Drive) where it can, otherwise a normal download.
$('tSave').onclick = () => arClip ? saveBlob(arClip, 'in-my-room') : saveBlob(srcOriginal || srcFile, 'message');
async function saveBlob(b, base) {
  if (!b) return;
  const type = b.type || 'video/mp4', name = base + '-' + new Date().toISOString().slice(0, 10) + (/webm/.test(type) ? '.webm' : '.mp4');
  const f = new File([b], name, { type });
  try { if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Your message' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

// ---------- match the person to the room ----------
// Every half second, take a tiny copy of the camera picture and average the part of the room
// around the person (the camera picture never contains them, so this is the real wall and
// floor behind them). Their brightness, colour and grain then follow that spot, so a dim
// corner makes them dimmer and a warm lamp makes them warmer. Works on any phone whose
// browser shares the camera picture with WebXR; otherwise we fall back to light estimation.
function meterTick(frame, view) {
  const now = performance.now(); if (now - meter.last < 500 || !view || !view.camera || !window.XRWebGLBinding) return; meter.last = now;
  try {
    const gl = renderer.getContext();
    if (!meter.rt) {
      meter.rt = new THREE.WebGLRenderTarget(meter.W, meter.H, { samples: 0 });
      meter.tex = new THREE.Texture();
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: meter.tex } }, depthTest: false, depthWrite: false,
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0); }' }));
      q.frustumCulled = false; meter.sc = new THREE.Scene(); meter.sc.add(q); meter.cam = new THREE.Camera();
      meter.px = new Uint8Array(meter.W * meter.H * 4); meter.bind = new XRWebGLBinding(session, gl);
    }
    const tex = meter.bind.getCameraImage(view.camera); if (!tex) return;
    renderer.properties.get(meter.tex).__webglTexture = tex;
    const prev = renderer.getRenderTarget(), xe = renderer.xr.enabled;
    renderer.xr.enabled = false; renderer.setRenderTarget(meter.rt); renderer.render(meter.sc, meter.cam);
    renderer.readRenderTargetPixels(meter.rt, 0, 0, meter.W, meter.H, meter.px);
    renderer.setRenderTarget(prev); renderer.xr.enabled = xe;
    // where the person is on screen: feet to head, and a body-width either side
    const xc = renderer.xr.getCamera().cameras[0] || camera, k = personPivot ? personPivot.scale.x : 1;
    const feet = new THREE.Vector3(), head = new THREE.Vector3();
    (personPivot || world).getWorldPosition(feet); head.copy(feet); head.y += (arBase || 1.7) * k;
    feet.project(xc); head.project(xc);
    const box = meterBox(feet, head, meter.W, meter.H), r = meterAvg(meter.px, meter.W, meter.H, box);
    if (!r) return;
    const L = 0.2126 * r[0] + 0.7152 * r[1] + 0.0722 * r[2];
    meter.ok = true; meter.kS = L;
    const c = meterLight(r);
    meter.k = c.k; meter.col.set(c.col[0], c.col[1], c.col[2]);
    // which side of them is brighter: the lamp side, for lighting their body (relightTick)
    const mid = Math.round((box[0] + box[2]) / 2), lum = q => 0.2126 * q[0] + 0.7152 * q[1] + 0.0722 * q[2];
    const rl = meterAvg(meter.px, meter.W, meter.H, [box[0], box[1], mid, box[3]]), rr = meterAvg(meter.px, meter.W, meter.H, [mid, box[1], box[2], box[3]]);
    if (rl && rr) { const sl = sideLight(lum(rl), lum(rr)); meter.sx += (sl.x - meter.sx) * 0.3; meter.sa += (sl.amt - meter.sa) * 0.3; }
    // the room's grain: a 64 px patch where they stand, read at the camera's full resolution
    try {
      if (!meter.nrt) {
        meter.nrt = new THREE.WebGLRenderTarget(64, 64, { samples: 0 }); meter.npx = new Uint8Array(64 * 64 * 4);
        meter.nu = { t: { value: meter.tex }, off: { value: new THREE.Vector2() }, sc: { value: new THREE.Vector2(0.05, 0.05) } };
        const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: meter.nu, depthTest: false, depthWrite: false,
          vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
          fragmentShader: 'uniform sampler2D t; uniform vec2 off; uniform vec2 sc; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, off + vUv * sc).rgb, 1.0); }' }));
        q.frustumCulled = false; meter.nsc = new THREE.Scene(); meter.nsc.add(q);
      }
      const cw = view.camera.width || 1280, ch = view.camera.height || 720;
      meter.nu.sc.value.set(64 / cw, 64 / ch);
      meter.nu.off.value.set(Math.min(1 - 64 / cw, Math.max(0, (box[0] + box[2]) / 2 / meter.W - 32 / cw)), Math.min(1 - 64 / ch, Math.max(0, (box[1] + box[3]) / 2 / meter.H - 32 / ch)));
      renderer.xr.enabled = false; renderer.setRenderTarget(meter.nrt); renderer.render(meter.nsc, meter.cam);
      renderer.readRenderTargetPixels(meter.nrt, 0, 0, 64, 64, meter.npx); renderer.setRenderTarget(prev); renderer.xr.enabled = xe;
      const sg = noiseSigma(meter.npx, 64, 64); if (sg != null) meter.noise = meter.noise == null ? sg : meter.noise + (sg - meter.noise) * 0.3;
    } catch (e) { renderer.setRenderTarget(prev); renderer.xr.enabled = xe; meter.noise = null; }
  } catch (e) { meter.bind = null; meter.rt = null; meter.ok = false; meter.last = now + 1e9; console.warn('room meter off', e); }
}
// ---------- light and shadow, from one model ----------
// Every frame: gather what the phone measures about the room's light (est), run it through the
// one light model in real.js, and ease the person's brightness and colour, the lamp-side light on
// their body, the shadow at their feet and their body shadow towards the answer. No room types,
// no presets: a ceiling light, the sun, a backlit window or a dark room are just different numbers.
const _lt = new THREE.Vector3(), _ld = new THREE.Vector3(), _lw = new THREE.Vector3(), _lq = new THREE.Quaternion(), _lc = new THREE.Vector3(1, 1, 1), _vw = new THREE.Vector3();
let bodyT = 0, bodyTex = null, lastModel = null, estOverride = null;
const real = { k: 1, kx: 1, ta: [1, 1, 1], shR: null, kCol: null, kDir: [0, 1, 0], col: new THREE.Vector3(1, 1, 1), cast: 0, blob: 0, castLen: 0.6, castRot: 0, soft: 1, spread: 0.5, pool: 0.75, side: 0, sideDir: new THREE.Vector3(0, 0.4, 1), sideCol: new THREE.Vector3(1, 1, 1) };
function roomEstimate() {
  if (estOverride) return estOverride;
  const e = { sh: null, dir: [-0.35, 1, 0.5], dirI: 0, dirCol: [1, 1, 1], meter: meter.ok ? { L: meter.kS, col: [meter.col.x, meter.col.y, meter.col.z] } : null };
  if (roomLight && roomLight.parent) {
    e.sh = roomLight.lightProbe.sh.coefficients.map(c => [c.x, c.y, c.z]);
    const dl = roomLight.directionalLight;
    if (dl && dl.intensity > 0) { e.dir = dl.position.toArray(); e.dirI = dl.intensity; e.dirCol = [dl.color.r, dl.color.g, dl.color.b]; }
  }
  if (!e.sh) {
    // no light reading from the phone: an ordinary room, as bright as the camera picture says,
    // with the main light on whichever side of them is brighter
    // with the room's own colour (from the camera, round them), so a warm room lights them warm,
    // not grey (the brightest bits' colour was tried for the main light: worse under a lamp)
    e.sh = roomSH(1, 0.33);
    if (meter.ok) { const c = [meter.col.x, meter.col.y, meter.col.z], cl = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] || 1; e.sh = e.sh.map(v => v.map((x, i) => x * c[i] / cl)); }
    if (meter.ok && meter.sa > 0.15) { e.dir = [meter.sx, 0.5, 0.6]; e.dirI = 3 * meter.sa; e.local = true; }
  }
  return e;
}
const _m4 = new THREE.Matrix4(), _vw2 = new THREE.Vector3();
function lightTarget() { return _lt.copy(real.col).multiplyScalar(real.k); }
function realTick(ease = 0.05) {
  const e = roomEstimate();
  const pp = personPivot || world, cam = renderer && renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
  if (pp && cam) { pp.getWorldPosition(_vw); _ld.setFromMatrixPosition(cam.matrixWorld).sub(_vw); _ld.y = 0; if (_ld.lengthSq() < 1e-6) _ld.set(0, 0, 1); _ld.normalize(); }
  else _ld.set(0, 0, 1);
  // a light measured on the screen's left/right is turned into the room's directions
  let dir = e.dir;
  if (e.local) { const r = new THREE.Vector3(_ld.z, 0, -_ld.x); dir = r.multiplyScalar(e.dir[0]).addScaledVector(_ld, e.dir[2]).setY(e.dir[1]).toArray(); }
  const m = lastModel = lightModel({ sh: e.sh, dir, dirI: e.dirI, dirCol: e.dirCol, size: e.size ?? null, view: _ld.toArray() });
  // brightness: as bright as the room looks around them on screen (the camera's exposure), times
  // how much light their front gets compared with the floor
  const L = e.meter ? e.meter.L : 0.42;
  const k = Math.min(2.0, Math.max(0.1, Math.pow(L / 0.42, 0.9) * m.rel)) * TUNE.bright;
  // pixel-by-pixel relight: the viewer's light, and how bright the camera shows the room
  const vl = viewerLight({ sh: e.sh, dir, dirI: e.dirI, dirCol: e.dirCol });
  if (!real.shR) { real.shR = vl.sh.slice(); real.kCol = vl.kCol.slice(); }
  for (let i = 0; i < 27; i++) real.shR[i] += (vl.sh[i] - real.shR[i]) * ease;
  for (let c = 0; c < 3; c++) real.kCol[c] += (vl.kCol[c] - real.kCol[c]) * ease;
  real.kDir = vl.kDir; real.kx += (Math.min(2.0, Math.max(0.1, Math.pow(L / 0.42, 0.9))) * TUNE.bright - real.kx) * ease;
  const mc = e.meter ? e.meter.col : [1, 1, 1];
  _lc.set(mc[0] * m.tint[0], mc[1] * m.tint[1], mc[2] * m.tint[2]); const ml = (_lc.x + _lc.y + _lc.z) / 3 || 1;
  _lc.set(1 + (_lc.x / ml - 1) * TUNE.col, 1 + (_lc.y / ml - 1) * TUNE.col, 1 + (_lc.z / ml - 1) * TUNE.col);
  real.k += (k - real.k) * ease; real.col.lerp(_lc, ease);
  // how much of the floor each shadow covers (its darkness comes from the light itself, below)
  const cov = m.castOp > 1e-3 ? 1 / m.castOp : 0;
  // SOFT (the default): no drawn body shadow at all, only the soft shadow round the feet. A flat
  // picture can't throw a true body shadow, and a wrong one looks worse than none. ?shadow=full
  // brings the drawn ones back for testing.
  const full = SOFT ? 0 : 1;
  real.cast += (m.sil * cov * TUNE.cast * full - real.cast) * ease; real.blob += (m.blob * cov * TUNE.cast * full - real.blob) * ease;
  real.key = (real.key ?? 0) + ((m.keyShare || 0) - (real.key ?? 0)) * ease;
  // the share of the floor's light, per colour, that is the room's glow rather than the main light:
  // what's left inside a shadow
  { const dl = Math.hypot(...dir) || 1, up = Math.max(0, dir[1] / dl), amb = shIrr(e.sh, [0, 1, 0]);
    for (let c = 0; c < 3; c++) { const k = e.dirCol[c] * e.dirI * up, t = amb[c] / Math.max(1e-6, amb[c] + k); real.ta[c] += (t - real.ta[c]) * ease; } } real.castLen += (m.castLen - real.castLen) * ease;
  real.spread += (m.spread * TUNE.soft - real.spread) * ease;
  let dr = m.castRot - real.castRot; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); real.castRot += dr * ease;
  real.soft += (Math.min(2.5, Math.max(0.15, m.spread / 0.2)) * TUNE.soft - real.soft) * ease;
  real.pool += (TUNE.dark - real.pool) * ease;
  real.side += ((RELIGHT ? m.sideAmt * 0.6 * TUNE.lamp : 0) - real.side) * ease;
  _lw.fromArray(dir).normalize(); if (person) { person.getWorldQuaternion(_lq); _lw.applyQuaternion(_lq.invert()); }
  real.sideDir.lerp(_lw, ease).normalize();
  const dc = e.dirCol, dl = (dc[0] + dc[1] + dc[2]) / 3 || 1; real.sideCol.lerp(_lw.set(dc[0] / dl, dc[1] / dl, dc[2] / dl).clampScalar(0.6, 1.5), ease);
  applyReal();
}
function applyReal() {
  const pu = person && person.material.uniforms;
  if (pu && pu.tint) {
    if (RELIGHT && pu.shR && real.shR) {
      const lit = st.lit || [1, 1, 1];   // evens out how they were filmed (dim, backlit, colour cast)
      // light from every direction, per pixel: the colour comes from the room's light itself
      for (let i = 0; i < 9; i++) { pu.shR.value[i].set(real.shR[i * 3], real.shR[i * 3 + 1], real.shR[i * 3 + 2]); pu.shS.value[i].set(SENDER[i * 3] / lit[0], SENDER[i * 3 + 1] / lit[1], SENDER[i * 3 + 2] / lit[2]); }
      pu.kDir.value.fromArray(real.kDir); pu.kCol.value.fromArray(real.kCol); pu.rlOn.value = 1;
      person.updateMatrixWorld(); _m4.extractRotation(person.matrixWorld); pu.pRot.value.setFromMatrix4(_m4);
      pu.tint.value.setScalar(real.kx);
    } else pu.tint.value.copy(lightTarget());
  }
  const c = shadowCast;
  if (c) {
    c.g.rotation.y = real.castRot; c.op = real.cast; c.m.material.uniforms.lw.value.fromArray(real.kDir).normalize();
    if (personPivot) { personPivot.getWorldPosition(_vw2); c.m.material.uniforms.floorY.value = _vw2.y - personPivot.position.y; } c.m.material.uniforms.op.value = real.cast; c.m.material.uniforms.sf.value = 2 * real.spread / Math.max(0.25, real.kDir[1]); c.m.material.uniforms.hasSoft.value = plant.u && plant.u.plantOn.value > 0.5 ? 1 : 0;
    // high-light patch: centred under the chest's shadow, stretched as the light drops, edges as
    // soft as the light is big (its angular size times the chest's height above the floor)
    const bu = c.b.material.uniforms, hs = (arBase || 1.7) / 1.7;
    bu.op.value = real.blob; bu.off.value = real.castLen * 0.95 * hs; bu.rz.value = (0.12 + real.castLen * 0.5) * hs; bu.hw.value = 0.2 * hs;
    bu.edge.value = (0.02 + real.spread * 0.95) * hs; bu.sc.value.fromArray(real.ta); c.m.material.uniforms.sc.value.fromArray(real.ta);
  }
  if (footShadow) {
    const fu = footShadow.material.uniforms, hs = (arBase || 1.7) / 1.7; fu.sc.value.fromArray(real.ta); fu.op.value = SOFT ? (0.6 + 0.4 * (real.key || 0)) * TUNE.dark : real.pool;   // soft: a little darker when one strong light dominates
    fu.bOp.value = real.blob; fu.bOff.value = real.castLen * 0.95 * hs; fu.bRz.value = (0.12 + real.castLen * 0.5) * hs; fu.bEdge.value = (0.02 + real.spread * 0.95) * hs;
    fu.bDir.value.set(-Math.sin(real.castRot), -Math.cos(real.castRot));
    if (c) c.b.material.uniforms.op.value = 0;   // drawn by the floor pass now, one per person
  }
  const u = person && person.material.uniforms; if (!u || !u.lAmt) return;
  u.lAmt.value = real.side; u.lDir.value.copy(real.sideDir); u.lCol.value.copy(real.sideCol);
  // the body shape, as frames come in from the depth model
  u.nT.value = video ? video.currentTime : 0;
  if (body && body.data && body.ready) {
    const now = performance.now();
    if (!bodyTex || bodyTex.image.data !== body.data) {
      bodyTex = new THREE.DataTexture(body.data, body.cols * 64, body.rows * 112); bodyTex.magFilter = bodyTex.minFilter = THREE.LinearFilter;
      u.nTex.value = bodyTex; u.nInfo.value.set(body.cols, body.rows, body.fps, body.n); bodyTex.needsUpdate = true; body.dirty = false; bodyT = now;
    } else if (body.dirty && now - bodyT > 400) { bodyTex.needsUpdate = true; body.dirty = false; bodyT = now; }
  }
}


// ---------- planting: every sole on the floor ----------
const plantState = () => ({ rt: null, sc: null, cam: null, px: null, tex: null, data: null, last: 0, W: 1, H: 1, fy: 0, off: null, u: null, cur: null, feet: [], segs: [] });
const plant = plantState();   // one person; each group member gets their own
function plantSetup(vt, maskTex, pro, W, H, fy, off, u, S = plant) {
  const P = PLANT;
  if (!S.rt) {
    S.rt = new THREE.WebGLRenderTarget(P.cols, P.rows, { samples: 0, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    S.px = new Uint8Array(P.cols * P.rows * 4);
    // half floats: smooth (linear) lookups work on every WebGL2 phone; full floats need an extension
    // many Android phones don't have, and without it the lookup reads nothing
    S.data = new Float32Array(P.cols * 4); S.half = new Uint16Array(P.cols * 4);
    S.tex = new THREE.DataTexture(S.half, P.cols, 1, THREE.RGBAFormat, THREE.HalfFloatType);
    S.tex.magFilter = S.tex.minFilter = THREE.LinearFilter; S.tex.needsUpdate = true;
    S.cam = new THREE.Camera();
  }
  // the person's outline, small: one pixel per column x row
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: vt }, mask: { value: maskTex } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform sampler2D mask; varying vec2 vUv;
      float al(vec2 uv){
        #if defined(ALPHA)
        return texture2D(map, uv).a;
        #elif defined(PRO)
        return texture2D(map, vec2(0.5 + uv.x * 0.5, uv.y)).r;
        #else
        return texture2D(mask, vec2(uv.x, 1.0 - uv.y)).r;
        #endif
      }
      void main(){ gl_FragColor = vec4(al(vUv), 0.0, 0.0, 1.0); }`,
    defines: pro === 'alpha' ? { ALPHA: '' } : pro ? { PRO: '' } : {},
  });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false;
  S.sc = new THREE.Scene(); S.sc.add(q);
  S.W = W; S.H = H; S.fy = fy; S.off = off; S.u = u; S.cur = null; S.last = 0;
  const C = senderCamera(H, fy, off.x);
  u.plantTex.value = S.tex; u.camC.value.set(C[0], C[1], C[2]); u.pOff.value.copy(off); u.kneeUv.value = PLANT.knee / H;
  u.plantOn.value = QS.get('plant') === '0' ? 0 : 1;
}
const _pv = new THREE.Vector3();
function plantTick(now, force, S = plant, pivot = personPivot, mesh = person) {
  if (!S.u || !mesh || !renderer || S.u.plantOn.value < 0.5) return;
  if (!force && now - S.last < 100) return; S.last = now;
  const P = PLANT, prev = renderer.getRenderTarget(), xe = renderer.xr.enabled;
  renderer.xr.enabled = false; renderer.setRenderTarget(S.rt); renderer.render(S.sc, S.cam);
  renderer.readRenderTargetPixels(S.rt, 0, 0, P.cols, P.rows, S.px);
  renderer.setRenderTarget(prev); renderer.xr.enabled = xe;
  const a = new Uint8Array(P.cols * P.rows); for (let i = 0; i < a.length; i++) a[i] = S.px[i * 4];
  const ys = findSoles(a), pl = plantPlan(ys, S.fy, S.H, PLANT, { W: S.W, tops: findTops(a) });
  // ease, so a foot lifting or landing glides instead of snapping (and the cut-out's frame-to-frame
  // flicker doesn't shake them)
  const k = force ? 1 : 0.35;
  if (!S.cur) S.cur = { lift: Float32Array.from(pl.lift), foot: Float32Array.from(pl.foot), sole: Float32Array.from(pl.sole) };
  for (let c = 0; c < P.cols; c++) for (const f of ['lift', 'foot', 'sole']) S.cur[f][c] += (pl[f][c] - S.cur[f][c]) * k;
  for (let c = 0; c < P.cols; c++) { S.data[c * 4] = S.cur.lift[c]; S.data[c * 4 + 1] = S.cur.foot[c]; S.data[c * 4 + 2] = S.cur.sole[c]; S.data[c * 4 + 3] = ((pl.mid[c] + 0.5) / P.cols - 0.5) * S.W; }
  for (let i = 0; i < S.data.length; i++) S.half[i] = THREE.DataUtils.toHalfFloat(S.data[i]);
  S.tex.needsUpdate = true;
  // the planted feet and the people, in the world, for the floor shadows
  const C = senderCamera(S.H, S.fy, S.off.x), cx0 = S.off.x;
  const pts = footPoints(ys, S.cur, S.fy, S.H, S.W, cx0, C);
  pivot.updateMatrixWorld();
  S.feet = pts.map(p => { _pv.set(p[0], 0, p[2]); pivot.localToWorld(_pv); return [_pv.x, _pv.z]; });
  S.segs = pl.seg.map(sg => {
    const x0 = cx0 + (sg.c0 / P.cols - 0.5) * S.W, x1 = cx0 + ((sg.c1 + 1) / P.cols - 0.5) * S.W;
    const sc = C[1] / Math.max(C[1] - sg.lift, 0.05 * C[1]);
    const xm = C[0] + ((x0 + x1) / 2 - C[0]) * sc, z = C[2] + (0 - C[2]) * sc;
    // body width from its height on the card: a standing adult's shoulders are about a quarter of their height
    const hw = Math.min((x1 - x0) * sc * 0.5, 0.25 * (1 - sg.low) * S.H * sc * 0.5 + 0.05);
    // from their front foot to a foot stepped back: the body stands over the space between them
    let z0 = z, z1 = z; for (const p of pts) if (p.col >= sg.c0 && p.col <= sg.c1) { z0 = Math.min(z0, p[2]); z1 = Math.max(z1, p[2]); }
    _pv.set(xm, 0, (z0 + z1) / 2); pivot.localToWorld(_pv);
    return [_pv.x, _pv.z, hw, (z1 - z0) / 2];
  });
  plantFloor();
}


function plantFloor() {
  if (!footShadow) return;
  // everyone's feet: one person, or each member of a group
  const ps = G.on && G.mem.length ? G.mem.filter(m => m.plant).map(m => m.plant) : [plant];
  const f = ps.flatMap(q => q.feet), segs = ps.flatMap(q => q.segs);
  const fu = footShadow.material.uniforms, n = Math.min(32, f.length), step = f.length / Math.max(1, n);
  for (let i = 0; i < n; i++) { const q = f[Math.floor(i * step)]; fu.fp.value[i].set(q[0], q[1]); }
  fu.nfp.value = n;
  for (let j = 0; j < Math.min(6, segs.length); j++) fu.sg.value[j].set(...segs[j]);
  fu.nsg.value = Math.min(6, segs.length);
  // "back along the foot": away from where the sender's phone stood, on the floor
  const pv = G.on && G.mem.length ? G.mem[0].pivot : personPivot;
  if (pv) { _pv.set(0, 0, -1).applyQuaternion(pv.getWorldQuaternion(_lq2)); fu.zA.value.set(_pv.x, _pv.z).normalize(); }
}
const _lq2 = new THREE.Quaternion();

// ---------- hide them behind furniture, on phones without a depth sensor ----------
// A few times a second: a small copy of the camera picture goes to the depth model, comes back
// as distances (scaled with the floor), and is used exactly like a depth sensor's. Because the
// answer arrives a moment later, it's stored with the camera position it was taken from, and the
// shader looks it up from there, so it stays lined up while the phone moves.
const ai = { busy: false, last: 0, rt: null, px: null, w: 0, h: 0, tex: null, n: 0, ms: 0 };
const _aP = new THREE.Matrix4(), _aC = new THREE.Matrix4(), _fw = new THREE.Vector3();
function aiRoomTick(frame, view) {
  if (room.depth || !placed || QS.get('occ') === '0' || ai.busy || !meter.bind || !view.camera) return;
  const now = performance.now(); if (now - ai.last < 250) return;
  if (!depthState().ok) { startDepth(); return; }
  ai.last = now;
  try {
    const P = view.projectionMatrix, asp = P[5] / P[0], h = 294, w = Math.max(112, Math.min(294, Math.round(h * asp / 14) * 14));
    if (!ai.rt || ai.w !== w) { ai.rt = new THREE.WebGLRenderTarget(w, h, { samples: 0 }); ai.px = new Uint8Array(w * h * 4); ai.w = w; ai.h = h; }
    const tex = meter.bind.getCameraImage(view.camera); if (!tex) return;
    renderer.properties.get(meter.tex).__webglTexture = tex;
    const prev = renderer.getRenderTarget(), xe = renderer.xr.enabled;
    renderer.xr.enabled = false; renderer.setRenderTarget(ai.rt); renderer.render(meter.sc, meter.cam);
    renderer.readRenderTargetPixels(ai.rt, 0, 0, w, h, ai.px);
    renderer.setRenderTarget(prev); renderer.xr.enabled = xe;
    const rgba = new Uint8ClampedArray(w * h * 4);   // WebGL reads bottom row first; the model wants it upright
    for (let y = 0; y < h; y++) rgba.set(ai.px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
    world.getWorldPosition(_fw);
    const Pa = Array.from(P), Ca = Array.from(view.transform.matrix);
    ai.busy = true;
    roomDepth(rgba, w, h, Pa, Ca, _fw.y).then(m => {
      ai.busy = false;
      if (!m || !m.z || !placed || room.depth) return;
      if (!ai.tex || ai.tex.image.width !== m.w) { ai.tex = new THREE.DataTexture(m.z, m.w, m.h, THREE.RedFormat, THREE.FloatType); ai.tex.magFilter = ai.tex.minFilter = THREE.NearestFilter; }
      else ai.tex.image.data = m.z;
      ai.tex.needsUpdate = true; occU.dTex.value = ai.tex; occU.dSz.value.set(m.w, m.h);
      occU.dVP.value.copy(_aP.fromArray(m.P)).multiply(_aC.fromArray(m.C).invert());
      occU.dOn.value = 2; ai.n++; ai.ms = m.ms;
    });
  } catch (e) { ai.busy = false; console.warn('room depth off', e); ai.last = now + 1e9; }
}
// Their voice comes from where they stand: it's placed at the person's mouth, so it gets
// quieter as you walk away and shifts left and right with headphones. A touch of room
// echo stops it sounding like it's coming out of the phone. ?spatial=0 turns it off.
const spatial = { on: QS.get('spatial') !== '0', p: null, ok: false };
function spatialTick(xc) {
  if (!spatial.on || !audioCtx || !video || G.on) return;
  // in the window there is nothing to place in the room: the voice goes straight to the speaker,
  // at the same comfortable level, so it can never be lost in the spatial chain
  if (WIN.on) {
    try {
      const src = mediaSrc.get(video);
      if (src && !spatial.direct) {
        src.disconnect(); const lv = audioCtx.createGain(); lv.gain.value = voiceLv; spatial.lv = lv; src.connect(lv); lv.connect(audioCtx.destination); if (WIN.dest) src.connect(WIN.dest);
        spatial.direct = true; spatial.ok = false;
      }
    } catch (e) { try { mediaSrc.get(video).connect(audioCtx.destination); } catch {} }
    return;
  }
  if (spatial.direct) { spatial.direct = false; spatial.ok = false; try { mediaSrc.get(video).disconnect(); } catch {} }
  try {
    if (spatial.v !== video) spatial.ok = false;
    if (!spatial.ok) {
      spatial.v = video;
      let src = mediaSrc.get(video);
      if (!src) { src = audioCtx.createMediaElementSource(video); mediaSrc.set(video, src); }
      try { src.disconnect(audioCtx.destination); } catch {}
      const p = audioCtx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.2; p.rolloffFactor = 0.9; p.maxDistance = 30;
      // a short, soft room echo made from fading noise (about 0.45 s), mixed in quietly
      const len = Math.round(audioCtx.sampleRate * 0.45), ir = audioCtx.createBuffer(2, len, audioCtx.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * (i < 120 ? i / 120 : 1); }
      const conv = audioCtx.createConvolver(); conv.buffer = ir; const wet = audioCtx.createGain(); wet.gain.value = 0.13;
      const lv = audioCtx.createGain(); lv.gain.value = voiceLv; spatial.lv = lv;   // every sender at the same comfortable loudness
      src.connect(lv); lv.connect(p); p.connect(audioCtx.destination); p.connect(conv); conv.connect(wet); wet.connect(audioCtx.destination);
      spatial.p = p; spatial.ok = true;
    }
    const k = personPivot ? personPivot.scale.x : 1, m = _sp.m;
    (personPivot || world).getWorldPosition(m); m.y += (arBase || 1.7) * k * 0.9;
    const p = spatial.p, L = audioCtx.listener, tt = audioCtx.currentTime + 0.05;
    p.positionX.linearRampToValueAtTime(m.x, tt); p.positionY.linearRampToValueAtTime(m.y, tt); p.positionZ.linearRampToValueAtTime(m.z, tt);
    const cp = _sp.c, fw = _sp.f.set(0, 0, -1), up = _sp.u.set(0, 1, 0);
    xc.getWorldPosition(cp); fw.applyQuaternion(xc.quaternion); up.applyQuaternion(xc.quaternion);
    if (L.positionX) { L.positionX.value = cp.x; L.positionY.value = cp.y; L.positionZ.value = cp.z; L.forwardX.value = fw.x; L.forwardY.value = fw.y; L.forwardZ.value = fw.z; L.upX.value = up.x; L.upY.value = up.y; L.upZ.value = up.z; }
    else { L.setPosition(cp.x, cp.y, cp.z); L.setOrientation(fw.x, fw.y, fw.z, up.x, up.y, up.z); }
  } catch (e) { spatial.on = false; console.warn('spatial sound off', e); try { const s0 = mediaSrc.get(video); if (s0) { s0.disconnect(); s0.connect(audioCtx.destination); } } catch {} }
}
const _sp = { m: new THREE.Vector3(), c: new THREE.Vector3(), f: new THREE.Vector3(), u: new THREE.Vector3() };
// grain: phone cameras get noisier in dim rooms, so the person should too, or they look too clean
function grainAmt() { if (QS.get('grain')) return +QS.get('grain'); if (meter.noise != null) return grainFor(meter.noise, clipNoise); return meter.ok ? 0.012 + 0.05 * Math.max(0, 1 - meter.kS / 0.42) : 0.012; }
// how loud their voice is, from the clip's own sound (decoded once, off the main path)
let voiceLv = 1;
async function measureVoice(blob) {
  try {
    const ac = new OfflineAudioContext(1, 1, 16000), buf = await ac.decodeAudioData(await blob.arrayBuffer());
    voiceLv = voiceGain(buf.getChannelData(0), buf.sampleRate);
    if (spatial.lv) spatial.lv.gain.value = voiceLv; if (video) video.volume = Math.min(1, voiceLv);
    console.log('voice level', voiceLv.toFixed(2));
  } catch (e) { voiceLv = 1; console.warn('voice level', e); }
}
let clipNoise = 0.004;   // the person's own grain (the cut-out's encoding smooths most of it away)
// read from a 64 px patch of their middle, at the video's full size
function measureClipNoise() {
  try {
    if (!video || !stats || !video.videoWidth) return;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d', { willReadFrequently: true });
    const vw = vW(), vh = video.videoHeight, cx = stats.cx * vw, cy = (stats.top + (stats.bot - stats.top) * 0.4) * vh;
    x.drawImage(video, Math.max(0, cx - 32), Math.max(0, cy - 32), 64, 64, 0, 0, 64, 64);
    const d = x.getImageData(0, 0, 64, 64).data; let solid = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 250) solid++;
    if (pro === 'alpha' && solid < 64 * 64 * 0.8) return;   // not inside the person
    const sg = noiseSigma(d, 64, 64); if (sg != null) clipNoise = sg;
  } catch (e) { console.warn('clip noise', e); }
}

// ---------- record the moment in the room ----------
// Like the record button on a Snapchat lens: films what you see, the room through the
// camera with the twin and props in it, plus the message's sound. Chrome hands us the camera
// picture through WebXR "camera-access"; we draw it and the scene into a hidden picture each
// frame and record that. Only runs while you're recording.
let arClip = null, arRec = null, audioCtx = null;
const mediaSrc = new WeakMap();
function arRecSupported(frame) {
  const pose = frame && frame.getViewerPose(renderer.xr.getReferenceSpace());
  return !!(pose && pose.views[0] && pose.views[0].camera && window.XRWebGLBinding && window.MediaRecorder);
}
function startARRec() {
  const gl = renderer.getContext(), W = 720, H = Math.round(720 * innerHeight / innerWidth / 2) * 2;
  const rt = new THREE.WebGLRenderTarget(W, H, { colorSpace: THREE.SRGBColorSpace, samples: 0 });
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const camTex = new THREE.Texture();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { t: { value: camTex } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0); }',
  }));
  bg.frustumCulled = false;
  const bgScene = new THREE.Scene(); bgScene.add(bg);
  const cam = new THREE.PerspectiveCamera(); cam.matrixAutoUpdate = false;
  const cv2 = document.createElement('canvas'); cv2.width = W; cv2.height = H;
  const cx = cv2.getContext('2d'), img = cx.createImageData(W, H), px = new Uint8Array(W * H * 4);
  // the message's sound goes into the recording as well as out of the speaker
  audioCtx = audioCtx || new AudioContext();
  let src = mediaSrc.get(video); if (!src) { src = audioCtx.createMediaElementSource(video); src.connect(audioCtx.destination); mediaSrc.set(video, src); }
  const dest = audioCtx.createMediaStreamDestination(); src.connect(dest);
  // the saved clip sits in the card's frame, like a printed photo of the moment
  const FW = 720, FH = 1200, fout = document.createElement('canvas'); fout.width = FW; fout.height = FH;
  const fctx = fout.getContext('2d'), layer = document.createElement('canvas'); layer.width = FW; layer.height = FH;
  const FL = drawFrame(layer.getContext('2d'), FW, FH, frameKey(), cardTitle(), cardFrom());
  const stream = new MediaStream([...fout.captureStream(30).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const type = ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
  const mr = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 5e6 } : {}), chunks = [];
  mr.ondataavailable = e => e.data.size && chunks.push(e.data);
  mr.onstop = () => {
    try { src.disconnect(dest); } catch {}
    arClip = new Blob(chunks, { type: mr.mimeType }); rt.dispose();
    $('recOk').hidden = false;
  };
  mr.start(500);
  arRec = { fctx, layer, FL, cv2, gl, W, H, rt, camTex, bgScene, cam, cx, img, px, mr, t0: performance.now(), last: 0, binding: new XRWebGLBinding(session, gl) };
  $('bRec').classList.add('on'); $('recOk').hidden = true; ov.classList.add('rec'); buzz(12);
}
function stopARRec() {
  if (!arRec) return;
  const r = arRec; arRec = null;
  if (r.mr.state !== 'inactive') r.mr.stop();
  $('bRec').classList.remove('on'); $('bRecT').textContent = 'Record this'; ov.classList.remove('rec'); buzz(12);
}
function arRecFrame(frame) {
  const r = arRec, now = performance.now();
  const secs = (now - r.t0) / 1000;
  $('bRecT').textContent = `Stop 0:${String(Math.floor(secs)).padStart(2, '0')}`;
  if (secs >= 30) return stopARRec();
  if (now - r.last < 31) return; r.last = now;
  const pose = frame.getViewerPose(renderer.xr.getReferenceSpace()), view = pose && pose.views[0];
  if (!view || !view.camera) return;
  const tex = r.binding.getCameraImage(view.camera); if (!tex) return;
  renderer.properties.get(r.camTex).__webglTexture = tex;
  const xc = renderer.xr.getCamera().cameras[0]; if (!xc) return;
  r.cam.matrixWorld.copy(xc.matrixWorld); r.cam.matrixWorldInverse.copy(xc.matrixWorldInverse);
  r.cam.projectionMatrix.copy(xc.projectionMatrix); r.cam.projectionMatrixInverse.copy(xc.projectionMatrixInverse);
  const prev = renderer.getRenderTarget(), ac = renderer.autoClear, rv = reticle.visible;
  renderer.xr.enabled = false; reticle.visible = false;
  renderer.setRenderTarget(r.rt); renderer.autoClear = false; renderer.clear();
  renderer.render(r.bgScene, r.cam); renderer.render(scene, r.cam);
  renderer.readRenderTargetPixels(r.rt, 0, 0, r.W, r.H, r.px);
  renderer.setRenderTarget(prev); renderer.autoClear = ac; renderer.xr.enabled = true; reticle.visible = rv;
  // WebGL rows run bottom-up; flip them as we copy
  const row = r.W * 4, d = r.img.data;
  for (let y = 0; y < r.H; y++) d.set(r.px.subarray((r.H - 1 - y) * row, (r.H - y) * row), y * row);
  r.cx.putImageData(r.img, 0, 0);
  r.fctx.drawImage(r.layer, 0, 0); drawPhoto(r.fctx, r.FL, r.cv2, r.W, r.H, 0.5, 0.55);
}
$('bRec').onclick = () => { if (arRec) return stopARRec(); startARRec(); playMessage(); };
$('recSave').onclick = () => { saveBlob(arClip, 'in-my-room'); $('recOk').hidden = true; };
$('recX').onclick = () => { $('recOk').hidden = true; };
function syncSound() { $('bSound').textContent = userMuted ? 'Sound on' : 'Sound off'; $('bUnmute').hidden = !(userMuted && phase === 'msg' && placed); }

let lastFrame = null, hitSide = [], roomBadT = 0;
const OKC = new THREE.Color(0x3DBE7A), BADC = new THREE.Color(0xF5476A), WAITC = new THREE.Color(0xFFFFFF);
// What we know about the room this session
const room = { depth: false, planes: false, floorY: null, ys: [], pick: null, stable: 0, n: 0, head: null, why: 'find', whyT: 0, okN: 0, spot: null, verdict: null, di: null, dbg: QS.get('debug') };
// Occlusion: shared by every material that should hide behind real things
const occU = { dTex: { value: null }, dOn: { value: 0 }, dM: { value: new THREE.Matrix4() }, scr: { value: new THREE.Vector2(1, 1) }, dSz: { value: new THREE.Vector2(1, 1) }, dVP: { value: new THREE.Matrix4() } };
// Planting (plant.js): each column of the picture is pushed back and down along the sender's
// camera line until its sole touches the floor. Same sums as warp() in plant.js.
const PLANT_GLSL = `uniform sampler2D plantTex; uniform vec3 camC; uniform vec3 pOff; uniform float kneeUv; uniform float plantOn;
  vec3 plantP(vec3 lp, vec2 uv){
    if (plantOn < 0.5) return lp;
    vec4 t = texture2D(plantTex, vec2(clamp(uv.x, 0.0, 1.0), 0.5));
    float h = t.r + t.g * (1.0 - smoothstep(t.b, t.b + kneeUv, uv.y));
    float s = camC.y / max(camC.y - h, 0.05 * camC.y);
    return camC + (lp + pOff - camC) * s - pOff;
  }`;
const VS_PERSON = PLANT_GLSL + '\n varying vec2 vUv; varying float vOccZ; varying vec3 vOccW; void main(){ vUv=uv; vec3 q = plantP(position, uv); vec4 mv = modelViewMatrix*vec4(q,1.0); vOccZ = -mv.z; vOccW = (modelMatrix*vec4(q,1.0)).xyz; gl_Position=projectionMatrix*mv; }';
const VS_OCC = 'varying vec2 vUv; varying float vOccZ; varying vec3 vOccW; void main(){ vUv=uv; vec4 mv = modelViewMatrix*vec4(position,1.0); vOccZ = -mv.z; vOccW = (modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*mv; }';
const OCC_DECL = 'varying vec3 vOccW; uniform sampler2D dTex; uniform float dOn; uniform mat4 dM; uniform mat4 dVP; uniform vec2 scr; uniform vec2 dSz;\n float occ1(vec2 q, float zz){ float real = texture2D(dTex, q).r; return real <= 0.0 ? 0.0 : smoothstep(0.3, 0.6, zz - real); }\n float occAI(vec2 q, float zz){ float real = texture2D(dTex, q).r; return real <= 0.0 ? 0.0 : smoothstep(0.25, 0.55, zz - real); }\n float occAmt(float zz){ if (dOn < 0.5) return 0.0;\n  if (dOn > 1.5) { vec4 c = dVP * vec4(vOccW, 1.0); if (c.w <= 0.0) return 0.0; vec2 du = c.xy / c.w * 0.5 + 0.5; if (du.x < 0.0 || du.y < 0.0 || du.x > 1.0 || du.y > 1.0) return 0.0; du.y = 1.0 - du.y;\n   vec2 p = du * dSz - 0.5, f = fract(p), b = (floor(p) + 0.5) / dSz, s = 1.0 / dSz; float z2 = c.w;\n   return mix(mix(occAI(b, z2), occAI(b + vec2(s.x, 0.0), z2), f.x), mix(occAI(b + vec2(0.0, s.y), z2), occAI(b + s, z2), f.x), f.y); }\n  vec2 nv = vec2(gl_FragCoord.x / scr.x, 1.0 - gl_FragCoord.y / scr.y); vec2 du = (dM * vec4(nv, 0.0, 1.0)).xy; if (du.x < 0.0 || du.y < 0.0 || du.x > 1.0 || du.y > 1.0) return 0.0;\n  vec2 p = du * dSz - 0.5, f = fract(p), b = (floor(p) + 0.5) / dSz, s = 1.0 / dSz;\n  return mix(mix(occ1(b, zz), occ1(b + vec2(s.x, 0.0), zz), f.x), mix(occ1(b + vec2(0.0, s.y), zz), occ1(b + s, zz), f.x), f.y); }\n';

function occlude(m) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, occU);
    sh.vertexShader = 'varying float vOccZ; varying vec3 vOccW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vOccZ = -mvPosition.z; vOccW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying float vOccZ;\n' + sh.fragmentShader.replace('void main() {', OCC_DECL + 'void main() {').replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a *= 1.0 - occAmt(vOccZ); if (gl_FragColor.a < 0.01) discard;');
  };
  m.needsUpdate = true; return m;
}
let dBuf = null;
// The depth camera, once per frame: a texture for hiding them, and a lookup for checking spots
function readDepth(frame, view) {
  room.di = null;
  if (!room.depth || !view) return;
  let di; try { di = frame.getDepthInformation(view); } catch (e) { room.depth = false; console.warn('depth', e); return; }
  if (!di || !di.width) return;
  room.di = di;
  const w = di.width, h = di.height, n = w * h, k = di.rawValueToMeters;
  if (!dBuf || dBuf.length !== n) { dBuf = new Float32Array(n); occU.dTex.value = new THREE.DataTexture(dBuf, w, h, THREE.RedFormat, THREE.FloatType); occU.dTex.value.magFilter = occU.dTex.value.minFilter = THREE.NearestFilter; occU.dSz.value.set(w, h); }
  const src = session.depthDataFormat === 'float32' ? new Float32Array(di.data) : new Uint16Array(di.data);
  for (let i = 0; i < n; i++) dBuf[i] = src[i] * k;
  occU.dTex.value.needsUpdate = true;
  occU.dM.value.fromArray(di.normDepthBufferFromNormView.matrix);
  const vpt = renderer.xr.getCamera().cameras[0]; if (vpt && vpt.viewport) occU.scr.value.set(vpt.viewport.z, vpt.viewport.w);
  occU.dOn.value = placed && QS.get('occ') !== '0' ? 1 : 0;
}
const _v = new THREE.Vector4(), _V = new THREE.Matrix4(), _P = new THREE.Matrix4();
function depthSamples(view, pts) {
  if (!room.di || !view) return null;
  _V.fromArray(view.transform.inverse.matrix); _P.fromArray(view.projectionMatrix);
  return pts.map(p => {
    _v.set(p.x, p.y, p.z, 1).applyMatrix4(_V); const exp = -_v.z; if (exp <= 0.05) return null;
    _v.applyMatrix4(_P); const x = (_v.x / _v.w + 1) / 2, y = (1 - _v.y / _v.w) / 2;
    if (x < 0.02 || x > 0.98 || y < 0.02 || y > 0.98) return null;
    let real = 0; try { real = room.di.getDepthInMeters(x, y); } catch { return null; }
    return { exp, real, w: p.w, hi: p.hi };
  });
}
function inFloorPlane(frame, ref, spot) {
  if (!room.planes || !frame.detectedPlanes) return null;
  for (const pl of frame.detectedPlanes) {
    const p = frame.getPose(pl.planeSpace, ref); if (!p || Math.abs(p.transform.position.y - spot.y) > 0.06) continue;
    const m = new THREE.Matrix4().fromArray(p.transform.matrix), poly = pl.polygon.map(q => { const v = new THREE.Vector3(q.x, q.y, q.z).applyMatrix4(m); return { x: v.x, z: v.z }; });
    let all = true; for (let a2 = 0; a2 < 8 && all; a2++) { const an = a2 * Math.PI / 4; if (!inPoly(spot.x + Math.cos(an) * 0.2, spot.z + Math.sin(an) * 0.2, poly)) all = false; }
    if (all) return true;
  }
  return false;
}
function setWhy(w, t) {
  // hold each message at least 0.9s so it doesn't flicker
  if (w === room.why || (t - room.whyT < 0.9 && room.why !== 'find')) return;
  room.why = w; room.whyT = t; tip.textContent = SAY[w] || SAY.find;
}
function dbg(txt) { if (!room.dbg) return; let d = $('arDbg'); if (!d) { d = document.createElement('pre'); d.id = 'arDbg'; d.style.cssText = 'position:absolute;left:8px;bottom:calc(150px + env(safe-area-inset-bottom));margin:0;padding:6px 8px;background:rgba(0,0,0,.6);color:#fff;font:11px/1.35 monospace;border-radius:8px;pointer-events:none;z-index:9'; ov.appendChild(d); } d.textContent = txt; }
const camPos = new THREE.Vector3(), wp = new THREE.Vector3();
const floorP = new THREE.Vector3(); let floorLast = null, floorSteady = 0, autoPlace = true;
function polyArea(poly) { let s = 0; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) s += (poly[j].x + poly[i].x) * (poly[j].z - poly[i].z); return Math.abs(s / 2); }
const _q = new THREE.Quaternion(), _f = new THREE.Vector3();
function placingTick(t, frame, ref, vpose, view) {
  if (!vpose) return;
  const cam = vpose.transform.position, o = vpose.transform.orientation;
  // 1. learn the floor from every glimpse: the rays, and the plane shapes the phone has found
  const add = y => { if (cam.y - y > 0.6) { room.ys.push(y); if (room.ys.length > 240) room.ys.shift(); } };
  for (const src of [hitSrc, ...hitSide]) {
    const h = frame.getHitTestResults(src); if (!h.length) continue;
    const p = h[0].getPose(ref); if (!p) continue;
    const m = new THREE.Matrix4().fromArray(p.transform.matrix);
    if (new THREE.Vector3(0, 1, 0).applyMatrix4(new THREE.Matrix4().extractRotation(m)).y > 0.9) add(p.transform.position.y);
  }
  if (room.planes && frame.detectedPlanes && (room.n++ % 10 === 0)) for (const pl of frame.detectedPlanes) {
    if (!/horizontal/i.test(pl.orientation)) continue;
    const p = frame.getPose(pl.planeSpace, ref); if (!p) continue;
    if (polyArea(pl.polygon) > 0.2) add(p.transform.position.y);
  }
  room.floorY = floorFrom(room.ys);
  // 2. which way you're facing, flat along the floor
  _f.set(0, 0, -1).applyQuaternion(_q.set(o.x, o.y, o.z, o.w)); _f.y = 0;
  if (_f.length() > 0.25) room.head = _f.clone().normalize();
  if (room.floorY == null || !room.head) {
    reticle.visible = false; $('tilt').hidden = false; setWhy('tilt', t); room.verdict = null;
    if (!searchT) searchT = t; else if (t - searchT > 10) $('bAnyway').hidden = false;
    if (searchT && t - searchT > 14 && WINAUTO()) return;
    dbg(`depth ${room.depth ? 'yes' : 'no'}  planes ${room.planes ? 'yes' : 'no'}\nfloor not seen yet (${room.ys.length} glimpses)`);
    return;
  }
  searchT = 0; $('tilt').hidden = true;
  // 3. pick a clear spot where you're looking (checked a few times a second)
  if (room.n % 3 === 0 || !room.pick) {
    let tried = 0, unseen = 0;
    const test = spot => { const v = judgeSpot({ spot, upY: 1, cam, floorY: room.floorY, samples: depthSamples(view, bodyPoints(spot, cam, st.height)), inPlane: room.di ? null : inFloorPlane(frame, ref, spot) }); tried++; if (v.why === 'unseen') unseen++; return v; };
    const pick = chooseSpot(cam, room.head, room.floorY, test);
    if (pick && room.pick && Math.hypot(pick.spot.x - room.pick.spot.x, pick.spot.z - room.pick.spot.z) < 0.2) room.stable += 3; else room.stable = 0;
    room.pick = pick; room.verdict = pick ? pick.v : { ok: false, why: tried && unseen === tried ? 'unseen' : 'noroom' };
  }
  room.n++;
  const pick = room.pick, sp = pick ? pick.spot : { x: cam.x + room.head.x * 1.8, y: room.floorY, z: cam.z + room.head.z * 1.8 };
  // the ring glides to the spot rather than jumping
  if (!room.ring) room.ring = new THREE.Vector3(sp.x, sp.y, sp.z); else room.ring.lerp(new THREE.Vector3(sp.x, sp.y, sp.z), 0.2);
  reticle.matrix.makeTranslation(room.ring.x, room.ring.y, room.ring.z); reticle.visible = true;
  reticle.material.color.copy(pick ? (room.stable > 9 ? OKC : WAITC) : BADC);
  setWhy(pick ? (room.stable > 9 ? (autoPlace ? 'ok' : 'tapok') : 'look') : (room.verdict && room.verdict.why === 'unseen' ? 'unseen' : 'noroom'), t);
  if (!pick) { if (!roomBadT) roomBadT = t; else if (t - roomBadT > 4) $('bAnyway').hidden = false; if (roomBadT && t - roomBadT > 9 && WINAUTO()) return; } else roomBadT = 0;
  // 4. like Apple's and Google's viewers: once the spot is steady, they just appear there
  if (autoPlace && pick && room.stable > 24) { room.stable = 0; reticle.matrix.makeTranslation(sp.x, sp.y, sp.z); place(true); }
  dbg(`depth ${room.depth ? (room.di ? room.di.width + 'x' + room.di.height : 'waiting') : 'no'}  planes ${room.planes ? 'yes' : 'no'}\nfloor ${room.floorY.toFixed(2)} (${room.ys.length})  phone ${(cam.y - room.floorY).toFixed(2)} above\n${pick ? `spot ${pick.D}m ahead, ${pick.L}m side  blocked ${pick.v.blocked == null ? '-' : Math.round(pick.v.blocked * 100) + '%'}` : 'no clear spot ahead'}  steady ${room.stable}`);
}
function WINAUTO() { if (QS.get('nowin') || G.on || !video || !session || WINNEXT) return false; WINNEXT = true; session.end(); return true; }
function render(t, frame) {
  t /= 1000;
  const ref = renderer.xr.getReferenceSpace(), vpose = frame && ref ? frame.getViewerPose(ref) : null, view = vpose && vpose.views[0];
  if (frame) { readDepth(frame, view); room.view = view; }
  if (frame && hitSrc && !placed) placingTick(t, frame, ref, vpose, view);
  if (placed && G.on) {
    if (frame && view) meterTick(frame, view);
    realTick();
    groupTick(t, renderer.xr.isPresenting ? renderer.xr.getCamera() : camera);
    if (frame && view) aiRoomTick(frame, view);
  }
  else if (placed) {
    // match the cut-out to the current video frame
    if (phase === 'msg') {
      if (video.currentTime < trim.tin - 0.2) video.currentTime = trim.tin;
      if (video.currentTime >= trim.tout - 0.03 || video.ended) startIdle();
    } else idleTick(t);
    // breathing: a very slow, tiny rise and fall (about 0.4%), from the feet up
    { const k = personPivot.scale.x, br = phase === 'idle' ? 1 + 0.004 * Math.sin(t * 2 * Math.PI / 4.3) : 1; personPivot.scale.y = k * br; }
    updateTwin(t, renderer.xr.isPresenting ? renderer.xr.getCamera() : camera);
    // match the person to the room: the room light's colour (white balance) and the
    // brightness setting, eased so it never flickers
    if (frame && view) meterTick(frame, view);
    if (person.material.uniforms.grain) { person.material.uniforms.grain.value += (grainAmt() - person.material.uniforms.grain.value) * 0.05; person.material.uniforms.gt.value = t % 97; }
    plantTick(performance.now());
    realTick();
    if (frame && view) aiRoomTick(frame, view);
    spatialTick(renderer.xr.isPresenting ? renderer.xr.getCamera() : camera);
  }
  if (placed) {
    // after the message has played once, point them at the envelope
    if (envelope && !giftOpen && !hinted && envelope.userData.landed && performance.now() / 1000 - envelope.userData.landed > 0.7) {
      hinted = true; envelope.userData.nudge = performance.now() / 1000; tip.parentElement.style.display = 'none'; $('ov').classList.add('nudging'); buzz([14, 60, 14]);
    }
    if (video) lastVT = video.currentTime;
  }
  renderer.render(scene, camera);
  if (WIN.on && WIN.after) { try { WIN.after(renderer.domElement); } catch {} }   // trial D: the stage copies the cut-out onto its own 3D card
  if (frame) {
    if (bRecShown === null) { bRecShown = !G.on && arRecSupported(frame); $('bRec').hidden = !bRecShown; }
    if (arRec) arRecFrame(frame);
  }
}
let bRecShown = null;

// ---------- group cards ----------
// Like Tribute and VidDay, but in the room: the organiser invites people with a link, each
// films their own part on their own phone, and the card plays them one after another. While
// one person speaks the others stand quietly (a loop of their last moments), so nobody talks
// over anyone, and each voice comes from where that person stands.
const APP_URL = location.origin + location.pathname;
const API = (p, o) => fetch(CUTOUT_SERVER + p, o).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'server ' + r.status); return j; });
const esc = t => String(t || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const whoName = () => $('who').value.trim() || (G.card && G.card.who) || '';
// frame: how the sender sits in the card (move and zoom). call: the front's words when they changed them, as 'front:…' (the server
// has no field of its own for them yet)
const cardBody = () => ({ occ: st.occ, who: $('who').value.trim(), from: $('fname').value.trim(), frame: (st.framing ? `|${Math.round(st.framing.dx * 100)},${Math.round(st.framing.dy * 100)},${Math.round(st.framing.s * 100)}` : ''), gift: st.gift, note: $('gnote').value.trim(), phone: $('fphone').value.trim(), call: st.words ? 'front:' + st.words : '', amt: st.amt });
const myPart = () => ({ name: $('fname').value.trim(), job: bg.id, height: st.height, tin: trim.tin, tout: trim.tout, dur: video ? video.dur : trim.tout, ...(st.lit ? { lit: st.lit } : {}) });
let grpPoll = 0, grpTok = 0;

function grpScreen(id) {
  clearInterval(grpPoll); grpPoll = 0;
  if (id === 's-grp') { drawGroup(); grpRefresh(); grpPoll = setInterval(grpRefresh, 5000); }
  if (id === 's-go') grpRow();
}
function grpRow() {
  const n = G.parts.length;
  $('ggrp').classList.toggle('on', n > 1);
  $('grpT').textContent = n > 1 ? `${n} people in it` : 'Add more people';
  $('grpS').textContent = n > 1 ? G.parts.map(p => p.name || 'Someone').join(', ') : 'Share a link so friends can record their bit';
}
$('ggrp').onclick = () => { buzz(6); go('s-grp'); };
async function grpRefresh() {
  if (!G.id) return;
  const tok = ++grpTok;
  try { const g = await API('/group/' + G.id); if (tok !== grpTok) return; G.card = g; G.parts = g.parts; drawGroup(); grpRow(); } catch (e) { console.warn(e); }
}
function drawGroup() {
  const who = $('who').value.trim();
  $('grS').textContent = `Everyone records their own bit from a link. You'll all stand together in ${who ? who + '’s' : 'their'} room and take turns, in this order.`;
  const me = $('fname').value.trim() || 'You';
  const parts = G.id ? G.parts : [{ pid: 'me', name: me, status: bg.state === 'done' ? 'done' : 'working' }];
  const st8 = p => p.status === 'done' ? ['ok', 'Ready'] : p.status === 'failed' ? ['bad', 'Couldn’t finish their video'] : ['', 'Getting ready'];
  const GRIP = '<svg viewBox="0 0 24 24"><path d="M5 9h14M5 15h14"/></svg>', X = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  $('glist').innerHTML = parts.map((p, i) => {
    const mine = p.pid === G.mine || p.pid === 'me', [c, t] = st8(p);
    const av = mine && coverURL ? ` style="background-image:url(${coverURL})"` : '';
    return `<li data-pid="${esc(p.pid)}"><span class="gn">${i + 1}</span><span class="gav"${av}>${av ? '' : esc((p.name || '?')[0].toUpperCase())}</span><span class="gtx"><b>${esc(mine ? (p.name || me) + ' (you)' : p.name || 'Someone')}</b><span class="${c}">${mine && p.status !== 'done' ? 'Your part' : t}</span></span>${parts.length > 1 ? `<button class="ggrip" aria-label="Drag to change the order">${GRIP}</button>` : ''}${mine ? '' : `<button class="gx" data-rm="${esc(p.pid)}" aria-label="Take ${esc(p.name)} out">${X}</button>`}</li>`;
  }).join('') + (parts.length < 2 ? `<li class="empty">Friends you invite appear here</li>` : '');
  const left = 6 - parts.length;
  $('gLeft').textContent = left > 0 ? `Up to 6 people. ${left} more can join.` : 'That’s the most for one moment.';
  $('gInvite').disabled = left <= 0;
  $('gInvT').textContent = G.id ? 'Invite more people' : 'Invite people';
}
$('glist').addEventListener('click', async e => {
  const b = e.target.closest('[data-rm]'); if (!b || !G.key) return;
  buzz(8); G.parts = G.parts.filter(p => p.pid !== b.dataset.rm); drawGroup(); grpRow();
  try { await API(`/group/${G.id}/edit?key=${G.key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ remove: b.dataset.rm }) }); } catch (err) { $('msg3').textContent = 'Couldn’t take them out. Try again.'; grpRefresh(); }
});
// drag the two-line handle to change who speaks when
{
  let dr = null;
  $('glist').addEventListener('pointerdown', e => {
    const h = e.target.closest('.ggrip'); if (!h || !G.key) return;
    const li = h.closest('li'); e.preventDefault(); li.setPointerCapture(e.pointerId);
    dr = { li, y0: e.clientY, h: li.offsetHeight + 10 }; li.classList.add('drag'); buzz(6);
  });
  $('glist').addEventListener('pointermove', e => {
    if (!dr) return; let dy = e.clientY - dr.y0;
    const li = dr.li, prev = li.previousElementSibling, next = li.nextElementSibling;
    if (dy < -dr.h / 2 && prev && !prev.classList.contains('empty')) { li.parentNode.insertBefore(li, prev); dr.y0 -= dr.h; dy += dr.h; buzz(4); }
    else if (dy > dr.h / 2 && next && !next.classList.contains('empty')) { li.parentNode.insertBefore(next, li); dr.y0 += dr.h; dy -= dr.h; buzz(4); }
    li.style.transform = `translateY(${dy}px)`;
  });
  const end = async () => {
    if (!dr) return; const li = dr.li; dr = null; li.classList.remove('drag'); li.style.transform = '';
    const order = [...$('glist').querySelectorAll('li[data-pid]')].map(x => x.dataset.pid);
    $('glist').querySelectorAll('.gn').forEach((n, i) => n.textContent = i + 1);
    G.parts.sort((a, b) => order.indexOf(a.pid) - order.indexOf(b.pid)); grpRow();
    try { await API(`/group/${G.id}/edit?key=${G.key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order }) }); } catch (err) { console.warn(err); }
  };
  $('glist').addEventListener('pointerup', end); $('glist').addEventListener('pointercancel', end);
}
// make the group on the server the first time someone is invited
async function ensureGroup() {
  if (G.id) { await syncGroup(); return true; }
  if (!bg.id && bg.state !== 'fail') { const b = $('gInvite'), t = b.textContent; b.textContent = 'Uploading your part…'; await new Promise(r => { let n = 0; const i = setInterval(() => { if (bg.id || bg.state === 'fail' || ++n > 80) { clearInterval(i); r(); } }, 300); }); b.textContent = t; }
  if (!bg.id) { $('msg3').textContent = bg.state === 'fail' ? 'Inviting needs the full-quality version of your part, and that didn’t work this time. Try recording again.' : 'One moment, your part is still uploading.'; return false; }
  const r = await API('/group', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...cardBody(), part: myPart() }) });
  G.id = r.id; G.key = r.key; G.mine = r.pid;
  try { sessionStorage.setItem('arcard-group', JSON.stringify({ id: G.id, key: G.key, mine: G.mine })); } catch {}
  putCover();
  await grpRefresh();
  return true;
}
async function syncGroup() {
  if (!G.key) return;
  const body = { card: cardBody() };
  if (G.mine && bg.id) body.part = { pid: G.mine, ...myPart() };
  try { await API(`/group/${G.id}/edit?key=${G.key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch (e) { console.warn(e); }
}
async function putCover() {
  if (!G.key || !coverURL) return;
  try { const b = await (await fetch(coverURL)).blob(); await fetch(`${CUTOUT_SERVER}/group/${G.id}/cover?key=${G.key}`, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: b }); } catch (e) { console.warn(e); }
}
window.onBgId = () => { if ($('s-grp').classList.contains('on')) { $('msg3').textContent = ''; drawGroup(); } };
$('gInvite').onclick = async () => {
  if (!$('fname').value.trim()) { afterSign = () => { go('s-grp'); $('gInvite').click(); }; go('s-go'); $('tsheet').hidden = false; setTimeout(() => $('fname').focus(), 350); return; }
  $('msg3').textContent = ''; buzz(8);
  const b = $('gInvite'); b.disabled = true;
  try {
    if (!(await ensureGroup())) return;
    const who = $('who').value.trim(), me = $('fname').value.trim();
    const url = `${APP_URL}?join=${G.id}`;
    const text = `I'm putting together a moment${who ? ' for ' + who : ''}. Record a quick message and we'll all turn up together in ${who ? who + '’s' : 'their'} room.`;
    try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(url); $('msg3').textContent = 'Link copied. Paste it into WhatsApp.'; } }
    catch (e) { if (!e || e.name !== 'AbortError') { try { await navigator.clipboard.writeText(url); $('msg3').textContent = 'Link copied. Paste it into WhatsApp.'; } catch {} } }
    drawGroup();
  } catch (e) { console.error(e); $('msg3').textContent = 'Couldn’t make the invite link. Check your signal and try again.'; }
  finally { b.disabled = G.parts.length >= 6; }
};
async function sendLink() {
  if (!bg.id && bg.state === 'run') {
    const sb = $('send'), t = sb.textContent; sb.disabled = true; sb.textContent = 'Uploading…';
    await new Promise(r => { let n = 0; const i = setInterval(() => { if (bg.id || bg.state !== 'run' || ++n > 100) { clearInterval(i); r(); } }, 300); });
    sb.disabled = false; sb.textContent = t;
  }
  if (!bg.id) return false;
  if (!G.id || !G.key) {
    const r = await API('/group', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...cardBody(), part: myPart() }) });
    G.id = r.id; G.key = r.key; G.mine = r.pid;
  } else await syncGroup();
  putCover();
  const me = $('fname').value.trim();
  // the chat words from the walkthrough's Sent screen (no floor any more: it plays in a frame)
  const hh = { mothersday: 'Happy Mother’s Day', fathersday: 'Happy Father’s Day', anniversary: 'Happy anniversary', getwell: 'Get well soon', bigbirthday: 'Happy birthday', toughweek: 'Thinking of you', treat: 'A little treat for you' }[st.occ] || h;
  const text = `${hh}${who ? ' ' + who : ''}! Open this when you have a minute x`;
  const url = `${APP_URL}?card=${G.id}`; buzz(10);
  await shareOut(text, url);
  return true;
}
async function sendGroup() {
  await syncGroup(); putCover();
  const who = $('who').value.trim(), me = $('fname').value.trim(), h = HEAD[st.occ] || 'Hello';
  const others = Math.max(0, G.parts.length - 1), text = `${me || 'Someone'}${others ? ` and ${others} other${others > 1 ? 's' : ''}` : ''} sent you a ${FILM_W[st.occ] ? FILM_W[st.occ].trim() + ' ' : ''}message to say it in person. Open it when you've got a bit of floor space.`;
  const url = `${APP_URL}?card=${G.id}`; buzz(10);
  try { await shareOut(text, url); } catch (e) { if (!e || e.name !== 'AbortError') console.warn(e); }
}
function groupNames(me) {
  const ns = (G.on && G.mem.length ? G.mem.map(m => m.name) : G.parts.map(p => p.name)).map((n, i) => n || (i ? 'a friend' : me || 'someone')).filter(Boolean);
  if (!ns.length) return me || 'them';
  return ns.length === 1 ? ns[0] : ns.slice(0, -1).join(', ') + ' and ' + ns[ns.length - 1];
}

// ---- in the room ----
const memCache = {};
async function loadMember(p) {
  let m = memCache[p.pid];
  if (!m || m.url !== p.url) {
    const blob = await (await fetch(p.url)).blob();
    const v = document.createElement('video');
    Object.assign(v, { src: URL.createObjectURL(blob), muted: true, playsInline: true, preload: 'auto' }); v.setAttribute('playsinline', '');
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('video')); });
    m = { pid: p.pid, url: p.url, v, blob, box: null };
  }
  Object.assign(m, { name: p.name, height: p.height, lit: Array.isArray(p.lit) && p.lit.length === 3 ? p.lit : null, tin: p.tin, tout: Math.min(p.tout, isFinite(m.v.duration) ? m.v.duration : p.tout) });
  if (!m.box || m.boxFor !== m.tin + ':' + m.tout) { m.box = await measureAlpha(m.v, m.tin, m.tout); m.boxFor = m.tin + ':' + m.tout; }
  m.ia = Math.max(m.tin, m.tout - 2.5); m.ib = m.tout - 0.05;
  memCache[p.pid] = m; return m;
}
// where the person is in their cut-out: top of the head, feet and middle, from the see-through parts
async function measureAlpha(v, tin, tout) {
  const W = 96, H = Math.round(96 * v.videoHeight / v.videoWidth), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }), tops = [], bots = [], cxs = [];
  for (let i = 0; i < 6; i++) {
    v.currentTime = tin + (tout - tin) * (i + 0.5) / 6;
    await new Promise(r => { const f = () => { v.removeEventListener('seeked', f); r(); }; v.addEventListener('seeked', f); setTimeout(r, 1500); });
    g.clearRect(0, 0, W, H); g.drawImage(v, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data; let top = -1, bot = -1, sx = 0, n = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 128) { if (top < 0) top = y; bot = y; sx += x; n++; }
    if (n > 30) { tops.push(top / H); bots.push((bot + 1) / H); cxs.push(sx / n / W); }
  }
  const med = a => a.sort((x, y) => x - y)[a.length >> 1];
  return tops.length ? { top: med(tops), bot: med(bots), cx: med(cxs) } : { top: 0.05, bot: 0.97, cx: 0.5 };
}
async function groupPrep(btn) {
  const label = btn.textContent; btn.disabled = true; btn.textContent = 'Getting everyone ready…';
  try {
    await syncGroup(); await grpRefresh();
    const done = G.parts.filter(p => p.status === 'done' && p.url);
    if (done.length < 2) { G.on = false; return true; }   // just you so far: the normal preview
    G.mem = await Promise.all(done.map(loadMember)); G.on = true; return true;
  } catch (e) { console.error(e); G.on = false; return true; }
  finally { btn.disabled = false; btn.textContent = label; }
}
let listener = null;
function groupUnlock() {
  try { if (!listener) { listener = new THREE.AudioListener(); } listener.context.resume(); } catch {}
  for (const m of G.mem) m.v.play().then(() => m.v.pause()).catch(() => {});
}
// A group gets the same look as one person: each of them lit by the room (with their own
// sender light evened out), every sole planted on the floor, one soft shadow pass round all their
// feet, their voices at the same loudness from where each stands. ?groupfull=0 = the old simple view.
function buildGroup() {
  if (QS.get('groupfull') === '0') return buildGroupSimple();
  if (!listener) try { listener = new THREE.AudioListener(); } catch {}
  if (listener && listener.parent !== camera) camera.add(listener);
  const n = G.mem.length, gap = n > 4 ? 0.62 : 0.7;
  G.mem.forEach((m, i) => {
    const vt = new THREE.VideoTexture(m.v); vt.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.ShaderMaterial({ uniforms: personUniforms(vt, null, m.v.videoWidth, m.v.videoHeight), vertexShader: VS_PERSON, fragmentShader: personFS(),
      transparent: true, depthWrite: false, side: THREE.DoubleSide, defines: { ALPHA: '' } });
    const b = m.box, H = m.height / Math.max(0.2, b.bot - b.top), W = H * m.v.videoWidth / m.v.videoHeight;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H, 64, 96), mat); mesh.frustumCulled = false;
    mesh.position.set((0.5 - b.cx) * W, H / 2 - (1 - b.bot) * H, 0); mesh.renderOrder = 2;
    // a gentle curve: the ends come a little forward, like people standing round you
    const x = (i - (n - 1) / 2) * gap, z = 0.28 * x * x;
    const pv = new THREE.Group(); pv.position.set(x, QS.get('plant') === '0' ? -0.012 : 0, z); pv.add(mesh); propsRoot.add(pv);
    m.plant = plantState(); plantSetup(vt, null, 'alpha', W, H, 1 - b.bot, mesh.position, mat.uniforms, m.plant);
    if (listener && !m.pa) { try { m.pa = new THREE.PositionalAudio(listener); m.pa.setMediaElementSource(m.v); m.pa.setRefDistance(1.2); m.pa.setRolloffFactor(0.6); m.v.muted = false; } catch (e) { m.pa = null; } }
    if (m.pa) { m.pa.position.set(0, m.height * 0.93, 0); pv.add(m.pa); }
    if (m.lv == null && m.blob) { m.lv = 1; groupVoiceLevel(m); }
    m.pivot = pv; m.mesh = mesh;
  });
  const hs = G.mem.reduce((a, m) => a + m.height, 0) / Math.max(1, n) / 1.7, fg = new THREE.PlaneGeometry(gap * n + 3, 4); fg.rotateX(-Math.PI / 2); fg.translate(0, 0, 0.6);
  footShadow = makeFloorPass(fg, hs); world.add(footShadow); arSh = [footShadow];
  G.k = 0;
}
async function groupVoiceLevel(m) {
  try { const ac = new OfflineAudioContext(1, 1, 16000), buf = await ac.decodeAudioData(await m.blob.arrayBuffer()); m.lv = voiceGain(buf.getChannelData(0), buf.sampleRate); if (G.on) groupVol(); }
  catch (e) { m.lv = 1; }
}
// each person's look follows the room, like one person's (applyReal), with their own sender light
function groupLook(t) {
  const g = grainAmt();
  for (const m of G.mem) {
    const u = m.mesh && m.mesh.material.uniforms; if (!u || !u.shR) continue;
    u.grain.value += (g - u.grain.value) * 0.05; u.gt.value = t % 97;
    if (RELIGHT && real.shR) {
      const lit = m.lit || [1, 1, 1];
      for (let i = 0; i < 9; i++) { u.shR.value[i].set(real.shR[i * 3], real.shR[i * 3 + 1], real.shR[i * 3 + 2]); u.shS.value[i].set(SENDER[i * 3] / lit[0], SENDER[i * 3 + 1] / lit[1], SENDER[i * 3 + 2] / lit[2]); }
      u.kDir.value.fromArray(real.kDir); u.kCol.value.fromArray(real.kCol); u.rlOn.value = 1;
      m.mesh.updateMatrixWorld(); _m4.extractRotation(m.mesh.matrixWorld); u.pRot.value.setFromMatrix4(_m4);
      u.tint.value.setScalar(real.kx);
    } else u.tint.value.lerp(lightTarget(), 0.06);
  }
}
function buildGroupSimple() {
  if (!listener) try { listener = new THREE.AudioListener(); } catch {}
  if (listener && listener.parent !== camera) camera.add(listener);
  const n = G.mem.length, gap = n > 4 ? 0.62 : 0.7;
  G.mem.forEach((m, i) => {
    const vt = new THREE.VideoTexture(m.v); vt.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: vt }, tint: { value: new THREE.Vector3(1, 1, 1) }, ...occU },
      vertexShader: VS_OCC,
      fragmentShader: `uniform sampler2D map; uniform vec3 tint; varying vec2 vUv; varying float vOccZ;
        ${OCC_DECL}
        void main(){ vec4 t0 = texture2D(map, vUv); float a = smoothstep(0.06, 0.94, t0.a) * (1.0 - occAmt(vOccZ)); if (a < 0.02) discard;
          vec3 c0 = sRGBTransferEOTF(vec4(t0.rgb, 1.0)).rgb; gl_FragColor = vec4(c0 * tint, a);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
    });
    const b = m.box, H = m.height / Math.max(0.2, b.bot - b.top), W = H * m.v.videoWidth / m.v.videoHeight;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H), mat);
    mesh.position.set((0.5 - b.cx) * W, H / 2 - (1 - b.bot) * H, 0); mesh.renderOrder = 2;
    // a gentle curve: the ends come a little forward, like people standing round you
    const x = (i - (n - 1) / 2) * gap, z = 0.28 * x * x;
    const pv = new THREE.Group(); pv.position.set(x, 0, z); pv.add(mesh); propsRoot.add(pv);
    const sc = document.createElement('canvas'); sc.width = sc.height = 64;
    const sx = sc.getContext('2d'), gr = sx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); sx.fillStyle = gr; sx.fillRect(0, 0, 64, 64);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.6 * m.height / 1.7 + 0.15, 0.36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }));
    sh.position.set(x, 0.003, z); propsRoot.add(sh);
    if (m.pa) { m.pa.disconnect && 0; }
    if (listener && !m.pa) { try { m.pa = new THREE.PositionalAudio(listener); m.pa.setMediaElementSource(m.v); m.pa.setRefDistance(1.2); m.pa.setRolloffFactor(0.6); m.v.muted = false; } catch (e) { m.pa = null; } }
    if (m.pa) pv.add(m.pa);
    m.pivot = pv; m.mesh = mesh;
  });
  G.k = 0;
}
// sound: through the positional audio when we have it, otherwise the video's own sound
function memVol(m, on) { const lv = m.lv || 1; if (m.pa) { m.pa.setVolume(on ? lv : 0); m.v.muted = false; } else { m.v.muted = !on; m.v.volume = Math.min(1, lv); } }
function groupVol() { G.mem.forEach((m, i) => memVol(m, phase === 'msg' && i === G.k && !userMuted)); }
function groupPlay() {
  phase = 'msg'; G.k = 0; ov.classList.add('playing'); $('more').hidden = true; $('bMore').setAttribute('aria-expanded', false);
  if (envelope && !giftOpen) envelope.visible = false;
  try { listener && listener.context.resume(); } catch {}
  G.mem.forEach((m, i) => { m.v.currentTime = i === 0 ? m.tin : m.ia; m.v.play().catch(() => { userMuted = true; m.v.muted = true; m.v.play().catch(() => {}); syncSound(); }); });
  groupVol();
}
function groupNext() {
  G.k++;
  const m = G.mem[G.k];
  if (!m) return startIdle();
  m.v.currentTime = m.tin; if (m.v.paused) m.v.play().catch(() => {});
  groupVol();
}
function groupEnd() {
  phase = 'idle'; ov.classList.remove('playing'); $('bUnmute').hidden = true; groupVol();
  if (envelope && !WIN.on && !envelope.visible && !giftOpen) setTimeout(() => { if (phase === 'idle' && envelope && !envelope.visible) envelope.userData.drop(); }, 600);
}
const gPos = new THREE.Vector3();
function groupTick(t, cam) {
  cam.getWorldPosition(camPos);
  G.mem.forEach((m, i) => {
    const v = m.v, speaking = phase === 'msg' && i === G.k;
    if (speaking) { if (v.currentTime >= m.tout - 0.03 || v.ended) { if (i === G.k) groupNext(); } }
    else if (v.currentTime >= m.ib || v.currentTime < m.ia - 0.2 || v.ended) { v.currentTime = m.ia; if (v.paused) v.play().catch(() => {}); }
    // each person turns to face you
    m.pivot.getWorldPosition(gPos);
    m.pivot.rotation.y = Math.atan2(camPos.x - gPos.x, camPos.z - gPos.z) - propsRoot.rotation.y;
    if (m.plant) plantTick(performance.now(), false, m.plant, m.pivot, m.mesh);
    else m.mesh.material.uniforms.tint.value.lerp(lightTarget(), 0.06);
  });
  if (G.mem.some(m => m.plant)) groupLook(t);
  for (const a of anim) a(t);
}

// ---- a friend joining from the link ----
async function startJoin() {
  go('s-join'); $('dJoin').innerHTML = dSvg(DOTX.wave); $('jGo').disabled = true; $('jGo').textContent = 'Opening it…';
  try {
    const g = await API('/group/' + G.join); G.card = g; G.parts = g.parts;
    if (g.occ && OCC[g.occ]) st.occ = g.occ; $('who').value = g.who || ''; st.gift = 'none';
    const from = g.from || 'Someone', who = g.who;
    fstop($('jT'), who ? `Join in for ${who}` : `Join in`);
    $('jS').textContent = `Record a short ${(FILM_W[st.occ] || '').trim() || ''} message${who ? ' for ' + who : ''}. You’ll all stand together in ${who ? who + '’s' : 'their'} room and take turns.`.replace('  ', ' ');
    const ns = g.parts.map(p => p.name || '?');
    $('jFaces').innerHTML = ns.slice(0, 4).map(n => `<i>${esc(n[0].toUpperCase())}</i>`).join('') + (ns.length ? `<span>${esc(ns.length === 1 ? ns[0] + ' is in' : ns.length === 2 ? ns.join(' and ') + ' are in' : ns[0] + ' and ' + (ns.length - 1) + ' more are in')}</span>` : '');
    if (g.parts.length >= 6) { $('msg4').textContent = 'This one is full. Ask ' + from + ' to make space for you.'; $('jGo').textContent = 'It’s full'; return; }
    $('jGo').disabled = false; $('jGo').textContent = 'Record my bit';
  } catch (e) { console.error(e); $('msg4').textContent = /not found/.test(e.message) ? 'This link has expired or it was deleted.' : 'Couldn’t open it. Check your signal and try again.'; $('jGo').textContent = 'Try again'; $('jGo').disabled = false; $('jGo').onclick = () => location.reload(); }
}
$('jGo').onclick = () => { buzz(8); openFilm(); };
{ try { const c = JSON.parse(localStorage.getItem('arcard-me') || '{}'); $('jname').value = c.n || ''; } catch {} }
$('jpres').addEventListener('click', e => { const b = e.target.closest('[data-h]'); if (!b) return; buzz(8); setHeight(+b.dataset.h); jPres(); });
const jPres = () => $('jpres').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', Math.abs(+b.dataset.h - st.height) < 0.005));
jPres();
$('jWatch').onclick = () => { document.body.appendChild($('watch')); watchOriginal(); };
$('jAdd').onclick = async () => {
  const name = $('jname').value.trim();
  if (!name) { $('msg5').textContent = 'Add your name first.'; $('jname').focus(); return; }
  $('msg5').textContent = ''; buzz(8);
  try { const c = JSON.parse(localStorage.getItem('arcard-me') || '{}'); c.n = name; localStorage.setItem('arcard-me', JSON.stringify(c)); } catch {}
  const b = $('jAdd'); b.disabled = true;
  if (!bg.id) {
    if (bg.state === 'fail') { $('msg5').textContent = 'Your video didn’t upload. Check your signal, then record it again.'; b.disabled = false; return; }
    b.textContent = 'Uploading your part…';
    await new Promise(r => { const t = setInterval(() => { if (bg.id || bg.state === 'fail') { clearInterval(t); r(); } }, 400); });
    if (!bg.id) { $('msg5').textContent = 'Your video didn’t upload. Check your signal, then record it again.'; b.disabled = false; b.textContent = 'Add me in'; return; }
  }
  b.textContent = 'Adding you…';
  try {
    await API(`/group/${G.join}/part`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...myPart(), name }) });
    const from = (G.card && G.card.from) || 'They', who = whoName();
    $('jForm').hidden = true; $('jOk').hidden = false; $('dJok').innerHTML = dSvg(DOTX.aww);
    fstop($('jOkT'), `You’re in, ${name}`);
    $('jOkS').textContent = `${from} will send it${who ? ' to ' + who : ''} when everyone’s ready. You can close this page.`;
    buzz(14);
  } catch (e) { console.error(e); $('msg5').textContent = e.message === 'full' ? 'Sorry, it filled up while you were recording.' : 'Couldn’t add you. Check your signal and try again.'; }
  finally { b.disabled = false; b.textContent = 'Add me in'; }
};

// ---- opening a group card someone sent you ----
// A dottio from one person opens in the same engine as the sender's own preview: their light
// matched to the room, feet planted, soft shadow, voice from where they stand. The video is read
// through once, fast, to find where they are in every frame (the group view skips all that).
async function prepRecv(m) {
  pro = 'alpha'; frames = []; thumbs = []; stats = null; ready = false; stdy = null; skips = [];
  video = m.v; video.loop = false; video.muted = true;
  video.dur = isFinite(video.duration) ? video.duration : m.tout;
  video.currentTime = 0; await new Promise(r => { video.onseeked = r; setTimeout(r, 1500); });
  video.playbackRate = 6;
  try { await cutOut(null); } finally { video.playbackRate = 1; }
  scanFrames();
  if (frames.filter(f => f.box).length < frames.length * 0.3) throw new Error('noperson');
  trim = { tin: m.tin, tout: m.tout };
  stats = measure(trim.tin, trim.tout) || measure(); if (!stats) throw new Error('noperson');
  setHeight(m.height); st.lit = m.lit; srcFile = null; if (m.blob) measureVoice(m.blob);
  video.currentTime = trim.tin; await new Promise(r => { video.onseeked = r; setTimeout(r, 1500); }); measureClipNoise();
  ready = true;
}
async function startRecv() {
  const oo = $('oOpen'); go('s-open');
  document.querySelector('#s-open .oback').hidden = true; document.querySelector('#s-open .otrial').hidden = true;
  oo.disabled = true; oo.textContent = 'Getting it ready…';
  try {
    const g = await API('/group/' + G.recv); G.card = g;
    if (g.occ && OCC[g.occ]) st.occ = g.occ; $('who').value = g.who || ''; $('fname').value = g.from || ''; $('fphone').value = g.phone || ''; st.words = /^front:/.test(g.call || '') ? g.call.slice(6, 86) : '';
    st.gift = g.gift && GIFTS[g.gift] ? g.gift : 'none'; if (Number.isInteger(+g.amt) && +g.amt >= 5 && +g.amt <= 100) st.amt = +g.amt; $('gnote').value = g.note || ''; { const fz = String(g.frame || '').split('|')[1]; const n = (fz || '').split(',').map(Number); st.framing = n.length === 3 && n.every(isFinite) && n[2] >= 80 && n[2] <= 200 ? { dx: n[0] / 100, dy: n[1] / 100, s: n[2] / 100 } : null; }
    coverURL = g.cover || '';
    G.parts = g.parts; const done = g.parts.filter(p => p.status === 'done' && p.url);
    if (!done.length) throw new Error('not ready');
    G.mem = await Promise.all(done.map(loadMember)); G.on = true;
    if (done.length === 1 && QS.get('recvfull') !== '0') { try { await prepRecv(G.mem[0]); G.on = false; } catch (e) { console.warn('full engine for one person failed, simple view', e); G.on = true; } }
    openEnvelopeScreen();
    document.querySelector('#s-open .oback').hidden = true; document.querySelector('#s-open .otrial').hidden = true;
    fstop($('oT'), g.parts.length > 1 ? `${g.who || 'Hello'}, everyone's here for you` : `${g.from || 'Someone'} has something for you`);
    $('ocam').textContent = `Your camera shows ${groupNames() || 'them'} in your room. Nothing is recorded or sent.`;
  } catch (e) { console.error(e); if (window.UI && UI.recvFail) { UI.recvFail(/not found|gone|expired/i.test(e.message) ? 'gone' : 'wait'); return; } $('ocam').textContent = 'We couldn\'t open it just now.'; oo.textContent = e.message === 'not ready' ? 'Not quite ready. Try again in a minute' : /not found/.test(e.message) ? 'This has expired' : 'Try again'; oo.disabled = false; oo.onclick = () => location.reload(); }
}
// The new screens (ui/ui.js) drive the app through this handle. The old screens stay
// in the page only because parts of the engine still write to them; they are never shown.
window.ENG = {
  st, G, QS, FREE, OCC, GIFTS, AMTS, GIFT_FOR, PRICE, GIFT_FEE, money, HEAD,
  get ready() { return ready; }, get trim() { return trim; }, get video() { return video; }, maskAt(t) { if (!frames.length) return null; let lo = 0, hi = frames.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (frames[m].t <= t + 0.02) lo = m; else hi = m - 1; } return { f: frames[lo], MS }; }, get stats() { return stats; },
  startPaid() { startPaid(); }, get coverURL() { return coverURL; }, get cutStill() { const c = cutNow(); const bb = c && bbOf(c); return c && bb ? { c, bb } : null; }, setCover(u) { coverURL = u || ''; customCover = !!u; $('rtsImg').src = coverURL; }, get giftCode() { return giftCode; }, get revBlob() { return revBlob; },
  get filmMode() { return filmMode; }, get voiceOn() { return voiceOn; }, setVoice(b) { window.SOUND = b; voiceOn = b && filmMode === 'self'; },
  openFilm, closeCam, makeTwin: (b, d) => { bgPrep = true; return makeTwin(b, d); }, sendCard, refreshCover, setHeight, summary,
  openTrim() { if (!ready || !video) return false; openEditor(); return true; },
  setTrim(a, b) { if (!video) return; trim = { tin: Math.max(0, a), tout: Math.min(video.dur, b) }; stats = measure(trim.tin, trim.tout) || stats; trimLabel(); },
  get framing() { return st.framing || null; }, set framing(f) { st.framing = f && (Math.abs(f.dx) > 0.005 || Math.abs(f.dy) > 0.005 || Math.abs(f.s - 1) > 0.005) ? f : null; },
  untrim() { if (!video) return; trim = { tin: 0, tout: video.dur }; summary(); },
  preview() { startBtn.click(); },
  open() { openEnvelope(); },
  watch() { $('oWatch').click(); },
  exitAR() { if (session) session.end(); },
  win: {
    // trial 23. rewind: back to the first picture, silent and still. filmSound: the message's own sound as a stream for the
    // saved video (never the microphone); filmSound(false) lets it go again
    rewind() { if (!WIN.on || !video) return; WIN.hold = true; phase = 'msg'; video.pause(); video.muted = true; video.currentTime = trim.tin; },
    filmSound(on) {
      let src = video && mediaSrc.get(video);
      if (on === false) { if (WIN.dest && src) { try { src.disconnect(WIN.dest); } catch {} } WIN.dest = null; return null; }
      if (!WIN.on || !audioCtx || !video) return null;
      if (!src) { src = audioCtx.createMediaElementSource(video); src.connect(audioCtx.destination); mediaSrc.set(video, src); }
      if (!WIN.dest) { WIN.dest = audioCtx.createMediaStreamDestination(); src.connect(WIN.dest); }
      return WIN.dest.stream;
    },
    start: startWindow, get canvas() { return WIN.on ? renderer.domElement : null; }, stop: stopWindow, get on() { return WIN.on; }, get can() { return !G.on && !!video; }, thanks() { stopWindow(); showThanks(); }, setMuted(m) { WIN.auto = false; userMuted = m; if (video) video.muted = m; return m; }, get muted() { return userMuted || WIN.auto; }, unlock() { if (!WIN.on) return; try { audioCtx && audioCtx.resume(); } catch {} WIN.auto = false; if (video) { video.muted = userMuted; if (video.paused && phase === 'msg' && !WIN.hold) video.play().catch(() => {}); } return { muted: userMuted, ctx: audioCtx && audioCtx.state }; }, wake() { if (!WIN.on) return; try { audioCtx && audioCtx.resume(); } catch {} WIN.auto = false; if (video) video.muted = userMuted || !!WIN.hold; }, hush(on) { WIN.hold = !!on; if (on && video) { video.pause(); video.muted = true; } else if (video) video.muted = userMuted; }, replay() { if (!WIN.on) return; WIN.hold = false; phase = 'msg'; try { audioCtx && audioCtx.resume(); } catch {} video.muted = userMuted; video.currentTime = trim.tin; video.play().catch(() => { video.muted = true; WIN.auto = true; video.play().catch(() => {}); }); } },
  winGift,
  fallToWindow() { if (!session) return false; WINNEXT = true; session.end(); return true; },
  pause() { if (!video) return; if (video.paused) video.play().catch(() => {}); else video.pause(); },
  idea() { const L = IDEAS[st.occ] || IDEAS.justbecause; ENG._i = ((ENG._i ?? -1) + 1) % L.length; return L[ENG._i]; },
};
if (G.join) startJoin();
else if (G.recv) startRecv();
// test hook for the automated checks (only with ?selftest=1)
if (QS.get('selftest')) window.__t = { setSide: s => { hitSide = s; }, sim: (f, vp, n = 1) => { if (!renderer) initThree(); if (!person) buildWorld(); hitSrc = hitSrc || { fake: 1 }; ov.style.display = 'block'; ov.classList.add('finding'); let r; for (let i = 0; i < n; i++) { placingTick(1 + i / 60, f, {}, vp, null); } return { why: room.why, tip: tip.textContent, floorY: room.floorY, pick: room.pick && room.pick.spot, stable: room.stable, placed, ring: reticle.visible }; }, openDeco: () => { go('s-deco'); return openDeco(); }, occU, room,
  // render the person standing on the floor, lit from a given side, for the automated checks
  shot: async (o = {}) => {
    if (!renderer) initThree();
    if (o.height) st.height = o.height;
    if ('lit' in o) st.lit = o.lit;
    buildWorld(); world.visible = true; world.position.set(0, 0, 0); placed = true;
    renderer.setSize(o.w || 360, o.h || 640, false); camera.aspect = (o.w || 360) / (o.h || 640);
    const cv = o.cam || [0, 1.35, 3.0, 0, 0.85, 0]; camera.position.set(cv[0], cv[1], cv[2]); camera.lookAt(cv[3], cv[4], cv[5]); camera.updateProjectionMatrix();
    if (o.bg) { const t = await new THREE.TextureLoader().loadAsync(o.bg); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
    if (o.floor) {
      scene.background = new THREE.Color(o.wall || 0x8a8178);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: o.floor })); fl.renderOrder = -1; world.add(fl);
    }
    video.pause(); video.currentTime = o.t || 1; await new Promise(r => video.addEventListener('seeked', r, { once: true }));
    const t0 = performance.now(); while (o.waitBody && (!body || body.ready < o.waitBody) && performance.now() - t0 < 240000) await new Promise(r => setTimeout(r, 300));
    scene.updateMatrixWorld(true); camera.updateMatrixWorld();
    person.material.uniforms.map.value.needsUpdate = true; renderer.render(scene, camera);   // upload the paused frame
    plantTick(performance.now(), true);
    estOverride = o.est || null; for (let i = 0; i < (o.est ? 1 : 0); i++) realTick(1); if (!o.est) applyReal(); estOverride = null;
    const u = person.material.uniforms;
    if (o.dir) u.lDir.value.set(...o.dir).normalize();
    if (o.col) u.lCol.value.set(...o.col);
    u.lAmt.value = o.amt ?? u.lAmt.value; if (o.noBody) u.nInfo.value.w = 0;
    if (o.tint) u.tint.value.set(...o.tint);
    u.map.value.needsUpdate = true;   // a paused video sends no new frames to a fresh texture
    if (o.fakeOcc) {   // pretend the depth model saw something 1 m away covering the left half of the view
      const w = 32, h = 56, z = new Float32Array(w * h); for (let i = 0; i < w * h; i++) z[i] = (i % w) < w / 2 ? 1.0 : 15;
      const t = new THREE.DataTexture(z, w, h, THREE.RedFormat, THREE.FloatType); t.needsUpdate = true;
      camera.updateMatrixWorld(); occU.dTex.value = t; occU.dSz.value.set(w, h); occU.dVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); occU.dOn.value = 2;
    } else occU.dOn.value = 0;
    for (const m of arSh) m.visible = o.shadows !== false; if (shadowCast && o.cast !== undefined) shadowCast.m.material.uniforms.op.value = o.cast;
    renderer.render(scene, camera);
    return { url: renderer.domElement.toDataURL(o.png ? 'image/png' : 'image/jpeg', 0.9), body: body ? { n: body.n, ready: body.ready } : null, depth: depthState(), lAmt: u.lAmt.value, model: lastModel, real: JSON.parse(JSON.stringify(real)), plant: { feet: plant.feet, segs: plant.segs, lift: plant.cur ? Array.from(plant.cur.lift) : null, foot: plant.cur ? Array.from(plant.cur.foot) : null } };
  },
  // the same for a group card (?card= with several parts): everyone at time o.t
  gshot: async (o = {}) => {
    if (!renderer) initThree();
    buildWorld(); world.visible = true; world.position.set(0, 0, 0); placed = true;
    renderer.setSize(o.w || 360, o.h || 640, false); camera.aspect = (o.w || 360) / (o.h || 640);
    const cv = o.cam || [0, 1.35, 3.0, 0, 0.85, 0]; camera.position.set(cv[0], cv[1], cv[2]); camera.lookAt(cv[3], cv[4], cv[5]); camera.updateProjectionMatrix();
    if (o.bg) { const t = await new THREE.TextureLoader().loadAsync(o.bg); t.colorSpace = THREE.SRGBColorSpace; scene.background = t; }
    for (const m of G.mem) { m.v.pause(); m.v.currentTime = Math.min(m.tout - 0.1, m.tin + (o.t || 1)); await new Promise(r => { m.v.addEventListener('seeked', r, { once: true }); setTimeout(r, 2000); }); }
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(); renderer.render(scene, camera);
    for (const m of G.mem) { m.pivot.rotation.y = 0; m.mesh.material.uniforms.map.value.needsUpdate = true; }
    renderer.render(scene, camera);
    estOverride = o.est || null; realTick(1); estOverride = null;
    for (const m of G.mem) plantTick(performance.now(), true, m.plant, m.pivot, m.mesh);
    applyReal(); groupLook(1);
    for (const m of arSh) m.visible = o.shadows !== false;
    renderer.render(scene, camera);
    return { url: renderer.domElement.toDataURL(o.png ? 'image/png' : 'image/jpeg', 0.9), n: G.mem.length, lv: G.mem.map(m => m.lv), feet: G.mem.map(m => m.plant && m.plant.feet.length), real: { kx: real.kx } };
  }, THREE, get camera() { return camera; }, get renderer() { return renderer; }, get person() { return person; }, get envelope() { return envelope; }, get world() { return world; } };
