// Occasion frames: printed-card style borders for the card cover, the envelope card and
// the clip saved of the person in the room. Drawn on canvas so the same artwork can be
// used as an image and around a live recording.
// Palette follows the brand: plum #2D1838, porch light #FFB82E, raspberry #F5476A, paper #FFFCF8.

const RASP = '#F5476A';
export const FRAMES = {
  birthday:    { name: 'Party',        mat: '#FFFCF8', ink: '#2D1838', sub: '#6B5A72' },
  christmas:   { name: 'Evergreen',    mat: '#1F4D3A', ink: '#FFF6E6', sub: '#CFE3D6' },
  wedding:     { name: 'Gold leaf',    mat: '#FBF8F1', ink: '#2D1838', sub: '#7A6E5A' },
  newbaby:     { name: 'Cloud',        mat: '#E6F3FB', ink: '#2D1838', sub: '#5E7480' },
  newhome:     { name: 'Front door',   mat: '#FFF1E2', ink: '#2D1838', sub: '#7A6050' },
  congrats:    { name: 'Confetti', mat: '#2D1838', ink: '#FFFCF8', sub: '#D9C9DF' },
  thanks:      { name: 'Wildflower',   mat: '#FDECEF', ink: '#2D1838', sub: '#7A5A66' },
  justbecause: { name: 'Simple',       mat: '#FFFCF8', ink: '#2D1838', sub: '#6B5A72' },
};

// where the photo sits inside a frame of size W x H
export function frameLayout(W, H, k) {
  const side = Math.round(W * 0.06), top = Math.round(W * (k === 'birthday' || k === 'newhome' ? 0.13 : k === 'wedding' ? 0.11 : 0.07));
  const capH = Math.round(H * 0.2);
  const r = k === 'newbaby' ? W * 0.07 : W * 0.022;
  return { x: side, y: top, w: W - side * 2, h: H - top - capH, r };
}

function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

