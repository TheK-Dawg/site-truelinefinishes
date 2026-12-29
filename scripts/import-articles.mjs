// IMPORT THE SEO ENGINE'S ARTICLES INTO THE SITE (engine wiring; runs AFTER handoff).
//
// Source: the engine write stage's artefacts for this client, the exact bytes
// core/pipeline.mjs::writeOneArticle validated:
//   <engine>/clients/truelinefinishes.com/<run>/work/rank-N-article-out.json
//   + rank-N-result.json (verdicts) + rank-N-context.json (row, dials).
// Only ACCEPTED, non-export-blocked articles are imported. The engine's URL contract is
// /<hub>-<town>/; on this site articles live at /resources/<hub>-<town>/ (plan), so the slug is
// kept and the path is prefixed. Every imported article starts as status "review" (test
// articles go to Brandon for comments first); pass --publish <slug,...> to publish approved ones.
// The house-video position and the per-H2 photos are applied by the template, not here.
//
// QUICK RUNDOWN (operator review 6, 25 Nov 2026, proved with a fixture run of this importer): the
// round-3 audit gate requires a Quick Rundown box at the top of every article, and nothing here used
// to produce one - so the FIRST engine article imported would have failed `node scripts/audit.mjs`
// and blocked the release. The engine does write the box; it puts it in introHtml as an inline-styled
// div holding "The Quick Answer" and a <ul>. That box is now lifted out of the intro into the
// article's own `rundown` bullets, which the template renders in the site's own Quick Rundown panel.
// Nothing is written here that the engine did not write. An accepted article WITHOUT such a box is
// reported loudly, because it will not pass the gate until someone looks at it.
//
// THIS SITE'S OWN LAWS (7 Dec 2026, first real batch, month-2026-12: 42 articles failed `scripts/audit.mjs`
// 275 times). Three more things happen here, all additive to the above:
//   * the title is rebuilt as "<Service> in <Town> | TrueLine Finishes" and the owner's name becomes
//     the role ("the owner of TrueLine Finishes") - Round 5, see scripts/lib/article-rewrite.mjs, which
//     also fails the import loudly if a name or a dangling video reference survives;
//   * a page WRITTEN BY HAND at build time (engine.runId "site-build-*", the three live pages in
//     ARTICLE-PUBLICATION-CONTRACT.md section 6) is never overwritten by an engine article that shares
//     its URL. The engine's version of those three slugs replacing the live copy is the operator's
//     decision, not this script's: pass --replace-hand-written <slug,...> only on his word;
//   * a --publish slug that is not in the batch is an error, not a silent no-op.
//
// THE SITE'S COPY WINS (29 Dec 2026, prune stage one). publish-day.mjs imports the whole batch every morning, and the
// engine's files know nothing of what changed here since. So:
//   * an address worker/redirects.js redirects is never imported (a page built there would hide its redirect);
//   * an article already in src/data/articles.json keeps its text, links and FAQs; only --publish changes its status.
//     --refresh <slug,...> takes the engine's version again for the slugs named.
//
// Usage: node scripts/import-articles.mjs <run> [--engine /root/audit/claude-seo-engine] [--publish a,b] [--refresh a,b] [--replace-hand-written a,b]
import fs from 'node:fs';
import path from 'node:path';
import { rewriteForSite } from './lib/article-rewrite.mjs';
import worker from '../worker/redirects.js';

const args = process.argv.slice(2);
const RUN = args[0];
const opt = (k, d) => { const i = args.indexOf(k); return i > -1 ? args[i + 1] : d; };
if (!RUN) { console.error('usage: node scripts/import-articles.mjs <run> [--engine dir] [--publish slug,slug] [--refresh slug,slug] [--replace-hand-written slug,slug]'); process.exit(2); }
const ENGINE = opt('--engine', '/root/audit/claude-seo-engine');
const PUBLISH = new Set((opt('--publish', '') || '').split(',').filter(Boolean));
const REPLACE_HAND_WRITTEN = new Set((opt('--replace-hand-written', '') || '').split(',').filter(Boolean));
const REFRESH = new Set((opt('--refresh', '') || '').split(',').filter(Boolean));
// Ask the Worker itself, so this can never disagree with what the live site does.
const isRedirected = async (slug) => (await worker.fetch(new Request(`https://www.truelinefinishes.com/resources/${slug}/`), { ASSETS: { fetch: () => new Response(null, { status: 404 }) } })).status === 301;
const HAND_WRITTEN = /^site-build/; // engine.runId of the pages written by hand at build time
const DIR = path.join(ENGINE, 'clients/truelinefinishes.com', RUN, 'work');
const OUT = new URL('../src/data/articles.json', import.meta.url).pathname;
const HUBS = ['painting-and-decorating', 'interior-painting', 'exterior-painting', 'wallpapering', 'commercial-painting-and-decorating', 'fencing'];
// Hero photo per hub (Brandon's pool; plan hub picks). Any pool photo may illustrate any article it fits.
// fencing: the hub has NO fencing photograph (see src/lib/article-photos.js). Its hero is the one
// photograph of Brandon's that is a property boundary - the railings and gate he painted - and it
// is a STAND-IN, to be swapped the moment he sends fencing photographs.
const HERO = { 'painting-and-decorating': 'victorian-hallway-0066', 'interior-painting': 'green-bedroom-0131', 'exterior-painting': 'stone-terrace-sash-windows-0028', wallpapering: 'leaf-pattern-feature-wall-0026', 'commercial-painting-and-decorating': 'office-navy-feature-wall-0177', fencing: 'painted-railings-0181' };

