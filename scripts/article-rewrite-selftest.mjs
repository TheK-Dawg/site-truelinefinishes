// SELF-TEST for scripts/lib/article-rewrite.mjs (the importer's site-specific rewrites).
// Every case below is a sentence the first real engine batch (month-2026-12, 7 Dec 2026) actually
// produced, or a defect found while fixing it, so a rule change that brings one back fails here.
// Run: node scripts/article-rewrite-selftest.mjs   (exit 1 on any failure)
import { rewriteFragment, rewriteHtml, metaTitleFor, fixWording, assertSiteClean, dropDuplicatedFaqSection } from './lib/article-rewrite.mjs';

const bad = [];
const eq = (label, got, want) => { if (got !== want) bad.push(`${label}\n    want: ${want}\n    got : ${got}`); };
const throws = (label, fn) => { try { fn(); bad.push(`${label}: did not throw`); } catch { /* expected */ } };
const fragment = (s, next = false) => rewriteFragment(s, undefined, next);

// ---- title: brand last, built from the engine's clean pageTitle -----------------------------------
eq('title', metaTitleFor('Wallpapering in Guiseley'), 'Wallpapering in Guiseley | TrueLine Finishes');
eq('title, longest', metaTitleFor('Commercial Painting and Decorating in Horsforth'), 'Commercial Painting and Decorating in Horsforth | TrueLine Finishes');
throws('title with the engine suffix', () => metaTitleFor('Interior Painting in Baildon | Serving Baildon (2026)'));
throws('title with a year', () => metaTitleFor('Interior Painting in Baildon (2026)'));

// ---- the owner's name becomes the role ------------------------------------------------------------
eq('appositive', fragment('Brandon Dawson, the owner, carries out the work and oversees every job, with over eight years\' experience behind him.'),
  'The owner of TrueLine Finishes carries out the work and oversees every job, with over eight years\' experience behind him.');
eq('owns ... and', fragment('Brandon Dawson owns TrueLine Finishes and carries out and oversees every job.'),
  'The owner of TrueLine Finishes carries out and oversees every job.');
eq('owns ..., and he', fragment('Brandon Dawson owns TrueLine Finishes, and he carries out the work and oversees every job.'),
  'The owner of TrueLine Finishes carries out the work and oversees every job.');
eq("owns ..., and he's", fragment("Brandon Dawson owns TrueLine Finishes, and he's the one doing the work on your house."),
  'The owner of TrueLine Finishes is the one doing the work on your house.');
eq('who owns', fragment('Brandon Dawson, who owns TrueLine Finishes, gives you a free quotation.'), 'The owner of TrueLine Finishes gives you a free quotation.');
eq('who owns ... and', fragment('Walls, all done by Brandon Dawson, who owns TrueLine Finishes and carries out and oversees every job.'),
  'Walls, all done by the owner of TrueLine Finishes, who carries out and oversees every job.');
eq('first name as subject', fragment('Brandon oversees every stage of it.'), 'The owner oversees every stage of it.');
eq('first name mid-sentence', fragment('When the work happens is arranged with Brandon.'), 'When the work happens is arranged with the owner.');
eq('possessive', fragment("Brandon's on 07949 484274 for your free quotation."), "the owner's on 07949 484274 for your free quotation.".replace(/^the/, 'The'));
eq('same Brandon', fragment("it's the same Brandon on the phone."), "it's the same person on the phone.");
eq('brand already named', fragment('At TrueLine Finishes, that is Brandon Dawson, the owner.'), 'At TrueLine Finishes, that is the owner.');
eq('himself dropped', fragment('Brandon hangs the paper himself.'), 'The owner hangs the paper.');
eq('himself, mid-sentence', fragment('Brandon Dawson owns TrueLine Finishes and does the work himself, so a call reaches the decorator.'),
  'The owner of TrueLine Finishes does the work, so a call reaches the decorator.');

// ---- a call to action keeps its number and loses the name ----------------------------------------
eq('call on', fragment('Use the quote form, or call Brandon on 07949 484274.'), 'Use the quote form, or call 07949 484274.');
eq('ringing on', fragment('You get in touch by the quote form or by ringing Brandon on 07949 484274.'), 'You get in touch by the quote form or by ringing 07949 484274.');
eq('meta description', fragment('Careful preparation. Call Brandon for a quick quote online.'), 'Careful preparation. Request a quick quote online.');
// ... unless a pronoun after it still needs the person (the lost-antecedent defect, 7 Dec 2026)
eq('pronoun in the same sentence', fragment('Use the quote form, or call Brandon on 07949 484274 and talk the room through with him.'),
  'Use the quote form, or call the owner on 07949 484274 and talk the room through with him.');
eq('pronoun in the next sentence', fragment('Use the quote form or call Brandon on 07949 484274. The call goes straight to him.'),
  'Use the quote form or call the owner on 07949 484274. The call goes straight to him.');
eq('pronoun in the next BLOCK', rewriteHtml('<p>Send the details or call Brandon on 07949 484274.</p><p>Give him the type of premises.</p>'),
  '<p>Send the details or call the owner on 07949 484274.</p><p>Give him the type of premises.</p>');

