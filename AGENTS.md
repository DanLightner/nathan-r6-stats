# yeah-yeah-r6-stats

Static stats page for Yeah Yeah (R6 username Y34h_Y34h), built by `build.js` into `dist/` (published by Netlify per `netlify.toml`).

## Commands

- `node build.js` — parse `exports/*.txt`, merge into history, run blocking checks, render `dist/index.html`. Exits 1 on any failed check (bad deploy never publishes).
- `node -e "const W=require('./weekly.js'),fs=require('fs');W.parseWeekly(fs.readFileSync('exports/2026-12-01.txt','utf8'))"` — smoke-test the weekly parser.
- `node -e "const R=require('./roast.js'),M=require('./roast-md.js'),fs=require('fs');const b=M.parseRoastsMd(['rotation.md','niche.md','december.md','pins.md'].map(f=>fs.readFileSync('roasts/'+f,'utf8')).join('\n'));console.log(R.selectRoast(b,R.etDate()).heading)"` — smoke-test roast selection.

## Data files

- `exports/YYYY-MM-DD.txt` — tracker exports, never overwritten; suffix for a second same-day upload. `baseline.json.startingExport` names the anchor export (all its matches are already counted).
- `legacy/console-history.txt` — **one-time console-era import, never updated** (876 ranked matches, Sep 2023–Nov 2024). Parsed with the same export parser and concatenated after PC history; matches carry no RP so the RP chain only covers the PC era. Feeds totals, clutches, Victim/Ace tokens, and `manual.priorSeason`.
- `legacy/console-operators.txt` — console operator lifetime table (all modes); merged with `tracker/operators-lifetime.txt` into one lifetime operators table. `legacy/console-maps.txt` is reference-only.
- `tracker/operators-lifetime.txt` — Operators tab export; parsed at build time into the operators table, footnotes, friendly-fire line, main/zero-operator roast stats, and ace total.
- `tracker/maps-lifetime.txt` — Maps tab export; provides attack/defense win % per map.
- `baseline.json` — season window, known modes/maps/tags, starting loss streak.
- `manual.json` — Tracker/Frozen values the exports can't compute (hours, first deaths, clutch records), each with an as-of date; also fallback when a tracker file is absent.
- `overrides.json` — reviewed decisions for flagged entries (rp-break, approve-unknown, day-mismatch).
- `dist/weekly.txt` — generated copy of the newest `exports/` file; powers the browser-rendered weekly section.
- `roasts/` — **the roast bank source of truth** (one .md per section: rotation.md, niche.md, december.md, pins.md; concatenated in that order, rotation order = file order) (edit this, not JSON). `## N. Title` entries with `**Heading:**`, `**Paragraphs**` + `- ` bullets, optional `**List title:**` + `- ` bullets, and optional `**Date:**`/`**Day:**`/`**Weekday:**` pin lines. Tier-2 style compact pins (`- **12-25, Title:** "line"` + indented `**List title:**`/`- ` items) also work. `roast-md.js` parses it at build time; `roasts.json` is a legacy fallback only.
- `roast-md.js` — markdown → roast entries parser used by `build.js`.
- `roast.js` — browser script: fills `{{roast.*}}`/`{{season.name}}` tokens from `ROAST_DATA`, renders into `#roast-heading`/`#roast-body`/`#roast-list`, reloads the page when the America/New_York date changes. The static content in `index.html` is the no-JS/failure fallback.

## Conventions

- Matches are newest-first; `matchKey` ignores "7h ago" wording; tags are compared separately and flagged, never silently merged.
- Only `Ranked` matches are counted (`COUNTED_MODES` in build.js, `countedModes` in parser.js/weekly.js); other modes remain in `blocks` for day-header checks but never enter history.
- Identical consecutive rollback entries are one RP drop listed twice — collapsed and warned.
- RP chain rule: for consecutive ranked matches (newest→oldest), `newer.rp - newer.rpDelta === older.rp`.
- Roast selection (America/New_York): `date` pin > `day` pin > `weekday` pin > rotation. Rotation = `daysSinceEpoch % unpinnedCount`, epoch 2026-12-01 ET, so pinned roasts never show off-schedule and the pool cycles daily. `roast.clutchSentence`/`roast.tkSentence` are HTML tokens; all others are plain text. To add roasts: edit files in `roasts/` and rebuild — no JSON editing needed.
