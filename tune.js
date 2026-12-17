// Hidden tuning panel for real-phone testing (open the app with ?tune=1).
// Sliders scale what the app works out automatically, so a setting chosen in one room can be
// compared across rooms. "Copy settings" puts one line on the clipboard to paste back to us,
// with what the phone detected, so the right values can become the automatic defaults.
export const TUNE = { dark: 1, soft: 1, cast: 1, lamp: 1, bright: 1, col: 1 };
const KEY = 'dottio-tune';
try { Object.assign(TUNE, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}

const SL = [
  ['dark', 'Shadow at the feet', 0, 2.5],
  ['soft', 'Shadow softness', 0.4, 2.5],
  ['cast', 'Body shadow (low lamps)', 0, 2.5],
  ['lamp', 'Lamp-side lighting', 0, 2.5],
  ['bright', 'Brightness', 0.6, 1.5],
  ['col', 'Colour match', 0, 2],
];
let seen = () => ({}), room = '';

export function tuneOn() { return new URLSearchParams(location.search).get('tune') === '1'; }

export function buildTune(root, detected) {
  if (!tuneOn() || document.getElementById('tuneBtn')) return;
  seen = detected;
  const css = document.createElement('style');
  css.textContent = `
  #tuneBtn{pointer-events:auto;position:absolute;left:14px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:60;font:600 14px/1 'DM Sans',system-ui,sans-serif;color:#fff;background:rgba(30,22,36,.72);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:11px 16px}
  #tunePanel{pointer-events:auto;position:absolute;left:10px;right:10px;bottom:calc(66px + env(safe-area-inset-bottom));z-index:60;background:rgba(30,22,36,.86);color:#fff;border-radius:18px;padding:14px 16px 12px;font:14px/1.3 'DM Sans',system-ui,sans-serif;max-height:62vh;overflow:auto}
  #tunePanel[hidden]{display:none!important}
  #tunePanel .row{display:grid;grid-template-columns:1fr 44px;align-items:center;gap:2px 10px;margin:0 0 8px}
  #tunePanel .row label{font-weight:600;grid-column:1/3;display:flex;justify-content:space-between}
  #tunePanel input[type=range]{grid-column:1/3;width:100%;accent-color:#F7C948;height:26px}
  #tunePanel .rooms{display:flex;gap:6px;margin:0 0 10px;flex-wrap:wrap}
  #tunePanel .rooms button{flex:1;font:600 13px 'DM Sans',system-ui,sans-serif;padding:8px 6px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff}
  #tunePanel .rooms button.on{background:#F7C948;color:#2B1C31;border-color:#F7C948}
  #tunePanel .seen{font-size:12px;opacity:.75;margin:4px 0 10px;white-space:pre-wrap}
  #tunePanel .acts{display:flex;gap:8px}
  #tunePanel .acts button{flex:1;font:700 14px 'DM Sans',system-ui,sans-serif;padding:11px;border-radius:999px;border:0}
  #tunePanel #tCopy{background:#F7C948;color:#2B1C31} #tunePanel #tReset{background:rgba(255,255,255,.14);color:#fff}`;
  document.head.appendChild(css);
  const b = document.createElement('button'); b.id = 'tuneBtn'; b.textContent = 'Tune';
  const p = document.createElement('div'); p.id = 'tunePanel'; p.hidden = true;
  p.innerHTML = `<div class="rooms">${['Daylight', 'Evening lamp', 'Ceiling light', 'Other'].map(r => `<button data-r="${r}">${r}</button>`).join('')}</div>`
    + SL.map(([k, l, lo, hi]) => `<div class="row"><label for="t_${k}">${l}<span id="tv_${k}"></span></label><input id="t_${k}" type="range" min="${lo}" max="${hi}" step="0.05" value="${TUNE[k]}"></div>`).join('')
    + `<div class="seen" id="tSeen"></div><div class="acts"><button id="tReset">Reset</button><button id="tCopy">Copy settings</button></div>`;
  root.appendChild(p); root.appendChild(b);
  const show = () => { for (const [k] of SL) { p.querySelector('#tv_' + k).textContent = Math.round(TUNE[k] * 100) + '%'; p.querySelector('#t_' + k).value = TUNE[k]; } };
  show();
  // touches on the panel must not reach the AR scene underneath (no tapping to move them)
  for (const el of [p, b]) { el.addEventListener('beforexrselect', e => e.preventDefault()); for (const ev of ['pointerdown', 'touchstart', 'click']) el.addEventListener(ev, e => e.stopPropagation()); }
  b.onclick = () => { p.hidden = !p.hidden; b.textContent = p.hidden ? 'Tune' : 'Close'; };
  for (const [k] of SL) p.querySelector('#t_' + k).oninput = e => { TUNE[k] = +e.target.value; localStorage.setItem(KEY, JSON.stringify(TUNE)); show(); };
  p.querySelectorAll('.rooms button').forEach(x => x.onclick = () => { room = x.dataset.r; p.querySelectorAll('.rooms button').forEach(y => y.classList.toggle('on', y === x)); });
  p.querySelector('#tReset').onclick = () => { Object.assign(TUNE, { dark: 1, soft: 1, cast: 1, lamp: 1, bright: 1, col: 1 }); localStorage.removeItem(KEY); show(); };
  p.querySelector('#tCopy').onclick = async () => {
    const line = 'dottio tune ' + JSON.stringify({ room: room || '?', ...TUNE, seen: seen() });
    try { await navigator.clipboard.writeText(line); p.querySelector('#tCopy').textContent = 'Copied'; }
    catch { prompt('Copy this', line); }
    setTimeout(() => { p.querySelector('#tCopy').textContent = 'Copy settings'; }, 1500);
  };
  setInterval(() => { if (!p.hidden) { const s = seen(); p.querySelector('#tSeen').textContent = 'Phone sees: ' + Object.entries(s).map(([k, v]) => k + ' ' + v).join(' · '); } }, 500);
}
