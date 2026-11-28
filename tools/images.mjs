// Makes every picture the site uses, in the sizes it asks for, from the game's own art:
//   gameplay stills (the film's final1080/*.jpg)     -> site/img/stills/<name>-{640,1280,1920}.webp + <name>-1280.jpg
//   place previews (the setup screen's previews)     -> site/img/places/<id>.webp + .jpg
//   characters and blasters (.work/capture, made by tools/capture.mjs) -> site/img/chars|blasters/<id>-<w>.webp + .png
//   achievement icons (steam/steamworks/icons)       -> site/img/achievements/<ID>.webp + .png
//   icons (the game's public/)                       -> site/ (favicon.svg, favicon.ico, apple-touch-icon.png, icon-*.png)
//   fonts (the game's @fontsource, OFL)              -> site/fonts/
// Usage: node tools/images.mjs
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { ALL_STILLS, PLACES, slug as stem } from './content.mjs';
import { FILM, GAME, SITE, WORK } from './paths.mjs';
import { ffmpeg } from './run.mjs';

const IMG = join(SITE, 'img');
const dir = (d) => (mkdirSync(join(IMG, d), { recursive: true }), join(IMG, d));
let bytes = 0;
const out = (p) => ((bytes += statSync(p).size), p);
const copy = (src, dst) => (copyFileSync(src, dst), out(dst));

// Gameplay stills: every one the page names (content.mjs STILLS), all three widths.
const stills = dir('stills');
for (const f of readdirSync(stills)) rmSync(join(stills, f));
const names = ALL_STILLS;
for (const name of names) {
  const src = join(FILM, 'final1080', `${name}.jpg`);
  if (!existsSync(src)) throw new Error(`missing still ${src}`);
  const slug = stem(name);
  for (const w of [640, 1280, 1920]) {
    const o = join(stills, `${slug}-${w}.webp`);
    ffmpeg(['-i', src, '-vf', `scale=${w}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', w > 1280 ? '74' : '78', o]);
    out(o);
  }
  const jpg = join(stills, `${slug}-1280.jpg`);
  ffmpeg(['-i', src, '-vf', 'scale=1280:-2:flags=lanczos', '-q:v', '5', jpg]);
  out(jpg);
}

// Places: the setup screen's preview pictures (800 × 500).
const places = dir('places');
for (const p of PLACES) {
  const src = join(GAME, 'src/game/screens/setup/previews', `${p.id}.webp`);
  copy(src, join(places, `${p.id}.webp`));
  const jpg = join(places, `${p.id}.jpg`);
  ffmpeg(['-i', src, '-q:v', '5', jpg]);
  out(jpg);
}

// Characters and blasters: the cut-outs from tools/capture.mjs.
const cap = join(WORK, 'capture');
if (!existsSync(join(cap, 'capture.json'))) throw new Error('run tools/capture.mjs first');
const captured = JSON.parse(readFileSync(join(cap, 'capture.json'), 'utf8'));
const cutout = (src, folder, id, widths) => {
  const d = dir(folder);
  for (const w of widths) {
    const o = join(d, `${id}-${w}.webp`);
    ffmpeg(['-i', src, '-vf', `scale=${w}:-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '84', '-pix_fmt', 'yuva420p', o]);
    out(o);
  }
  const png = join(d, `${id}-${widths[0]}.png`);
  ffmpeg(['-i', src, '-vf', `scale=${widths[0]}:-2:flags=lanczos`, '-compression_level', '9', png]);
  out(png);
};
for (const c of captured.chars) cutout(join(cap, `char-${c.id}.png`), 'chars', c.id, [200, 400]);
for (const b of captured.blasters) cutout(join(cap, `blaster-${b.id}.png`), 'blasters', b.id, [240, 480]);

// Achievements: the earned icons, 256 px (shown at about 96).
const ach = dir('achievements');
const icons = join(GAME, 'steam/steamworks/icons');
for (const f of readdirSync(icons).filter((f) => /^[A-Z0-9_]+\.png$/.test(f) && !f.includes('_locked') && f !== 'sheet.png')) {
  const id = basename(f, '.png');
  const w = join(ach, `${id}.webp`);
  ffmpeg(['-i', join(icons, f), '-vf', 'scale=192:192:flags=lanczos', '-c:v', 'libwebp', '-quality', '82', w]);
  out(w);
  const p = join(ach, `${id}.png`);
  ffmpeg(['-i', join(icons, f), '-vf', 'scale=96:96:flags=lanczos', '-compression_level', '9', p]);
  out(p);
}

// Icons: the game's own.
for (const f of ['favicon.svg', 'favicon.ico', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'])
  copy(join(GAME, 'public', f), join(SITE, f));

// Fonts (SIL Open Font License: the licence goes with them).
const fonts = join(SITE, 'fonts');
mkdirSync(fonts, { recursive: true });
const fs = join(GAME, 'node_modules/@fontsource');
copyFileSync(join(fs, 'lilita-one/files/lilita-one-latin-400-normal.woff2'), join(fonts, 'lilita-one-latin-400.woff2'));
for (const w of [600, 800]) copyFileSync(join(fs, `nunito/files/nunito-latin-${w}-normal.woff2`), join(fonts, `nunito-latin-${w}.woff2`));
copyFileSync(join(fs, 'lilita-one/LICENSE'), join(fonts, 'LICENSE-lilita-one.txt'));
copyFileSync(join(fs, 'nunito/LICENSE'), join(fonts, 'LICENSE-nunito.txt'));

console.log(`${names.length} stills, ${PLACES.length} places, ${captured.chars.length} characters, ${captured.blasters.length} blasters: ${(bytes / 1e6).toFixed(1)} MB`);
