// Draws the screen artwork and back-glass markings that the Blender scenes use.
// All wallpapers are original to NOVA; brand marks come from the CC0 Simple Icons set.
//   node studio/art.mjs
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as icons from 'simple-icons';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'decals');
mkdirSync(OUT, { recursive: true });
const finishes = JSON.parse(readFileSync(join(HERE, '../packages/shared/src/finishes.json'), 'utf8'));
const SANS = 'Segoe UI, Inter, Arial, sans-serif';

const grad = (id, stops, a = 'x1="0" y1="0" x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${a}>${stops.map(([o, c, op = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${op}"/>`).join('')}</linearGradient>`;
const rad = (id, stops, a = '') =>
  `<radialGradient id="${id}" ${a}>${stops.map(([o, c, op = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${op}"/>`).join('')}</radialGradient>`;
const blur = (id, s) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${s}"/></filter>`;

// --- wallpaper families, drawn on a w x h canvas -------------------------------------
const FAMILY = {
  // glowing contour lines
  arcs: (w, h, [bg0, bg1, line, hot]) => {
    const rows = [0.16, 0.36, 0.56, 0.76, 0.95];
    const p = rows.map((r, i) => {
      const y = h * r, d = i % 2 ? 1 : -1, k = h * 0.085;
      return `M${-w * 0.1} ${y - k * d} C ${w * 0.18} ${y - k * d}, ${w * 0.2} ${y + k * d * 0.7}, ${w * 0.5} ${y + k * d * 0.7} S ${w * 0.82} ${y - k * d}, ${w * 1.1} ${y - k * d}`;
    });
    return `<defs>${grad('b', [[0, bg0], [1, bg1]])}${blur('g', w * 0.06)}${blur('s', w * 0.012)}</defs>
      <rect width="${w}" height="${h}" fill="url(#b)"/>
      ${p.map((d) => `<path d="${d}" fill="none" stroke="${line}" stroke-width="${w * 0.11}" opacity=".55" filter="url(#g)"/><path d="${d}" fill="none" stroke="${line}" stroke-width="${w * 0.022}" filter="url(#s)"/><path d="${d}" fill="none" stroke="${hot}" stroke-width="${w * 0.005}"/>`).join('')}`;
  },
  // stacked translucent glass bars
  glass: (w, h, [bg0, bg1, a, b]) => `<defs>${grad('b', [[0, bg0], [1, bg1]])}${grad('g', [[0, a, 0.95], [0.55, b, 0.4], [1, a, 0.9]])}${blur('s', w * 0.03)}</defs>
      <rect width="${w}" height="${h}" fill="url(#b)"/>
      ${[[-0.1, 0.05, 0.9, 0.2], [0.2, 0.3, 1.1, 0.13], [-0.25, 0.47, 0.95, 0.12], [0.1, 0.63, 1.2, 0.17], [-0.2, 0.84, 1.0, 0.2]].map(([x, y, ww, hh]) =>
        `<rect x="${x * w}" y="${y * h + h * 0.012}" width="${ww * w}" height="${hh * h}" rx="${hh * h * 0.42}" fill="${b}" opacity=".45" filter="url(#s)"/><rect x="${x * w}" y="${y * h}" width="${ww * w}" height="${hh * h}" rx="${hh * h * 0.42}" fill="url(#g)" stroke="#fff" stroke-opacity=".7" stroke-width="${w * 0.004}"/>`).join('')}`,
  // radial petals
  petals: (w, h, [bg0, bg1, a, b]) => {
    const n = 14, cx = w / 2, cy = h * 0.54;
    const petal = (r, wd) => `M0 0 C ${wd} ${-r * 0.35}, ${wd * 0.8} ${-r * 0.8}, 0 ${-r} C ${-wd * 0.8} ${-r * 0.8}, ${-wd} ${-r * 0.35}, 0 0Z`;
    return `<defs>${grad('b', [[0, bg0], [1, bg1]])}${grad('p', [[0, a, 0.15], [0.6, a, 0.6], [1, b, 0.95]], 'x1="0" y1="0" x2="0" y2="1"')}</defs>
      <rect width="${w}" height="${h}" fill="url(#b)"/>
      ${Array.from({ length: n }, (_, i) => `<path transform="translate(${cx} ${cy}) rotate(${(360 / n) * i})" d="${petal(h * (i % 2 ? 0.36 : 0.5), w * 0.17)}" fill="url(#p)" opacity=".62"/>`).join('')}
      ${Array.from({ length: n }, (_, i) => `<path transform="translate(${cx} ${cy}) rotate(${(360 / n) * (i + 0.5)})" d="${petal(h * 0.2, w * 0.1)}" fill="${b}" opacity=".5"/>`).join('')}`;
  },
  // overlapping planets
  orbit: (w, h, [bg0, bg1, a, b]) => `<defs>${grad('b', [[0, bg0], [1, bg1]])}${rad('o1', [[0, a], [0.72, b], [1, bg1]], 'cx=".32" cy=".25" r=".85"')}${rad('o2', [[0, '#ffffff', 0.9], [0.4, a, 0.85], [1, b, 0.9]], 'cx=".7" cy=".2" r=".95"')}${blur('s', w * 0.05)}</defs>
      <rect width="${w}" height="${h}" fill="url(#b)"/>
      <circle cx="${w * 0.2}" cy="${h * 0.78}" r="${w * 0.72}" fill="${a}" opacity=".4" filter="url(#s)"/><circle cx="${w * 0.2}" cy="${h * 0.8}" r="${w * 0.7}" fill="url(#o1)"/>
      <circle cx="${w * 0.86}" cy="${h * 0.44}" r="${w * 0.33}" fill="url(#o2)"/><circle cx="${w * 0.33}" cy="${h * 0.37}" r="${w * 0.075}" fill="${a}"/>`,
  // eroded strata
  strata: (w, h, [bg0, bg1, a, b]) => {
    const wave = (y, k, s) => { let d = `M0 ${h} L0 ${y}`; for (let x = 0; x <= 24; x++) d += ` L${(x / 24) * w} ${y + Math.sin(x * 0.52 + s) * k + Math.sin(x * 1.31 + s * 2.3) * k * 0.4}`; return `${d} L${w} ${h}Z`; };
    return `<defs>${grad('b', [[0, bg0], [1, bg1]])}${blur('s', w * 0.02)}${Array.from({ length: 11 }, (_, i) => grad(`w${i}`, [[0, i % 2 ? a : bg0], [0.35, b], [1, bg1]])).join('')}</defs>
      <rect width="${w}" height="${h}" fill="url(#b)"/>
      ${Array.from({ length: 11 }, (_, i) => { const y = h * (0.2 + i * 0.075), p = wave(y, h * 0.03, i * 1.7 + 1); return `<path d="${p}" fill="#000" opacity=".28" transform="translate(0 ${-h * 0.006})" filter="url(#s)"/><path d="${p}" fill="url(#w${i})"/>`; }).join('')}`;
  },
  // one large luminous ring
  halo: (w, h, [bg0, bg1, a, b]) => `<defs>${grad('b', [[0, bg0], [1, bg1]])}${rad('c', [[0, a], [0.6, b], [1, bg1]], 'cx=".35" cy=".2" r=".95"')}${blur('s', w * 0.05)}${blur('t', w * 0.008)}</defs>
      <rect width="${w}" height="${h}" fill="url(#b)"/>
      <circle cx="${w * 0.62}" cy="${h * 0.55}" r="${w * 0.56}" fill="none" stroke="${a}" stroke-width="${w * 0.07}" opacity=".7" filter="url(#s)"/>
      <circle cx="${w * 0.62}" cy="${h * 0.55}" r="${w * 0.55}" fill="url(#c)"/>
      <circle cx="${w * 0.62}" cy="${h * 0.55}" r="${w * 0.55}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="${w * 0.008}" filter="url(#t)"/>
      <ellipse cx="${w * 0.7}" cy="${h * 0.66}" rx="${w * 0.3}" ry="${w * 0.36}" fill="${bg1}" opacity=".45" filter="url(#s)"/>`,
  // back-lit concentric dusk
  eclipse: (w, h, [bg0, bg1, a, b]) => `<defs>${grad('b', [[0, bg0], [1, bg1]])}${blur('s', w * 0.09)}${Array.from({ length: 5 }, (_, i) => grad(`e${i}`, [[0, a, 1], [0.12, b, 0.9], [0.5, bg1, 1]])).join('')}</defs>
      <rect width="${w}" height="${h}" fill="url(#b)"/>
      <ellipse cx="${w / 2}" cy="${h * 0.42}" rx="${w * 0.5}" ry="${w * 0.36}" fill="${a}" opacity=".75" filter="url(#s)"/>
      ${Array.from({ length: 5 }, (_, i) => `<path d="M${-w * 0.2} ${h} L${-w * 0.2} ${h * (0.52 + i * 0.105)} Q ${w * 0.5} ${h * (0.32 + i * 0.125)}, ${w * 1.2} ${h * (0.52 + i * 0.105)} L${w * 1.2} ${h}Z" fill="url(#e${i})"/>`).join('')}`,
  // blurred flower light
  bloom: (w, h, [bg0, bg1, a, b]) => `<defs>${grad('b', [[0, bg0], [1, bg1]])}${blur('s', w * 0.11)}${blur('t', w * 0.03)}</defs>
      <rect width="${w}" height="${h}" fill="url(#b)"/>
      ${[[0.2, 0.3, 0.4, a], [0.85, 0.42, 0.42, b], [0.3, 0.72, 0.5, b], [0.8, 0.86, 0.36, a]].map(([x, y, r, c]) => `<circle cx="${x * w}" cy="${y * h}" r="${r * w}" fill="${c}" filter="url(#s)"/>`).join('')}
      ${[0, 1, 2, 3, 4].map((i) => `<ellipse transform="translate(${w * 0.52} ${h * 0.56}) rotate(${i * 72})" cx="0" cy="${-w * 0.27}" rx="${w * 0.16}" ry="${w * 0.3}" fill="#fff" opacity=".3" filter="url(#t)"/>`).join('')}`,
  // extruded tubes
  tubes: (w, h, [bg0, bg1, a, b]) => {
    const d = `M${-w * 0.2} ${h * 0.14} H${w * 0.8} a${w * 0.16} ${w * 0.16} 0 0 1 0 ${w * 0.42} H${w * 0.24} a${w * 0.16} ${w * 0.16} 0 0 0 0 ${w * 0.42} H${w * 0.8} a${w * 0.16} ${w * 0.16} 0 0 1 0 ${w * 0.42} H${-w * 0.2}`;
    return `<defs>${grad('b', [[0, bg0], [1, bg1]])}${blur('s', w * 0.03)}${blur('t', w * 0.012)}</defs><rect width="${w}" height="${h}" fill="url(#b)"/>
      <path d="${d}" transform="translate(${w * 0.02} ${w * 0.05})" fill="none" stroke="${b}" stroke-width="${w * 0.2}" opacity=".7" filter="url(#s)"/><path d="${d}" fill="none" stroke="${a}" stroke-width="${w * 0.2}"/>
      <path d="${d}" fill="none" stroke="${b}" stroke-width="${w * 0.12}" opacity=".45" filter="url(#s)"/><path d="${d}" transform="translate(0 ${-w * 0.065})" fill="none" stroke="#fff" stroke-width="${w * 0.016}" opacity=".95" filter="url(#t)"/>`;
  },
  // overlapping bubbles
  bubbles: (w, h, [bg0, bg1, a, b]) => `<defs>${grad('b', [[0, bg0], [1, bg1]])}${rad('u', [[0, '#fff', 0.1], [0.75, a, 0.45], [0.97, b, 0.95], [1, '#fff', 0.9]])}</defs><rect width="${w}" height="${h}" fill="url(#b)"/>
      ${[[0.12, 0.3, 0.62], [0.95, 0.04, 0.34], [0.86, 0.64, 0.4], [0.36, 0.72, 0.36], [1.0, 0.97, 0.42]].map(([x, y, r]) => `<circle cx="${x * w}" cy="${y * h}" r="${r * w}" fill="url(#u)"/>`).join('')}`,
};

