// A small static server for previews: serves site/ on 0.0.0.0 (so a phone on the same Wi-Fi can open it) on a
// free port (never 8099), with byte ranges (for video seeking) and the 404 page.
// Usage: npm run serve [-- --port 5321]
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { SITE } from './paths.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

const server = createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://x');
  let path = normalize(join(SITE, decodeURIComponent(url.pathname)));
  if (!path.startsWith(SITE)) return void res.writeHead(403).end();
  if (existsSync(path) && statSync(path).isDirectory()) path = join(path, 'index.html');
  let status = 200;
  if (!existsSync(path)) {
    path = join(SITE, '404.html');
    status = 404;
  }
  const size = statSync(path).size;
  const headers = { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
  const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
  if (range && status === 200) {
    const start = range[1] ? Number(range[1]) : size - Number(range[2]);
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    return void createReadStream(path, { start, end }).pipe(res);
  }
  res.writeHead(status, { ...headers, 'Content-Length': size });
  if (req.method === 'HEAD') return void res.end();
  createReadStream(path).pipe(res);
});

const at = process.argv.indexOf('--port');
const want = at >= 0 ? Number(process.argv[at + 1]) : 0;
const listen = (port) =>
  server.listen(port === 8099 ? 0 : port, '0.0.0.0', () => {
    const { port: p } = server.address();
    if (p === 8099) return void server.close(() => listen(0));
    const lan = Object.values(networkInterfaces())
      .flat()
      .filter((n) => n && n.family === 'IPv4' && !n.internal)
      .map((n) => `http://${n.address}:${p}/`);
    console.log(`BlasTaBits site: http://localhost:${p}/`);
    for (const u of lan) console.log(`  on your network: ${u}`);
  });
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE' && want) {
    console.log(`port ${want} is busy, picking a free one`);
    listen(0);
  } else throw e;
});
listen(want);