const existing = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : [];
const bySlug = new Map(existing.map((a) => [a.slug, a]));
for (const s of new Set([...PUBLISH, ...REFRESH, ...bySlug.keys()])) {
  if (await isRedirected(s)) throw new Error(`${s}: worker/redirects.js redirects this address, so it cannot be an article; nothing was written`);
}
for (const s of REFRESH) if (!bySlug.has(s)) throw new Error(`--refresh ${s}: no such article in src/data/articles.json; nothing was written`);
const ranks = fs.readdirSync(DIR).map((f) => f.match(/^rank-(\d+)-article-out\.json$/)).filter(Boolean).map((m) => Number(m[1])).sort((a, b) => a - b);
for (const n of ranks) {
  const read = (k) => JSON.parse(fs.readFileSync(path.join(DIR, `rank-${n}-${k}.json`), 'utf8'));
  const out = read('article-out'); const res = read('result'); const ctx = read('context');
  if (!res.accepted || res.exportBlocked) { console.log(`SKIP rank ${n} ${out.slug}: accepted=${res.accepted} exportBlocked=${res.exportBlocked}`); continue; }
  const hub = ctx.row.serviceSlug;
  if (!HUBS.includes(hub)) throw new Error(`rank ${n}: unknown hub ${hub}`);
  const slug = String(out.slug).replace(/^\/|\/$/g, '');
  const prev = bySlug.get(slug);
  if (await isRedirected(slug)) { console.log(`SKIP rank ${n} ${slug}: worker/redirects.js redirects this address`); continue; }
  // A page written by hand at build time is live and approved. An engine article that happens to share
  // its URL does not replace it: nothing is read, nothing is written, and the skip is loud.
  if (prev && HAND_WRITTEN.test(String(prev.engine?.runId)) && !REPLACE_HAND_WRITTEN.has(slug)) {
    console.log(`SKIP rank ${n} ${slug}: a hand-written live page (engine.runId "${prev.engine.runId}") is kept as it is; --replace-hand-written ${slug} replaces it, on the operator's word only`);
    continue;
  }
  if (prev && !REFRESH.has(slug) && !REPLACE_HAND_WRITTEN.has(slug)) { console.log(`KEEP rank ${n} ${slug}: already on the site; its text is left as it is`); continue; }
  // Lift the engine's "Quick Answer" box out of the intro and into the site's Quick Rundown bullets.
  let rundown = [];
  let introHtml = out.introHtml;
  const boxed = /<div\b[^>]*>(?:(?!<\/div>)[\s\S])*?<ul\b[\s\S]*?<\/ul>[\s\S]*?<\/div>/i.exec(introHtml || '');
  if (boxed) {
    rundown = [...boxed[0].matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => m[1].replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (rundown.length) introHtml = introHtml.replace(boxed[0], '');
  }
  if (!rundown.length) console.log(`  WARNING rank ${n} ${out.slug}: no "Quick Answer" box in the intro, so this article has no Quick Rundown and WILL FAIL scripts/audit.mjs until one is supplied`);

  const html = `${introHtml}\n${out.bodyHtml}`
    .replace(/href="https:\/\/(www\.)?truelinefinishes\.com\//g, 'href="/')
    .replace(/href="\/((?:painting-and-decorating|interior-painting|exterior-painting|wallpapering|commercial-painting-and-decorating|fencing)-[a-z0-9-]+)\/"/g, 'href="/resources/$1/"');
  let faqs = [];
  try { const j = JSON.parse(out.schemaJsonLd); faqs = (j.mainEntity || []).map((q) => ({ q: q.name, a: q.acceptedAnswer?.text ?? '' })); } catch { /* no FAQ schema */ }
  // This site's wording: brand-last title, the owner as a role, no dangling video line (Round 5).
  // Runs AFTER the rundown lift above, because the Quick Answer bullets carry the name too.
  const rw = rewriteForSite({ slug, html, rundown, faqs, summary: out.hero, description: out.metaDescription, pageTitle: out.pageTitle });
  bySlug.set(slug, {
    slug, hub, town: out.town, status: PUBLISH.has(slug) || prev?.status === 'published' ? 'published' : 'review',
    title: out.pageTitle, metaTitle: rw.metaTitle, description: rw.description, summary: rw.summary,
    hero: HERO[hub], bodyHtml: rw.html, rundown: rw.rundown, faqs: rw.faqs,
    engine: { runId: RUN, rank: n, source: `${DIR}/rank-${n}-article-out.json` },
  });
  console.log(`rank ${n}: ${slug} (${res.measured?.wordCount ?? '?'} words, ${faqs.length} FAQs; owner name -> role in ${rw.tally.renamed} sentence(s), ${rw.tally.deleted} dangling sentence(s) dropped${rw.tally.faqSectionDropped ? ', duplicate body FAQ section dropped' : ''})`);
}
for (const s of PUBLISH) {
  if (!bySlug.has(s)) throw new Error(`--publish ${s}: no such article in src/data/articles.json or in this batch; nothing was written`);
  bySlug.get(s).status = 'published';
}
fs.writeFileSync(OUT, `${JSON.stringify([...bySlug.values()], null, 1)}\n`);
console.log(`wrote ${bySlug.size} articles -> src/data/articles.json`);