const WALLS = {
  'arcs-red': ['arcs', ['#2a070d', '#5b111f', '#e2536b', '#ffd9de'], 1], 'arcs-blue': ['arcs', ['#8fb0d4', '#4d739f', '#d9ebff', '#ffffff'], 1],
  'arcs-silver': ['arcs', ['#d8d8da', '#a4a5aa', '#ffffff', '#ffffff']], 'arcs-black': ['arcs', ['#0b0b0d', '#1c1c20', '#8c8c96', '#f2f2f5'], 1],
  'glass-blue': ['glass', ['#cfe2ef', '#a9c9de', '#f2f9fe', '#a5c8de']], 'glass-gold': ['glass', ['#f0e4c9', '#dcc89c', '#fffaf0', '#dcc79b']],
  'glass-white': ['glass', ['#eeeeee', '#cfcfd1', '#ffffff', '#c6c6c9']], 'glass-black': ['glass', ['#1a1a1c', '#050506', '#55555b', '#0d0d0f'], 1],
  'petals-lavender': ['petals', ['#ebe3f7', '#d8c7ee', '#a78fe6', '#4f3fb4']], 'petals-blue': ['petals', ['#dbe7f9', '#b2cbef', '#6d97dd', '#1d4a9e']],
  'petals-green': ['petals', ['#e6efd5', '#bfd29c', '#7ea85a', '#2d6a35']], 'petals-white': ['petals', ['#f5f5f6', '#dcdde1', '#b2b4bc', '#5d606b']],
  'petals-black': ['petals', ['#222326', '#0c0c0e', '#83868f', '#d8dae0'], 1],
  'orbit-violet': ['orbit', ['#1c1730', '#0d0a1a', '#a99be6', '#4a3d86'], 1], 'orbit-blue': ['orbit', ['#dfeaf4', '#8fb1cf', '#f3f9ff', '#7fa6c9']],
  'orbit-white': ['orbit', ['#f1f1f1', '#c5c6c9', '#ffffff', '#b3b5ba']], 'orbit-black': ['orbit', ['#131316', '#050506', '#8b8b94', '#26262b'], 1],
  canyon: ['strata', ['#f6b8a4', '#7c2f27', '#ffd3c1', '#d06b57']], fog: ['strata', ['#c8c8e2', '#4e4d79', '#e6e6f5', '#8a89b6']],
  olive: ['strata', ['#c3c8b3', '#3a4031', '#e0e4d3', '#7f8770']], obsidian: ['strata', ['#4a4a4f', '#0c0c0e', '#77777e', '#2c2c30'], 1],
  'halo-gold': ['halo', ['#8a6a35', '#33230d', '#ffe2a6', '#b07f33'], 1], 'halo-black': ['halo', ['#1a1b1e', '#050506', '#b9bcc4', '#33353b'], 1],
  'halo-violet': ['halo', ['#a48fcb', '#3f2e66', '#f2e8ff', '#8d73c0'], 1],
  'eclipse-gold': ['eclipse', ['#040303', '#0a0706', '#ffe3c4', '#8a5f3f'], 1], 'eclipse-silver': ['eclipse', ['#050607', '#0a0c0f', '#f2f6fb', '#6d7885'], 1],
  'eclipse-black': ['eclipse', ['#030303', '#070707', '#e8e8e8', '#4a4a4a'], 1],
  'bloom-blue': ['bloom', ['#d6eaff', '#8fc0f0', '#ffffff', '#4f97e6']], 'bloom-pink': ['bloom', ['#ffe2f0', '#f3a5cb', '#ffffff', '#e5609f']],
  'tubes-violet': ['tubes', ['#c4bdf0', '#a89fe0', '#c9c2f5', '#6f5fd0']], 'bubbles-orange': ['bubbles', ['#ffd9cf', '#ffb27d', '#ffb9a8', '#ff7a3d']],
  'tablet-black': ['halo', ['#3a0a12', '#0b0305', '#ff9aa5', '#a3142b'], 1, 1668, 2420], 'tablet-silver': ['halo', ['#e9e9ee', '#9fa2ad', '#ffffff', '#c3c6d0'], 0, 1668, 2420],
  'tablet-nebula': ['strata', ['#2c3357', '#090b18', '#8f7fd0', '#3b3c80'], 1, 2800, 1752], 'tablet-dawn': ['strata', ['#f7d9cb', '#5d4a72', '#ffeade', '#b98aa0'], 0, 2800, 1752],
};

