// The Discord server icon: the site's pink "B" block (favicon.svg) on the night sky, with candy bits bursting
// out around it. Discord shows server icons as a circle, so everything sits inside the middle circle.
// Usage: node tools/discord.mjs   -> discord/icon-1024.png, discord/icon-512.png, discord/icon.svg,
//                                    .shots/discord-preview.png (how it looks cropped, big and small)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { browser, SITE, WORK } from './paths.mjs';

const ROOT = join(SITE, '..');
const OUT = join(ROOT, 'discord');
const SHOTS = join(ROOT, '.shots');
mkdirSync(OUT, { recursive: true });
mkdirSync(SHOTS, { recursive: true });

// The block itself, lifted out of the favicon (everything inside its rotate group, plus the defs it uses).
const fav = readFileSync(join(SITE, 'favicon.svg'), 'utf8');
const defs = fav.match(/<defs>([\s\S]*?)<\/defs>/)[1];
const block = fav.match(/<g transform="rotate\(0 256 256\)">([\s\S]*)<\/g><\/svg>/)[1];

// One bit: a little toy cube (face, darker side below, shine on top), centred on 0,0.
const bit = (x, y, s, rot, c, dark) =>
  `<g transform="translate(${x} ${y}) rotate(${rot})">` +
  `<rect x="${-s / 2}" y="${-s / 2 + s * 0.2}" width="${s}" height="${s}" rx="${s * 0.22}" fill="${dark}"/>` +
  `<rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${s * 0.22}" fill="${c}"/>` +
  `<rect x="${-s / 2 + s * 0.16}" y="${-s / 2 + s * 0.12}" width="${s * 0.68}" height="${s * 0.16}" rx="${s * 0.08}" fill="#fff" opacity="0.5"/>` +
  `</g>`;
const C = {
  pink: ['#ff4f8b', '#b8235a'],
  gold: ['#ffd23f', '#c79a12'],
  green: ['#8ee03c', '#58a01c'],
  sky: ['#3fa7ff', '#1d6bb8'],
  violet: ['#b87bff', '#7a43c9'],
};
// [angle from the top in degrees, distance from the centre, size, spin, colour]; all inside the 512 circle.
const BITS = [
  [-62, 196, 46, -18, 'gold'],
  [-28, 214, 30, 22, 'sky'],
  [18, 206, 40, 14, 'green'],
  [58, 200, 34, -26, 'violet'],
  [96, 206, 44, 30, 'gold'],
  [132, 198, 30, -12, 'pink'],
  [172, 200, 38, 20, 'sky'],
  [-150, 204, 32, -30, 'green'],
  [-112, 206, 42, 12, 'violet'],
  [-86, 168, 22, 40, 'pink'],
  [36, 176, 20, -40, 'gold'],
  [146, 172, 22, 35, 'violet'],
];
// Push the outer bits out as far as the circle allows, to leave room for their streaks.
for (const b of BITS) if (b[1] > 190) b[1] = Math.min(b[1] + 14, 246 - b[2] * 0.72);
const bits = BITS.map(([a, r, s, rot, c]) => {
  const t = (a * Math.PI) / 180;
  return bit((256 + r * Math.sin(t)).toFixed(1), (256 - r * Math.cos(t)).toFixed(1), s, rot, ...C[c]);
}).join('');

// Speed streaks from behind the block out towards the bigger bits: tapered, fading out, and stopping well short of
// the bit so they never touch it.
const streaks = BITS.filter((b) => b[1] > 190)
  .map(([a, r, s, , c], i) => {
    const t = (a * Math.PI) / 180;
    const ux = Math.sin(t);
    const uy = -Math.cos(t);
    const from = 100; // starts under the block, so it seems to come from it
    const to = r - s * 0.72 - 10;
    const w = 6 + s * 0.1;
    const pt = (d, side) => `${(256 + d * ux + side * -uy).toFixed(1)} ${(256 + d * uy + side * ux).toFixed(1)}`;
    return (
      `<linearGradient id="st${i}" gradientUnits="userSpaceOnUse" x1="${pt(from, 0).replace(' ', '" y1="')}" x2="${pt(to, 0).replace(' ', '" y2="')}">` +
      `<stop offset="0" stop-color="${C[c][0]}" stop-opacity="0"/><stop offset="0.45" stop-color="${C[c][0]}" stop-opacity="0.15"/><stop offset="1" stop-color="${C[c][0]}" stop-opacity="0.6"/></linearGradient>` +
      `<path d="M${pt(from, 0)} L${pt(to, -w / 2)} Q${pt(to + w * 0.7, 0)} ${pt(to, w / 2)} Z" fill="url(#st${i})"/>`
    );
  })
  .join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs>${defs}</defs>
<rect width="512" height="512" fill="url(#night)"/>
<circle cx="256" cy="256" r="230" fill="url(#halo)"/>
${streaks}
<g transform="translate(256 262) scale(0.58) translate(-256 -256)">${block}</g>
${bits}
</svg>`;
writeFileSync(join(OUT, 'icon.svg'), svg);

const b = await browser();
const page = await b.newPage({ viewport: { width: 1024, height: 1024 } });
const shot = async (html, w, h, path) => {
  const f = join(WORK, 'discord.html');
  writeFileSync(f, `<!doctype html><html><body style="margin:0;background:#313338">${html}</body></html>`);
  await page.setViewportSize({ width: w, height: h });
  await page.goto(pathToFileURL(f).href);
  await page.screenshot({ path, omitBackground: false });
};
const img = (size) =>
  `<img src="${pathToFileURL(join(OUT, 'icon.svg')).href}" width="${size}" height="${size}" style="display:block">`;
await shot(img(1024), 1024, 1024, join(OUT, 'icon-1024.png'));
await shot(img(512), 512, 512, join(OUT, 'icon-512.png'));
// The preview: cropped to a circle the way Discord shows it, on Discord's dark grey, big and at list size.
const round = (s) =>
  `<img src="${pathToFileURL(join(OUT, 'icon-512.png')).href}" width="${s}" height="${s}" style="border-radius:50%;display:block">`;
await shot(
  `<div style="display:flex;gap:40px;align-items:center;padding:40px">${round(512)}<div style="display:grid;gap:16px">${round(128)}${round(48)}</div></div>`,
  780,
  592,
  join(SHOTS, 'discord-preview.png'),
);
await b.close();
console.log('discord/icon-1024.png, discord/icon-512.png, discord/icon.svg, .shots/discord-preview.png');
