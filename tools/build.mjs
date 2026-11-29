// Writes the site's pages from the game's words (content.mjs) and the pictures images.mjs made:
//   site/index.html, site/404.html, site/sitemap.xml, site/robots.txt, site/CNAME, site/.nojekyll,
//   site/site.webmanifest
// Then checks that every file the pages name exists and that no player-facing word is on the forbidden list.
// Usage: node tools/build.mjs
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as C from './content.mjs';
import { SITE } from './paths.mjs';

const ORIGIN = 'https://blastabits.com/';
const PLAY_URL = 'https://diffenderfer.games/blastabits/';
const STUDIO_URL = 'https://diffenderfer.games/';
/**
 * The BlasTaBits Discord server invite (e.g. 'https://discord.gg/abc123'; make it a never-expiring invite). Empty
 * leaves every Discord link off the page; set it, then npm run build and npm run publish.
 */
const DISCORD_URL = 'https://discord.gg/E2ESwEZVq';
const CANDY = ['#ff4f8b', '#ffd23f', '#8ee03c', '#3fa7ff', '#b87bff'];
const candy = (i) => CANDY[i % CANDY.length];
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A PNG's size, from its header. */
const pngSize = (p) => {
  const b = readFileSync(join(SITE, p));
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
};

/** What each gameplay still shows (alt text). */
const ALT = {
  '04-sling__c-first': 'A slingshot flings a bit down a village street',
  '03-logo__b-first': 'Bits fly everywhere as a blaster breaks through Candy Land',
  '13-builder__c-first': 'The quick builder throws up yellow walls on a city street',
  '50-online__a-first': 'An online match in Rooftop City: "You blasted one!"',
  '49-split__a-first': 'Four players on one screen in Candy Land',
  '22-break__b-side': 'A computer player leaps past a brick tower as bits fly',
  '33-place-dino__c-orbit': 'Dino Island at sunset, with its volcano and jungle',
  '39-carpet__c-drone': 'A Carpet Blast streak lights up the jungle with fiery trails',
  '42-ffa__c-first': 'A free-for-all by the castle steps, slingshot ready',
  '43-teams__c-first': 'A team match in a snowy Rooftop City',
  '44-gems__a-first': 'Racing for gems down a Candy Land path',
  '45-cube__c-chase': 'Carrying the cube home in Candy Land',
  '46-hill__c-chase': 'Leaping for the hill as bits fly',
  '47-fort__c-drone': 'Forts of yellow walls in the Shipping Yard',
  '48-paint__a-drone': 'Paint Off: the ground splashed in team colours',
  '41-builder__c-lab': 'The model builder: an astronaut being painted voxel by voxel',
  '02-open-rocket__a-first': 'A rocket blaster bursts a wall into bits in the Shipping Yard',
  '01-open-ranger__b-first': 'A Ranger lines up a rival at sunset',
  '30-place-city__b-drone': 'A huge burst of bits over Rooftop City',
  '05-catapult__a-first': 'The catapult sprays bits across the Desert Ruins',
  '37-giantmode__b-side': 'Giant Mode: a giant player stomps through Candy Land',
  '33b-comet__b-comet': 'A comet streaks down over Dino Island',
  '12-clone__b-third': 'Bits burst around a player in the Shipping Yard',
  '31-place-moon__b-orbit': 'Moon Base under the stars',
  '17-sticky__b-first': 'A sticky boomer rides a rival in Candy Land',
  '25-jetpack__a-chase': 'Flying a jetpack over the jungle',
  '38-bitstorm__c-first': 'A Bit Storm pours from a slingshot',
  '21-giant__a-side': 'A giant block bursts into bits beside a knight',
  '34-night__c-first': 'A match at night under glowing lamps',
  '24-fort__a-high': 'Walls going up in the Desert Ruins, seen from above',
  '16-mine__c-first-slow': 'Bits rain into a pond after a Buzz mine pops',
  '53-end__c-drone': 'Meadow Village after a big match',
};
const alt = (name) => ALT[name] ?? 'BlasTaBits gameplay';