const day = 'Saturday 26 December';
function lock(w, h, dark, tablet) {
  const fill = dark ? '#ffffff' : '#16161a', s = tablet ? Math.min(w, h) * 0.6 : w;
  return `<text x="${w / 2}" y="${h * (tablet ? 0.13 : 0.125)}" text-anchor="middle" font-family="${SANS}" font-weight="600" font-size="${s * 0.05}" fill="${fill}" opacity=".9">${day}</text>
    <text x="${w / 2}" y="${h * (tablet ? 0.13 : 0.125) + s * 0.225}" text-anchor="middle" font-family="${SANS}" font-weight="600" font-size="${s * 0.235}" letter-spacing="${-s * 0.008}" fill="${fill}" opacity=".94">9:41</text>`;
}
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
const png = (name, w, h, body) => sharp(svg(w, h, body)).png().toFile(join(OUT, `${name}.png`));

// --- watch faces ---------------------------------------------------------------------
function watchFace(accent, ink, bg, round) {
  const S = 832, H = round ? 832 : 992, cx = S / 2, cy = H / 2, R = round ? 390 : 350;
  const ticks = Array.from({ length: 60 }, (_, i) => { const a = (i * Math.PI) / 30, l = i % 5 ? 14 : 40, r0 = R; return `<line x1="${cx + Math.sin(a) * r0}" y1="${cy - Math.cos(a) * r0}" x2="${cx + Math.sin(a) * (r0 - l)}" y2="${cy - Math.cos(a) * (r0 - l)}" stroke="${ink}" stroke-opacity="${i % 5 ? 0.45 : 1}" stroke-width="${i % 5 ? 4 : 9}" stroke-linecap="round"/>`; }).join('');
  const hand = (deg, len, wd, c) => `<line x1="${cx}" y1="${cy}" x2="${cx + Math.sin((deg * Math.PI) / 180) * len}" y2="${cy - Math.cos((deg * Math.PI) / 180) * len}" stroke="${c}" stroke-width="${wd}" stroke-linecap="round"/>`;
  const ring = (r, f, o) => `<circle cx="${cx}" cy="${cy + R * 0.48}" r="${r}" fill="none" stroke="${accent}" stroke-opacity=".25" stroke-width="16"/><circle cx="${cx}" cy="${cy + R * 0.48}" r="${r}" fill="none" stroke="${accent}" stroke-opacity="${o}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${2 * Math.PI * r * f} 9999" transform="rotate(-90 ${cx} ${cy + R * 0.48})"/>`;
  return [S, H, `<rect width="${S}" height="${H}" fill="#000"/><defs>${rad('f', [[0, bg], [1, '#000']], 'cx=".5" cy=".5" r=".62"')}</defs><rect width="${S}" height="${H}" fill="url(#f)"/>${ticks}${ring(78, 0.72, 1)}${ring(56, 0.5, 0.65)}
    <text x="${cx}" y="${cy - R * 0.4}" text-anchor="middle" font-family="${SANS}" font-weight="600" font-size="44" fill="${accent}">SAT 26</text>
    ${hand(305, R * 0.52, 26, ink)}${hand(54, R * 0.82, 20, ink)}${hand(180, R * 0.86, 6, accent)}<circle cx="${cx}" cy="${cy}" r="17" fill="${accent}"/>`];
}
const FACES = {
  'watch-red': watchFace('#ff2f45', '#fff', '#1a0508'), 'watch-white': watchFace('#ff5a3c', '#fff', '#17181b'), 'watch-gold': watchFace('#f2c27c', '#fff3df', '#1c1409'), 'watch-bronze': watchFace('#ff9a5c', '#ffeadd', '#1d0f07'),
  'gwatch-dark': watchFace('#ff3b4e', '#fff', '#14161c', true), 'gwatch-light': watchFace('#7fb4ff', '#fff', '#0b1524', true),
};