// seeded random so a frame always looks the same
function rnd(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

function decorate(g, W, H, k, L) {
  const u = W / 600;
  g.save();
  if (k === 'birthday') {
    // bunting strung across the top
    const cols = [RASP, '#FFB82E', '#7CC6EA', '#B9A5EE'], n = 11, y0 = 16 * u, sag = 26 * u;
    g.strokeStyle = '#C9A9B8'; g.lineWidth = 2 * u; g.beginPath(); g.moveTo(0, y0); g.quadraticCurveTo(W / 2, y0 + sag * 2, W, y0); g.stroke();
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, x = t * W;
      const yy = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag * 2) + t * t * y0;
      g.fillStyle = cols[i % 4]; g.beginPath(); g.moveTo(x - 15 * u, yy); g.lineTo(x + 15 * u, yy); g.lineTo(x, yy + 30 * u); g.closePath(); g.fill();
    }
  } else if (k === 'christmas') {
    g.strokeStyle = '#E8C873'; g.lineWidth = 2.5 * u; rr(g, L.x - 7 * u, L.y - 7 * u, L.w + 14 * u, L.h + 14 * u, L.r + 6 * u); g.stroke();
    const R = rnd(7); g.fillStyle = '#E8C873';
    for (let i = 0; i < 34; i++) {
      const x = R() * W, y = R() * H, s = (3 + R() * 6) * u;
      if (x > L.x - 16 * u && x < L.x + L.w + 16 * u && y > L.y - 16 * u && y < L.y + L.h + H * 0.17) continue;
      g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s * .28, y - s * .28); g.lineTo(x + s, y); g.lineTo(x + s * .28, y + s * .28); g.lineTo(x, y + s); g.lineTo(x - s * .28, y + s * .28); g.lineTo(x - s, y); g.lineTo(x - s * .28, y - s * .28); g.closePath(); g.fill();
    }
  } else if (k === 'wedding') {
    g.strokeStyle = '#C9B77E'; g.lineWidth = 1.6 * u; rr(g, L.x - 6 * u, L.y - 6 * u, L.w + 12 * u, L.h + 12 * u, L.r + 4 * u); g.stroke();
    g.lineWidth = 1 * u; rr(g, L.x - 13 * u, L.y - 13 * u, L.w + 26 * u, L.h + 26 * u, L.r + 9 * u); g.stroke();
    const sprig = (x, y, dir) => {
      g.save(); g.translate(x, y); g.scale(dir * u, u); g.strokeStyle = '#B8A36A'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(30, -4, 62, -26); g.stroke();
      g.fillStyle = '#C9B77E';
      for (let i = 0; i < 5; i++) { const px = 10 + i * 11, py = -2 - i * 4.4; g.beginPath(); g.ellipse(px, py - 5, 6, 2.6, -0.9, 0, 7); g.fill(); g.beginPath(); g.ellipse(px + 3, py + 4, 6, 2.6, 0.5, 0, 7); g.fill(); }
      g.restore();
    };
    sprig(W / 2 - 8 * u, L.y - 30 * u, -1); sprig(W / 2 + 8 * u, L.y - 30 * u, 1);
  } else if (k === 'newbaby') {
    g.fillStyle = '#FFFFFF';
    const cloud = (x, y, s) => { g.beginPath(); g.arc(x, y, 14 * s, 0, 7); g.arc(x + 16 * s, y - 7 * s, 17 * s, 0, 7); g.arc(x + 34 * s, y, 13 * s, 0, 7); g.rect(x, y - 2 * s, 34 * s, 15 * s); g.fill(); };
    cloud(W - 150 * u, H * 0.86, 1.1 * u); cloud(W - 82 * u, H * 0.9, 0.8 * u);
  } else if (k === 'newhome') {
    // a roofline over the photo, like a little house
    g.strokeStyle = '#2D1838'; g.lineWidth = 3 * u; g.lineJoin = 'round'; g.lineCap = 'round';
    const cx = W / 2, top = 14 * u;
    g.beginPath(); g.moveTo(L.x - 6 * u, L.y - 6 * u); g.lineTo(cx, top); g.lineTo(L.x + L.w + 6 * u, L.y - 6 * u); g.stroke();
    g.beginPath(); g.moveTo(L.x + L.w * 0.76, L.y - 6 * u - (L.y - 6 * u - top) * 0.52); g.lineTo(L.x + L.w * 0.76, top + 4 * u); g.lineTo(L.x + L.w * 0.84, top + 4 * u); g.lineTo(L.x + L.w * 0.84, L.y - 6 * u - (L.y - 6 * u - top) * 0.36); g.stroke();
    g.fillStyle = '#FFB82E'; g.beginPath(); g.arc(cx, top + (L.y - top) * 0.55, 7 * u, 0, 7); g.fill();
  } else if (k === 'congrats') {
    const R = rnd(11), cols = ['#FFB82E', '#E8C873', RASP, '#FFFCF8'];
    for (let i = 0; i < 46; i++) {
      const x = R() * W, y = R() * H;
      if (x > L.x - 10 * u && x < L.x + L.w + 10 * u && y > L.y - 10 * u && y < L.y + L.h + H * 0.17) continue;
      g.save(); g.translate(x, y); g.rotate(R() * 3); g.fillStyle = cols[i % 4]; g.fillRect(-5 * u, -2 * u, 10 * u, 4 * u); g.restore();
    }
  } else if (k === 'thanks') {
    const flower = (x, y, s) => {
      g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = '#3E7A57'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-4, 18, 2, 34); g.stroke();
      g.fillStyle = RASP; for (let a = 0; a < 5; a++) { g.beginPath(); g.ellipse(Math.cos(a * 1.2566) * 7, Math.sin(a * 1.2566) * 7, 6, 4, a * 1.2566, 0, 7); g.fill(); }
      g.fillStyle = '#FFB82E'; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); g.restore();
    };
    flower(W - 60 * u, H - 92 * u, 1.3 * u); flower(W - 32 * u, H - 70 * u, 0.9 * u);
  } else if (k === 'justbecause') {
    g.strokeStyle = RASP; g.lineWidth = 1.6 * u; rr(g, L.x - 7 * u, L.y - 7 * u, L.w + 14 * u, L.h + 14 * u, L.r + 5 * u); g.stroke();
  }
  g.restore();
}

function wrap(g, text, maxW) {
  const words = text.split(' '), lines = []; let line = '';
  for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; }
  lines.push(line); return lines;
}

