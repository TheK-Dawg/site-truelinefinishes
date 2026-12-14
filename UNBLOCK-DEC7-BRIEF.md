# BRIEF: fix the importer so engine articles pass this site's own audit, then publish and deploy

Dispatched by K-Hermes, 7 Dec 2026. Kieran's explicit instruction: "truelinefinishes.com is not
fully enrolled and publishing, get it fully enrolled and publishing and launch the first article
immediately." This is a real client site (Brandon Dawson, TrueLine Finishes) — the stricter
client-site rules apply, not the relaxed lead-gen rules.

## What's already been done today (7 Dec), don't redo it

1. Fixed a stale NAP schema bug in 3 already-rendered HTML files in the ENGINE checkout
   (`/root/claude-seo-engine/clients/truelinefinishes.com/month-2026-12/*.html`): `addressRegion`
   was baked in as "Shipley" (wrong, a town not a county) instead of "West Yorkshire" (correct,
   matches the current `brief.json`, fixed in an earlier commit `4ee32e19`). Direct string
   replacement, already applied. This may be moot for THIS site (see below) but is a correct fix
   either way.
2. Found 352 uncommitted files in the main engine checkout under `clients/truelinefinishes.com/`
   (blueprints, the whole month-2026-12 run, cycle-approvals.json) — a full month's work that was
   never committed or pushed. **This needs committing and pushing as part of your work**, it's the
   main reason nothing was ever "fully enrolled" from anyone else's point of view.
3. `month-loop.json` had `"paused": true` (`enrol-client.mjs`'s own hold, lifted only by
   `--finish` after the operator approves the test batch). Test WAS approved by Kieran on 4 Dec
   2026 (`enrollment-state.json` confirms `test_approved: DONE`). Ran `node
   scripts/enrol-client.mjs --domain truelinefinishes.com --finish` as a DRY RUN only — it reported
   it would un-pause after its own checks, one of which flagged the real blocker below. **Re-run
   it for real with `--write --finish` once the below is fixed, to actually un-pause and register
   the drip IndexNow coverage.**

## THE REAL BLOCKER: this site does NOT use the standard D1/drip-worker pipeline at all

Read `/root/cf-deploy-fix/site-truelinefinishes/ARTICLE-PUBLICATION-CONTRACT.md` in full before
doing anything else — it is the authoritative, already-written reference for this site's actual
publish mechanism, written 25 Nov 2026. Short version: `scripts/drip-deploy-sites.json` / the
drip worker / D1 CANNOT publish to this site (4 separate mismatches, documented in the contract's
§5). This site uses its own importer instead:

```
cd /root/cf-deploy-fix/site-truelinefinishes
node scripts/import-articles.mjs month-2026-12 --engine /root/claude-seo-engine [--publish <slug,...>]
npm run build
node scripts/audit.mjs
node scripts/token-gate.mjs
npm run deploy
```

Do NOT attempt `load-month-to-d1.mjs`, `drip-registry.mjs` or `deploy-drip-site.mjs` for this
client — they do not apply and will publish nothing real.

## What I found today running this for real

1. The importer reads `clients/truelinefinishes.com/month-2026-12/work/rank-N-*.json` directly
   (NOT the `store/truelinefinishes.com.csv`, which only has the original 2+1 test batch — that
   CSV is not the source of truth for this site's publish decision). It found and imported **42
   real articles** (service x town combinations across Baildon, Guiseley, Menston, Ilkley,
   Shipley, Otley, Horsforth, Bingley, Saltaire).
2. **IMPORTANT, already handled once, re-verify it's still correct:** 3 of those 42 slugs
   (`painting-and-decorating-baildon`, `painting-and-decorating-guiseley`,
   `interior-painting-ilkley`) collide with 3 pages that are already LIVE and hand-written
   (`engine.runId: "site-build-r2"` in `src/data/articles.json`, per the contract's §6). Running
   the importer WITHOUT care overwrites their CONTENT with the engine's version while correctly
   preserving their `published` status — i.e. it silently replaces 3 real live pages with
   unreviewed engine content. I restored those 3 entries to their original `site-build-r2` content
   by hand after the import (a direct JSON patch, not re-running the importer differently — there
   is no slug-exclude flag). **Confirm this restoration is still in place in
   `src/data/articles.json`** (git diff shows only the 39 other slugs changing from the HEAD
   version, these 3 unchanged) before any deploy. Whether to EVER let the engine version replace
   these 3 is Kieran's call, not an automatic one — his 7 Dec instruction didn't address this
   specific question, flag it in your report, don't silently decide it either way.
3. **THE BLOCKER: `node scripts/audit.mjs` fails on every one of the 42 imported articles**, on
   two real, consistent, systemic problems — not random or page-specific:
   - **Title format**: every engine article's title is wrong for this site. The audit wants
     `"<Service> in <Town> | TrueLine Finishes"` (brand last). The engine ships titles like
     `"Wallpapering in Guiseley | Local Painting And Decoratings"` or `"Interior Painting in
     Baildon | Serving Baildon (2026)"` — wrong brand suffix entirely, not just wrong order.
   - **Owner-name overuse**: this site's Round 5 rule (see
     `/root/cf-deploy-fix/site-truelinefinishes/CLAUDE.md`, "ROUND 5" section) says: no owner name
     in any H1/H2/H3, title or meta description; the full name "Brandon Dawson" ONLY on
     `/privacy/`, `/terms/`, `/company-facts/` and in structured data; first name only in the
     `/contact/` quote-form lead. The engine's articles use "Brandon Dawson" and "Brandon" 2-7
     times each in body copy — the audit allows **0** in article body copy. This is presumably
     because the engine's `brief.json` instructs articles to "Name Brandon... a call to 07949
     484274 is a direct line to him" throughout (see `brief.json`'s `clientInstructions` field) —
     that instruction is CORRECT for the engine's general content doctrine but CONFLICTS with this
     specific site's Round 5 build law, which came later (19 Nov) and supersedes the brand-leads
     rule for this site only. **This is a genuine site-specific override the engine's content
     doesn't know about.**
   - Secondary findings on individual pages (banned superlatives, banned "free quote" wording vs
     "free quotation", self-work trope, cross-links to not-yet-published siblings): the
     cross-link-to-unpublished ones are EXPECTED and harmless on review-status pages (they'll
     self-heal once more slugs are published) — don't chase those. The wording ones (superlative,
     "free quote") are real per-article issues on whichever specific pages they hit.

