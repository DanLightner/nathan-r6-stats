# nathan-r6-stats

Static stats page for BeastGaming2002, built by `build.js` into `dist/` (published by Netlify per `netlify.toml`).

## Commands

- `node build.js` — parse `exports/*.txt`, merge into history, run blocking checks, render `dist/index.html`. Exits 1 on any failed check (bad deploy never publishes).
- `node -e "const W=require('./weekly.js'),fs=require('fs');W.parseWeekly(fs.readFileSync('exports/2026-11-29.txt','utf8'))"` — smoke-test the weekly parser.

## Data files

- `exports/YYYY-MM-DD.txt` — tracker exports, never overwritten; suffix for a second same-day upload. `baseline.json.startingExport` names the anchor export (all its matches are already counted).
- `tracker/operators-lifetime.txt` — Operators tab export; parsed at build time into the operators table, footnotes, friendly-fire line, Montagne/Goyo roast stats, and ace total.
- `tracker/maps-lifetime.txt` — Maps tab export; provides attack/defense win % per map.
- `baseline.json` — season window, known modes/maps/tags, starting loss streak.
- `manual.json` — Tracker/Frozen values the exports can't compute (hours, first deaths, clutch records), each with an as-of date; also fallback when a tracker file is absent.
- `overrides.json` — reviewed decisions for flagged entries (rp-break, approve-unknown, day-mismatch).
- `dist/weekly.txt` — generated copy of the newest `exports/` file; powers the browser-rendered weekly section.

## Conventions

- Matches are newest-first; `matchKey` ignores "7h ago" wording; tags are compared separately and flagged, never silently merged.
- Only `Ranked` matches are counted (`COUNTED_MODES` in build.js, `countedModes` in parser.js/weekly.js); other modes remain in `blocks` for day-header checks but never enter history.
- Identical consecutive rollback entries are one RP drop listed twice — collapsed and warned.
- RP chain rule: for consecutive ranked matches (newest→oldest), `newer.rp - newer.rpDelta === older.rp`.