// Draw the frame (without the photo) onto g. Returns the photo rectangle.
export function drawFrame(g, W, H, k, title, from) {
  const f = FRAMES[k] || FRAMES.justbecause, L = frameLayout(W, H, k), u = W / 600;
  g.fillStyle = f.mat; g.fillRect(0, 0, W, H);
  decorate(g, W, H, k, L);
  // caption: title in Bricolage, from-line in DM Sans, a raspberry full stop
  let size = 52 * u; g.font = `800 ${size}px 'Bricolage Grotesque', sans-serif`;
  let lines = wrap(g, title, L.w - 70 * u);
  if (lines.length > 2) { size = 42 * u; g.font = `800 ${size}px 'Bricolage Grotesque', sans-serif`; lines = wrap(g, title, L.w - 60 * u).slice(0, 2); }
  const capTop = L.y + L.h + 26 * u;
  g.fillStyle = f.ink; g.textBaseline = 'top';
  lines.forEach((ln, i) => g.fillText(ln, L.x + 2 * u, capTop + i * size * 1.02));
  const last = lines[lines.length - 1], lw = g.measureText(last).width;
  g.fillStyle = RASP; g.fillText('.', L.x + 2 * u + lw, capTop + (lines.length - 1) * size * 1.02);
  if (from) { g.font = `500 ${24 * u}px 'DM Sans', sans-serif`; g.fillStyle = f.sub; g.fillText(from, L.x + 2 * u, capTop + lines.length * size * 1.02 + 8 * u); }
  return L;
}

// Draw a picture into the photo rectangle, cropped to fill it, centred on (fx, fy) in 0..1
export function drawPhoto(g, L, src, sw, sh, fx = 0.5, fy = 0.5) {
  const k = Math.max(L.w / sw, L.h / sh), dw = sw * k, dh = sh * k;
  let dx = L.x + L.w / 2 - fx * dw, dy = L.y + L.h / 2 - fy * dh;
  dx = Math.min(L.x, Math.max(L.x + L.w - dw, dx)); dy = Math.min(L.y, Math.max(L.y + L.h - dh, dy));
  g.save(); rr(g, L.x, L.y, L.w, L.h, L.r); g.clip(); g.drawImage(src, dx, dy, dw, dh); g.restore();
}

// A still of the person (or people) on a soft backdrop that follows the frame colour,
// standing on a floor with a realistic shadow. `cut` is a canvas with a see-through background.
export const BACKDROP = { birthday: '#FBE3DC', christmas: '#CFE6DC', wedding: '#F6EBD0', newbaby: '#D5E8F6', newhome: '#FBE0C8', congrats: '#E3D6F2', thanks: '#F8D9E3', justbecause: '#EFE8EC' };
const mix = (hex, to, a) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(hex), y = p(to); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * a)).join(',')})`; };
export function drawBackdropPerson(g, L, k, cut, bb) {
  const base = BACKDROP[k] || BACKDROP.justbecause;
  g.save(); rr(g, L.x, L.y, L.w, L.h, L.r); g.clip();
  const fl = L.y + L.h * 0.8;
  let gr = g.createLinearGradient(0, L.y, 0, fl); gr.addColorStop(0, mix(base, '#FFFFFF', 0.55)); gr.addColorStop(1, base);
  g.fillStyle = gr; g.fillRect(L.x, L.y, L.w, fl - L.y);
  gr = g.createLinearGradient(0, fl, 0, L.y + L.h); gr.addColorStop(0, mix(base, '#2D1838', 0.07)); gr.addColorStop(1, mix(base, '#2D1838', 0.15));
  g.fillStyle = gr; g.fillRect(L.x, fl, L.w, L.y + L.h - fl);
  // person: fit inside the photo area, feet on the floor
  const feet = L.y + L.h * 0.94, s = Math.min(L.h * 0.84 / bb.h, L.w * 0.9 / bb.w), dw = bb.w * s, dh = bb.h * s, cx = L.x + L.w / 2;
  // shadow first: a wide soft one and a tight dark one under the feet (flattened round gradients)
  const sh = (rx, ry, a, dy) => { g.save(); g.translate(cx, feet + dy); g.scale(1, ry / rx); const r = g.createRadialGradient(0, 0, 0, 0, 0, rx); r.addColorStop(0, `rgba(45,24,56,${a})`); r.addColorStop(0.55, `rgba(45,24,56,${a * 0.45})`); r.addColorStop(1, 'rgba(45,24,56,0)'); g.fillStyle = r; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); };
  sh(dw * 0.62, dw * 0.1, 0.30, 0); sh(dw * 0.34, dw * 0.045, 0.45, -dw * 0.005);
  g.drawImage(cut, bb.x, bb.y, bb.w, bb.h, cx - dw / 2, feet - dh, dw, dh);
  g.restore();
}