/** A gameplay still, responsive. */
const still = (name, { sizes = '(max-width: 600px) 100vw, 33vw', eager = false } = {}) => {
  const s = `img/stills/${C.slug(name)}`;
  return `<picture><source type="image/webp" srcset="${s}-640.webp 640w, ${s}-1280.webp 1280w, ${s}-1920.webp 1920w" sizes="${sizes}"><img src="${s}-1280.jpg" width="1280" height="720" alt="${esc(alt(name))}"${eager ? '' : ' loading="lazy"'} decoding="async"></picture>`;
};

const cutout = (folder, id, widths, sizes, label) => {
  const png = `img/${folder}/${id}-${widths[0]}.png`;
  const { w, h } = pngSize(png);
  return `<picture><source type="image/webp" srcset="${widths.map((x) => `img/${folder}/${id}-${x}.webp ${x}w`).join(', ')}" sizes="${sizes}"><img src="${png}" width="${w}" height="${h}" alt="${esc(label)}" loading="lazy" decoding="async"></picture>`;
};

const wordmark = (cls = '', tag = 'h1') =>
  `<${tag} class="wordmark${cls ? ` ${cls}` : ''}" aria-label="BlasTaBits">${[...'BlasTaBits']
    .map((ch, i) => `<span class="l" aria-hidden="true" style="--i:${i};--c:${candy(i)}">${ch}</span>`)
    .join('')}</${tag}>`;

const ICON = {
  discord: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" fill="#fff"/></svg>',
  play: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 3.5v13l11-6.5z" fill="#fff"/></svg>',
  soon: '<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="3" width="14" height="14" rx="3" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M10 6.5v4l2.6 1.6" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>',
};

const playButton = (extra = '') =>
  `<a class="btn${extra}" href="${PLAY_URL}"><span class="tile">${ICON.play}</span><span class="words"><span class="label">Play the beta</span><small>Free in your browser</small></span></a>`;
const steamButton = () =>
  `<span class="btn violet" data-steam aria-disabled="true"><span class="tile">${ICON.soon}</span><span class="words"><span class="label">Coming soon to Steam</span><small>Windows and Steam Deck</small></span></span>`;

const discordButton = () =>
  DISCORD_URL
    ? `<a class="btn discord" href="${DISCORD_URL}" rel="noopener"><span class="tile">${ICON.discord}</span><span class="words"><span class="label">Join the Discord</span><small>Chat with players · 13+</small></span></a>`
    : '';

const head = (id, title, sub, c) =>
  `<div class="head"><h2 id="${id}-title" style="--c:${c}">${esc(title)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>`;

const features = C.FEATURES.map(
  (f, i) => `<article class="card tray pop" style="--k:${i % 4}">
  <div class="shot">${still(C.STILLS.features[f.id], { sizes: '(max-width: 600px) 100vw, (max-width: 820px) 50vw, (max-width: 1100px) 33vw, 300px' })}</div>
  <div class="body"><h3><span class="cube" style="--c:${candy(i)}"></span>${esc(f.title)}</h3><p>${esc(f.line)}</p></div>
</article>`,
).join('\n');

const modes = C.MODES.map(
  (m, i) => `<article class="card tray pop" style="--k:${i % 4}">
  <div class="shot">${still(m.still, { sizes: i === 0 ? '(max-width: 1100px) 100vw, 400px' : '(max-width: 600px) 100vw, (max-width: 1100px) 50vw, 400px' })}<span class="mode-name" style="--c:${candy(i)}">${esc(m.name)}</span></div>
  <div class="body"><p class="pitch-line">${esc(m.pitch)}</p><p>${esc(m.details)}</p></div>
</article>`,
).join('\n');

