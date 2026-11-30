/* build.js — reads exports/*.txt, merges new matches into saved history using
   sequence alignment, runs blocking checks, computes totals and writes dist/.
   Exits non-zero on any blocking check so a bad deploy never publishes. */
"use strict";

var fs = require("fs");
var path = require("path");
var crypto = require("crypto");
var P = require("./parser.js");
var T = require("./totals.js");
var TT = require("./tracker-tabs.js");

var ROOT = __dirname;
var EXPORTS_DIR = path.join(ROOT, "exports");
var DIST_DIR = path.join(ROOT, "dist");
var MIN_OVERLAP = 5;

var log = [];
var warnings = [];
function note(msg) { log.push(msg); }
function warn(msg) { warnings.push(msg); log.push("WARN: " + msg); }
function fail(msg) {
  console.error("BUILD FAILED: " + msg);
  warnings.forEach(function (w) { console.error("  warn: " + w); });
  process.exit(1);
}

function readJson(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (e) { if (fs.existsSync(file)) fail(file + " is not valid JSON: " + e.message); return fallback || {}; }
}

var baseline = readJson(path.join(ROOT, "baseline.json"));
var manual = readJson(path.join(ROOT, "manual.json"));
var overrides = readJson(path.join(ROOT, "overrides.json"));
var decisions = (overrides && overrides.decisions) || [];

function decisionMatches(decision, match, role) {
  if (!decision || decision.type !== "rp-break") return false;
  var d = decision[role] || {};
  return (!d.dateLabel || d.dateLabel === match.dateLabel) &&
    (!d.map || d.map === match.map) &&
    (!d.rp || d.rp === match.rp) &&
    (d.rpDelta == null || d.rpDelta === match.rpDelta);
}
function hasRpBreakDecision(newer, older) {
  return decisions.some(function (d) { return decisionMatches(d, newer, "newer") && decisionMatches(d, older, "older"); });
}
function hasDecision(type, match) {
  return decisions.some(function (d) {
    if (d.type !== type) return false;
    var dm = d.match || {};
    return (!dm.dateLabel || dm.dateLabel === match.dateLabel) &&
      (!dm.map || dm.map === match.map) &&
      (dm.rp == null || dm.rp === match.rp) &&
      (dm.mode == null || dm.mode === match.mode);
  });
}

/* ---------- load exports ---------- */
if (!fs.existsSync(EXPORTS_DIR)) fail("exports/ directory is missing");
var files = fs.readdirSync(EXPORTS_DIR).filter(function (f) { return /\.txt$/i.test(f); }).sort();
if (!files.length) fail("no export files in exports/");

var anchorBase = baseline.startingExport ? path.basename(baseline.startingExport) : null;
var seenHashes = {};
var exportsParsed = [];
files.forEach(function (file) {
  var full = path.join(EXPORTS_DIR, file);
  var text;
  try { text = fs.readFileSync(full, "utf8"); }
  catch (e) { fail(file + ": cannot read file (" + e.message + ")"); }
  var hash = crypto.createHash("sha1").update(text).digest("hex");
  if (seenHashes[hash] !== undefined) {
    /* Identical content uploaded under a second name: keep the starting export's name if this is it. */
    if (anchorBase && file === anchorBase) {
      var kept = exportsParsed.filter(function (ex) { return ex.hash === hash; })[0];
      if (kept) { kept.file = file; note(file + ": identical to " + seenHashes[hash] + " — kept under the starting-export name"); }
    } else {
      note(file + ": identical content to " + seenHashes[hash] + " — skipped, nothing added");
    }
    return;
  }
  seenHashes[hash] = file;
  var exported = P.exportedAt(text);
  var fileDate = /^(\d{4}-\d{2}-\d{2})/.exec(file);
  var now = exported || (fileDate ? new Date(fileDate[1] + "T12:00:00") : new Date());
  var parsed;
  try { parsed = P.parseExport(text, now); }
  catch (e) { fail(file + ": parse error — " + e.message); }
  if (!parsed.matches.length) fail(file + ": no matches found — file may be damaged");
  exportsParsed.push({ file: file, text: text, hash: hash, parsed: parsed });
  note(file + ": " + parsed.matches.length + " matches, " + parsed.blocks.length + " day headers" + (exported ? ", exported " + exported.toISOString() : ", no export timestamp (used file date)"));
});

