# nathan-r6-stats

Static stats page for BeastGaming2002, built by `build.js` into `dist/` (published by Netlify per `netlify.toml`).

## Commands

- `node build.js` — parse `exports/*.txt`, merge into history, run blocking checks, render `dist/index.html`. Exits 1 on any failed check (bad deploy never publishes).
- `node -e "require('./weekly.js').parseWeekly(require('fs').readFileSync('weekly.txt','utf8'))"` — smoke-test the weekly parser.

## Data files

- `exports/YYYY-MM-DD.txt` — tracker exports, never overwritten; suffix for a second same-day upload. `baseline.json.startingExport` names the anchor export (all its matches are already counted).
- `baseline.json` — season window, known modes/maps/tags, starting loss streak.
- `manual.json` — Tracker/Frozen values, each with an as-of date.
- `overrides.json` — reviewed decisions for flagged entries (rp-break, approve-unknown, day-mismatch).
- `weekly.txt` — live weekly export for the browser-rendered weekly section; `build.js` copies the newest `exports/` file over `dist/weekly.txt`.

## Conventions

- Matches are newest-first; `matchKey` ignores "7h ago" wording; tags are compared separately and flagged, never silently merged.
- Identical consecutive rollback entries are one RP drop listed twice — collapsed and warned.
- RP chain rule: for consecutive ranked matches (newest→oldest), `newer.rp - newer.rpDelta === older.rp`.