const places = C.PLACES.map(
  (p, i) => `<article class="card tray pop" style="--k:${i % 4}">
  <div class="shot"><picture><source type="image/webp" srcset="img/places/${p.id}.webp"><img src="img/places/${p.id}.jpg" width="800" height="500" alt="${esc(`${p.name}: ${p.line.toLowerCase()}`)}" loading="lazy" decoding="async"></picture></div>
  <div class="body"><h3><span class="cube" style="--c:${candy(i)}"></span>${esc(p.name)}</h3><p>${esc(p.line)}.</p></div>
</article>`,
).join('\n');

const captured = JSON.parse(readFileSync(join(SITE, '..', '.work', 'capture', 'capture.json'), 'utf8'));
const cast = captured.chars
  .map(
    (c, i) => `<li class="figure pop" style="--k:${i % 7};--c:${candy(i)}"><div class="stand">${cutout('chars', c.id, [200, 400], '(max-width: 600px) 30vw, (max-width: 1100px) 20vw, 160px', `The ${c.name} character`)}</div><b>${esc(c.name)}</b></li>`,
  )
  .join('\n');

const blasterName = Object.fromEntries(captured.blasters.map((b) => [b.id, b.name]));
const blasters = C.BLASTERS.map(
  (b, i) => `<article class="card tray blaster pop" style="--k:${i % 4};--c:${candy(i)}">
  <div class="art">${cutout('blasters', b.id, [240, 480], '(max-width: 600px) 112px, 240px', `The ${b.name}`)}</div>
  <div class="body"><h3>${esc(b.name)}</h3><p>${esc(b.line)}</p><p class="special"><b>Special:</b> ${esc(b.special)}.</p></div>
</article>`,
).join('\n');
if (!blasterName.pack) throw new Error('no jetpack render');

const specials = C.SPECIALS.map((s, i) => `<li style="--c:${candy(i)}"><b>${esc(s.name)}</b><span>${esc(s.line)}</span></li>`).join('');
const streakChips = C.STREAKS.map((n) => `<li class="chip"><b>${esc(n)}</b></li>`).join('');

const achievements = C.ACHIEVEMENT_LIST.map(
  (a, i) => `<li class="ach tray pop" style="--k:${i % 3}"><picture><source type="image/webp" srcset="img/achievements/${a.id}.webp"><img src="img/achievements/${a.id}.png" width="96" height="96" alt="" loading="lazy" decoding="async"></picture><div><b>${esc(a.name)}</b><span>${esc(a.description)}</span></div></li>`,
).join('\n');

const gallery = C.STILLS.gallery
  .map((name, i) => {
    const s = `img/stills/${C.slug(name)}`;
    const big = i === 0 || i === 7;
    return `<li class="pop" style="--k:${i % 4}"><button type="button" data-full="${s}-1920.webp" aria-label="View larger: ${esc(alt(name))}">${still(name, { sizes: big ? '(max-width: 820px) 100vw, 600px' : '(max-width: 820px) 50vw, 300px' })}</button></li>`;
  })
  .join('\n');

const year = new Date().getFullYear();
const title = 'BlasTaBits: fling bits, blast your friends into bits!';

