# blastabits.com

The website for **BlasTaBits**: plain HTML, CSS and JavaScript, published to GitHub Pages from the `gh-pages`
branch. No framework and no GitHub Actions: a few Node scripts make the pictures and the pages from the game's
own files, and one script publishes.

```
site/            what gets published (exactly this folder)
  index.html     the page (written by tools/build.mjs: edit the template there, not this file)
  404.html, CNAME, robots.txt, sitemap.xml, site.webmanifest, .nojekyll   (also written by build.mjs)
  css/site.css   the "Bit Bin" look (hand-written)
  js/site.js     menu, hero clip, click-to-play trailer, pop-ins, gallery lightbox (hand-written)
  fonts/         Lilita One + Nunito (SIL Open Font License, licences alongside)
  img/           stills, places, chars, blasters, achievements (made by tools/images.mjs)
  media/         hero loop, trailer, posters (made by tools/video.mjs)
  og-image.jpg   the share picture (made by tools/og.mjs)
tools/           the scripts below
.shots/ .work/   screenshots and scratch files (not committed)
```

Needs Node 22.18+ (24 is fine: the tools import the game's TypeScript word files directly). The tools read the
game checkout at `../blastabits` and the trailer and stills at `E:/film/blastabits`; override with
`BLASTABITS_GAME` and `BLASTABITS_FILM`. They borrow helpers from the game checkout: ffmpeg from its
`node_modules/ffmpeg-static` (or set `FFMPEG`), Playwright from `.tmp/steam/node_modules/playwright-core` (or set
`PLAYWRIGHT_CORE`) with the installed Chrome (or set `CHROME`). Nothing is ever written into the game.

## Commands

| Command | What it does |
|---|---|
| `npm run serve` | Preview: serves `site/` on 0.0.0.0 on a free port (never 8099) and prints the local and Wi-Fi URLs. `-- --port 5321` to ask for one. |
| `npm run build` | Writes `index.html`, `404.html`, sitemap, robots, CNAME, manifest from `tools/content.mjs`, then checks every file they name exists, no local paths leaked, and no forbidden words. |
| `npm run assets` | `images` + `og` + `build`: every picture and the pages. |
| `npm run images` | Stills, place previews, character/blaster cut-outs, achievement icons, icons and fonts into `site/`. |
| `npm run capture -- --base http://127.0.0.1:<port>/blastabits/` | Renders the 14 characters and the blasters + jetpack as transparent cut-outs with the game's own models (needs the game's dev server, below). |
| `npm run video` | The hero loop (`--hero`) and the 720p trailer (`--trailer`); both when no flag. Takes a few minutes. |
| `npm run og` | The 1200 × 630 share picture. |
| `npm run discord` | The Discord server icon into `discord/` (1024 and 512 px PNG + SVG; not published) and a circle-cropped preview in `.shots/`. |
| `npm run shots` | Screenshots at phone, tablet, laptop and wide into `.shots/`, plus the menu, the lightbox and the 404; reports 404s, console errors, horizontal scroll, the first-load weight and that the trailer plays only on a click. |
| `npm run publish` | Pushes `site/` to `gh-pages` on `origin` (see below). `-- --dry-run` to see what it would do. |

### After the game changes

- **Words** (mode, place, blaster names and lines, achievements, perk and streak counts): `npm run build`. They
  come from the game's `src/game/names.ts`, `screens/setup/words.ts`, `strings.ts`, `perks/`, the themes and
  `steam/app/achievements.mjs`. Lines written for the site (feature tiles, specials, alt text) are in
  `tools/content.mjs` and `tools/build.mjs`.
- **Characters or blasters**: start the game's dev server on a free port and capture, then the images:
  ```
  cd ../blastabits && npx vite --port 61922 --strictPort --host 127.0.0.1     # any free port, never 8099
  npm run capture -- --base http://127.0.0.1:61922/blastabits/                 # in this repo; stop vite after
  npm run assets
  ```
- **New footage** (a new trailer or stills in `E:/film/blastabits`): `npm run video`, then `npm run assets`.
  Which stills go where is the `STILLS` table in `tools/content.mjs`; the hero's cuts are `HERO_CUTS` in
  `tools/video.mjs` (chosen to avoid the trailer's captions).
- Then `npm run shots` and look at `.shots/`.

### The Discord links

`DISCORD_URL` at the top of `tools/build.mjs` (use a never-expiring invite). While it is empty there are no Discord
links; set it and `npm run build` adds "Discord" to the top menu and the footer, a "Join the Discord" button to the
closing Play band and `sameAs` to the page's structured data. Then `npm run publish`. The server icon is
`discord/icon-1024.png` (`npm run discord` remakes it).

### The Steam button

`STEAM_URL` at the top of `site/js/site.js`. While it is empty the button says "Coming soon to Steam" and is not a
link. Set it to the store page and every Steam button becomes a link that says `STEAM_LABEL` ("Wishlist on
Steam"; change it to "Get it on Steam" at launch).

## Publishing to blastabits.com

One time, on GitHub and at the domain registrar:

1. Create the public repo `blastabits-site` on GitHub and add it here:
   `git remote add origin https://github.com/<owner>/blastabits-site.git`, then `git push -u origin main`.
2. `npm run publish` (makes the `gh-pages` branch; `site/CNAME` already says `blastabits.com`).
3. GitHub, repo **Settings → Pages**: Source **Deploy from a branch**, branch **gh-pages**, folder **/ (root)**.
   Custom domain: **blastabits.com**, Save.
4. DNS at the registrar for `blastabits.com`:
   - four **A** records for the apex (`@`): `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - optionally the IPv6 **AAAA** records: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
   - a **CNAME** for `www` pointing to `<owner>.github.io` (GitHub then redirects www to the apex)
   - remove any other A/AAAA/ALIAS records on `@` (parking pages)
5. Back in **Settings → Pages**, wait for the DNS check to pass (minutes to an hour), then tick
   **Enforce HTTPS** once it is offered (the certificate can take up to a day the first time).
6. Optional but recommended: verify the domain for your account or org (GitHub **Settings → Pages → Verified
   domains**) so nobody else can claim it for their Pages site.

After that, publishing is just `npm run publish` (it force-pushes a single fresh commit of `site/` to `gh-pages`;
your branches are not touched).

## Sizes

First load (laptop, before scrolling or the trailer): about 170 KB by the load event and about 325 KB once the
page settles, plus the hero clip (2.4 MB WebM / 3.1 MB MP4) that starts after the page has loaded and is skipped
with reduced motion or data saver. The trailer (37 MB, 720p) loads only when its play button is pressed. Every
file is under 50 MB; `site/` is about 55 MB in all.
