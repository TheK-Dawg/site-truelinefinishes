// PUBLISH ONE DAY'S ENGINE ARTICLES (TrueLine Finishes). Written 7 Dec 2026.
//
// WHY THIS EXISTS. Nothing here rebuilds or redeploys on a push (ARTICLE-PUBLICATION-CONTRACT.md section 5.1) and
// the engine's drip worker cannot publish to this site, so a staggered month of articles needs something to do,
// each day: flip that day's articles to "published", build, prove the build, deploy, prove the live pages, and
// commit what is now true. This is that something. It is a plain script, deliberately NOT wired to a cron: a
// scheduler would need the Cloudflare credentials the deploy uses, which a cron shell does not have, and an
// unattended live write to a client's site should be an operator's decision. Run it by hand, or from the
// scheduler that already holds the credentials (Hermes), once a day.
//
//   node scripts/publish-day.mjs                       publish what is due today
//   node scripts/publish-day.mjs --dry-run             say what would be published; change nothing
//   node scripts/publish-day.mjs --rehearse            do everything up to the deploy (import, build, audit,
//                                                      token gate), then put src/data/articles.json and dist/
//                                                      back as they were. Proves a day is publishable.
//   node scripts/publish-day.mjs --date 2026-12-09     act as if today were that date (with --dry-run/--rehearse)
//   node scripts/publish-day.mjs --skip a,b            hold these slugs back today (they stay due)
//   node scripts/publish-day.mjs --only a,b            publish exactly these, whatever the schedule says
//   node scripts/publish-day.mjs --no-push             commit but do not push (the live site is then ahead of main)
//
// WHAT IS DUE. scripts/publish-schedule.json maps dates to slugs. Everything dated on or before today that is not
// yet published is due, oldest first, at most `maxPerRun` (4, the engine's own cap) at a time, so a missed day is
// caught up over the next days rather than dumped in one go.
//
// THE ORDER, and why each step is where it is:
//   1. The checkout must be on main, with no uncommitted change to a tracked file and level with origin/main. A
//      stale or diverged checkout is how a live site gets a half-fixed bug shipped; it aborts before touching
//      anything (exit 3).
//   2. import (--publish today's slugs) -> build -> scripts/audit.mjs -> scripts/token-gate.mjs. ANY failure restores
//      src/data/articles.json, rebuilds dist/ from it and aborts with the FAIL lines (exit 4). Nothing is deployed.
//      The rebuild matters: `npm run deploy` has no build step, so a dist/ left over from a failed run would be
//      shipped by the next person to run it.
//   3. deploy (npm run deploy: the deploy guard, then wrangler deploy for this site's own worker).
//   4. verify the LIVE pages, not the deploy's exit code: each new page is 200, "index, follow", titled
//      "... | TrueLine Finishes", free of the owner's name and in the live sitemap, and the three hand-written
//      pages still answer 200 (exit 5 if not; the deploy is NOT rolled back automatically: the message says how).
//   5. commit src/data/articles.json and push, so the repository says what the live site says (exit 6 if that fails,
//      with the exact recovery).
//
// KNOWN BLOCKER (7 Dec 2026): `scripts/audit.mjs` requires every PUBLISHED article to carry a FAQPage schema and a
// photograph above every content H2. The engine wrote a FAQ for one article in this batch (its faqArm is a seeded
// experiment arm, and 41 of 42 rows drew arm C, no FAQ) and wallpapering has no photograph to put above an H2. So
// step 2 stops every day after the launch until the operator rules on those two gates. See the contract, section 7.

import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const ROOT = new URL('..', import.meta.url).pathname;
process.chdir(ROOT);
const ARTICLES = 'src/data/articles.json';
const SITE = 'https://www.truelinefinishes.com';
const HAND_WRITTEN = ['painting-and-decorating-baildon', 'painting-and-decorating-guiseley', 'interior-painting-ilkley'];

const args = process.argv.slice(2);
const flag = (k) => args.includes(k);
const opt = (k, d) => { const i = args.indexOf(k); return i > -1 ? args[i + 1] : d; };
const list = (k) => (opt(k, '') || '').split(',').filter(Boolean);
const TODAY = opt('--date', new Date().toISOString().slice(0, 10));
const MODE = flag('--dry-run') ? 'dry-run' : flag('--rehearse') ? 'rehearse' : 'live';
if (MODE === 'live' && opt('--date', null)) { console.error('--date is for --dry-run and --rehearse only: a live run is always today.'); process.exit(2); }