// ---- sentences that are dropped, and the "He" that must not be left without a subject -------------
eq('video line', fragment("Brandon's own video, Full house painting and decorating, is below."), '');
eq('bare video url', fragment('https://youtu.be/mNwdUtQedkc'), '');
eq('empty block removed', rewriteHtml('<p>Here is Brandon\'s own video, <em>Full house painting and decorating</em>.</p><p>Next.</p>'), '<p>Next.</p>');
eq('bare ownership, then He', fragment('Brandon Dawson owns TrueLine Finishes. He carries out the work and oversees every job, with over eight years\' experience behind it.'),
  'The owner of TrueLine Finishes carries out the work and oversees every job, with over eight years\' experience behind it.');
eq('question and answer', fragment("So who answers? Brandon Dawson does, because he's the owner. He carries out the work and oversees every job."),
  'So who answers? The owner does. He carries out the work and oversees every job.');
eq('bare ownership alone', fragment('Brandon Dawson owns TrueLine Finishes.'), '');

// ---- wording the audit bans ----------------------------------------------------------------------
eq('free quote', fixWording('Request an easy free quote from our wallpaper hanger.'), 'Request an easy free quotation from our wallpaper hanger.');
eq('free quotes', fixWording('Careful preparation. Free quotes.'), 'Careful preparation. Free quotations.');
eq('get a quote', fixWording('To get a quote that fits, tell us:'), 'To request a quotation that fits, tell us:');
eq('read more', fixWording('You can read more about our wallpapering services, from feature walls.'), 'You can find out about our wallpapering services, from feature walls.');
eq('superlative', fixWording('papers do their best work.'), 'papers work well.');
eq('guide', fixWording('As a general guide, water-based paint dries faster.'), 'As a general rule, water-based paint dries faster.');
eq('years figure', fixWording("We've done it for over eight years, from a single tired bedroom to a full property redecoration."),
  "We've brought over eight years' experience to everything from a single tired bedroom to a full property redecoration.");

// ---- the duplicated FAQ --------------------------------------------------------------------------
const faqBody = '<p>Intro.</p><h2>Common Questions About Painting</h2><div class="faq-item"><h3>Do you paint doors?</h3><p>Yes.</p></div>';
eq('duplicate FAQ section dropped', dropDuplicatedFaqSection(faqBody, [{ q: 'Do you paint doors?', a: 'Yes.' }]).html, '<p>Intro.</p>');
eq('FAQ section kept when a question differs', dropDuplicatedFaqSection(faqBody, [{ q: 'Do you paint windows?', a: 'Yes.' }]).html, faqBody);
eq('nothing dropped without schema FAQs', dropDuplicatedFaqSection(faqBody, []).html, faqBody);
// The engine's four FAQ heading frames (8 Dec 2026): "People Also Ask: ..." names neither "question" nor "faq" and was the one missed.
for (const h of ['Painting in Guiseley: Your Questions Answered', 'Common Questions About Painting in Guiseley', 'People Also Ask: Painting in Guiseley', 'Painting in Guiseley FAQs']) {
  eq(`duplicate FAQ section dropped under "${h}"`, dropDuplicatedFaqSection(`<p>Intro.</p><h2>${h}</h2><div class="faq-item"><h3>Do you paint doors?</h3><p>Yes.</p></div>`, [{ q: 'Do you paint doors?', a: 'Yes.' }]).html, '<p>Intro.</p>');
}
eq('an earlier content H2 that says "question" does not hide the FAQ section', dropDuplicatedFaqSection(`<h2>Questions to Ask a Decorator</h2><p>Ask about preparation.</p>${faqBody}`, [{ q: 'Do you paint doors?', a: 'Yes.' }]).html, '<h2>Questions to Ask a Decorator</h2><p>Ask about preparation.</p><p>Intro.</p>');
eq('a content H2 about questions is never dropped when it does not hold the FAQ', dropDuplicatedFaqSection('<h2>Questions to Ask a Decorator</h2><p>Ask about preparation.</p>', [{ q: 'Do you paint doors?', a: 'Yes.' }]).html, '<h2>Questions to Ask a Decorator</h2><p>Ask about preparation.</p>');

// ---- the loud failure ----------------------------------------------------------------------------
throws('a surviving name', () => assertSiteClean('x', 'Ring Brandon on the number.'));
throws('a surviving trope', () => assertSiteClean('x', 'He does the work himself.'));
throws('a video link', () => assertSiteClean('x', 'See https://youtu.be/abc'));
throws('a garbled role', () => assertSiteClean('x', 'it is the the owner'));
assertSiteClean('email is allowed', 'Email Brandon@truelinefinishes.com for a free quotation.');

if (bad.length) { console.error(`article-rewrite selftest: ${bad.length} FAILED\n- ${bad.join('\n- ')}`); process.exit(1); }
console.log('article-rewrite selftest: PASS (title, owner name -> role, call to action, pronoun antecedents, dropped sentences, banned wording, duplicate FAQ, loud failure)');