## What to actually do, in order

1. **Fix the importer, not each article by hand.** `scripts/import-articles.mjs` already
   rewrites the engine's CTA block and lifts the Quick Answer box at import time (contract §2).
   Add the same kind of rewrite for:
   - **Title**: strip whatever brand suffix the engine wrote and append `" | TrueLine Finishes"`
     cleanly (or build `<Service type> in <Town> | TrueLine Finishes` directly from the row's own
     service/town fields, which is probably cleaner and more reliable than string-surgery on the
     engine's title).
   - **Owner-name reduction**: this is the harder one — a blanket find-and-replace of "Brandon
     Dawson"/"Brandon" would read as artificial editing and could break sentence grammar. Read a
     couple of the actual flagged paragraphs (`npm run build` then inspect
     `dist/resources/interior-painting-baildon/index.html` and 2-3 others) and decide the cleanest
     fix: likely rewriting "Brandon does X" / "a call to Brandon" sentences to lead with "TrueLine
     Finishes" or "the team"/a generic subject instead, preserving meaning. If a clean mechanical
     rewrite isn't reliable across all 39 articles' varied phrasing, it may need Claude Code's own
     judgment per sentence rather than a single regex — that's fine, this import step runs through
     Claude Code anyway, not blind automation.
   - Apply both fixes for ALL 39 non-colliding slugs, so re-running the full import at the end
     doesn't need anyone to redo this by hand again. Keep the existing CTA/Quick-Answer rewrite
     logic exactly as it is, this is additive.
2. Re-import, confirm `node scripts/audit.mjs` returns 0 fails for your target slug(s) (ideally
   all 39, work through whichever page-specific wording failures remain too: banned superlative,
   "free quote" vs "free quotation").
3. **Re-verify the 3 collision slugs are still unchanged from their `site-build-r2` content** after
   every re-import (restore them the same way if the importer touches them again) — don't let this
   regress silently.
4. `npm run build && node scripts/audit.mjs && node scripts/token-gate.mjs` — confirm 0 fails, 0
   violations.
5. **Launch the first article now, as instructed**: `node scripts/import-articles.mjs
   month-2026-12 --engine /root/claude-seo-engine --publish interior-painting-baildon` (or a
   different slug if you judge another one cleaner/safer — your call, just confirm it's one of
   the 39, not one of the 3 collision slugs, and it passes audit with 0 fails). `npm run deploy`.
   Fetch the live URL yourself to confirm.
6. Given Kieran wants this "fully enrolled and publishing... today until the 5th of Jan": stagger
   the remaining 38 slugs' `--publish` across several days respecting the engine's own cadence
   doctrine (0-4 articles a day, repo-wide `core/cadence-cap.mjs` doesn't apply to this custom
   import path, but the SPIRIT does — don't publish all 38 in one shot, that looks unnatural).
   This site has no existing cron/scheduling for staggered publish — you'll need to either: (a)
   write a small script/cron entry that runs `import-articles.mjs --publish <next batch>` + build +
   deploy on a schedule through 5 Jan, or (b) if that's too much new infrastructure for one
   dispatch, publish a sensible first day's batch (2-4 articles) now, and leave a clear written
   plan + a simple one-off script Kieran/K-Hermes can re-run daily until 5 Jan. State clearly in
   your report which you did and why.
7. Run `enrol-client.mjs --domain truelinefinishes.com --write --finish` for real once the above
   is live and clean, to un-pause `month-loop.json` and register IndexNow coverage.
8. **Commit and push everything**: the 352 previously-uncommitted engine-side files (blueprints,
   month-2026-12 run, cycle-approvals.json, enrollment-state.json), the importer fix, and the site
   repo's `src/data/articles.json`/any built changes. Two separate repos, two separate commits —
   don't conflate them. Push both. This closes the actual root cause Kieran asked about ("why
   isn't it fully enrolled" — because none of this was ever pushed anywhere).

## Evidence required in your final report

- The exact audit output before and after your title/owner-name importer fix, for at least 3
  sample articles.
- Confirmation (git diff or direct read) that the 3 collision slugs are unchanged from
  `site-build-r2` content.
- The live URL(s) you actually published and fetched yourself to confirm (not just "deploy
  succeeded").
- Your chosen staggered-publish plan for the remaining slugs through 5 Jan, and whether you built
  it as a script/cron or a manual day-by-day instruction.
- Both repos' commit hashes once pushed.
- Flag explicitly: the open question of whether the 3 collision slugs should ever be replaced by
  engine content (don't decide it, just flag it clearly).

## What NOT to do

- Do not deploy anything that fails `node scripts/audit.mjs` with 0 fails.
- Do not touch the 3 collision slugs' content without restoring them if the importer re-overwrites
  them.
- Do not use the standard D1/drip-worker publish path for this client — it does not work here.
- Do not publish all 38 remaining articles in one day.
- Do not merge/push without running `npm run build` and the audit/token-gate scripts clean one
  final time first.
