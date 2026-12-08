// SITE-SPECIFIC REWRITES THE IMPORTER APPLIES TO THE ENGINE'S ARTICLES (7 Dec 2026).
//
// Why this exists. The engine writes every client's article from that client's brief. This client's
// brief (clientInstructions) tells it to name Brandon throughout the copy - "Brandon Dawson, the owner,
// carries out the work", "call Brandon on 07949 484274" - which is right for the engine's general
// doctrine and WRONG for this site. Round 5 (19 Nov 2026, DECISIONS R5-3/R5-4) made the brand lead all
// marketing copy: no owner name in any H1/H2/H3, title or meta description, the full name only on
// /privacy/, /terms/, /company-facts/ and in structured data, and `scripts/audit.mjs` allows ZERO
// occurrences of "Brandon" in an article's visible text. The first real batch (month-2026-12, 42
// articles) failed that gate 84 times and the title gate 42 times, before any other wording rule.
//
// What this does, and the one rule behind each choice:
//   * TITLE. The built <title> is `metaTitle` verbatim and the audit wants it to end "| TrueLine
//     Finishes". The engine's seoTitle carries its own suffix ("| Serving Baildon (2026)",
//     "| Local Painting And Decoratings", or none), so it is rebuilt from the engine's own clean
//     `pageTitle` ("Interior Painting in Baildon") instead of being string-surgeried.
//   * OWNER NAME -> ROLE. The site's own FAQ already says "The owner of TrueLine Finishes carries out
//     the work and oversees every job, and a call to 07949 484274 is a direct line to him." That
//     role-based phrasing is the house precedent, so the name becomes "the owner of TrueLine
//     Finishes" (first mention in a sentence) or "the owner", and every he/him/his that followed the
//     name stays correct. "Call Brandon on <number>" becomes "call <number>". Nothing is invented and
//     no sentence is reworded beyond the name. NEVER "the team"/"our team"/"crew": the audit bans a
//     team claim, and this is a sole trader.
//   * "himself" is dropped ("carries out the work himself" is the self-work trope the audit bans).
//   * VIDEO LINES. The engine says "Brandon's own video, Full house painting and decorating, is
//     below" and pastes a bare youtu.be URL. ArticlePage embeds no video (videos are home-page-only
//     here), so nothing is below: the sentence is a dangling reference and is deleted, not renamed.
//   * WORDING. "free quote(s)" -> "free quotation(s)" (Brandon's word), "get a quote" -> "request a
//     quotation", "read more" -> "find out more", plus the exact one-off sentences the audit rejected.
//
// It FAILS LOUDLY. After rewriting, any surviving "Brandon", "himself" or video reference throws, so a
// future batch whose wording this does not yet cover cannot ship an unreviewed name. Extend the rules
// below (or ONE_OFFS) and re-run; never loosen `assertSiteClean`.
//
// The upstream fix is the brief: brief.json clientInstructions for truelinefinishes.com still asks the
// engine to name Brandon, so next month's batch repeats this. That file is the operator's to change.

export const BRAND = 'TrueLine Finishes';