const say = (m) => console.log(`publish-day: ${m}`);
const die = (code, m) => { console.error(`\npublish-day: ${m}`); process.exit(code); };
const run = (cmd, argv, { quiet = false } = {}) => {
  const r = spawnSync(cmd, argv, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
  if (!quiet) { process.stdout.write(r.stdout || ''); process.stderr.write(r.stderr || ''); }
  return { status: r.status ?? 1, out: `${r.stdout || ''}${r.stderr || ''}` };
};
const git = (...a) => run('git', a, { quiet: true });

// ---- what is due ----------------------------------------------------------------------------------
const schedule = JSON.parse(fs.readFileSync('scripts/publish-schedule.json', 'utf8'));
const articles = JSON.parse(fs.readFileSync(ARTICLES, 'utf8'));
const bySlug = new Map(articles.map((a) => [a.slug, a]));
const isPublished = (s) => bySlug.get(s)?.status === 'published';
let due;
if (flag('--only')) {
  due = list('--only');
  for (const s of due) if (!bySlug.has(s)) die(2, `--only ${s}: no such article in ${ARTICLES}`);
} else {
  const skip = new Set(list('--skip'));
  due = Object.keys(schedule.days).sort().filter((d) => d <= TODAY).flatMap((d) => schedule.days[d])
    .filter((s) => !isPublished(s) && !skip.has(s));
}
due = due.filter((s) => !isPublished(s));
for (const s of due) if (HAND_WRITTEN.includes(s)) die(2, `${s} is a hand-written live page: this script never publishes or replaces it.`);
due = due.slice(0, schedule.maxPerRun);
const upcoming = Object.keys(schedule.days).sort().find((d) => d > TODAY && schedule.days[d].some((s) => !isPublished(s)));
const publishedNow = articles.filter((a) => a.status === 'published').length;
say(`${MODE}, ${TODAY}: ${publishedNow} published, ${due.length} due${due.length ? `: ${due.join(', ')}` : ''}${upcoming ? `; next scheduled day ${upcoming}` : ''}`);
if (!due.length) { say('nothing to publish.'); process.exit(0); }
if (MODE === 'dry-run') process.exit(0);

// ---- 1. the checkout must be trustworthy ------------------------------------------------------------
if (git('branch', '--show-current').out.trim() !== 'main') die(3, 'not on main.');
if (git('status', '--porcelain', '--untracked-files=no').out.trim()) die(3, `uncommitted changes to tracked files:\n${git('status', '--short', '--untracked-files=no').out}\nCommit or restore them first; nothing was touched.`);
if (git('fetch', 'origin').status !== 0) die(3, 'git fetch origin failed; cannot prove this checkout is current, so nothing was touched.');
const behind = Number(git('rev-list', '--count', 'HEAD..origin/main').out.trim());
const ahead = Number(git('rev-list', '--count', 'origin/main..HEAD').out.trim());
if (behind || ahead) die(3, `this checkout is ${behind} behind and ${ahead} ahead of origin/main. A stale or diverged checkout must not publish to the live site: bring it level first (git merge --ff-only origin/main); nothing was touched.`);
if (MODE === 'live') {
  const who = run('./node_modules/.bin/wrangler', ['whoami'], { quiet: true });
  if (who.status !== 0 || !/You are logged in/i.test(who.out)) die(3, 'wrangler is not authenticated in this shell (a cron shell has no Cloudflare credentials). Run this where `npm run deploy` works; nothing was touched.');
}

// ---- 2. import, build, prove ------------------------------------------------------------------------
const backup = fs.readFileSync(ARTICLES);
const putBack = () => {
  fs.writeFileSync(ARTICLES, backup);
  const r = run('npm', ['run', 'build'], { quiet: true });
  say(r.status === 0 ? `${ARTICLES} and dist/ put back as they were.` : `WARNING: ${ARTICLES} restored but the rebuild failed; run npm run build before anything else.`);
};
const stop = (code, why, out) => { if (out) console.error(out.split('\n').filter((l) => /FAIL|REFUSED|Error|violation/i.test(l)).slice(0, 30).join('\n')); putBack(); die(code, `${why} Nothing was deployed.`); };

const imported = run('node', ['scripts/import-articles.mjs', schedule.run, '--engine', schedule.engine, '--publish', due.join(',')], { quiet: true });
if (imported.status !== 0) stop(4, `the import failed.`, imported.out);
const built = run('npm', ['run', 'build'], { quiet: true });
if (built.status !== 0) stop(4, 'the build failed.', built.out);
const audited = run('node', ['scripts/audit.mjs'], { quiet: true });
if (audited.status !== 0) stop(4, `scripts/audit.mjs failed for ${due.join(', ')}.`, audited.out);
const gated = run('node', ['scripts/token-gate.mjs'], { quiet: true });
if (gated.status !== 0) stop(4, 'the token gate failed.', gated.out);
say(`${audited.out.split('\n')[0]}; ${gated.out.trim()}`);
if (MODE === 'rehearse') { putBack(); say(`rehearsal passed: ${due.length} article(s) are publishable today.`); process.exit(0); }

// ---- 3. deploy ---------------------------------------------------------------------------------------
const deployed = run('npm', ['run', 'deploy'], { quiet: true });
if (deployed.status !== 0) { console.error(deployed.out.split('\n').slice(-15).join('\n')); die(5, `the deploy failed. ${ARTICLES} still says "published" for ${due.join(', ')} but nothing is committed; run \`node scripts/publish-day.mjs\` again, or restore ${ARTICLES}.`); }
const version = (deployed.out.match(/Current Version ID: (\S+)/) || [])[1] || 'unknown';
say(`deployed, Worker version ${version}.`);

// ---- 4. verify the live pages -----------------------------------------------------------------------
const visible = (h) => h.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const get = async (u) => { const r = await fetch(`${u}?v=${Date.now()}`); return { status: r.status, text: await r.text() }; };
const problems = [];
let sitemap = '';
for (let attempt = 1; attempt <= 6; attempt++) {
  problems.length = 0;
  sitemap = (await get(`${SITE}/sitemap-0.xml`)).text;
  for (const slug of due) {
    const page = await get(`${SITE}/resources/${slug}/`);
    if (page.status !== 200) { problems.push(`${slug}: HTTP ${page.status}`); continue; }
    if (!/<meta name="robots" content="index, follow"/.test(page.text)) problems.push(`${slug}: robots is not "index, follow"`);
    if (!/<title>[^<]*\| TrueLine Finishes<\/title>/.test(page.text)) problems.push(`${slug}: title does not end "| TrueLine Finishes"`);
    if (/Brandon/.test(visible(page.text).replace(/Brandon@truelinefinishes\.com/g, ''))) problems.push(`${slug}: the owner's name is in the live text`);
    if (!sitemap.includes(`/resources/${slug}/<`)) problems.push(`${slug}: not in the live sitemap`);
  }
  for (const slug of HAND_WRITTEN) { const s = (await get(`${SITE}/resources/${slug}/`)).status; if (s !== 200) problems.push(`hand-written ${slug}: HTTP ${s}`); }
  if (!problems.length) break;
  if (attempt < 6) await new Promise((r) => setTimeout(r, 5000));
}
if (problems.length) die(5, `deployed (Worker version ${version}) but the live check failed:\n  ${problems.join('\n  ')}\nNOT rolled back and NOT committed. Roll back with \`npx wrangler rollback\` in this directory if the pages are wrong.`);
say(`live check passed for ${due.length} page(s) and the 3 hand-written pages.`);

// ---- 5. make the repository say what the live site says ----------------------------------------------
if (git('add', ARTICLES).status !== 0 || git('commit', '-m', `Publish ${due.join(', ')} (${TODAY})\n\nDeployed as Worker version ${version}; audit and token gate clean; live pages checked.`).status !== 0) die(6, `deployed and verified (Worker version ${version}) but the commit failed. Commit ${ARTICLES} by hand: "Publish ${due.join(', ')} (${TODAY})".`);
if (!flag('--no-push') && git('push', 'origin', 'main').status !== 0) die(6, `deployed, verified and committed locally (Worker version ${version}) but the PUSH failed, so origin/main is behind the live site. Run \`git push origin main\` from ${ROOT}.`);
const left = Object.values(schedule.days).flat().filter((s) => !isPublished(s) && !due.includes(s)).length;
say(`done. ${JSON.stringify({ date: TODAY, published: due, workerVersion: version, stillScheduled: left })}`);
