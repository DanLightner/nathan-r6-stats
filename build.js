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
var RMD = require("./roast-md.js");

var ROOT = __dirname;
var EXPORTS_DIR = path.join(ROOT, "exports");
var DIST_DIR = path.join(ROOT, "dist");
var MIN_OVERLAP = 5;
/* Only Ranked matches are counted; other modes stay in the raw export for
   day-header verification but never enter history, totals, or the weekly view. */
var COUNTED_MODES = ["Ranked"];
var WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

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

/* Sum two operators-tab parses (console era + tracker era) into lifetime
   rows. wins/losses are round-level, so rates recompute exactly. */
function combineOperatorTabs(a, b) {
  var byName = {};
  a.concat(b).forEach(function (o) {
    var cur = byName[o.operator];
    if (!cur) {
      cur = byName[o.operator] = { operator: o.operator, rounds: 0, wins: 0, losses: 0, kills: 0, deaths: 0, assists: 0, aces: 0, teamKills: 0 };
    }
    ["rounds", "wins", "losses", "kills", "deaths", "assists", "aces", "teamKills"].forEach(function (k) {
      cur[k] += o[k] || 0;
    });
  });
  return Object.keys(byName).map(function (name) {
    var o = byName[name];
    var played = o.wins + o.losses;
    o.roundWinRate = played ? (o.wins / played * 100).toFixed(1) + "%" : "—";
    o.kd = o.deaths ? +(o.kills / o.deaths).toFixed(2) : (o.kills ? Infinity : 0);
    o.hs = "—";
    return o;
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
  try { parsed = P.parseExport(text, now, { countedModes: COUNTED_MODES }); }
  catch (e) { fail(file + ": parse error — " + e.message); }
  if (!parsed.matches.length) fail(file + ": no matches found — file may be damaged");
  exportsParsed.push({ file: file, text: text, hash: hash, parsed: parsed });
  note(file + ": " + parsed.matches.length + " matches, " + parsed.blocks.length + " day headers" + (exported ? ", exported " + exported.toISOString() : ", no export timestamp (used file date)"));
});

/* ---------- legacy console import (one-time, never updated) ----------
   legacy/console-history.txt covers the console era before the PC tracker
   exports. Same label-per-line format. Console RP belongs to a different
   rank track, so it is stripped — the RP chain only covers PC-era matches. */
var LEGACY_DIR = path.join(ROOT, "legacy");
var consoleParsed = null;
var consoleHistoryFile = path.join(LEGACY_DIR, "console-history.txt");
if (fs.existsSync(consoleHistoryFile)) {
  var consoleText = fs.readFileSync(consoleHistoryFile, "utf8");
  try {
    consoleParsed = P.parseExport(consoleText, new Date("2024-11-04T12:00:00"), { countedModes: COUNTED_MODES });
  } catch (e) { fail("legacy/console-history.txt: parse error — " + e.message); }
  if (!consoleParsed.matches.length) fail("legacy/console-history.txt: no matches found — file may be damaged");
  consoleParsed.matches.forEach(function (m) { m.rp = null; m.rpDelta = null; m.legacy = true; });
  note("legacy/console-history.txt: " + consoleParsed.matches.length + " matches, " + consoleParsed.blocks.length + " day headers (console era)");
}

/* ---------- vocabulary checks ---------- */
var knownModes = baseline.knownModes || ["Ranked", "Unranked", "Quick Match"];
var knownTags = baseline.knownTags || [];
var knownMaps = baseline.knownMaps || [];
var unknown = { modes: {}, tags: {}, maps: {} };
var vocabMatches = [];
exportsParsed.forEach(function (ex) { vocabMatches = vocabMatches.concat(ex.parsed.matches); });
if (consoleParsed) vocabMatches = vocabMatches.concat(consoleParsed.matches);
vocabMatches.forEach(function (m) {
    if (m.mode && knownModes.indexOf(m.mode) === -1) unknown.modes[m.mode] = (unknown.modes[m.mode] || 0) + 1;
    if (knownMaps.length && m.map && knownMaps.indexOf(m.map) === -1) unknown.maps[m.map] = (unknown.maps[m.map] || 0) + 1;
    P.expandTags(m.tags).forEach(function (t) {
      if (/^x\d+$/.test(t)) return;
      if (knownTags.length && knownTags.indexOf(t) === -1) unknown.tags[t] = (unknown.tags[t] || 0) + 1;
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
/* Align a new export against saved history via LCS on matchKey. Returns the
   matched [newIdx, histIdx] pairs in order. Unlike a strict prefix overlap,
   this tolerates the tracker adding or removing matches inside the overlap
   window; unmatched new matches are treated as additions. */
function alignMatches(newMs, histMs) {
  var n = newMs.length;
  var m = histMs.length;
  var nKeys = newMs.map(P.matchKey);
  var hKeys = histMs.map(P.matchKey);
  var dp = new Array(n + 1);
  for (var i = 0; i <= n; i++) dp[i] = new Uint32Array(m + 1);
  for (i = n - 1; i >= 0; i--) {
    for (var j = m - 1; j >= 0; j--) {
      dp[i][j] = nKeys[i] === hKeys[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  var pairs = [];
  i = 0;
  var j = 0;
  while (i < n && j < m) {
    if (nKeys[i] === hKeys[j] && dp[i][j] === dp[i + 1][j + 1] + 1) {
      pairs.push([i, j]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return { pairs: pairs, len: pairs.length };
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
  var al = alignMatches(newMs, history);
  var k = al.len;
  if (k === 0) {
    fail(ex.file + ": no overlap with saved history — possible missed matches. Add the missing export(s) or record a decision.");
  }
  var contained = k === newMs.length;
  if (!contained && k < MIN_OVERLAP) {
    fail(ex.file + ": only " + k + " overlapping match(es) (minimum " + MIN_OVERLAP + ") — ambiguous alignment, needs a decision");
  }
  /* tag comparison on aligned matches: flag, never silently recount */
  al.pairs.forEach(function (p) {
    var nm = newMs[p[0]];
    var hm = history[p[1]];
    if (!P.sameTags(nm, hm)) {
      warn(ex.file + ": tags changed on an already-counted match (" + (nm.dateLabel || "?") + " " + (nm.map || "") + "): was [" + hm.tags.join(", ") + "], now [" + nm.tags.join(", ") + "]");
    }
  });
  if (contained) {
    note(ex.file + ": fully contained in saved history — nothing added");
    return;
  }
  /* Splice the export into history: counted matches keep their saved version;
     unmatched new matches are inserted at their aligned position. */
  var merged = [];
  var hi = 0;
  var ni = 0;
  al.pairs.forEach(function (p) {
    while (hi < p[1]) merged.push(history[hi++]);
    while (ni < p[0]) merged.push(newMs[ni++]);
    merged.push(history[hi++]);
    ni = p[0] + 1;
  });
  while (hi < history.length) merged.push(history[hi++]);
  while (ni < newMs.length) merged.push(newMs[ni++]);
  history = merged;
  note(ex.file + ": +" + (newMs.length - k) + " new matches (overlap " + k + ")");
});
if (!anchorSeen) fail("starting export " + anchorName + " was not found in exports/");

/* Console-era matches are all older than the PC exports, so they append
   directly onto the newest-first history. */
if (consoleParsed) history = history.concat(consoleParsed.matches);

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
var dayCheckSources = exportsParsed.map(function (ex) { return { file: ex.file, parsed: ex.parsed }; });
if (consoleParsed) dayCheckSources.push({ file: "legacy/console-history.txt", parsed: consoleParsed });
dayCheckSources.forEach(function (ex) {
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
  var consoleOpsFile = path.join(LEGACY_DIR, "console-operators.txt");
  if (fs.existsSync(consoleOpsFile)) {
    var consoleOps = TT.parseOperatorsTab(fs.readFileSync(consoleOpsFile, "utf8"));
    if (consoleOps.length) {
      ops = combineOperatorTabs(ops, consoleOps);
      note("legacy/console-operators.txt: combined " + consoleOps.length + " console-era operators into lifetime totals");
    }
  }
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
  /* roast figures sourced from the same tab: main operator = most rounds,
     zero-win operator = most rounds among operators with no wins */
  manual.roast = manual.roast || {};
  var byRounds = ops.slice().sort(function (a, b) { return b.rounds - a.rounds; });
  var mainOp = byRounds[0];
  var zeroOp = ops.filter(function (o) { return o.rounds > 0 && o.wins === 0; })
    .sort(function (a, b) { return b.rounds - a.rounds; })[0];
  function opFigure(o) {
    return o ? {
      operator: o.operator, rounds: o.rounds, wins: o.wins, losses: o.losses,
      winRate: o.roundWinRate, kd: o.kd, kills: o.kills, deaths: o.deaths,
      asOf: tabAsOf, source: "tracker/operators-lifetime.txt"
    } : null;
  }
  manual.roast.mainOp = opFigure(mainOp);
  manual.roast.zeroOp = opFigure(zeroOp);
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

/* Clutch records and match-history callouts are derived from the counted
   matches themselves, so they stay aligned with the exports automatically. */
var clutchAgg = {};
model.matches.forEach(function (m) {
  P.expandTags(m.tags).forEach(function (tag) {
    var cm = /^(1v\d) (Clutch|Lost)$/i.exec(tag);
    if (!cm) return;
    var type = cm[1];
    clutchAgg[type] = clutchAgg[type] || { won: 0, lost: 0 };
    if (/clutch/i.test(cm[2])) clutchAgg[type].won += 1; else clutchAgg[type].lost += 1;
  });
});
var clutchTypes = ["1v1", "1v2", "1v3", "1v4", "1v5"].filter(function (t) { return clutchAgg[t]; });
var clutchTotalLost = clutchTypes.reduce(function (s, t) { return s + clutchAgg[t].lost; }, 0);
manual.clutches = {
  asOf: tabAsOf,
  totalLost: clutchTotalLost,
  note: "Computed from 1vX Clutch/Lost tags on counted matches.",
  rows: clutchTypes.slice().sort(function (a, b) {
    return ["1v1", "1v2", "1v3", "1v4", "1v5"].indexOf(a) - ["1v1", "1v2", "1v3", "1v4", "1v5"].indexOf(b);
  }).map(function (t) {
    var c = clutchAgg[t];
    var total = c.won + c.lost;
    return { type: t, won: c.won, lost: c.lost, lossRate: total ? Math.round(c.lost / total * 1000) / 1000 : null };
  })
};
manual.roast = manual.roast || {};
manual.roast.clutches = {};
clutchTypes.forEach(function (t) { manual.roast.clutches[t] = clutchAgg[t]; });

var scored = model.matches.filter(function (m) { return m.score && (m.deaths || 0) >= 4; })
  .slice()
  .sort(function (a, b) { return (a.kills || 0) - (b.kills || 0) || (b.deaths || 0) - (a.deaths || 0) || a.dateLabel.localeCompare(b.dateLabel); });
var enDash = function (a, b) { return a + "–" + b; };
manual.matchHistory = {
  roughMatches: scored.slice(0, 4).map(function (m) {
    return { map: m.map || null, date: m.dateLabel, kd: (m.kills || 0) + " / " + (m.deaths || 0), score: enDash(m.score[0], m.score[1]) };
  }),
  highlights: (function () {
    var days = {};
    model.matches.forEach(function (m) {
      var k = m.dateLabel;
      days[k] = days[k] || { losses: 0, kills: 0, deaths: 0, rp: 0 };
      if (m.score[0] < m.score[1]) days[k].losses += 1;
      days[k].kills += m.kills || 0;
      days[k].deaths += m.deaths || 0;
      days[k].rp += m.rpDelta || 0;
    });
    return Object.keys(days).map(function (k) {
      return { day: k, d: days[k] };
    }).sort(function (a, b) {
      return b.d.losses - a.d.losses || a.d.rp - b.d.rp;
    }).slice(0, 3).map(function (x) {
      var rp = x.d.rp ? (x.d.rp > 0 ? "+" : "") + x.d.rp : "—";
      return { date: x.day, text: x.d.losses + " losses, " + x.d.kills + " kills, " + x.d.deaths + " deaths, " + (x.d.deaths ? (x.d.kills / x.d.deaths).toFixed(2) : "0.00") + " K/D, " + rp + " RP" };
    });
  })()
};

/* Prior-season table = the console era, the only completed era before PC.
   Console matches carry no RP, so RP columns render as "—". */
if (consoleParsed) {
  var cm = consoleParsed.matches;
  var cWins = cm.filter(function (m) { return m.score[0] > m.score[1]; }).length;
  var cKills = cm.reduce(function (s, m) { return s + (m.kills || 0); }, 0);
  var cDeaths = cm.reduce(function (s, m) { return s + (m.deaths || 0); }, 0);
  var cAssists = cm.reduce(function (s, m) { return s + (m.assists || 0); }, 0);
  manual.priorSeason = {
    asOf: "2024-11-04",
    rows: [{
      kd: cDeaths ? (cKills / cDeaths).toFixed(2) : "—",
      winRate: cm.length ? (cWins / cm.length * 100).toFixed(1) + "%" : "—",
      avgKills: cm.length ? (cKills / cm.length).toFixed(2) : "—",
      latestRp: "—", maxRp: "—"
    }],
    note: "Console era, Sep 2023 – Nov 2024: " + cm.length + " ranked matches."
  };
  /* Console-era roast tokens: the same-player-both-eras stats. */
  manual.roast = manual.roast || {};
  manual.roast.console = {
    matches: cm.length,
    wins: cWins,
    losses: cm.length - cWins,
    kd: cDeaths ? +(cKills / cDeaths).toFixed(2) : null,
    winRate: cm.length ? +(cWins / cm.length * 100).toFixed(1) : null,
    victims: cm.reduce(function (s, m) {
      return s + P.expandTags(m.tags).filter(function (t) { return t === "Victim"; }).length;
    }, 0),
    aces: cm.reduce(function (s, m) {
      return s + P.expandTags(m.tags).filter(function (t) { return t === "Ace"; }).length;
    }, 0)
  };
}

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
var SITE_URL = "https://yeah-yeah-r6-stats.netlify.app";
fs.writeFileSync(path.join(DIST_DIR, "robots.txt"),
  "User-agent: *\nAllow: /\n\nSitemap: " + SITE_URL + "/sitemap.xml\n");
fs.writeFileSync(path.join(DIST_DIR, "sitemap.xml"),
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  '  <url><loc>' + SITE_URL + '/</loc><changefreq>weekly</changefreq><priority>1.0</priority></url>\n' +
  '</urlset>\n');
["parser.js", "weekly.js", "roast.js", "yeahyeah clutch-00.00.52.302-00.01.11.499.mp4", "yeah_yeah_scuffed_ins.jpg"].forEach(function (f) {
  if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(DIST_DIR, f));
});
/* weekly view shows the newest export */
var newest = exportsParsed[exportsParsed.length - 1];
fs.writeFileSync(path.join(DIST_DIR, "weekly.txt"), newest ? newest.text : "");

/* ---------- daily roast bank ----------
   roasts/*.md feeds dist/roast-data.js: the token map (same values build.js
   substitutes into index.html, minus html.* fragments) plus the roast entries.
   roast.js picks today's entry client-side in America/New_York.
   The bank is split into files under roasts/; concatenation order below is
   load-bearing because rotation order = file order. Pinned entries (date,
   day, weekday) never enter the rotation, so seasonal files can go anywhere. */
var ROASTS_DIR = path.join(ROOT, "roasts");
var ROASTS_FILE_ORDER = ["rotation.md", "niche.md", "december.md", "pins.md"];
var roastsJsonFile = path.join(ROOT, "roasts.json");
var roasts = null;
var roastsSource = null;
if (fs.existsSync(ROASTS_DIR)) {
  var roastFiles = fs.readdirSync(ROASTS_DIR).filter(function (f) { return /\.md$/i.test(f); });
  roastFiles.sort(function (a, b) {
    var ia = ROASTS_FILE_ORDER.indexOf(a), ib = ROASTS_FILE_ORDER.indexOf(b);
    if (ia === -1) ia = ROASTS_FILE_ORDER.length;
    if (ib === -1) ib = ROASTS_FILE_ORDER.length;
    return ia - ib || (a < b ? -1 : a > b ? 1 : 0);
  });
  if (!roastFiles.length) fail("roasts/ exists but contains no .md files");
  var roastText = roastFiles.map(function (f) {
    note("roasts/" + f);
    return fs.readFileSync(path.join(ROASTS_DIR, f), "utf8");
  }).join("\n");
  try {
    roasts = RMD.parseRoastsMd(roastText);
  } catch (e) {
    fail("roasts/: parse error — " + e.message);
  }
  roastsSource = "roasts/";
} else if (fs.existsSync(path.join(ROOT, "roasts.md"))) {
  try {
    roasts = RMD.parseRoastsMd(fs.readFileSync(path.join(ROOT, "roasts.md"), "utf8"));
  } catch (e) {
    fail("roasts.md: parse error — " + e.message);
  }
  roastsSource = "roasts.md";
} else if (fs.existsSync(roastsJsonFile)) {
  var bank = readJson(roastsJsonFile);
  roasts = (bank && bank.roasts) || [];
  roastsSource = "roasts.json";
}
if (roasts) {
  validateRoasts(roasts, roastsSource);
  var clientTokens = {};
  Object.keys(tokens).forEach(function (k) { if (k.slice(0, 5) !== "html.") clientTokens[k] = tokens[k]; });
  fs.writeFileSync(path.join(DIST_DIR, "roast-data.js"),
    "window.ROAST_DATA = " + JSON.stringify({ tokens: clientTokens, roasts: roasts }).replace(/</g, "\\u003c") + ";\n");
  note(roastsSource + ": " + roasts.length + " roasts → dist/roast-data.js");
} else {
  note("roasts.md/roasts.json: not found — static roast sections only");
}

var agg = model.agg;
note("season " + (season.name || "?") + ": " + agg.matches + " matches, " + agg.wins + "–" + agg.losses + (agg.draws ? "–" + agg.draws : "") +
  ", " + fmt(agg.kills) + "/" + fmt(agg.deaths) + " K/D, " + fmt(agg.teamKills) + " TK" + (agg.teamKillsAmbiguous ? " (at least)" : ""));
note("history: " + history.length + " counted matches from " + exportsParsed.length + " export file(s)");
log.concat(warnings).forEach(function (l) { console.log(l); });
console.log("BUILD OK → dist/");

function validateRoasts(roasts, source) {
  source = source || "roasts.json";
  var bad = function (msg) { fail(source + ": " + msg); };
  if (!Array.isArray(roasts) || !roasts.length) bad("'roasts' must be a non-empty array");
  var seenDate = {};
  var seenDay = {};
  var seenWeekday = {};
  roasts.forEach(function (r, i) {
    var label = "entry " + i + (r && r.heading ? " (" + r.heading + ")" : "");
    if (!r || typeof r !== "object") bad(label + " is not an object");
    if (typeof r.heading !== "string" || !r.heading) bad(label + " missing heading");
    if (!Array.isArray(r.paragraphs) || !r.paragraphs.length ||
        r.paragraphs.some(function (p) { return typeof p !== "string"; })) {
      bad(label + " paragraphs must be a non-empty string array");
    }
    if (r.items != null && (!Array.isArray(r.items) || r.items.some(function (it) { return typeof it !== "string"; }))) {
      bad(label + " items must be a string array");
    }
    if (r.items && r.items.length && (typeof r.listTitle !== "string" || !r.listTitle)) {
      bad(label + " has items but no listTitle");
    }
    if (r.date != null) {
      if (typeof r.date !== "string" || !/^\d{2}-\d{2}$/.test(r.date)) {
        bad(label + " bad date '" + r.date + "' (want MM-DD)");
      }
      var mm = +r.date.slice(0, 2);
      var dd = +r.date.slice(3);
      if (mm < 1 || mm > 12 || dd < 1 || dd > 31) bad(label + " impossible date '" + r.date + "'");
      if (seenDate[r.date]) bad("duplicate date " + r.date);
      seenDate[r.date] = true;
    }
    if (r.day != null) {
      if (!Number.isInteger(r.day) || r.day < 1 || r.day > 31) bad(label + " day must be an integer 1-31");
      if (seenDay[r.day]) bad("duplicate day " + r.day);
      seenDay[r.day] = true;
    }
    if (r.weekday != null) {
      if (WEEKDAY_NAMES.indexOf(r.weekday) === -1) bad(label + " bad weekday '" + r.weekday + "'");
      if (seenWeekday[r.weekday]) bad("duplicate weekday " + r.weekday);
      seenWeekday[r.weekday] = true;
    }
  });
}

function fmt(n) { return Math.round(n).toLocaleString("en-US"); }