const index = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(C.DESCRIPTION)}">
<meta name="theme-color" content="#170d2e">
<link rel="canonical" href="${ORIGIN}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<link rel="manifest" href="site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="BlasTaBits">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(C.DESCRIPTION)}">
<meta property="og:url" content="${ORIGIN}">
<meta property="og:image" content="${ORIGIN}og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The BlasTaBits wordmark over a bright voxel arena">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(C.DESCRIPTION)}">
<meta name="twitter:image" content="${ORIGIN}og-image.jpg">
<link rel="preload" href="fonts/lilita-one-latin-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/nunito-latin-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="media/hero-poster.webp" as="image" type="image/webp" fetchpriority="high">
<link rel="stylesheet" href="css/site.css">
<script type="application/ld+json">${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'VideoGame',
  name: 'BlasTaBits',
  url: ORIGIN,
  description: C.DESCRIPTION,
  genre: ['Action', 'Arena', 'Voxel'],
  playMode: ['SinglePlayer', 'MultiPlayer', 'CoOp'],
  gamePlatform: ['Web browser', 'Windows', 'Steam Deck'],
  image: `${ORIGIN}og-image.jpg`,
  author: { '@type': 'Organization', name: 'diffenderfer.games', url: STUDIO_URL },
  ...(DISCORD_URL ? { sameAs: [DISCORD_URL] } : {}),
})}</script>
<script type="module" src="js/site.js"></script>
</head>
<body>
<a class="skip" href="#main">Skip to the content</a>
<div class="rising" aria-hidden="true"></div>
<header class="top">
  <div class="wrap">
    <a class="home" href="#top" aria-label="BlasTaBits, back to the top">${wordmark('small', 'span')}</a>
    <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu"><span></span></button>
    <nav id="nav" aria-label="Sections">
      <ul>
        <li><a href="#trailer">Trailer</a></li>
        <li><a href="#features">Features</a></li>
        <li><a href="#modes">Modes</a></li>
        <li><a href="#places">Places</a></li>
        <li><a href="#characters">Characters</a></li>
        <li><a href="#blasters">Blasters</a></li>
        <li><a href="#achievements">Achievements</a></li>
        <li><a href="#gallery">Gallery</a></li>${DISCORD_URL ? `
        <li><a href="${DISCORD_URL}" rel="noopener">Discord</a></li>` : ''}
      </ul>
    </nav>
    <a class="btn slim play-top" href="${PLAY_URL}">Play<span class="sr-only"> the beta</span></a>
  </div>
</header>
<main id="main">
<section class="hero" id="top" aria-label="BlasTaBits">
  <div class="hero-media" aria-hidden="true">
    <picture><source type="image/webp" srcset="media/hero-poster.webp"><img src="media/hero-poster.jpg" width="960" height="540" alt="" fetchpriority="high"></picture>
    <video muted loop playsinline preload="none" disablepictureinpicture tabindex="-1">
      <source src="media/hero.webm" type="video/webm">
      <source src="media/hero.mp4" type="video/mp4">
    </video>
  </div>
  <div class="wrap">
    <span class="kicker">Voxel arena · Ages 10+</span>
    ${wordmark()}
    <p class="tagline">${esc(C.TAGLINE)}</p>
    <p class="pitch">${esc(C.PITCH)}</p>
    <div class="ctas">${playButton()}${steamButton()}${discordButton()}</div>
    <ul class="chips" aria-label="At a glance">
      <li class="chip"><b>8</b> online</li>
      <li class="chip"><b>4</b> on one screen</li>
      <li class="chip"><b>7</b> modes</li>
      <li class="chip"><b>8</b> places</li>
      <li class="chip"><b>Daily</b> Arena</li>
    </ul>
  </div>
  <span class="scroll-cue" aria-hidden="true"></span>
</section>

<section class="section" id="trailer" aria-labelledby="trailer-title">
  <div class="wrap">
    ${head('trailer', 'The trailer', 'Three minutes of bits, blasters, forts and friends.', CANDY[0])}
    <div class="player tray pop">
      <div class="frame">
        <button type="button" data-trailer="media/trailer-720.mp4" data-poster="media/trailer-poster.jpg" aria-label="Play the BlasTaBits trailer (3 minutes, with sound)">
          <picture><source type="image/webp" srcset="media/trailer-poster.webp"><img src="media/trailer-poster.jpg" width="1280" height="720" alt="" loading="lazy" decoding="async"></picture>
          <span class="play-cube">${ICON.play}</span>
          <span class="len">3:00</span>
        </button>
      </div>
    </div>
  </div>
</section>

<section class="section" id="features" aria-labelledby="features-title">
  <div class="wrap">
    ${head('features', 'What it is', 'Everything you see is made of voxels, and almost all of it breaks.', CANDY[1])}
    <div class="grid features">
${features}
    </div>
  </div>
</section>

<section class="section" id="modes" aria-labelledby="modes-title">
  <div class="wrap">
    ${head('modes', 'Seven ways to play', 'Four-minute matches, solo with computer players, on one screen or online.', CANDY[2])}
    <div class="grid modes">
