// Renders the characters and the blasters as clean cut-outs (transparent PNGs) with the game's own models.
//
// It needs the game's dev server (read-only use of the game):
//   cd ../blastabits && npx vite --port <free port> --strictPort      (never 8099)
//   node tools/capture.mjs --base http://127.0.0.1:<port>/blastabits/
//
// It opens the game's lab page (so Vite has its modules ready), then, inside the page, imports the game's own
// figure, preset, material and blaster modules and renders each one with three.js on a transparent canvas: the
// same models, materials and tone mapping as the lab's turnarounds, without their blue backdrop.
// Output: .work/capture/char-<id>.png, blaster-<id>.png and capture.json (names, in the game's order).
// Then `node tools/images.mjs` makes the site's WebP/PNG sizes from them.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { browser, WORK } from './paths.mjs';

const args = process.argv.slice(2);
const at = args.indexOf('--base');
const base = at >= 0 ? args[at + 1] : 'http://127.0.0.1:5420/blastabits/';
const OUT = join(WORK, 'capture');
mkdirSync(OUT, { recursive: true });

const b = await browser();
const page = await b.newPage({ viewport: { width: 900, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`${base}lab.html?still=1&view=char&who=adventurer`, { waitUntil: 'load' });
await page.waitForSelector('html[data-ready="1"]', { timeout: 120_000 });

const result = await page.evaluate(async (root) => {
  // three as the game's modules import it (Vite's pre-bundled copy, so classes match)
  const src = await (await fetch(`${root}src/game/lab/views/char.ts`)).text();
  const threeUrl = src.match(/from\s+["']([^"']*\/deps\/three\.js[^"']*)["']/)?.[1];
  if (!threeUrl) throw new Error('three not found in the lab module');
  const T = await import(threeUrl);
  const { buildFigure } = await import(`${root}src/game/character/figure.ts`);
  const { PRESETS } = await import(`${root}src/game/character/presets.ts`);
  const { createVoxelMaterials } = await import(`${root}src/game/engine/voxel-material.ts`);
  const { buildLauncher } = await import(`${root}src/game/play/launcher-models.ts`);
  const { buildJetpack } = await import(`${root}src/game/play/jetpack-model.ts`);
  const { LAUNCHERS } = await import(`${root}src/game/sim/schema.ts`);
  const { LAUNCHER_NAMES } = await import(`${root}src/game/names.ts`);

  const gl = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  gl.outputColorSpace = T.SRGBColorSpace;
  gl.toneMapping = T.ACESFilmicToneMapping;
  gl.setPixelRatio(1);
  gl.setClearColor(0x000000, 0);
  const material = createVoxelMaterials({ jitter: 0.04, aoMin: 0.55 }).opaque;

  const studio = () => {
    const scene = new T.Scene();
    scene.add(new T.HemisphereLight(0xfff4e8, 0x5a4a8a, 1.55), new T.AmbientLight(0xffffff, 0.3));
    const key = new T.DirectionalLight(0xffffff, 2.3);
    key.position.set(6, 14, 10);
    const rim = new T.DirectionalLight(0xc9b3ff, 1.1);
    rim.position.set(-8, 6, -8);
    scene.add(key, rim);
    return scene;
  };
  const shot = (scene, camera, w, h) => {
    gl.setSize(w, h, false);
    gl.render(scene, camera);
    return gl.domElement.toDataURL('image/png');
  };
  const idle = (f) => {
    f.bone('armL').rotation.set(0, 0, -0.12);
    f.bone('armR').rotation.set(0, 0, 0.12);
    f.bone('foreL').rotation.set(-0.15, 0, 0);
    f.bone('foreR').rotation.set(-0.15, 0, 0);
  };

  // Characters: one camera for all (the same framing and scale), feet on the same line.
  const figures = PRESETS.map((p) => {
    const f = buildFigure(p.build(), material);
    idle(f);
    f.root.rotation.y = -0.45;
    f.root.updateMatrixWorld(true);
    return { p, f, box: new T.Box3().setFromObject(f.root) };
  });
  const top = Math.max(...figures.map((x) => x.box.max.y));
  const half = Math.max(...figures.map((x) => Math.max(-x.box.min.x, x.box.max.x, -x.box.min.z, x.box.max.z)));
  const CW = 1000;
  const CH = 1500;
  const cam = new T.PerspectiveCamera(22, CW / CH, 0.1, 400);
  const midY = top / 2;
  const fitH = (top * 1.06) / 2 / Math.tan((cam.fov * Math.PI) / 360);
  const fitW = (half * 2.3) / 2 / Math.tan((cam.fov * Math.PI) / 360) / cam.aspect;
  const dist = Math.max(fitH, fitW) + half;
  cam.position.set(0, midY + 1.2, dist);
  cam.lookAt(0, midY, 0);
  const chars = figures.map(({ p, f }) => {
    const scene = studio();
    scene.add(f.root);
    return { id: p.id, name: p.name, png: shot(scene, cam, CW, CH) };
  });

  // Blasters: each fills its frame, three-quarter from the front-left (the lab's 3/4 view).
  const BW = 1100;
  const BH = 770;
  const prop = (id) => {
    let model;
    if (id === 'pack') model = buildJetpack().group;
    else {
      const p = buildLauncher(id);
      p.paint(0.6, 0xf48, 0x2dd4c0 << 4);
      model = p.group;
    }
    const box = new T.Box3().setFromObject(model);
    model.position.sub(box.getCenter(new T.Vector3()));
    const g = new T.Group();
    g.rotation.y = id === 'pack' ? 0 : Math.PI;
    g.add(model);
    return { g, radius: box.getSize(new T.Vector3()).length() / 2 };
  };
  const bcam = new T.PerspectiveCamera(30, BW / BH, 0.1, 400);
  const blasters = [...LAUNCHERS, 'pack'].map((id) => {
    const { g, radius } = prop(id);
    const scene = studio();
    scene.add(g);
    const yaw = -0.75;
    const pitch = 0.35;
    const d = radius / Math.tan((bcam.fov * Math.PI) / 360) + radius * 0.05;
    bcam.position.set(Math.sin(yaw) * Math.cos(pitch) * d, Math.sin(pitch) * d, Math.cos(yaw) * Math.cos(pitch) * d);
    bcam.lookAt(0, 0, 0);
    bcam.updateProjectionMatrix();
    return { id, name: id === 'pack' ? 'Jetpack' : LAUNCHER_NAMES[id], png: shot(scene, bcam, BW, BH) };
  });
  // Trim the empty edges: the characters by one box for all (so they keep the same scale and feet line), each
  // blaster by its own, with a little margin.
  const load = (src) =>
    new Promise((ok) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.src = src;
    });
  const bbox = async (src) => {
    const img = await load(src);
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++)
      for (let x = 0; x < c.width; x++)
        if (d[(y * c.width + x) * 4 + 3] > 8) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    return { img, x0, y0, x1, y1 };
  };
  const crop = (img, x, y, w, h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d').drawImage(img, -x, -y);
    return c.toDataURL('image/png');
  };
  const cb = await Promise.all(chars.map((c) => bbox(c.png)));
  const pad = 12;
  const ux0 = Math.max(0, Math.min(...cb.map((b) => b.x0)) - pad);
  const uy0 = Math.max(0, Math.min(...cb.map((b) => b.y0)) - pad);
  const ux1 = Math.min(CW, Math.max(...cb.map((b) => b.x1)) + pad);
  const uy1 = Math.min(CH, Math.max(...cb.map((b) => b.y1)) + pad);
  chars.forEach((c, i) => (c.png = crop(cb[i].img, ux0, uy0, ux1 - ux0, uy1 - uy0)));
  for (const x of blasters) {
    const b = await bbox(x.png);
    const m = 14;
    x.png = crop(b.img, b.x0 - m, b.y0 - m, b.x1 - b.x0 + 2 * m, b.y1 - b.y0 + 2 * m);
  }
  return { chars, blasters };
}, new URL(base).pathname);

const save = (name, dataUrl) => writeFileSync(join(OUT, name), Buffer.from(dataUrl.split(',')[1], 'base64'));
for (const c of result.chars) save(`char-${c.id}.png`, c.png);
for (const x of result.blasters) save(`blaster-${x.id}.png`, x.png);
writeFileSync(
  join(OUT, 'capture.json'),
  JSON.stringify(
    {
      chars: result.chars.map(({ id, name }) => ({ id, name })),
      blasters: result.blasters.map(({ id, name }) => ({ id, name })),
    },
    null,
    2,
  ),
);
console.log(`${result.chars.length} characters, ${result.blasters.length} blasters -> ${OUT}`);
if (errors.length) console.log('page errors:', errors.join(' | '));
await b.close();
