// Publishes site/ to the gh-pages branch of the `origin` remote (GitHub Pages serves that branch).
// Only run it when the owner says so: `npm run publish`.
//
// It builds the branch in a temporary folder (a fresh repo holding a copy of site/ as one commit) and
// force-pushes it as gh-pages, so the branch is always exactly what site/ holds, with no history to grow.
// Your working copy, its branches and its uncommitted changes are not touched.
//   --dry-run         make the commit, print what it would push, push nothing
//   --remote <url>    push somewhere other than origin's URL
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, SITE } from './paths.mjs';

const dry = process.argv.includes('--dry-run');
const git = (args, cwd = ROOT) => {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')}: ${r.stderr || r.stdout}`);
  return r.stdout.trim();
};

const at = process.argv.indexOf('--remote');
const remote = (() => {
  if (at >= 0) return process.argv[at + 1];
  try {
    return git(['remote', 'get-url', 'origin']);
  } catch {
    console.error('No "origin" remote. Add one first: git remote add origin https://github.com/<owner>/blastabits-site.git');
    process.exit(1);
  }
})();
for (const f of ['index.html', '404.html', 'CNAME', '.nojekyll'])
  if (!existsSync(join(SITE, f))) throw new Error(`site/${f} is missing: run npm run build first`);
if (readFileSync(join(SITE, 'CNAME'), 'utf8').trim() !== 'blastabits.com') throw new Error('site/CNAME should say blastabits.com');

const source = (() => {
  try {
    return git(['rev-parse', '--short', 'HEAD']);
  } catch {
    return 'uncommitted';
  }
})();
const dirty = git(['status', '--porcelain', '--', 'site']) !== '';
if (dirty) console.warn('Note: site/ has uncommitted changes; they are published as they are on disk.');

const tmp = mkdtempSync(join(tmpdir(), 'blastabits-pages-'));
try {
  cpSync(SITE, tmp, { recursive: true });
  git(['init', '-q'], tmp);
  git(['checkout', '-q', '-b', 'gh-pages'], tmp);
  git(['add', '-A'], tmp);
  const config = (k, fallback) => {
    try {
      return git(['config', k]) || fallback;
    } catch {
      return fallback;
    }
  };
  const name = config('user.name', 'Phil');
  const email = config('user.email', 'phil@users.noreply.github.com');
  git(['-c', `user.name=${name}`, '-c', `user.email=${email}`, 'commit', '-q', '-m', `Publish blastabits.com from ${source}${dirty ? ' (with local changes)' : ''}`], tmp);
  const files = git(['ls-files'], tmp).split('\n').length;
  if (dry) {
    console.log(`Dry run: would force-push ${files} files to ${remote} gh-pages.`);
  } else {
    console.log(`Pushing ${files} files to ${remote} gh-pages ...`);
    const r = spawnSync('git', ['push', '--force', remote, 'gh-pages:gh-pages'], { cwd: tmp, stdio: 'inherit' });
    if (r.status !== 0) process.exit(r.status ?? 1);
    console.log('Published. GitHub Pages updates in a minute or two: https://blastabits.com/');
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