${modes}
    </div>
  </div>
</section>

<section class="section" id="places" aria-labelledby="places-title">
  <div class="wrap">
    ${head('places', 'Eight places', 'Every map is made fresh from a seed: up top in the open, down in caves and tunnels, or both. Morning to night.', CANDY[3])}
    <div class="grid places">
${places}
    </div>
  </div>
</section>

<section class="section" id="characters" aria-labelledby="characters-title">
  <div class="wrap">
    ${head('characters', 'Pick a character', `${captured.chars.length} to play as, and more to earn as you play.`, CANDY[4])}
    <ul class="grid cast">
${cast}
    </ul>
    <div class="builder tray pop">
      <div class="shot">${still(C.STILLS.builder, { sizes: '(max-width: 820px) 100vw, 640px' })}</div>
      <div>
        <h3>Or build your own</h3>
        <p>Sculpt and paint your own character, voxel by voxel, in the model builder. Everyone in the match sees it.</p>
        <p>Shape every part, pick every colour, then jump into a match as you.</p>
      </div>
    </div>
  </div>
</section>

<section class="section" id="blasters" aria-labelledby="blasters-title">
  <div class="wrap">
    ${head('blasters', 'Blasters', 'Each one flings bits its own way. Carry two and swap between them.', CANDY[0])}
    <div class="grid blasters">
${blasters}
    </div>
    <div class="extras">
      <div class="tray pop">
        <h3>${esc(C.JETPACK.name)}</h3>
        <div class="jetpack">${cutout('blasters', 'pack', [240, 480], '120px', 'The jetpack')}<p>${esc(C.JETPACK.line)}</p></div>
        <h3 style="margin-top:20px">Blast streaks</h3>
        <p>Blast rivals in a row without being blasted, then call one in:</p>
        <ul class="streak-row">${streakChips}</ul>
      </div>
      <div class="tray pop">
        <h3>Specials</h3>
        <ul class="specials">${specials}</ul>
      </div>
    </div>
  </div>
</section>

<section class="section" id="achievements" aria-labelledby="achievements-title">
  <div class="wrap">
    ${head('achievements', 'Achievements', `${C.ACHIEVEMENT_LIST.length} to earn on Steam.`, CANDY[1])}
    <ul class="grid achievements">
${achievements}
    </ul>
  </div>
</section>

<section class="section" id="gallery" aria-labelledby="gallery-title">
  <div class="wrap">
    ${head('gallery', 'Gallery', 'Straight from the game. Tap one to see it big.', CANDY[2])}
    <ul class="grid gallery">
${gallery}
    </ul>
  </div>
</section>

<section class="section" id="history" aria-labelledby="history-title">
  <div class="wrap">
    ${head('history', 'History', 'Flinging bits since 2013.', CANDY[3])}
    <div class="history tray pop">
      <p>BlasTaBits started in February 2013 as a project by Philip Diffenderfer, first written in Java with LWJGL (the Lightweight Java Game Library).</p>
      <ol class="timeline">
        <li style="--c:${CANDY[3]}"><b>February 2013</b><span>The first bits fly, in Java with LWJGL</span></li>
        <li style="--c:${CANDY[0]}"><b>Today</b><span>A free beta in your browser, with Steam on the way</span></li>
      </ol>
    </div>
  </div>
</section>

<section class="section" aria-label="Play BlasTaBits">
  <div class="wrap">
    <div class="cta-band tray pop">
      ${wordmark('', 'p')}
      <p>Play the beta free in your browser, on your own or with friends.${DISCORD_URL ? ' Then come say hi on Discord.' : ''}</p>
      <div class="ctas">${playButton()}${steamButton()}${discordButton()}</div>
    </div>
  </div>
</section>
</main>

