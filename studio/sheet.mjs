// Tiles images on white: node studio/sheet.mjs out.jpg a.png b.png ...
import sharp from 'sharp';
const [out, ...files] = process.argv.slice(2);
const cols = Math.min(files.length, files.length > 12 ? 7 : 4), s = Math.floor(2000 / cols), h = +(process.env.H ?? s);
const tiles = await Promise.all(files.map(async (f, i) => ({ input: await sharp(f).resize(s, h, { fit: 'contain', background: '#fff' }).flatten({ background: '#fff' }).toBuffer(), left: (i % cols) * s, top: Math.floor(i / cols) * h })));
await sharp({ create: { width: cols * s, height: Math.ceil(files.length / cols) * h, channels: 3, background: '#fff' } }).composite(tiles).jpeg({ quality: 88 }).toFile(out);
