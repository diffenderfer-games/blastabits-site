// Checks the site the way a visitor sees it, and takes full-page screenshots into .shots/:
//   phone 390 × 844 (2×, touch), tablet 820 × 1180, laptop 1440 × 900, wide 1920 × 1080.
// For each: every request that fails or 404s, console errors, horizontal scroll. Then the first-load weight
// (before the trailer is clicked, without scrolling) and a check that the trailer plays when clicked.
// Usage: npm run shots
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { browser, ROOT } from './paths.mjs';

const SHOTS = join(ROOT, '.shots');
mkdirSync(SHOTS, { recursive: true });

const server = spawn(process.execPath, [join(ROOT, 'tools/serve.mjs')], { stdio: ['ignore', 'pipe', 'inherit'] });
const base = await new Promise((ok) =>
  server.stdout.on('data', (d) => {
    const m = String(d).match(/http:\/\/localhost:\d+\//);
    if (m) ok(m[0]);
  }),
);

const SIZES = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  tablet: { viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, hasTouch: true },
  laptop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  wide: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 },
};

const b = await browser();
let failed = 0;
try {
  for (const [name, opts] of Object.entries(SIZES)) {
    const ctx = await b.newContext(opts);
    const page = await ctx.newPage();
    const problems = [];
    page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));
    page.on('pageerror', (e) => problems.push(`page error: ${e}`));
    page.on('requestfailed', (r) => {
      const why = r.failure()?.errorText ?? '';
      if (!why.includes('ERR_ABORTED')) problems.push(`failed: ${r.url()} ${why}`);
    });
    page.on('response', (r) => r.status() >= 400 && problems.push(`${r.status()}: ${r.url()}`));
    await page.goto(base, { waitUntil: 'load' });
    // scroll through so lazy pictures load and blocks pop in
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += opts.viewport.height * 0.7) {
      await page.evaluate((top) => scrollTo(0, top), y);
      await page.waitForTimeout(140);
    }
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(900);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (wide > 0) problems.push(`horizontal scroll: ${wide}px`);
    const broken = await page.evaluate(() =>
      [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map((i) => i.currentSrc || i.src),
    );
    for (const u of broken) problems.push(`broken image: ${u}`);
    // Chrome can't draw one image taller than ~16k pixels: a tall page at 2x goes in parts (name-part1.png, ...).
    const full = await page.evaluate(() => document.documentElement.scrollHeight);
    const part = Math.floor(15000 / (opts.deviceScaleFactor ?? 1));
    if (full <= part) await page.screenshot({ path: join(SHOTS, `${name}.png`), fullPage: true });
    else
      for (let y = 0, i = 1; y < full; y += part, i++)
        await page.screenshot({
          path: join(SHOTS, `${name}-part${i}.png`),
          fullPage: true,
          clip: { x: 0, y, width: opts.viewport.width, height: Math.min(part, full - y) },
        });
    await page.screenshot({ path: join(SHOTS, `${name}-top.png`) });
    console.log(`${name}: ${problems.length ? problems.join('\n  ') : 'ok'}`);
    failed += problems.length;
    await ctx.close();
  }

  // The phone menu, the lightbox and the 404 page.
  {
    const ctx = await b.newContext(SIZES.phone);
    const page = await ctx.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await page.click('.menu-btn');
    await page.waitForTimeout(400);
    await page.screenshot({ path: join(SHOTS, 'phone-menu.png') });
    await page.click('.menu-btn');
    await page.locator('.gallery button').first().scrollIntoViewIfNeeded();
    await page.locator('.gallery button').first().click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: join(SHOTS, 'phone-lightbox.png') });
    await page.goto(`${base}no-such-page`, { waitUntil: 'load' });
    await page.waitForTimeout(800);
    await page.screenshot({ path: join(SHOTS, 'phone-404.png') });
    await ctx.close();
  }
  {
    const ctx = await b.newContext(SIZES.laptop);
    const page = await ctx.newPage();
    await page.goto(base, { waitUntil: 'load' });
    await page.locator('.gallery button').nth(2).scrollIntoViewIfNeeded();
    await page.locator('.gallery button').nth(2).click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: join(SHOTS, 'laptop-lightbox.png') });
    await ctx.close();
  }

  // First load: what a visitor downloads before touching anything (no scrolling, no trailer).
  const ctx = await b.newContext(SIZES.laptop);
  const page = await ctx.newPage();
  const sizes = new Map();
  page.on('response', async (r) => {
    try {
      const len = Number(r.headers()['content-length'] ?? (await r.body()).length);
      sizes.set(r.url(), len);
    } catch {}
  });
  await page.goto(base, { waitUntil: 'load' });
  const loadBytes = [...sizes.values()].reduce((a, c) => a + c, 0);
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(2500);
  const all = [...sizes.entries()];
  const total = all.reduce((a, [, c]) => a + c, 0);
  const video = all.filter(([u]) => /hero\.(webm|mp4)/.test(u)).reduce((a, [, c]) => a + c, 0);
  const kb = (n) => `${(n / 1024).toFixed(0)} KB`;
  console.log(`first load (laptop): ${kb(loadBytes)} by the load event; ${kb(total - video)} without the hero clip; ${kb(total)} with it (${all.length} files)`);
  for (const [u, c] of all.sort((a, z) => z[1] - a[1]).slice(0, 8)) console.log(`  ${kb(c).padStart(8)}  ${u.replace(base, '')}`);

  // The trailer loads only on a click, and plays.
  const before = [...sizes.keys()].some((u) => u.includes('trailer-720'));
  await page.click('[data-trailer]');
  await page.waitForTimeout(2500);
  const state = await page.evaluate(() => {
    const v = document.querySelector('#trailer video');
    return v ? { time: v.currentTime, ready: v.readyState, w: v.videoWidth } : null;
  });
  console.log(`trailer: requested before click ${before}; after click ${JSON.stringify(state)}`);
  if (before || !state || state.w === 0) failed++;
  await ctx.close();
} finally {
  await b.close();
  server.kill();
}
process.exit(failed ? 1 : 0);