/* ---------- vocabulary checks ---------- */
var knownModes = baseline.knownModes || ["Ranked", "Unranked", "Quick Match"];
var knownTags = baseline.knownTags || [];
var knownMaps = baseline.knownMaps || [];
var unknown = { modes: {}, tags: {}, maps: {} };
exportsParsed.forEach(function (ex) {
  ex.parsed.matches.forEach(function (m) {
    if (m.mode && knownModes.indexOf(m.mode) === -1) unknown.modes[m.mode] = (unknown.modes[m.mode] || 0) + 1;
    if (knownMaps.length && m.map && knownMaps.indexOf(m.map) === -1) unknown.maps[m.map] = (unknown.maps[m.map] || 0) + 1;
    P.expandTags(m.tags).forEach(function (t) {
      if (/^x\d+$/.test(t)) return;
      if (knownTags.length && knownTags.indexOf(t) === -1) unknown.tags[t] = (unknown.tags[t] || 0) + 1;
    });
  });
});
var unknownList = Object.keys(unknown.modes).concat(Object.keys(unknown.tags), Object.keys(unknown.maps));
if (unknownList.length) {
  var unapproved = unknownList.filter(function (u) {
    return !decisions.some(function (d) { return d.type === "approve-unknown" && (d.value === u || (d.values || []).indexOf(u) !== -1); });
  });
  if (unapproved.length) fail("unknown mode/map/tag values: " + unapproved.join(", ") + " — add to baseline.json or record an approve-unknown decision in overrides.json");
  warn("unknown values approved by overrides: " + unknownList.join(", "));
}

/* ---------- merge exports into history ---------- */
/* Index where the whole new export appears as one contiguous block inside
   history (an older export uploaded late), or -1. Keys only — tag diffs are
   reported by the caller. */
function containedAnywhere(newMs, histMs) {
  if (!newMs.length || newMs.length > histMs.length) return -1;
  outer: for (var start = 0; start + newMs.length <= histMs.length; start++) {
    for (var i = 0; i < newMs.length; i++) {
      if (P.matchKey(newMs[i]) !== P.matchKey(histMs[start + i])) continue outer;
    }
    return start;
  }
  return -1;
}

function overlapLength(newMs, histMs) {
  var max = Math.min(newMs.length, histMs.length);
  for (var k = max; k > 0; k--) {
    var ok = true;
    for (var i = 0; i < k; i++) {
      if (P.matchKey(newMs[newMs.length - k + i]) !== P.matchKey(histMs[i])) { ok = false; break; }
    }
    if (ok) return k;
  }
  return 0;
}

var anchorName = baseline.startingExport ? path.basename(baseline.startingExport) : (exportsParsed.length ? exportsParsed[0].file : null);
/* The anchor is processed first; other exports merge in filename order. Older
   exports uploaded late are still checked (they must be fully contained). */
exportsParsed.sort(function (a, b) {
  if (a.file === anchorName) return -1;
  if (b.file === anchorName) return 1;
  return a.file < b.file ? -1 : a.file > b.file ? 1 : 0;
});
if (anchorName && !exportsParsed.some(function (ex) { return ex.file === anchorName; })) {
  fail("starting export " + anchorName + " was not found in exports/");
}
var history = null;
var anchorSeen = false;

exportsParsed.forEach(function (ex) {
  var newMs = ex.parsed.matches;
  if (!anchorSeen) {
    history = newMs.slice();
    anchorSeen = true;
    note(ex.file + ": starting point — all " + history.length + " matches counted");
    return;
  }
  var k = overlapLength(newMs, history);
  if (k === 0) {
    var at = containedAnywhere(newMs, history);
    if (at !== -1) {
      for (var ci = 0; ci < newMs.length; ci++) {
        if (!P.sameTags(newMs[ci], history[at + ci])) {
          warn(ex.file + ": tags changed on an already-counted match (" + (newMs[ci].dateLabel || "?") + " " + (newMs[ci].map || "") + "): was [" + history[at + ci].tags.join(", ") + "], now [" + newMs[ci].tags.join(", ") + "]");
        }
      }
      note(ex.file + ": already fully contained in saved history — nothing added");
      return;
    }
    fail(ex.file + ": no overlap with saved history — possible missed matches. Add the missing export(s) or record a decision.");
  }
  var contained = k === newMs.length;
  if (!contained && k < MIN_OVERLAP) {
    fail(ex.file + ": only " + k + " overlapping match(es) (minimum " + MIN_OVERLAP + ") — ambiguous alignment, needs a decision");
  }
  /* tag comparison inside the overlap: flag, never silently recount */
  for (var i = 0; i < k; i++) {
    var nm = newMs[newMs.length - k + i];
    var hm = history[i];
    if (!P.sameTags(nm, hm)) {
      warn(ex.file + ": tags changed on an already-counted match (" + (nm.dateLabel || "?") + " " + (nm.map || "") + "): was [" + hm.tags.join(", ") + "], now [" + nm.tags.join(", ") + "]");
    }
  }
  if (contained) {
    note(ex.file + ": fully contained in saved history — nothing added");
    return;
  }
  var added = newMs.slice(0, newMs.length - k);
  history = added.concat(history);
  note(ex.file + ": +" + added.length + " new matches (overlap " + k + ")");
});
if (!anchorSeen) fail("starting export " + anchorName + " was not found in exports/");

