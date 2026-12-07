/**
 * NORMALISING THE ENGINE'S ARTICLE HTML INTO THIS SITE'S OWN.
 * Shared by ArticlePage.astro (renders it) and scripts/audit.mjs (proves it on the built page).
 *
 * OPERATOR REVIEW 6 (25 Nov 2026), on the resources path the SEO engine will publish into: an
 * engine article must carry "the same styled in-article CTA as the rest of the site".
 *
 * Why this exists. Every article the engine has ever written - 838 of 838 in
 * /root/audit/claude-seo-engine/clients on 25 Nov 2026 - ends its body with a hard-coded call to
 * action of the form
 *     <div data-lmb="cta" style="background:#f7f9fc;border-left:4px solid #9e9e9e;...">
 *       <p><strong>...one sentence about this job in this town...</strong></p>
 *       <p><a href="https://<that client>/<slug>/#contact" style="...#9e9e9e...">Quick Quote Online</a>
 *          <a href="tel:01306252266" style="...#000000...">Call Now: 01306 252266</a></p>
 *     </div>
 * carrying ANOTHER client's palette, another client's absolute URL and another client's telephone
 * number, all as inline styles that no stylesheet on this site can reach. Dropped in raw it would
 * have been the one block on the page that does not look like TrueLine, with a number that is not
 * Brandon's.
 *
 * So: the engine's SENTENCE is kept (it is the only part that is about this article), and the
 * furniture around it is rebuilt in the site's own markup - the same pill buttons, the same Quick
 * Quote Online wording, the same `#contact` anchor to the form at the foot of the page and the one
 * TrueLine number. Every other inline `style` attribute in the body is dropped as well, because
 * presentation on this site belongs to the stylesheet, and an inline colour is a token-law breach
 * the token gate cannot see (it only reads src/).
 *
 * Hand-written articles carry none of this and pass through untouched.
 */

/** Visible text of a fragment, for lifting the engine's own sentence out of its CTA block. */
function textOf(html) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * LINKS TO ARTICLES THAT ARE NOT PUBLISHED (7 Dec 2026, first real batch). An engine article links to
 * its siblings (the same service in the next town, the next service in this town). While a sibling is
 * still at "review" it is noindex, out of the sitemap and linked from nowhere (the status gate), and
 * `scripts/audit.mjs` fails ANY page that links to it. So the link is dropped and its words stay, and
 * the build that publishes the sibling puts the link back, because the stored body still carries it.
 * This runs at render, not at import, because the published set at build time is the only truth: an
 * article flipped to "published" by hand, or by tomorrow's import, is linked from that build on.
 *
 * @param {string} html
 * @param {Set<string>} published slugs whose status is "published"
 */
export function unlinkUnpublished(html, published) {
  return String(html ?? '').replace(/<a\b[^>]*\bhref="\/resources\/([a-z0-9-]+)\/?(?:#[^"]*)?"[^>]*>([\s\S]*?)<\/a>/gi,
    (match, slug, inner) => (published.has(slug) ? match : inner));
}

const INTERNAL_LINK = /<a\b[^>]*\bhref="\/[^"]*"/gi;
const SENTENCE_BREAK = /(?<=[.!?])\s+(?=[A-Z"“']|<(?:a|em|strong)\b)/;

/** Keep the first internal link in a run of text and unwrap the rest (their words stay). */
function keepFirstInternalLink(text) {
  let seen = 0;
  return text.replace(/<a\b[^>]*\bhref="\/[^"]*"[^>]*>([\s\S]*?)<\/a>/gi, (match, inner) => (++seen === 1 ? match : inner));
}

/**
 * INTERNAL LINKS SPREAD OUT (the site's round-3 law, `scripts/audit.mjs`: "no paragraph with more than
 * one"). The engine puts two or three sibling links in one paragraph, so a paragraph that carries more
 * than one is split at sentence breaks into paragraphs that carry at most one; where two links sit in
 * the SAME sentence the second is unwrapped, because a sentence cannot be split. Run after
 * `unlinkUnpublished`, so only links that will really be there are counted.
 */
export function spreadInternalLinks(html) {
  return String(html ?? '').replace(/<p\b([^>]*)>([\s\S]*?)<\/p>/gi, (match, attrs, inner) => {
    if ((inner.match(INTERNAL_LINK) || []).length < 2) return match;
    const paragraphs = [];
    let run = [];
    let links = 0;
    for (let sentence of inner.split(SENTENCE_BREAK)) {
      let n = (sentence.match(INTERNAL_LINK) || []).length;
      if (n > 1) { sentence = keepFirstInternalLink(sentence); n = 1; }
      if (links + n > 1) { paragraphs.push(run.join(' ')); run = []; links = 0; }
      run.push(sentence);
      links += n;
    }
    paragraphs.push(run.join(' '));
    return paragraphs.map((p) => `<p${attrs}>${p}</p>`).join('\n');
  });
}

/**
 * @param {string} html      the article body (intro + sections) as stored
 * @param {{phone: string, phoneHref: string}} business
 * @param {{published?: Set<string>}} [opts] the slugs that are published, so links to the rest can be dropped
 * @returns {string} the body in this site's own markup
 */
export function normaliseArticleBody(html, business, opts = {}) {
  let out = html;

  // 1. The engine's CTA block -> the site's own. Keep its sentence, drop its furniture.
  out = out.replace(/<div[^>]*data-lmb="cta"[\s\S]*?<\/div>/gi, (block) => {
    const first = block.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    const line = first ? textOf(first[1]) : '';
    const lead = line && !/^(quick quote|call now)/i.test(line) ? `<p class="art__inline-cta-p">${line}</p>` : '';
    return `<div class="art__inline-cta" data-lmb="cta">${lead}<p class="art__inline-cta-actions">`
      + `<a class="btn btn-primary" href="#contact" data-cta="article-body-quote"><span class="btn__t">Quick Quote Online</span></a>`
      + `<a class="btn btn-call btn-call--light" href="${business.phoneHref}" data-cta="article-body-call"><span class="btn__t">Call ${business.phone}</span></a>`
      + `</p></div>`;
  });

  // 2. No other telephone number may appear in an article body (the engine hard-codes the client's
  //    number into its CTA; anything left over after step 1 is somebody else's line).
  out = out.replace(/href="tel:[^"]*"/gi, `href="${business.phoneHref}"`);

  // 3. Presentation belongs to the stylesheet. Drop every inline style attribute (this also removes
  //    the engine's border-left, which the house law of 30 Sep 2026 bans).
  out = out.replace(/\s+style="[^"]*"/gi, '');

  // 4. Links only to pages that exist for a visitor, and no paragraph with more than one (see above).
  if (opts.published) out = unlinkUnpublished(out, opts.published);
  out = spreadInternalLinks(out);

  return out;
}