// --- markings: white on transparent, tinted by the material ----------------------------
const ICON = { apple: icons.siApple, google: icons.siGoogle, oneplus: icons.siOneplus };
const word = (t, w, size, ls, weight = 700) => [w, 200, `<text x="${w / 2}" y="${100 + size * 0.36}" text-anchor="middle" font-family="${SANS}" font-weight="${weight}" font-size="${size}" letter-spacing="${ls}" fill="#fff">${t}</text>`];
const WORDS = {
  samsung: word('SAMSUNG', 1000, 150, 14), huawei: word('HUAWEI', 900, 150, 18, 600), honor: word('HONOR', 800, 150, 16, 600),
  'honor-choice': word('HONOR CHOICE', 1300, 130, 20, 600), osta: word('OSTA', 800, 150, 40, 600), xmage: word('XMAGE', 800, 150, 24, 600),
};
// the rear screen on Honor 700
const rear = (a, b) => [800, 800, `<defs>${grad('b', [[0, b], [1, '#05060a']], 'x1="1" y1="0" x2="0" y2="1"')}${blur('s', 40)}</defs><rect width="800" height="800" fill="url(#b)"/><path d="M470 -60 C 640 260, 560 560, 900 800" stroke="${a}" stroke-width="90" fill="none" opacity=".8" filter="url(#s)"/><path d="M470 -60 C 640 260, 560 560, 900 800" stroke="#fff" stroke-width="7" fill="none" opacity=".9"/><text x="70" y="250" font-family="${SANS}" font-weight="600" font-size="170" fill="#fff">9:41</text><text x="76" y="340" font-family="${SANS}" font-weight="400" font-size="58" fill="#fff" opacity=".85">Sat, 26 Dec</text>`];