/* ---------- rollback pairs ---------- */
var collapsed = P.collapseRollbackPairs(history);
history = collapsed.list;
collapsed.pairs.forEach(function (pair) {
  var kept = history[pair.kept];
  warn("identical rollback pair collapsed to one RP change (" + (kept.dateLabel || "?") + " " + (kept.rp) + " RP " + kept.rpDelta + ") — verify on tracker");
});

/* ---------- RP chain check ---------- */
var prev = null;
var rpBreaks = [];
history.forEach(function (m) {
  if (m.mode !== "Ranked" || m.rp == null || m.rpDelta == null) { prev = null; return; }
  if (prev && prev.rp - prev.rpDelta !== m.rp) {
    rpBreaks.push({ newer: prev, older: m });
  }
  prev = m;
});
rpBreaks.forEach(function (b) {
  if (!hasRpBreakDecision(b.newer, b.older)) {
    fail("RP sequence break between " + (b.newer.dateLabel || "?") + " " + (b.newer.map || "") + " (" + b.newer.rp + ", " + b.newer.rpDelta + ") and " +
      (b.older.dateLabel || "?") + " " + (b.older.map || "") + " (" + b.older.rp + ") — expected " + (b.newer.rp - b.newer.rpDelta) + ". Record a decision in overrides.json.");
  }
  warn("RP break accepted by overrides: " + (b.newer.dateLabel || "?") + " " + (b.newer.map || ""));
});
if (rpBreaks.length) note("RP chain: " + rpBreaks.length + " break(s), all covered by overrides");
else note("RP chain: all consecutive ranked RP values reconcile");

/* ---------- day-count check ---------- */
exportsParsed.forEach(function (ex) {
  ex.parsed.blocks.forEach(function (block, idx) {
    var day = block.day;
    if (day.matchCount == null) return;
    var listed = block.matches.filter(function (m) { return !m.rollback; }).length;
    if (listed !== day.matchCount) {
      var isEdge = idx === 0; /* newest day may still be growing */
      var approved = decisions.some(function (d) { return d.type === "day-mismatch" && d.dateLabel === day.dateLabel; });
      if (isEdge) warn(ex.file + ": newest day " + day.dateLabel + " lists " + listed + " non-rollback matches vs header " + day.matchCount + " (partial day — allowed)");
      else if (approved) warn(ex.file + ": day-count mismatch on " + day.dateLabel + " accepted by overrides");
      else fail(ex.file + ": day " + day.dateLabel + " header says " + day.matchCount + " matches but " + listed + " non-rollback matches are listed");
    }
  });
});

/* ---------- season filter sanity ---------- */
var season = baseline.season || {};
if (season.start) {
  var undated = history.filter(function (m) { return m.score && !m.date; });
  if (undated.length) fail(undated.length + " counted match(es) have no date — cannot verify season bounds");
}

/* ---------- tracker tab exports (operators / maps) ----------
   tracker/operators-lifetime.txt and tracker/maps-lifetime.txt refresh the
   manual.json sections below. asOf comes from the newest exports/ filename. */
var TRACKER_DIR = path.join(ROOT, "tracker");
function trackerFile(name) {
  var f = path.join(TRACKER_DIR, name);
  return fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null;
}
var tabDates = files.map(function (f) { var m = /^(\d{4}-\d{2}-\d{2})/.exec(f); return m ? m[1] : null; }).filter(Boolean).sort();
var tabAsOf = tabDates.length ? tabDates[tabDates.length - 1] : (manual.asOf || null);

