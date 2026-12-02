# yeah-yeah-r6-stats

A static stats page for Yeah Yeah's (R6 username Y34h_Y34h) Rainbow Six Siege tracker data. Match exports are parsed, merged into history, validated by blocking checks, and rendered into a fully static site. Built by `build.js` into `dist/`, published by Netlify per `netlify.toml`.

## Commands

- `node build.js` — parse `exports/*.txt`, merge into history, run blocking checks, render `dist/index.html`. Exits 1 on any failed check, so a bad build never publishes.
- `node -e "const W=require('./weekly.js'),fs=require('fs');W.parseWeekly(fs.readFileSync('exports/2026-12-01.txt','utf8'))"` — smoke-test the weekly parser (substitute any export filename).
- `node -e "const R=require('./roast.js'),M=require('./roast-md.js'),fs=require('fs');const b=M.parseRoastsMd(['rotation.md','niche.md','december.md','pins.md'].map(f=>fs.readFileSync('roasts/'+f,'utf8')).join('\n'));console.log(R.selectRoast(b,R.etDate()).heading)"` — smoke-test which roast shows today.

## How the pipeline works

`netlify.toml` tells Netlify to run `node build.js` on every deploy and publish `dist/`:

```toml
[build]
  command = "node build.js"
  publish = "dist"
```

On push, Netlify clones the repo, runs the build, and — only if it exits 0 — uploads `dist/` as the live site. A failed build leaves the previous deploy live. Netlify also builds pull requests as preview deploys.

`build.js` is dependency-free (only `fs`, `path`, `crypto`) and runs entirely at build time, so the published site is static HTML:

1. **Load config** — `baseline.json`, `manual.json`, `overrides.json`, and every `exports/*.txt`. Each export is SHA-1 hashed to deduplicate uploads under different filenames.
2. **Parse exports** — `parser.js` turns each export into match records. Unparseable or empty files fail the build.
3. **Vocabulary check** — every mode, map, and tag must be in `baseline.json`'s known lists, or covered by an `approve-unknown` decision in `overrides.json`.
4. **Merge into history** — `baseline.startingExport` names the anchor export whose matches are all pre-counted. Each subsequent export is aligned against the accumulated history by LCS on `matchKey` (which ignores relative-time wording like "7h ago") and must share at least 5 matches. Unmatched new matches are spliced in at their aligned position, so the tracker adding or removing matches inside the overlap window is handled; zero overlap fails. Only `Ranked` matches are counted (`countedModes`) — other modes stay in the raw export for day-header verification but never enter history, totals, or the weekly view.
5. **Blocking checks** — see below.
6. **Tracker tabs** — `tracker/operators-lifetime.txt` and `tracker/maps-lifetime.txt` refresh the operators table, friendly-fire line, roast stats, ace total, and attack/defense win rates. Missing files fall back to `manual.json`; files that parse to zero rows fail.
7. **Render** — `totals.js` computes aggregates and produces HTML fragments/tokens; `index.html` is a `{{token}}` template. Unfilled tokens fail the build.
8. **Daily roasts** — `roast-md.js` parses `roasts/*.md` into roast entries; `build.js` validates them and emits `dist/roast-data.js` containing the pre-baked token map (all non-`html.*` tokens) plus the roast bank. See "Daily roasts" below.
9. **Write `dist/`** — wiped and rewritten with `index.html`, `parser.js`, `weekly.js`, `roast.js`, the media files (`yeahyeah clutch-00.00.52.302-00.01.11.499.mp4`, `yeah_yeah_scuffed_ins.jpg`), `weekly.txt` (a copy of the newest export, powering the browser-rendered weekly section), and `roast-data.js`.

## Blocking checks

Each of these calls `fail()` → `process.exit(1)`:

- **Parse/vocabulary** — damaged exports, zero matches, or unapproved unknown mode/map/tag values.
- **Merge integrity** — exports with no overlap against history, or overlap under the 5-match minimum.
- **Rollback pairs** — identical consecutive rollback entries are collapsed to one RP change (with a warning to verify on tracker).
- **RP chain** — for consecutive ranked matches (newest→oldest), `newer.rp - newer.rpDelta` must equal `older.rp`. Breaks fail unless covered by an `rp-break` decision in `overrides.json`.
- **Day-count check** — each export's day header match count must equal the listed non-rollback matches. The newest (still-growing) day is allowed to mismatch as a warning; older mismatches need a `day-mismatch` override.
- **Season bounds** — every counted match must have a date so season filtering is verifiable.
- **Template check** — no `{{token}}` placeholders may remain unfilled after rendering.
- **Tracker files** — present-but-unparseable `operators-lifetime.txt`/`maps-lifetime.txt` fail; absent files fall back to `manual.json`.
- **Roast bank** — `roasts/*.md` entries must have a heading and non-empty paragraphs; items require a list title; `date` pins must be valid unique MM-DD, `day` pins unique integers 1–31, `weekday` pins unique ET weekday names. Duplicate or malformed pins fail the build (a bad roast never publishes).

