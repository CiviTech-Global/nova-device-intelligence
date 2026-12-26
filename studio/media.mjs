// Turns studio output into what the site serves: responsive AVIF/WebP, compressed GLBs, shelf crops and share cards.
//   node studio/media.mjs            only what changed since last time
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url)), OUT = join(HERE, 'out'), WEB = join(HERE, '../apps/web'), MEDIA = join(WEB, 'public/media');
const finishes = JSON.parse(readFileSync(join(HERE, '../packages/shared/src/finishes.json'), 'utf8'));
const stale = (src, dst) => !existsSync(dst) || statSync(dst).mtimeMs < statSync(src).mtimeMs;
const pool = async (jobs, n = 6) => { const q = [...jobs]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await q.shift()(); })); };
const jobs = [];
const files = readdirSync(OUT).filter((f) => f.endsWith('.png') && !f.startsWith('preview-'));

for (const f of files.filter((f) => f.includes('--'))) {
  const src = join(OUT, f), [pid, fin, shot] = basename(f, '.png').split('--'), dir = join(MEDIA, pid);
  mkdirSync(dir, { recursive: true });
  for (const w of [400, 800, 1200]) { const dst = join(dir, `${fin}-${shot}-${w}.avif`); if (stale(src, dst)) jobs.push(() => sharp(src).resize(w).avif({ quality: 62, effort: 5 }).toFile(dst)); }
  const webp = join(dir, `${fin}-${shot}-800.webp`); if (stale(src, webp)) jobs.push(() => sharp(src).resize(800).webp({ quality: 82, alphaQuality: 90 }).toFile(webp));
}
mkdirSync(join(MEDIA, 'scenes'), { recursive: true });
for (const f of files.filter((f) => f.startsWith('scene-'))) {
  const src = join(OUT, f), name = basename(f, '.png').slice(6), tall = name.endsWith('tall');
  for (const w of tall ? [640, 960, 1200] : [1280, 1920, 2560]) { const dst = join(MEDIA, 'scenes', `${name}-${w}.avif`); if (stale(src, dst)) jobs.push(() => sharp(src).resize(w).avif({ quality: 58, effort: 5 }).toFile(dst)); }
  const jpg = join(MEDIA, 'scenes', `${name}.jpg`); if (stale(src, jpg)) jobs.push(() => sharp(src).resize(tall ? 960 : 1600).jpeg({ quality: 80, mozjpeg: true }).toFile(jpg));
}

// The shelf shows products side by side at one true scale: crop each to its solid pixels, then size by millimetres.
const SHELF = [['iphone-18-pro', 'back'], ['galaxy-s26-ultra', 'back'], ['ipad-pro-11', 'back', 'silver'], ['pixel-11-pro', 'back'], ['huawei-osta-o1-pro', 'back'], ['iphone-air', 'back'], ['oneplus-15', 'back'], ['huawei-mate-90-air', 'back'], ['honor-700', 'back'], ['iphone-17', 'back', 'sage'], ['galaxy-s26', 'back'], ['honor-choice-t20', 'back'], ['galaxy-tab-s12-plus', 'front'],
  ['iphone-17-silicone-case', 'back'], ['apple-watch-series-12', 'front', 'light-gold'], ['galaxy-watch9', 'front'], ['airpods-pro-3', 'front'], ['galaxy-buds4-pro', 'front'], ['apple-40w-adapter', 'front']];
const scalePath = join(OUT, 'scale.json'), shelf = [], PX_MM = 4;
if (existsSync(scalePath)) {
  const scale = JSON.parse(readFileSync(scalePath, 'utf8'));
  mkdirSync(join(MEDIA, 'shelf'), { recursive: true });
  for (const [pid, shot, fin = Object.keys(finishes[pid])[0]] of SHELF) {
    const src = join(OUT, `${pid}--${fin}--${shot}.png`), s = scale[`${pid}--${shot}`];
    if (!existsSync(src) || !s) continue;
    const { data, info } = await sharp(src).extractChannel(3).raw().toBuffer({ resolveWithObject: true });
    let x0 = info.width, x1 = 0, y0 = info.height, y1 = 0;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[y * info.width + x] > 245) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, mm = { w: w / s.pxPerMm, h: h / s.pxPerMm }, k = Math.min(1, PX_MM / s.pxPerMm);
    const dst = join(MEDIA, 'shelf', `${pid}.webp`);
    if (stale(src, dst)) jobs.push(() => sharp(src).extract({ left: x0, top: y0, width: w, height: h }).resize(Math.round(w * k)).webp({ quality: 84 }).toFile(dst));
    shelf.push({ id: pid, finish: fin, w: +mm.w.toFixed(1), h: +mm.h.toFixed(1) });
  }
  mkdirSync(join(WEB, 'src/lib'), { recursive: true }); writeFileSync(join(WEB, 'src/lib/shelf.json'), JSON.stringify(shelf) + '\n');
}

// 3D: weld, quantise and meshopt-pack geometry; screens become small WebP files the viewer swaps per finish.
const glbDir = join(OUT, 'glb'), three = join(WEB, 'public/3d');
mkdirSync(join(three, 'walls'), { recursive: true });
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
for (const f of existsSync(glbDir) ? readdirSync(glbDir) : []) {
  const src = join(glbDir, f), dst = join(three, f);
  if (stale(src, dst)) jobs.push(async () => { const d = await io.read(src); await d.transform(dedup(), weld(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }), meshopt({ encoder: MeshoptEncoder, level: 'high' })); await io.write(dst, d); });
}
const walls = new Set(Object.entries(finishes).filter(([p]) => existsSync(join(glbDir, `${p}.glb`))).flatMap(([, f]) => Object.values(f).map((x) => x.wall)).filter(Boolean));
for (const w of walls) { const src = join(HERE, 'decals', `wall-${w}.png`), dst = join(three, 'walls', `${w}.webp`); if (existsSync(src) && stale(src, dst)) jobs.push(() => sharp(src).resize(520).webp({ quality: 82 }).toFile(dst)); }

const hero = join(OUT, 'scene-hero-red-wide.png');
if (existsSync(hero)) jobs.push(() => sharp(hero).resize(1200, 630, { fit: 'cover', position: 'right' }).jpeg({ quality: 82, mozjpeg: true }).toFile(join(WEB, 'public/share.jpg')));
await pool(jobs);
console.log(`${jobs.length} files written; ${shelf.length} on the shelf`);
