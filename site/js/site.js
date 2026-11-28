// BlasTaBits site: small, no libraries.

/**
 * The Steam store page. Empty until the store page is live: the button then reads "Coming soon to Steam" and goes
 * nowhere. Set it (e.g. 'https://store.steampowered.com/app/1234567/BlasTaBits/') and every Steam button becomes a
 * link that says STEAM_LABEL.
 */
const STEAM_URL = '';
const STEAM_LABEL = 'Wishlist on Steam';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = Boolean(navigator.connection && navigator.connection.saveData);
document.documentElement.classList.add('js');

// ---- the Steam buttons ----
for (const el of document.querySelectorAll('[data-steam]')) {
  if (!STEAM_URL) continue;
  const a = document.createElement('a');
  a.className = el.className;
  a.href = STEAM_URL;
  a.rel = 'noopener';
  a.innerHTML = el.innerHTML;
  const label = a.querySelector('.label');
  if (label) label.textContent = STEAM_LABEL;
  const sub = a.querySelector('small');
  if (sub) sub.remove();
  el.replaceWith(a);
}

// ---- the menu on small screens ----
const menuBtn = document.querySelector('.menu-btn');
const nav = document.getElementById('nav');
if (menuBtn && nav) {
  const set = (open) => {
    menuBtn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
  };
  menuBtn.addEventListener('click', () => set(menuBtn.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) set(false);
  });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape') set(false);
  });
}

// ---- rising cubes ----
const rising = document.querySelector('.rising');
if (rising && !reduced) {
  const colours = ['#ff4f8b', '#ffd23f', '#8ee03c', '#3fa7ff', '#b87bff'];
  const n = innerWidth < 600 ? 9 : 16;
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.style.cssText = `--x:${(i * 37) % 100}%;--d:${11 + ((i * 13) % 9)}s;--w:${-((i * 29) % 17)}s;--s:${7 + ((i * 7) % 12)}px;--c:${colours[i % 5]}`;
    rising.append(c);
  }
}

// ---- the hero's looping clip: after the page has loaded, never on reduced motion or data saver ----
const heroVideo = document.querySelector('.hero video');
if (heroVideo && !reduced && !saveData) {
  const start = () => {
    heroVideo.preload = 'auto';
    heroVideo.load();
    heroVideo.addEventListener('playing', () => heroVideo.classList.add('on'), { once: true });
    heroVideo.play().catch(() => {});
  };
  if (document.readyState === 'complete') setTimeout(start, 200);
  else addEventListener('load', () => setTimeout(start, 200), { once: true });
  // pause it while it is off screen
  new IntersectionObserver(([e]) => {
    if (!heroVideo.classList.contains('on')) return;
    if (e.isIntersecting) heroVideo.play().catch(() => {});
    else heroVideo.pause();
  }).observe(heroVideo);
}

// ---- the trailer: the poster first, the video only on a click ----
const trailerBtn = document.querySelector('[data-trailer]');
if (trailerBtn) {
  trailerBtn.addEventListener('click', () => {
    const v = document.createElement('video');
    v.controls = true;
    v.playsInline = true;
    v.preload = 'auto';
    v.poster = trailerBtn.dataset.poster;
    v.src = trailerBtn.dataset.trailer;
    v.setAttribute('aria-label', trailerBtn.getAttribute('aria-label').replace(/^Play /, ''));
    trailerBtn.replaceWith(v);
    v.play().catch(() => {});
    v.focus();
  });
}

// ---- blocks pop in as they come into view ----
const pops = document.querySelectorAll('.pop');
if (!reduced && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries)
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
    },
    { rootMargin: '0px 0px -8% 0px' },
  );
  for (const el of pops) io.observe(el);
} else for (const el of pops) el.classList.add('in');

// ---- the gallery's lightbox ----
const box = document.querySelector('.lightbox');
const shots = [...document.querySelectorAll('.gallery button')];
if (box && shots.length) {
  const img = box.querySelector('img');
  const cap = box.querySelector('figcaption');
  let at = 0;
  let opener = null;
  const show = (i) => {
    at = (i + shots.length) % shots.length;
    const b = shots[at];
    img.src = b.dataset.full;
    img.alt = b.querySelector('img').alt;
    cap.textContent = `${b.querySelector('img').alt} (${at + 1} of ${shots.length})`;
    // warm the next one
    const next = new Image();
    next.src = shots[(at + 1) % shots.length].dataset.full;
  };
  shots.forEach((b, i) =>
    b.addEventListener('click', () => {
      opener = b;
      show(i);
      box.showModal();
    }),
  );
  box.querySelector('.lb-prev').addEventListener('click', () => show(at - 1));
  box.querySelector('.lb-next').addEventListener('click', () => show(at + 1));
  box.querySelector('.lb-close').addEventListener('click', () => box.close());
  box.addEventListener('click', (e) => {
    if (e.target === box) box.close();
  });
  box.addEventListener('close', () => opener && opener.focus());
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(at - 1);
    if (e.key === 'ArrowRight') show(at + 1);
  });
  let x0 = null;
  box.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
  box.addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1));
    x0 = null;
  });
}

const year = document.getElementById('year');
if (year) year.textContent = String(new Date().getFullYear());