const used = new Set(Object.values(finishes).flatMap((f) => Object.values(f).map((x) => x.wall)).filter(Boolean));
const jobs = [];
for (const [k, [fam, cols, dark = 0, w = 900, h = 1960]] of Object.entries(WALLS)) if (used.has(k)) jobs.push(png(`wall-${k}`, w, h, FAMILY[fam](w, h, cols) + lock(w, h, dark, w > 1000)));
for (const [k, [w, h, b]] of Object.entries(FACES)) jobs.push(png(`wall-${k}`, w, h, b));
for (const [k, ic] of Object.entries(ICON)) jobs.push(png(`mark-${k}`, 768, 768, `<g transform="translate(24 24) scale(30)"><path d="${ic.path}" fill="#fff"/></g>`));
for (const [k, [w, h, b]] of Object.entries(WORDS)) jobs.push(png(`mark-${k}`, w, h, b));
jobs.push(png('rear-blue', ...rear('#7fc4ff', '#1b62c4')), png('rear-pink', ...rear('#ff8fc4', '#b0215f')));
await Promise.all(jobs);
const missing = [...used].filter((k) => !WALLS[k] && !FACES[k]);
if (missing.length) throw new Error(`No artwork for: ${missing}`);
console.log(`${jobs.length} images written to studio/decals`);
