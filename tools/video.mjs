// Encodes the site's video from the finished trailer:
//   site/media/hero.mp4 + hero.webm  a muted 19 s loop of clean gameplay (no captions) for the hero
//   site/media/hero-poster.{webp,jpg}  its first frame, shown at once
//   site/media/trailer-720.mp4       the whole trailer, 720p H.264/AAC, faststart (loaded on click)
//   site/media/trailer-poster.{webp,jpg}
// Usage: node tools/video.mjs [--hero] [--trailer]   (both when neither is given)
import { mkdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { FILM, SITE, WORK } from './paths.mjs';
import { ffmpeg } from './run.mjs';

const TRAILER = join(FILM, 'steam/blastabits-trailer-steam.mp4');
const OUT = join(SITE, 'media');
mkdirSync(OUT, { recursive: true });
mkdirSync(WORK, { recursive: true });

/** The hero's pieces of the trailer, [start, end] seconds: desert to Candy Land, then the jungle to Rooftop City. */
const HERO_CUTS = [
  [44, 55],
  [60.2, 68.2],
];
const args = process.argv.slice(2);
const want = (k) => args.length === 0 || args.includes(`--${k}`);
const mb = (p) => `${(statSync(p).size / 1e6).toFixed(2)} MB`;

if (want('hero')) {
  const filters = HERO_CUTS.map(
    ([a, b], i) => `[0:v]trim=${a}:${b},setpts=PTS-STARTPTS,fps=30,scale=960:540:flags=lanczos[v${i}]`,
  );
  const graph = `${filters.join(';')};${HERO_CUTS.map((_, i) => `[v${i}]`).join('')}concat=n=${HERO_CUTS.length}:v=1:a=0,format=yuv420p[out]`;
  const master = join(WORK, 'hero-master.mp4');
  ffmpeg(['-i', TRAILER, '-filter_complex', graph, '-map', '[out]', '-an', '-c:v', 'libx264', '-crf', '14', '-preset', 'fast', master]);
  const mp4 = join(OUT, 'hero.mp4');
  ffmpeg(['-i', master, '-an', '-c:v', 'libx264', '-profile:v', 'high', '-crf', '33', '-preset', 'veryslow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
  const webm = join(OUT, 'hero.webm');
  ffmpeg(['-i', master, '-an', '-c:v', 'libvpx-vp9', '-crf', '42', '-b:v', '1000k', '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', webm]);
  ffmpeg(['-i', master, '-frames:v', '1', '-q:v', '4', join(OUT, 'hero-poster.jpg')]);
  ffmpeg(['-i', master, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '72', join(OUT, 'hero-poster.webp')]);
  console.log(`hero.mp4 ${mb(mp4)}  hero.webm ${mb(webm)}  poster ${mb(join(OUT, 'hero-poster.webp'))}`);
}

if (want('trailer')) {
  const mp4 = join(OUT, 'trailer-720.mp4');
  const common = ['-i', TRAILER, '-vf', 'scale=1280:720:flags=lanczos,fps=30', '-c:v', 'libx264', '-preset', 'slow', '-b:v', '1500k', '-maxrate', '2600k', '-bufsize', '4000k', '-pix_fmt', 'yuv420p', '-profile:v', 'high'];
  const log = join(WORK, 'trailer-2pass').replace(/\\/g, '/');
  ffmpeg([...common, '-pass', '1', '-passlogfile', log, '-an', '-f', 'mp4', process.platform === 'win32' ? 'NUL' : '/dev/null']);
  ffmpeg([...common, '-pass', '2', '-passlogfile', log, '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-movflags', '+faststart', mp4]);
  // The poster: the trailer's title card (the wordmark over the game).
  ffmpeg(['-ss', '4.5', '-i', TRAILER, '-frames:v', '1', '-vf', 'scale=1280:720', '-q:v', '4', join(OUT, 'trailer-poster.jpg')]);
  ffmpeg(['-ss', '4.5', '-i', TRAILER, '-frames:v', '1', '-vf', 'scale=1280:720', '-c:v', 'libwebp', '-quality', '75', join(OUT, 'trailer-poster.webp')]);
  console.log(`trailer-720.mp4 ${mb(mp4)}`);
}