const AP = "(?:'|&#39;|’|&rsquo;)"; // the apostrophe forms the engine writes
const SENT_SPLIT = /(?<=[.!?])\s+(?=[A-Z"“']|<(?:a|em|strong)\b)/;

/** `<title>` for an imported article: the engine's clean "<Service> in <Town>" plus the site's brand. */
export function metaTitleFor(pageTitle) {
  const t = String(pageTitle ?? '').trim();
  if (!t || /[|(]|\b20\d\d\b|Brandon|Dawson/.test(t)) throw new Error(`pageTitle is not a plain "<Service> in <Town>": "${t}"`);
  return `${t} | ${BRAND}`;
}

// ---- wording -------------------------------------------------------------------------------------
// Exact sentences the audit rejected in month-2026-12, each fixed in place. Strings, not regexes: an
// exact match is the only way to know the surrounding sentence still reads.
const ONE_OFFS = [
  ['Call Brandon for a quick quote online.', 'Request a quick quote online.'],
  ['at the leading edge and around the handle first', 'at the outer edge and around the handle first'],
  ['do their best work.', 'work well.'],
  ['As a general guide,', 'As a general rule,'],
  ["We've done it for over eight years, from a single tired bedroom to a full property redecoration.", "We've brought over eight years' experience to everything from a single tired bedroom to a full property redecoration."],
  ["We&#39;ve done it for over eight years, from a single tired bedroom to a full property redecoration.", "We&#39;ve brought over eight years' experience to everything from a single tired bedroom to a full property redecoration."],
];
const WORDING = [
  [/\b(free) quote(s?)\b/gi, (m, f, pl) => `${f} quotation${pl}`],
  [/\b(get) a quote\b/gi, (m, g) => (g[0] === 'G' ? 'Request a quotation' : 'request a quotation')],
  [/\bread more about\b/gi, 'find out about'],
  [/\bread more\b/gi, 'find out more'],
];
export function fixWording(text) {
  let t = String(text ?? '');
  for (const [from, to] of ONE_OFFS) t = t.split(from).join(to);
  for (const [re, to] of WORDING) t = t.replace(re, to);
  return t;
}

// ---- owner name ----------------------------------------------------------------------------------
// Sentences removed outright. Each is either a bare statement of ownership that the audit's own
// legal-identification rule says belongs on /company-facts/, or a reference to a video that is not on
// the page.
const DELETE_SENTENCE = [
  /youtu\.?be|youtube\.com/i,
  new RegExp(`\\bown (?:kitchen )?video\\b`, 'i'),
];

// "Brandon Dawson owns TrueLine Finishes." on its own is legal identification (the audit keeps that to
// /company-facts/), so it is dropped. But the sentence after it is usually "He carries out the work...",
// and that "He" needs a subject, so the next sentence's "He" is promoted to the role (see rewriteFragment).
const OWNS = /^(?:<[^>]+>)*Brandon Dawson owns (?:TrueLine Finishes|the business)\.(?:<\/[^>]+>)*$/;
const HE_START = new RegExp(`^((?:<[^>]+>)*)He(?:${AP}s|${AP}ll)?\\b`);
const promoteHe = (s) => s.replace(new RegExp(`^((?:<[^>]+>)*)He${AP}s\\b`), '$1The owner of TrueLine Finishes is')
  .replace(new RegExp(`^((?:<[^>]+>)*)He${AP}ll\\b`), '$1The owner of TrueLine Finishes will')
  .replace(/^((?:<[^>]+>)*)He\b/, '$1The owner of TrueLine Finishes');

// "So who answers? Brandon Dawson does, because he's the owner. He carries out the work..." - the
// answer is kept, because the next sentence's "He" needs it.
const ANSWER = new RegExp(`^((?:<[^>]+>)*)Brandon Dawson does, because he${AP}s the owner\\.((?:<\\/[^>]+>)*)$`);

// The call to action keeps its number and loses the name ("or call Brandon on 07949 484274" -> "or call
// 07949 484274") - UNLESS something after it still says he/him/his, in which case the person must stay
// ("call 07949 484274. The call goes straight to him." would leave "him" with nobody to be).
const PRONOUN = /\b(?:he|him|his|he's|he'll)\b/i;
const CALL_NAME = /\b(call|ring|phone|calling|ringing|text|texting) Brandon(?: Dawson)? on (?=\d)/gi;
const CALL_FOR = /\b(call|ring) Brandon for\b/gi;

// Applied in order to each sentence that names the owner.
const NAME_RULES = [
  // ownership and appositive forms collapse into the role
  [/\bBrandon Dawson, the owner,\s+/g, 'the owner of TrueLine Finishes '],
  [/\bBrandon Dawson, the owner(?=[.;:!?])/g, 'the owner of TrueLine Finishes'],
  [/\bBrandon Dawson, who owns TrueLine Finishes,\s+/g, 'the owner of TrueLine Finishes '],
  [/\bBrandon Dawson, who owns TrueLine Finishes and\s+/g, 'the owner of TrueLine Finishes, who '],
  [new RegExp(`\\bBrandon Dawson owns TrueLine Finishes, and he${AP}s\\b`, 'g'), 'the owner of TrueLine Finishes is'],
  [/\bBrandon(?: Dawson)? owns (?:TrueLine Finishes|the business)(?:,| and)?\s+(?:and )?(?:he )?(?=[a-z])/g, 'the owner of TrueLine Finishes '],
  // what is left
  [/\bBrandon Dawson\b/g, 'the owner of TrueLine Finishes'],
  [/\bthe same Brandon\b/g, 'the same person'],
  [new RegExp(`\\bBrandon${AP}s\\b`, 'g'), "the owner's"],
  [/\bBrandon\b/g, 'the owner'],
  // the self-work trope the audit bans ("carries out the work himself")
  [/\s+himself\b/g, ''],
];

/**
 * "the owner of TrueLine Finishes" reads as "the owner" once the brand is named anywhere else in the
 * sentence, and only the first role phrase keeps its "of TrueLine Finishes".
 */
function shortenRepeatedBrand(t) {
  const role = /the owner of TrueLine Finishes/g;
  const brandElsewhere = /TrueLine Finishes/.test(t.replace(role, ''));
  let seen = 0;
  return t.replace(role, (m) => (brandElsewhere || seen++ > 0 ? 'the owner' : m));
}

const capitaliseOwner = (t) => t.replace(/^((?:<[^>]+>|["“'\s])*)the owner/, '$1The owner');

function assertBalanced(s) {
  const open = (s.match(/<(?!\/)[a-z][^>]*>/gi) || []).length;
  const close = (s.match(/<\/[a-z][^>]*>/gi) || []).length;
  if (open !== close) throw new Error(`refusing to delete a sentence with unbalanced tags: ${s.slice(0, 160)}`);
}

/**
 * One sentence in, the site's wording out. '' means the sentence is deleted.
 * `needsPerson`: something after this sentence still says he/him/his, so the person must stay named.
 */
function rewriteSentence(s, tally, needsPerson = false) {
  if (DELETE_SENTENCE.some((re) => re.test(s))) { assertBalanced(s); tally.deleted++; return ''; }
  if (ANSWER.test(s)) { tally.renamed++; return s.replace(ANSWER, '$1The owner does.$2'); }
  let t = fixWording(s);
  if (!/Brandon|himself/.test(t)) return t;
  if (!needsPerson && !PRONOUN.test(t)) t = t.replace(CALL_NAME, '$1 ').replace(CALL_FOR, '$1 07949 484274 for');
  for (const [re, to] of NAME_RULES) t = t.replace(re, to);
  t = capitaliseOwner(shortenRepeatedBrand(t));
  tally.renamed++;
  return t;
}

/**
 * A run of sentences (a paragraph's inner HTML, a rundown bullet, a FAQ answer, a meta description).
 * `nextLeansOnPerson`: the block that FOLLOWS opens with he/him/his, so this block keeps the person named.
 */
export function rewriteFragment(text, tally = { renamed: 0, deleted: 0 }, nextLeansOnPerson = false) {
  if (!text) return text ?? '';
  const sentences = String(text).split(SENT_SPLIT);
  const keep = [];
  let promote = false;
  sentences.forEach((s, i) => {
    if (OWNS.test(s)) { tally.deleted++; promote = HE_START.test(sentences[i + 1] ?? ''); return; }
    let t = s;
    if (promote) { t = promoteHe(t); promote = false; tally.renamed++; }
    const done = rewriteSentence(t, tally, nextLeansOnPerson || sentences.slice(i + 1).some((later) => PRONOUN.test(later)));
    if (done !== '') keep.push(done);
  });
  return keep.join(' ');
}

/** The article body: every <p> and <li> is rewritten sentence by sentence, and a block left empty is dropped. */
export function rewriteHtml(html, tally = { renamed: 0, deleted: 0 }) {
  const source = String(html ?? '');
  const blocks = [...source.matchAll(/<(p|li)\b([^>]*)>([\s\S]*?)<\/\1>/gi)];
  let out = '';
  let last = 0;
  blocks.forEach((m, i) => {
    const [whole, tag, attrs, inner] = m;
    out += source.slice(last, m.index);
    last = m.index + whole.length;
    if (!/Brandon|himself|youtu|video|free quote|get a quote|read more|leading edge|best work|general guide|eight years/i.test(inner)) { out += whole; return; }
    const following = blocks[i + 1] ? blocks[i + 1][3].split(SENT_SPLIT)[0] : '';
    const next = rewriteFragment(inner, tally, PRONOUN.test(following));
    out += next === '' ? '' : `<${tag}${attrs}>${next}</${tag}>`;
  });
  return out + source.slice(last);
}

// ---- the FAQ written twice -----------------------------------------------------------------------
/**
 * The engine writes an article's FAQ into the BODY (an H2 and one H3 per question) and also into the
 * FAQPage schema; this site renders the schema's questions as its own "Questions People Ask" section.
 * An article that carries both shows the same questions twice (only the 2+1 test row interior-painting-
 * baildon does; the production rows carry no FAQ at all). Where EVERY schema question is already a
 * heading in the body's FAQ section, that section is dropped - the site's section keeps the words and the
 * FAQPage markup. Anything that does not match that exactly is left alone.
 *
 * THE HEADING IS ONE OF FOUR ENGINE FRAMES (core/h2-plan.mjs FAQ_HEADING_FRAMES in the engine): "<service> in <town>: Your Questions
 * Answered", "Common Questions About <service> in <town>", "People Also Ask: <service> in <town>" and "<service> in <town> FAQs". The
 * third says neither "question" nor "faq", so it was missed and the FAQ was shown twice (found 8 Dec 2026, the first FAQ backfill batch).
 * Every FAQ-looking H2 is tried, last first (the FAQ is always the final section), so a content H2 that merely says "question" cannot
 * hide the real one.
 */
export function dropDuplicatedFaqSection(html, faqs) {
  if (!faqs.length) return { html, dropped: false };
  const plain = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&#39;|&rsquo;|’/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().toLowerCase();
  const headings = [...html.matchAll(/<h2\b[^>]*>(?:(?!<\/h2>)[\s\S])*?(?:question|faq|people also ask)(?:(?!<\/h2>)[\s\S])*?<\/h2>/gi)].reverse();
  for (const heading of headings) {
    const after = heading.index + heading[0].length;
    const next = html.slice(after).search(/<h2\b/i);
    const end = next === -1 ? html.length : after + next;
    const section = plain(html.slice(heading.index, end));
    if (faqs.every((q) => section.includes(plain(q.q)))) return { html: html.slice(0, heading.index) + html.slice(end), dropped: true };
  }
  return { html, dropped: false };
}

// ---- the loud failure ----------------------------------------------------------------------------
const CLEAN_CHECKS = [
  [/\bBrandon\b/, "the owner's name"],
  [/\bhimself\b/i, 'the self-work trope "himself"'],
  [/youtu\.?be|youtube\.com/i, 'a video link'],
  [/\bown (?:kitchen )?video\b/i, 'a reference to a video that is not on the page'],
  [/\bthe the\b|\bsame the owner\b|\b(?:a|an) the owner\b|\bthe owner of the owner\b/i, 'a garbled role phrase'],
  [/\bfree quotes?\b/i, '"free quote" (the word is "free quotation")'],
];
export function assertSiteClean(label, text) {
  const raw = String(text ?? '').replace(/Brandon@truelinefinishes\.com/gi, 'EMAIL');
  const hits = [];
  for (const [re, what] of CLEAN_CHECKS) {
    const m = raw.match(new RegExp(`.{0,60}(?:${re.source}).{0,60}`, re.flags.replace('g', '')));
    if (m) hits.push(`${what}: "...${m[0].replace(/\s+/g, ' ').trim()}..."`);
  }
  if (hits.length) throw new Error(`${label}: the engine's wording is not covered by scripts/lib/article-rewrite.mjs yet - ${hits.join(' | ')}`);
}

/**
 * Everything the importer stores for one engine article, in this site's wording.
 * @param {{html: string, rundown: string[], faqs: {q: string, a: string}[], summary: string, description: string, pageTitle: string}} f
 */
export function rewriteForSite(f) {
  const tally = { renamed: 0, deleted: 0, faqSectionDropped: false };
  const faqDedupe = dropDuplicatedFaqSection(f.html, f.faqs || []);
  tally.faqSectionDropped = faqDedupe.dropped;
  const html = rewriteHtml(faqDedupe.html, tally);
  const rundown = (f.rundown || []).map((r) => rewriteFragment(r, tally)).filter(Boolean);
  const faqs = (f.faqs || []).map((q) => ({ q: rewriteFragment(q.q, tally), a: rewriteFragment(q.a, tally) }));
  const summary = rewriteFragment(f.summary, tally);
  const description = rewriteFragment(f.description, tally);
  const metaTitle = metaTitleFor(f.pageTitle);
  const label = (k) => `${f.slug ?? 'article'} ${k}`;
  assertSiteClean(label('bodyHtml'), html);
  rundown.forEach((r, i) => assertSiteClean(label(`rundown[${i}]`), r));
  faqs.forEach((q, i) => { assertSiteClean(label(`faq[${i}].q`), q.q); assertSiteClean(label(`faq[${i}].a`), q.a); });
  assertSiteClean(label('summary'), summary);
  assertSiteClean(label('description'), description);
  return { html, rundown, faqs, summary, description, metaTitle, tally };
}
