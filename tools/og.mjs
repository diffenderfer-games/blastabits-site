// The share picture (og:image, 1200 × 630): the Steam library hero art (Candy Land, no text) under the block
// wordmark and the tagline, drawn by the browser with the site's own fonts and styles.
// Usage: node tools/og.mjs   -> site/og-image.jpg
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { TAGLINE } from './content.mjs';
import { browser, GAME, SITE, WORK } from './paths.mjs';

const art = pathToFileURL(join(GAME, 'steam/store/art/library-hero.png')).href;
const css = pathToFileURL(join(SITE, 'css/site.css')).href;
const colours = ['#ff4f8b', '#ffd23f', '#8ee03c', '#3fa7ff', '#b87bff'];
const letters = [...'BlasTaBits']
  .map((ch, i) => `<span class="l" style="--i:${i};--c:${colours[i % 5]}">${ch}</span>`)
  .join('');
const html = `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="${css}">
<style>
  html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; background: #170d2e; }
  .og { position: relative; width: 1200px; height: 630px; display: grid; place-items: center; text-align: center; }
  .og .bg { position: absolute; inset: 0; background: url('${art}') 42% 50% / auto 100% no-repeat; }
  .og::after { content: ''; position: absolute; inset: 0;
    background: radial-gradient(ellipse 62% 52% at 50% 50%, #170d2ecc, #170d2e55 70%, #170d2e22),
                linear-gradient(#170d2e00 60%, #170d2ecc); }
  .og .in { position: relative; z-index: 1; display: grid; gap: 26px; justify-items: center; }
  .wordmark { font-size: 96px; gap: 10px; }
  .wordmark .l { animation: none; }
  .tagline { font-size: 44px; margin: 0; }
  .url { font: 800 24px var(--body); color: var(--gold); letter-spacing: 0.06em; text-shadow: 0 2px 8px #000c; }
</style></head><body><div class="og"><div class="bg"></div><div class="in">
<div class="wordmark">${letters}</div><p class="tagline">${TAGLINE}</p><div class="url">BLASTABITS.COM</div>
</div></div></body></html>`;
const file = join(WORK, 'og.html');
writeFileSync(file, html);

const b = await browser();
const page = await b.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(pathToFileURL(file).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
await page.screenshot({ path: join(SITE, 'og-image.jpg'), type: 'jpeg', quality: 88 });
await b.close();
console.log('site/og-image.jpg');
