# BRIEF: fix brief.json's FAQ-arm misconfig, regenerate FAQs for month-2026-12, publish everything that can go live today

Dispatched by K-Hermes, 8 Dec 2026. Kieran's explicit instruction: "are trueline finishes site articles
publishing currently? and if not get them publishing now." This is explicit authorisation for the live
write below (publish-day.mjs deploys to the real site).

## Root cause (already found, do not rediscover)

`clients/truelinefinishes.com/brief.json` has `"faqFallbackArms": ["C"]` — hard-pins every row to the
no-FAQ experiment arm. That is why 41 of 42 month-2026-12 rows shipped with zero FAQ. The site's own
`scripts/audit.mjs` (site-truelinefinishes repo, line ~623) hard-requires `"@type":"FAQPage"` on every
PUBLISHED page (ROUND 6 site law, CLAUDE.md, genuinely deliberate — do not weaken this rule, fix the
content instead). These two requirements conflict for this client only; no other client's brief uses
`faqFallbackArms: ["C"]` as its ONLY arm — check before assuming this is fleet-wide.

Separately, wallpapering (8 of the 41 rows: wallpapering-baildon, -guiseley, -ilkley, -otley, -horsforth,
-bingley, and 2 more — grep `wallpapering-` in articles.json) fails the site's OTHER hard rule: one
photograph above every content H2, Brandon's own R2 photos only, never generated/stock (CLAUDE.md
"Images: Brandon's own photos from R2 only ... never generated"). `npm run articles:pool` in the site
repo shows wallpapering's real photo count. **Do not touch this gate and do not substitute stock/AI
images for wallpapering.** If the pool is genuinely empty, leave those 8 rows at `review` and say so
plainly in your report — this one is a real wait on Brandon's photos, not a bug.

## What to actually do, in order

1. `cd /root/claude-seo-engine`. Read `docs/MECHANICAL-FIXES.md` and `ARTICLE-PUBLICATION-CONTRACT.md`
   (site repo root) in full before touching anything — they document the FAQ-twice-in-page de-dupe
   (`scripts/lib/article-rewrite.mjs`) and the full publish mechanics (`scripts/publish-day.mjs`),
   both already working correctly as of yesterday's fix (f44ba05, f613be3, engine 79fdfa7a).
2. Change `clients/truelinefinishes.com/brief.json`'s `faqFallbackArms` from `["C"]` to `["A"]` (arm A
   carries a real FAQ per `tests/suites/faq-arms.test.mjs`). Add the MECHANICAL-FIXES.md entry for this
   (symptom/cause/fix, same five-line format as the existing entries; this is a NEW mechanical class, not
   a duplicate of the import-fix one from yesterday).
3. Regenerate the 33 non-wallpapering, non-hand-written rows of month-2026-12 so they carry a real FAQ.
   Check whether a full row rewrite is needed (`--stage write` re-run per row) or whether there is a
   cheaper per-row FAQ-only regeneration path in the writer; use whichever is correct, not whichever is
   fastest, but note this IS an explicit Kieran-authorised backfill of already-written rows (the
   "improvements apply forward only" rule's stated exception: "unless Kieran explicitly asks for that
   specific backfill" — today's instruction is that ask, scoped to THIS run's FAQ gap only, nothing else
   about month-2026-12 is to be touched).
4. Re-run `node scripts/check-completeness.mjs --client truelinefinishes.com --run month-2026-12` clean
   before anything else.
5. In `/root/cf-deploy-fix/site-truelinefinishes`: re-import with `--publish <all 33 ready slugs,
   comma-separated>` via `scripts/import-articles.mjs month-2026-12 --engine /root/claude-seo-engine
   --publish <slugs>`. **After every import, restore the 3 hand-written collision slugs
   (painting-and-decorating-baildon, painting-and-decorating-guiseley, interior-painting-ilkley) to their
   git-HEAD content before building** — the importer overwrites their body on every run; this is a known
   quirk (yesterday's session worked around it the same way, see `git log` on `src/data/articles.json`
   around commit `aabf347d`/`4174eddb`... actually those are the OTHER lead-gen job's commits, ignore;
   check this repo's own log for the actual commit, likely `f613be3` or later).
6. `npm run build && node scripts/audit.mjs` — must show 0 fails before going further. If anything still
   fails, stop and say exactly what and why; do not force it through.
7. Use `scripts/publish-day.mjs` properly: it already does the whole live sequence (import, build, audit,
   token-gate, deploy, live-verify, commit, push) safely with full rollback-on-failure. Read its own header
   comment (`/root/cf-deploy-fix/site-truelinefinishes/scripts/publish-day.mjs`, already fully built and
   documented) before using it; `--dry-run` and `--rehearse` first, then the real run with `--only <today's
   batch of up to 4, its own cap>` since today's first real run should prove the mechanism on a small batch
   before the schedule's full cadence takes over on subsequent days. `scripts/publish-schedule.json` in
   that repo maps dates to slugs — check it reflects reality (today's and future due dates) before relying
   on `publish-day.mjs`'s default "whatever's due today" behaviour; if it's stale/missing entries for the
   33 newly-eligible rows, fix it first (respecting the cadence cap: 0-4/day, matching the fleet rule).
8. Verify independently: fetch at least 3 of the newly-published live URLs yourself after the run and
   confirm 200, correct title format, FAQPage schema present, no "Brandon" in visible body text, and that
   the 3 original hand-written pages still answer 200 unchanged.
9. Commit and push BOTH repos. **IMPORTANT: the claude-seo-engine main checkout currently has a large
   amount of UNRELATED uncommitted state from other clients' routine automated sweeps (other clients'
   enrollment-state.json, month-loop-state.json, state/alerts.jsonl, state/cost-log.json, dozens of other
   clients' month-2026-12 work/ files, etc — this is normal ambient noise from the daily cron, NOT yours
   to touch or clean up).** Commit ONLY the exact files this brief changed
   (`clients/truelinefinishes.com/brief.json`, `docs/MECHANICAL-FIXES.md`, and whatever
   `clients/truelinefinishes.com/month-2026-12/` files the regeneration itself legitimately changes) with
   `git add <exact paths>`, never `git add -A` / `git add .` / `git commit -a`. Same discipline in the site
   repo: commit only `src/data/articles.json`, `scripts/publish-schedule.json` and any script files you
   actually edited. State exact commit hashes in your final report.

## What NOT to do

- Do not touch wallpapering. Leave those 8 rows at `review`, say clearly in your report they are blocked
  on real photos from Brandon, not a bug.
- Do not weaken `scripts/audit.mjs`'s FAQ or photo requirements. Fix the content, not the gate.
- Do not touch the 3 hand-written pages' content, ever.
- Do not run anything that regenerates or re-dates articles beyond month-2026-12's already-accepted 41
  rows. No new month, no new research spend beyond the FAQ regeneration itself.
- If `scripts/publish-day.mjs`'s live-verify step fails, do NOT force a rollback or retry blindly — it
  already tells you the exact recovery command; follow it and report what happened.

## Report format

State plainly: how many of the 33 non-wallpapering rows are now actually live (fetch-verified by you,
not just articles.json's status field), the real commit hashes in both repos, and the wallpapering photo
gap restated as still open. If anything forced you to stop short, say exactly where and why — do not claim
success on a status field alone.
