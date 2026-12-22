// The card's colours, one set per occasion, and the envelope that goes with it. Shared by the 3D card (ui/card23.js) and the
// flat screens (ui/ui.js), so the envelope you tuck the gift into is the one that comes out of the card.
// Mother's Day (flowers) and Christmas (snowflakes) have their own pressed papers. The others are plain paper, in dottio's own
// pastels, until their designs are signed off.
const PINK = { bg: '#FBE3EA', hi: '#FFF1F5', deep: '#F2BCCB', pool: '#F9D3DD', sh: [.56, .30, .42], deeper: '#E9A3B6', paper: 'flowers' };
const MINT = { bg: '#E2F2E7', hi: '#E9F7ED', deep: '#BFE1CB', pool: '#D5EEDD', sh: [.33, .50, .42], deeper: '#9FD0B1', paper: 'snow' };
const BLUE = { bg: '#DCEFFB', hi: '#EDF7FE', deep: '#B9DCF2', pool: '#CFE7F7', sh: [.28, .42, .58], deeper: '#98C6E4', paper: 'plain' };
const LILAC = { bg: '#EFE7F7', hi: '#F8F3FC', deep: '#D6C6EA', pool: '#E4D8F2', sh: [.40, .32, .56], deeper: '#BCA5DC', paper: 'plain' };
const PEACH = { bg: '#FFE9E1', hi: '#FFF5F1', deep: '#F7CBBC', pool: '#FBDBD0', sh: [.58, .36, .32], deeper: '#EDAE9A', paper: 'plain' };
const YELLOW = { bg: '#FFF1C9', hi: '#FFF9E6', deep: '#F5DB95', pool: '#FAE8B4', sh: [.54, .43, .26], deeper: '#E6C267', paper: 'plain' };
const BY = { mothersday: PINK, christmas: MINT, xmas: MINT, birthday: BLUE, bigbirthday: BLUE, fathersday: BLUE, newbaby: LILAC, wedding: LILAC, anniversary: LILAC, thanks: PEACH, toughweek: PEACH, justbecause: PEACH, getwell: YELLOW, newhome: YELLOW, treat: YELLOW };
export const coloursFor = occ => BY[occ] || PEACH;

const toHsl = hex => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, s, l];
};
const toHex = (h, s, l) => '#' + [0, 8, 4].map(n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
/** the envelope: a lot darker than the card it belongs to */
export function envTones(O) {
  const [h, s, l] = toHsl(O.deeper), t = (dl, ds) => toHex(h, Math.min(1, s * (1 + ds)), l + dl);
  return { flap: t(-.215, -.22), face: t(-.265, -.20), side: t(-.295, -.20), body: t(-.32, -.20), line: O.hi, line2: O.pool };
}