var opsText = trackerFile("operators-lifetime.txt");
if (opsText) {
  var ops = TT.parseOperatorsTab(opsText);
  if (!ops.length) fail("tracker/operators-lifetime.txt: no operators parsed — file may be damaged");
  var shown = ops.filter(function (o) { return o.rounds >= 5; });
  /* footnotes: three biggest loss totals among displayed operators */
  var footnotes = shown.slice().sort(function (a, b) { return b.losses - a.losses; }).slice(0, 3)
    .map(function (o) { return o.operator + ": " + Math.round(o.losses) + " losses in " + Math.round(o.rounds) + " rounds"; });
  manual.operators = {
    asOf: tabAsOf,
    minRounds: 5,
    footnotes: footnotes,
    rows: shown.map(function (o) {
      return { operator: o.operator, rounds: o.rounds, roundWinRate: o.roundWinRate, kd: o.kd, deaths: o.deaths };
    }),
    source: "tracker/operators-lifetime.txt"
  };
  /* friendly-fire by-operator line from the tab's TK column */
  var tkOps = ops.filter(function (o) { return o.teamKills > 0; })
    .sort(function (a, b) { return b.teamKills - a.teamKills || a.operator.localeCompare(b.operator); })
    .map(function (o) { return o.operator + " " + o.teamKills; }).join(", ");
  if (tkOps) manual.friendlyFire = { asOf: tabAsOf, byOperator: tkOps, source: "tracker/operators-lifetime.txt" };
  /* roast figures sourced from the same tab */
  manual.roast = manual.roast || {};
  var mont = ops.filter(function (o) { return o.operator === "Montagne"; })[0];
  var goyo = ops.filter(function (o) { return o.operator === "Goyo"; })[0];
  if (mont) manual.roast.montagne = { rounds: mont.rounds, kills: mont.kills, deaths: mont.deaths, asOf: tabAsOf, source: "tracker/operators-lifetime.txt" };
  if (goyo) manual.roast.goyo = { kd: goyo.kd, kills: goyo.kills, deaths: goyo.deaths, asOf: tabAsOf, source: "tracker/operators-lifetime.txt" };
  manual.roast.aces = ops.reduce(function (s, o) { return s + (o.aces || 0); }, 0);
  manual.roast.acesAsOf = tabAsOf;
  note("tracker/operators-lifetime.txt: " + ops.length + " operators (" + shown.length + " at ≥5 rounds)");
} else {
  note("tracker/operators-lifetime.txt: not found — using manual.json operators");
}

var mapsText = trackerFile("maps-lifetime.txt");
if (mapsText) {
  var tabMaps = TT.parseMapsTab(mapsText);
  if (!tabMaps.length) fail("tracker/maps-lifetime.txt: no maps parsed — file may be damaged");
  manual.attackDefense = {
    asOf: tabAsOf,
    rows: tabMaps.map(function (m) {
      return { map: m.map, attack: m.attackWinRate, defense: m.defenseWinRate };
    }),
    source: "tracker/maps-lifetime.txt"
  };
  note("tracker/maps-lifetime.txt: " + tabMaps.length + " maps (attack/defense win rates)");
} else {
  note("tracker/maps-lifetime.txt: not found — using manual.json attackDefense");
}

/* ---------- totals ---------- */
var model = T.compute(history, baseline);
var rendered = T.render(model, manual);

var tokens = rendered.tokens;
Object.keys(rendered.html).forEach(function (k) { tokens["html." + k] = rendered.html[k]; });

var template;
try { template = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"); }
catch (e) { fail("cannot read index.html: " + e.message); }
var out = template.replace(/\{\{([\w.]+)\}\}/g, function (whole, key) {
  return tokens[key] != null ? tokens[key] : whole;
});
var leftover = out.match(/\{\{[\w.]+\}\}/g);
if (leftover) fail("unfilled template tokens: " + leftover.join(", "));

/* ---------- write dist ---------- */
try {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
} catch (e) {
  /* A local preview server may hold dist/ open; overwriting in place is fine. */
  warn("could not clear dist/ (" + e.code + ") — writing over it instead");
}
fs.mkdirSync(DIST_DIR, { recursive: true });
fs.writeFileSync(path.join(DIST_DIR, "index.html"), out);
["parser.js", "weekly.js", "nathan_epic.mp4"].forEach(function (f) {
  if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(DIST_DIR, f));
});
/* weekly view shows the newest export */
var newest = exportsParsed[exportsParsed.length - 1];
fs.writeFileSync(path.join(DIST_DIR, "weekly.txt"), newest ? newest.text : (fs.existsSync(path.join(ROOT, "weekly.txt")) ? fs.readFileSync(path.join(ROOT, "weekly.txt"), "utf8") : ""));

var agg = model.agg;
note("season " + (season.name || "?") + ": " + agg.matches + " matches, " + agg.wins + "–" + agg.losses + (agg.draws ? "–" + agg.draws : "") +
  ", " + fmt(agg.kills) + "/" + fmt(agg.deaths) + " K/D, " + fmt(agg.teamKills) + " TK" + (agg.teamKillsAmbiguous ? " (at least)" : ""));
note("history: " + history.length + " counted matches from " + exportsParsed.length + " export file(s)");
log.concat(warnings).forEach(function (l) { console.log(l); });
console.log("BUILD OK → dist/");

function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
