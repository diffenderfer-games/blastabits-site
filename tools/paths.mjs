// Where the tools find the game, the film and the helpers. Every path can be overridden with an env variable.
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SITE = join(ROOT, 'site');
export const WORK = join(ROOT, '.work');

/** The game's checkout (read only: the tools never write there). */
export const GAME = resolve(process.env.BLASTABITS_GAME ?? join(ROOT, '..', 'blastabits'));
/** The trailer and the gameplay stills (made by the game's film tools). */
export const FILM = resolve(process.env.BLASTABITS_FILM ?? 'E:/film/blastabits');

export const FFMPEG = process.env.FFMPEG ?? join(GAME, 'node_modules/ffmpeg-static/ffmpeg.exe');
export const PLAYWRIGHT = process.env.PLAYWRIGHT_CORE ?? join(GAME, '.tmp/steam/node_modules/playwright-core/index.js');

const CHROMES = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];
export const CHROME = CHROMES.find((p) => p && existsSync(p));

export async function playwright() {
  const mod = await import(pathToFileURL(PLAYWRIGHT).href);
  return (mod.default ?? mod).chromium;
}

export async function browser() {
  const chromium = await playwright();
  return chromium.launch({ executablePath: CHROME, args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--enable-gpu'] });
}