<dialog class="lightbox" aria-label="Gallery">
  <figure><img src="" alt=""><figcaption></figcaption></figure>
  <button class="lb-btn lb-prev" type="button" aria-label="Previous picture">&lsaquo;</button>
  <button class="lb-btn lb-next" type="button" aria-label="Next picture">&rsaquo;</button>
  <button class="lb-btn lb-close" type="button" aria-label="Close">&times;</button>
</dialog>

<footer>
  <div class="wrap">
    <p>Made by Phil and family at <a href="${STUDIO_URL}">diffenderfer.games</a>. © <span id="year">${year}</span></p>
    <nav aria-label="More">
      <a href="${PLAY_URL}">Play the beta</a>
      <a href="#trailer">Trailer</a>
      <a href="#history">History</a>${DISCORD_URL ? `
      <a href="${DISCORD_URL}" rel="noopener">Discord</a>` : ''}
      <a href="#top">Back to the top</a>
    </nav>
  </div>
</footer>
</body>
</html>
`;

const notFound = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Page not found · BlasTaBits</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#170d2e">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="stylesheet" href="/css/site.css">
<style>
  main { min-height: 100svh; display: grid; place-items: center; text-align: center; padding: 40px 20px; }
  .lost { display: grid; gap: 20px; justify-items: center; }
  .lost h2 { margin: 0; font: 400 clamp(28px, 5vw, 44px)/1.1 var(--display); }
  .lost p { margin: 0; color: var(--muted); max-width: 36ch; }
</style>
</head>
<body>
<main>
  <div class="lost">
    ${wordmark('', 'p')}
    <h1 class="sr-only">Page not found</h1>
    <h2>This page got blasted into bits.</h2>
    <p>Nothing here but loose bits. Scoop them up and head back.</p>
    <div class="ctas"><a class="btn sky" href="/"><span class="tile">${ICON.play}</span><span class="words"><span class="label">Back to BlasTaBits</span></span></a></div>
  </div>
</main>
</body>
</html>
`;

const today = new Date().toISOString().slice(0, 10);
const files = {
  'index.html': index,
  '404.html': notFound,
  'sitemap.xml': `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${ORIGIN}</loc><lastmod>${today}</lastmod></url>\n</urlset>\n`,
  'robots.txt': `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}sitemap.xml\n`,
  CNAME: 'blastabits.com\n',
  '.nojekyll': '',
  'site.webmanifest': `${JSON.stringify(
    {
      name: 'BlasTaBits',
      short_name: 'BlasTaBits',
      start_url: './',
      display: 'browser',
      background_color: '#170d2e',
      theme_color: '#170d2e',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  )}\n`,
};
for (const [name, text] of Object.entries(files)) writeFileSync(join(SITE, name), text);

// ---- checks ----
const problems = [];
for (const page of ['index.html', '404.html']) {
  const html = files[page];
  // every local file the page names exists
  const refs = [...html.matchAll(/(?:src|href|srcset|data-full|data-trailer|data-poster)="([^"]+)"/g)].flatMap((m) =>
    m[1].split(',').map((s) => s.trim().split(/\s+/)[0]),
  );
  for (const r of refs) {
    if (!r || /^(https?:|#|mailto:|data:)/.test(r)) continue;
    const p = join(SITE, r.replace(/^\//, ''));
    if (r !== '/' && !existsSync(p)) problems.push(`${page}: missing ${r}`);
  }
  // no local paths
  if (/[A-Z]:[\\/]|file:\/\//.test(html)) problems.push(`${page}: names a local path`);
  // the words players see
  const visible = html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<style[\s\S]*?<\/style>/g, '')
    .replace(/<[^>]+>/g, ' ');
  const attrs = [...html.matchAll(/(?:alt|aria-label|content|title)="([^"]*)"/g)].map((m) => m[1]).join(' ');
  const bad = `${visible} ${attrs}`.match(new RegExp(C.FORBIDDEN.source, 'gi'));
  if (bad) problems.push(`${page}: forbidden words: ${[...new Set(bad)].join(', ')}`);
}
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log(`built ${Object.keys(files).join(', ')} (${(index.length / 1024).toFixed(0)} KB index)`);