Tag changes on already-counted matches are always warned, never silently merged or recounted.

## Data files

- `exports/YYYY-MM-DD.txt` — tracker exports, never overwritten; a numeric suffix distinguishes a second same-day upload. `baseline.json.startingExport` names the anchor export (all its matches are already counted).
- `tracker/operators-lifetime.txt` — Operators tab export; parsed at build time into the operators table, footnotes, friendly-fire line, main/zero-operator roast stats, and ace total.
- `tracker/maps-lifetime.txt` — Maps tab export; provides attack/defense win % per map.
- `baseline.json` — season window (name, start), known modes/maps/tags, starting export anchor, starting loss streak.
- `manual.json` — Tracker/Frozen values the exports can't compute (hours played, first deaths, clutch records), each with an as-of date; also the fallback when a tracker file is absent.
- `overrides.json` — reviewed decisions for flagged entries: `rp-break`, `approve-unknown`, `day-mismatch`.
- `dist/weekly.txt` — generated copy of the newest `exports/` file; powers the browser-rendered weekly section.
- `dist/roast-data.js` — generated bundle of the token map + parsed roast bank; loaded by `roast.js` in the browser.
- `roasts/*.md` — **the roast bank source of truth** for the two top page sections. Edit this file to add/change roasts; `roast-md.js` converts it at build time.
- `roasts.json` — legacy fallback format, used only if `roasts/*.md` is absent.
- `dist/` — build output; regenerated on every build, not source.

## Source files

- `build.js` — the build pipeline: load, parse, merge, validate, render, write `dist/`.
- `parser.js` — parses tracker export files into match records; exports `parseExport`, `matchKey`, `sameTags`, `expandTags`, `collapseRollbackPairs`, `exportedAt`.
- `totals.js` — computes season aggregates and renders HTML fragments/tokens from history + manual data.
- `weekly.js` — parses the newest export for the browser-rendered weekly section.
- `tracker-tabs.js` — parses the Operators and Maps tracker tab exports.
- `roast-md.js` — parses `roasts/*.md` into roast entry objects (`parseRoastsMd`).
- `roast.js` — browser script for the daily roast: picks today's entry, fills `{{tokens}}`, renders the two roast sections, reloads at midnight ET.
- `index.html` — page template with `{{token}}` placeholders filled by the build; the static roast sections are the no-JS/failure fallback.
- `netlify.toml` — Netlify build/publish config.

## Daily roasts

The two top sections ("A Global Concern" narrative + "What it's like" list) rotate daily, driven entirely client-side:

- **`roasts/*.md` format** — full entries start with `## N. Title` (numbered; order = rotation order) followed by `**Heading:**`, `**Paragraphs**` + `- ` bullets, and optional `**List title:**` + `- ` bullets. Compact pins work too: `- **12-25, Title:** "line"` with optional indented `**List title:**`/`- ` items. Entries can carry `**Date:** MM-DD`, `**Day:** N`, or `**Weekday:** Name` pin lines.
- **Selection** (all dates in `America/New_York`, EST/EDT handled by `Intl`): `date` pin > `day` pin > `weekday` pin > rotation. Rotation = days since 2026-12-01 ET modulo the unpinned entries, so pinned roasts never show off-schedule and the pool cycles daily.
- **Tokens** — roasts embed stats via `{{roast.*}}` and `{{season.name}}`, resolved from `dist/roast-data.js` (the same values the build bakes into `index.html`). Unknown tokens are left visible so content bugs are obvious.
- **Midnight refresh** — `roast.js` checks the ET date every 60s and reloads the page when it changes, so a tab left open overnight shows the new roast.
- **Fallback** — if `roast-data.js`/`roast.js` fail to load, the static roast baked into `index.html` at build time remains.

## Conventions

- Matches are newest-first; `matchKey` ignores "7h ago"-style relative wording. Tags are compared separately and flagged, never silently merged.
- Identical consecutive rollback entries are one RP drop listed twice — collapsed and warned.
- RP chain rule: for consecutive ranked matches (newest→oldest), `newer.rp - newer.rpDelta === older.rp`.
- Export filenames carry the upload date (`YYYY-MM-DD.txt`); the newest filename sets the as-of date for tracker-tab stats.
- `exports/` files are append-only history — never edit or delete them; add new exports instead.
