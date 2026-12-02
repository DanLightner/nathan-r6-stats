# Migration Gameplan

Reusable playbook for retargeting this stats site from one player to another. Written from the Beast → Yeah Yeah migration. Everything below is ordered; do not skip the verification phase.

## Phase 1: Identity swap

### index.html — full rewrite

- Title, hero section, and meta/OG/Twitter tags retargeted to the new player.
- Media swapped: new profile image and clutch video replace the old player's assets.
- `SITE_URL` in build.js updated to the new Netlify subdomain (mirrored in canonical/OG/Twitter URLs in index.html).
- Roast fallback content rewritten for the new player's profile.
- Old Google site verification file deleted.

### build.js — pipeline retarget

- `SITE_URL` and the asset copy list (video/image filenames) updated.
- Roast figures parameterized so `{{roast.*}}` tokens resolve against the new player's data instead of hardcoded constants.
- Match history and clutch stats derived live from parsed exports, not era constants.

### baseline.json — season anchor

- `season.name` set ("Lifetime" if no window; otherwise start/end).
- `startingExport` points at the first export for the new player; every match in it is already counted.
- `knownModes` / `knownTags` extended with anything the new exports contain (e.g. "Ranked Flex", "Ace").

### manual.json — manual stat fields

- `roast.hours` and any tracker/Frozen values the exports can't compute, each with an `asOf` date.
- Minimize roast-specific manual fields: anything computable from exports should be a token, not a constant.

### overrides.json — reviewed rulings

- Record every accepted RP break and unknown mode/tag/day-mismatch here. Nothing gets silently merged or dropped.

### AGENTS.md / README.md — docs rewritten

- Repo title line updated.
- Document: `legacy/` files, `roasts/` as roast source of truth, the token set, roast-selection rules (ET date, pin priority `date` > `day` > `weekday` > rotation, rotation epoch).

### Delete old-player files

- Old media, old verification file, stale exports.

## Phase 2: Roast bank rebuild (roasts.md)

- Rewrite every entry for the new player's actual profile. Find the framing first (e.g. Beast was "the almost"; Yeah Yeah is "the warning label").
- Pool composition used last time: 60 rotation entries + ~31 December date pins + 7 compact/weekday pins + niche entries (92–99) for player-specific material.
- Insert tokens sporadically into dated pins so calendar roasts reference live stats.
- Niche entries target signature stats: victim tags, KDA vs K/D gap, best-game-on-mediocre-map, draw count, team kills, quiet maps, clutch curve shape, aim-vs-decisions.
- Audit sweeps after drafting: stale stats, wrong operator names, wrong kill counts, era mislabels. Expect ~20 individual fixes.
- Final pass: unify voice (see Roast style below).

## Phase 3: Console / prior-era integration (legacy/)

Only if the player has pre-tracker history.

- `legacy/console-history.txt` — same label-per-line export format, parsed through `parseExport`.
- Strip RP from console matches (different rank track); the RP chain must only cover the current era.
- Concatenate after PC history in build order (newest-first, console appended at the end).
- `legacy/console-operators.txt` — merged with `tracker/operators-lifetime.txt` via `combineOperatorTabs` in build.js into one lifetime table.
- `legacy/console-maps.txt` — reference only.
- `manual.priorSeason` — console-era summary row; powers `priorKd`/`priorWinRate` tokens and the "prior era" page section.

## Phase 4: Token engine (totals.js / build.js)

- `rpStart` must find the last match **with** RP — RP-less legacy matches corrupt the anchor otherwise.
- Per-map `{{roast.<map>Rate}}` / `{{roast.<map>Matches}}` tokens generated for every map.
- Console-era token block (`consoleMatches`, `consoleWinRate`, `consoleKd`, `consoleVictims`, `consoleAces`) and PC-era splits (`pcMatches`, `pcVictims`, `victims`, `aces`).
- Day highlights render "— RP" for RP-less days.
- Conditional sentences (e.g. ace sentence only when `aces === 0`).

## Phase 5: Verification

- Independently recompute every aggregate and compare against build output (record, K/D, era splits, tag counts).
- Simulate roast selection across ~730 days; check pin dates don't collide (`validateRoasts` enforces unique date/day/weekday).
- Token fill check: confirm no `{{...}}` survives into dist output (build.js already fails on leftovers).
- Clean `dist/` rebuild; grep working tree for old-player references — expect zero hits.
- Eyeball rendered page for edge cases (e.g. legacy rows with dates where blanks used to be).

## Phase 6: Post-migration manual edits

Whatever the new owner tunes by hand afterward: clutch table ordering, `roughMatches` shape, page-section removals, follow-ups worth eyeballing.

## Roast style spec

Deadpan roast-report. A serious disaster bulletin about bad stats. Never wink. Play it straight, let the numbers do the damage. Target demo: 20–22 year olds.

Format:

1. Heading: one line comparing the subject to a historic catastrophe, ending with the stat as the punchline.
2. Subtitle/heading variants stay mock-formal (nature-documentary narrator energy).
3. Short paragraphs, 1–3 sentences each, built around ONE stat apiece.
4. Each paragraph states the real number plainly first, then lands the joke in the final clause.
5. A standalone one-line mercy statement near the end ("The teammates have suffered enough.").

Voice rules:

- Dry, understated, mock-formal.
- Stats are evidence in a trial; teammates and opponents are the victims.
- Personify things: the shield "extends," opponents "make dinner plans."
- Joke about performance only, never identity or personal life.
- Exact numbers from data. Never invent or round.
- Zero stats get extra attention ("a perfect, untouched zero").
- One running bit per entry, called back once.
- Varied sentence length: short punches mixed with one longer setup.
- No swearing, no exclamation marks, no emojis.

Punctuation rules:

- NO em dashes. Use periods, commas, or colons.
- No semicolons.
- If a sentence wants an em dash, split it into two sentences.

Token rules (enforced by build.js / roast.js):

- `{{roast.*}}` and `{{season.name}}` tokens only; unfilled tokens fail the build.
- `roast.clutchSentence` / `roast.tkSentence` are HTML fragments; all others plain text (HTML `<b>` allowed in paragraphs/items).
- Entries: `## N. Title` + `**Heading:**` + `**Paragraphs**` bullets + optional `**List title:**` + items + optional `**Date:**`/`**Day:**`/`**Weekday:**` pins.
- Compact pins: `- **MM-DD, Title:** "line"` with optional indented list; weekday pins use weekday names.
- Source of truth is `roasts/` — never edit generated `roasts.json`/`dist/roast-data.js`.
