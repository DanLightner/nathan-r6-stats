/* totals.js — aggregates counted matches into season totals and renders the
   HTML fragments + template tokens used by index.html. Used by build.js (Node). */
"use strict";

var P = require("./parser.js");

function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"]/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[ch];
  });
}

function fmtInt(n) {
  return Math.round(n).toLocaleString("en-US");
}

function fmtPct(ratio, digits) {
  if (ratio == null || !Number.isFinite(ratio)) return "—";
  var text = (ratio * 100).toFixed(digits == null ? 1 : digits);
  if (text.slice(-2) === ".0") text = text.slice(0, -2);
  return text + "%";
}

function fmtKd(kd) {
  if (kd == null || !Number.isFinite(kd)) return "—";
  return kd.toFixed(2);
}

function tile(label, valueHtml, note) {
  return "<section><small>" + esc(label) + "</small><b>" + valueHtml + "</b><small>" + note + "</small></section>";
}

function num(value) {
  return value == null ? null : +value;
}

function asOf(note) {
  return note && note.asOf ? ' <small class="m">(tracker, as of ' + esc(note.asOf) + ")</small>" : "";
}

var ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
  "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
function numberWord(n) {
  n = Math.round(n);
  if (n >= 0 && n < 20) return ONES[n];
  if (n === 100) return "a hundred";
  return String(n);
}

/* ---------------- aggregation ---------------- */

function compute(matches, baseline) {
  var season = (baseline && baseline.season) || {};
  var start = season.start ? new Date(season.start + "T00:00:00") : null;
  var end = season.end ? new Date(season.end + "T23:59:59") : null;

  var seasonMatches = matches.filter(function (m) {
    if (m.mode !== "Ranked" || m.rollback || !m.score) return false;
    if (start && m.date && m.date < start) return false;
    if (end && m.date && m.date > end) return false;
    return true;
  });

  var agg = {
    matches: 0, wins: 0, losses: 0, draws: 0,
    kills: 0, deaths: 0, assists: 0, roundsLost: 0, roundsPlayed: 0,
    moreDeaths: 0, zeroKills: 0, ohFour: 0,
    teamKills: 0, teamKillsAmbiguous: false
  };
  var byMap = {};
  var clutchTagged = {};
  var hsWeight = 0;

  function mapEntry(name) {
    if (!byMap[name]) byMap[name] = { matches: 0, wins: 0, losses: 0, draws: 0, kills: 0, deaths: 0, roundsLost: 0 };
    return byMap[name];
  }

  seasonMatches.forEach(function (m) {
    agg.matches += 1;
    var won = m.score[0] > m.score[1];
    var lost = m.score[0] < m.score[1];
    if (won) agg.wins += 1; else if (lost) agg.losses += 1; else agg.draws += 1;
    agg.kills += m.kills || 0;
    agg.deaths += m.deaths || 0;
    agg.assists += m.assists || 0;
    agg.roundsPlayed += m.score[0] + m.score[1];
    agg.roundsLost += m.score[1] || 0;
    if (m.deaths > m.kills) agg.moreDeaths += 1;
    if (m.kills === 0) agg.zeroKills += 1;
    if (m.score[0] === 0 && m.score[1] === 4) agg.ohFour += 1;
    var hs = P.num(m.hs);
    if (hs != null && m.kills) hsWeight += hs * m.kills;
    agg.teamKills += P.tkCount(m);
    if (P.tkAmbiguous(m)) agg.teamKillsAmbiguous = true;

    if (m.map) {
      var me = mapEntry(m.map);
      me.matches += 1;
      if (won) me.wins += 1; else if (lost) me.losses += 1; else me.draws += 1;
      me.kills += m.kills || 0;
      me.deaths += m.deaths || 0;
      me.roundsLost += m.score[1] || 0;
    }

    P.expandTags(m.tags).forEach(function (tag) {
      var cm = /^(1v\d) (Clutch|Lost)$/i.exec(tag);
      if (!cm) return;
      var key = cm[1].toLowerCase() + "-" + cm[2].toLowerCase();
      if (!clutchTagged[key]) clutchTagged[key] = { won: 0, lost: 0 };
      if (/clutch/i.test(cm[2])) clutchTagged[key].won += 1; else clutchTagged[key].lost += 1;
    });
  });

  agg.kd = agg.deaths ? agg.kills / agg.deaths : agg.kills ? Infinity : 0;
  agg.winRate = agg.matches ? agg.wins / agg.matches : 0;
  agg.killsPerMatch = agg.matches ? agg.kills / agg.matches : 0;
  agg.hs = agg.kills ? hsWeight / agg.kills : null;

  var maps = Object.keys(byMap).map(function (name) {
    var me = byMap[name];
    me.name = name;
    me.kd = me.deaths ? me.kills / me.deaths : me.kills ? Infinity : 0;
    me.winRate = me.matches ? me.wins / me.matches : 0;
    return me;
  });

  /* Losing streaks: matches are newest-first, so walk oldest→newest. */
  var ordered = seasonMatches.slice().reverse();
  var carry = num(baseline && baseline.counts && baseline.counts.currentLossStreak) || 0;
  var streak = carry;
  var longest = carry;
  ordered.forEach(function (m) {
    var lost = m.score[0] < m.score[1];
    if (lost) { streak += 1; if (streak > longest) longest = streak; }
    else streak = 0;
  });
  var current = 0;
  for (var i = 0; i < seasonMatches.length; i++) {
    if (seasonMatches[i].score[0] < seasonMatches[i].score[1]) current += 1; else break;
  }

  return {
    season: season,
    matches: seasonMatches,
    agg: agg,
    maps: maps,
    clutchTagged: clutchTagged,
    longestLossStreak: longest,
    currentLossStreak: current
  };
}

/* ---------------- rendering ---------------- */

function render(model, manual) {
  manual = manual || {};
  var season = model.season || {};
  var seasonName = season.name || "season";
  var agg = model.agg;
  var tokens = {};
  var html = {};

  /* --- roast text --- */
  var roast = manual.roast || {};
  tokens["roast.kd"] = fmtKd(agg.kd);
  tokens["roast.kills"] = fmtInt(agg.kills);
  tokens["roast.deaths"] = fmtInt(agg.deaths);
  tokens["roast.hours"] = roast.hours ? esc(roast.hours.value) : "—";
  tokens["roast.seasonWins"] = fmtInt(agg.wins);
  tokens["roast.seasonLosses"] = fmtInt(agg.losses);
  tokens["season.name"] = esc(seasonName);
  tokens["roast.firstDeaths"] = roast.firstDeaths ? fmtInt(roast.firstDeaths.value) : "—";
  var clutch = roast.clutches || {};
  ["1v1", "1v2", "1v3", "1v4", "1v5"].forEach(function (t) {
    var c = clutch[t] || {};
    var key = t.replace("v", "");
    tokens["roast.clutch" + key + "wins"] = c.won != null ? String(c.won) : "—";
    tokens["roast.clutch" + key + "losses"] = c.lost != null ? String(c.lost) : "—";
  });
  tokens["roast.aces"] = roast.aces != null ? String(roast.aces) : "—";
  tokens["roast.tk"] = numberWord(agg.teamKills);
  var mainOp = roast.mainOp || {};
  tokens["roast.mainOp"] = mainOp.operator ? esc(mainOp.operator) : "—";
  tokens["roast.mainOpRounds"] = mainOp.rounds != null ? fmtInt(mainOp.rounds) : "—";
  tokens["roast.mainOpWinRate"] = mainOp.winRate || "—";
  tokens["roast.mainOpKd"] = mainOp.kd != null ? fmtKd(+mainOp.kd) : "—";
  tokens["roast.mainOpKills"] = mainOp.kills != null ? fmtInt(mainOp.kills) : "—";
  tokens["roast.mainOpDeaths"] = mainOp.deaths != null ? fmtInt(mainOp.deaths) : "—";
  var zeroOp = roast.zeroOp || {};
  tokens["roast.zeroOp"] = zeroOp.operator ? esc(zeroOp.operator) : "—";
  tokens["roast.zeroOpRounds"] = zeroOp.rounds != null ? fmtInt(zeroOp.rounds) : "—";
  tokens["roast.zeroOpWinRate"] = zeroOp.winRate || "—";
  tokens["roast.zeroOpKills"] = zeroOp.kills != null ? fmtInt(zeroOp.kills) : "—";
  tokens["roast.zeroOpDeaths"] = zeroOp.deaths != null ? fmtInt(zeroOp.deaths) : "—";
  var topMatch = model.matches.filter(function (m) { return m.kills != null; })
    .sort(function (a, b) { return b.kills - a.kills || (a.deaths || 0) - (b.deaths || 0); })[0];
  tokens["roast.topKills"] = topMatch ? String(topMatch.kills) : "—";
  tokens["roast.topKillsMap"] = topMatch ? esc(topMatch.map || "—") : "—";
  tokens["roast.topKillsDate"] = topMatch
    ? esc(topMatch.dateLabel || "") + (topMatch.date instanceof Date ? ", " + topMatch.date.getUTCFullYear() : "")
    : "—";
  tokens["roast.topKillsScore"] = topMatch && topMatch.score ? topMatch.score[0] + "–" + topMatch.score[1] : "—";
  var rpAll = model.matches.filter(function (m) { return m.rp != null; });
  var oldestRp = rpAll.length ? rpAll[rpAll.length - 1].rp : null;
  tokens["roast.rpStart"] = oldestRp != null ? fmtInt(oldestRp) : "—";
  tokens["roast.asOf"] = manual.asOf ? "Tracker figures as of " + esc(manual.asOf) + "." : "";

  /* Wording that must change if the joke stops being true. */
  var clutchBits = ["1v1", "1v2", "1v3", "1v4", "1v5"].map(function (t) {
    var c = clutch[t] || {};
    return "<b>" + t + " " + (c.won != null ? c.won : "—") + "–" + (c.lost != null ? c.lost : "—") + "</b>";
  }).join(", ");
  var c14 = clutch["1v4"] || {};
  var untested = ["1v1", "1v2", "1v3", "1v4", "1v5"].filter(function (t) {
    var c = clutch[t];
    return !c || (!c.won && !c.lost);
  });
  tokens["roast.clutchSentence"] =
    clutchBits +
    (c14.lost === 0 && c14.won > 0
      ? " — he has never lost a 1v4, which is either his best stat or proof he only queues against rookies. "
      : ". ") +
    (untested.length ? "No " + untested.join("/") + " clutches on record — the situation has never asked. " : "") +
    (roast.aces === 0 ? "The " + esc(seasonName) + " ranked ace count is a perfect, untouched <b>zero</b>." : "");
  tokens["roast.tkSentence"] =
    "<b>" + numberWord(agg.teamKills) + " team kill" + (agg.teamKills === 1 ? "" : "s") + "</b>" +
    " show that the damage wasn't always limited to morale." +
    (agg.teamKillsAmbiguous ? " <small>(at least — a TK tag may cover several)</small>" : "");

  /* --- extended roast tokens --- */
  tokens["roast.matches"] = fmtInt(agg.matches);
  tokens["roast.winRate"] = fmtPct(agg.winRate);
  tokens["roast.draws"] = fmtInt(agg.draws);
  tokens["roast.moreDeaths"] = fmtInt(agg.moreDeaths);
  tokens["roast.zeroKills"] = fmtInt(agg.zeroKills);
  tokens["roast.ohFour"] = fmtInt(agg.ohFour);
  tokens["roast.roundsLost"] = fmtInt(agg.roundsLost);
  tokens["roast.roundsPlayed"] = fmtInt(agg.roundsPlayed);
  tokens["roast.avgKills"] = fmtKd(agg.killsPerMatch);
  tokens["roast.avgDeaths"] = fmtKd(agg.matches ? agg.deaths / agg.matches : 0);
  tokens["roast.assists"] = fmtInt(agg.assists || 0);
  tokens["roast.kda"] = fmtKd(agg.deaths ? (agg.kills + agg.assists) / agg.deaths : null);
  tokens["roast.hs"] = agg.hs != null ? Math.round(agg.hs) + "%" : "—";
  tokens["roast.longestLossStreak"] = fmtInt(model.longestLossStreak);
  tokens["roast.currentLossStreak"] = fmtInt(model.currentLossStreak);
  var mapPool = model.maps.filter(function (m) { return m.matches >= 3; });
  var worstMap = mapPool.slice().sort(function (a, b) { return a.winRate - b.winRate || b.losses - a.losses; })[0];
  var bestMap = mapPool.slice().sort(function (a, b) { return b.winRate - a.winRate || b.matches - a.matches; })[0];
  var mostMap = model.maps.slice().sort(function (a, b) { return b.matches - a.matches; })[0];
  tokens["roast.worstMap"] = worstMap ? esc(worstMap.name) : "—";
  tokens["roast.worstMapRate"] = worstMap ? fmtPct(worstMap.winRate) : "—";
  tokens["roast.bestMap"] = bestMap ? esc(bestMap.name) : "—";
  tokens["roast.bestMapRate"] = bestMap ? fmtPct(bestMap.winRate) : "—";
  tokens["roast.mostPlayedMap"] = mostMap ? esc(mostMap.name) : "—";
  tokens["roast.mostPlayedMapCount"] = mostMap ? fmtInt(mostMap.matches) : "—";
  /* Per-map tokens so roasts can cite a specific map's rate without
     overloading bestMap/worstMap (e.g. {{roast.borderRate}}). */
  model.maps.forEach(function (m) {
    var slug = m.name.replace(/[^a-zA-Z0-9 ]/g, "").split(/\s+/)
      .map(function (w, i) { return i ? w[0].toUpperCase() + w.slice(1) : w.toLowerCase(); })
      .join("");
    tokens["roast." + slug + "Rate"] = fmtPct(m.winRate);
    tokens["roast." + slug + "Matches"] = fmtInt(m.matches);
  });
  var rpMatch = model.matches.filter(function (m) { return m.rp != null; })[0];
  tokens["roast.latestRp"] = rpMatch ? fmtInt(rpMatch.rp) : "—";
  var rpDelta = model.matches.reduce(function (s, m) { return s + (m.rpDelta || 0); }, 0);
  tokens["roast.seasonRpDelta"] = (rpDelta > 0 ? "+" : "") + fmtInt(rpDelta);
  var opRows = (manual.operators && manual.operators.rows) || [];
  tokens["roast.operatorsPlayed"] = fmtInt(opRows.length);
  var opPool = opRows.filter(function (o) { return o.rounds >= 10 && o.kd != null && isFinite(o.kd); });
  var worstOp = opPool.slice().sort(function (a, b) { return a.kd - b.kd || b.rounds - a.rounds; })[0];
  var bestOp = opPool.slice().sort(function (a, b) { return b.kd - a.kd || b.rounds - a.rounds; })[0];
  tokens["roast.worstOperator"] = worstOp ? esc(worstOp.operator) : "—";
  tokens["roast.worstOperatorKd"] = worstOp ? fmtKd(worstOp.kd) : "—";
  tokens["roast.bestOperator"] = bestOp ? esc(bestOp.operator) : "—";
  tokens["roast.bestOperatorKd"] = bestOp ? fmtKd(bestOp.kd) : "—";
  var clTotal = manual.clutches && manual.clutches.totalLost;
  tokens["roast.clutchesLost"] = clTotal != null ? fmtInt(clTotal) : "—";
  var ffBy = manual.friendlyFire && manual.friendlyFire.byOperator;
  tokens["roast.friendlyFire"] = ffBy ? esc(ffBy) : "—";
  var adRows = (manual.attackDefense && manual.attackDefense.rows) || [];
  var matchByName = {};
  model.maps.forEach(function (m) { matchByName[m.name] = m.matches; });
  var adW = 0, adAtk = 0, adDef = 0;
  adRows.forEach(function (r) {
    var w = matchByName[r.map] || 0;
    var a = parseFloat(String(r.attack).replace("%", ""));
    var d = parseFloat(String(r.defense).replace("%", ""));
    if (w && isFinite(a)) { adW += w; adAtk += a * w; }
    if (w && isFinite(d)) { adDef += d * w; }
  });
  tokens["roast.attackWinRate"] = adW ? (adAtk / adW).toFixed(1) + "%" : "—";
  tokens["roast.defenseWinRate"] = adW ? (adDef / adW).toFixed(1) + "%" : "—";
  var priorRow = manual.priorSeason && manual.priorSeason.rows && manual.priorSeason.rows[0];
  tokens["roast.priorKd"] = priorRow ? esc(priorRow.kd) : "—";
  tokens["roast.priorWinRate"] = priorRow ? esc(priorRow.winRate) : "—";
  var con = roast.console || {};
  tokens["roast.consoleMatches"] = con.matches != null ? fmtInt(con.matches) : "—";
  tokens["roast.consoleWinRate"] = con.winRate != null ? con.winRate + "%" : "—";
  tokens["roast.consoleKd"] = con.kd != null ? fmtKd(con.kd) : "—";
  tokens["roast.consoleVictims"] = con.victims != null ? fmtInt(con.victims) : "—";
  tokens["roast.consoleAces"] = con.aces != null ? fmtInt(con.aces) : "—";
  var victimTotal = 0;
  model.matches.forEach(function (m) {
    victimTotal += P.expandTags(m.tags).filter(function (t) { return t === "Victim"; }).length;
  });
  tokens["roast.victims"] = victimTotal ? fmtInt(victimTotal) : "—";
  /* PC-era splits for two-era jokes: lifetime minus console figures. */
  var conM = con.matches != null ? con.matches : 0;
  var conV = con.victims != null ? con.victims : 0;
  tokens["roast.pcMatches"] = agg.matches > conM ? fmtInt(agg.matches - conM) : "—";
  tokens["roast.pcVictims"] = victimTotal > conV ? fmtInt(victimTotal - conV) : "—";

  /* --- eight tiles --- */
  var tp = (manual.tiles && manual.tiles.percentiles) || {};
  var losingRecord = agg.losses > agg.wins;
  var tileNote = function (key) {
    var suffix = manual.tiles && manual.tiles.asOf ? " · as of " + esc(manual.tiles.asOf) : "";
    return (tp[key] || "Season") + suffix;
  };
  html.tiles = [
    tile("K/D", badVal(fmtKd(agg.kd), agg.kd < 1 ? true : agg.kd > 1 ? false : null), tileNote("kd")),
    tile("Match win rate", badVal(fmtPct(agg.winRate), agg.winRate < 0.5), tileNote("winRate")),
    tile("Kills per match", badVal(fmtKd(agg.killsPerMatch), agg.killsPerMatch < agg.deaths / Math.max(agg.matches, 1)), tileNote("killsPerMatch")),
    tile("Deaths", badVal(fmtInt(agg.deaths), agg.deaths > agg.kills), fmtInt(agg.kills) + " kills"),
    tile("Match losses", badVal(fmtInt(agg.losses), losingRecord), losingRecord ? "A losing record" : "Wins outnumber losses"),
    tile("Rounds lost", badVal(fmtInt(agg.roundsLost), true), "Round after round"),
    tile("First deaths", manual.roast && manual.roast.firstDeaths ? badVal(fmtInt(manual.roast.firstDeaths.value), manual.roast.firstDeaths.value > 0) : "—", "Early exits" + asOf(manual.roast && manual.roast.firstDeaths)),
    tile("Aces", manual.roast && manual.roast.aces != null ? badVal(String(manual.roast.aces), manual.roast.aces === 0) : "—", esc(seasonName) + " ranked" + asOf(manual.roast && manual.roast.aces))
  ].join("");

  /* --- clutches --- */
  var cl = manual.clutches || {};
  var clRows = (cl.rows || []).map(function (r) {
    var lost = num(r.lost);
    var rate = num(r.lossRate);
    return "<tr><td>" + esc(r.type) + "</td><td class=\"bad\">▼ " + esc(lost) + "</td><td class=\"bad\">▼ " + esc(fmtPct(rate)) + "</td></tr>";
  }).join("");
  tokens["clutches.total"] = cl.totalLost != null ? fmtInt(cl.totalLost) : "—";
  html.clutches = "<div class=\"w\"><table><tr><th>Type</th><th>Lost</th><th>Loss rate</th></tr>" + clRows + "</table></div>" +
    "<small class=\"m\">" + (cl.note || "Includes 1v1 losses not listed above.") + asOf(cl) + "</small>";

  /* --- match history --- */
  var mh = manual.matchHistory || {};
  html.matchHistory =
    "<p><span class=\"bad\">▼ " + fmtInt(agg.moreDeaths) + " matches</span> with more deaths than kills.<br>" +
    "<span class=\"bad\">▼ " + fmtInt(agg.zeroKills) + " matches</span> with zero kills.<br>" +
    "<span class=\"bad\">▼ " + fmtInt(agg.ohFour) + " defeats by 0–4.</span><br>" +
    "<span class=\"bad\">▼ " + model.longestLossStreak + " losses in a row</span>, the longest streak.</p>" +
    roughTable(mh.roughMatches) + highlightText(mh.highlights);
  tokens["matchHistory.count"] = fmtInt(agg.matches);
  tokens["matchHistory.scope"] = esc(seasonName) + " ranked, " + fmtInt(agg.matches) + " matches.";

  /* --- maps of misery + no map is safe, combined into one table --- */
  var allMaps = model.maps.filter(function (m) { return m.matches > 0; })
    .sort(function (a, b) { return a.winRate - b.winRate || b.losses - a.losses || a.name.localeCompare(b.name); });
  var belowOne = allMaps.filter(function (m) { return m.kd < 1; }).length;
  tokens["mapsSafe.sentence"] = belowOne === allMaps.length && allMaps.length
    ? "K/D is below 1.00 on all " + allMaps.length + " maps."
    : "K/D is below 1.00 on " + belowOne + " of " + allMaps.length + " maps.";
  var ad = manual.attackDefense || {};
  var adByMap = {};
  (ad.rows || []).forEach(function (r) { adByMap[r.map] = r; });
  html.mapsCombined = allMaps.length
    ? "<p>No map is safe. " + esc(tokens["mapsSafe.sentence"]) + "</p>" +
      "<div class=\"w\"><table><tr><th>Map</th><th>Matches</th><th>Losses</th><th>Match win %</th><th>K/D</th><th>Atk win %</th><th>Def win %</th></tr>" + allMaps.map(function (m) {
        var side = adByMap[m.name] || {};
        var wr = m.winRate;
        var wrCell = wr < 0.5 ? " class=\"bad\">▼ " : wr > 0.5 ? " class=\"good\">▲ " : ">";
        return "<tr><td>" + esc(m.name) + "</td><td>" + m.matches + "</td><td class=\"bad\">▼ " + m.losses + "</td><td" + wrCell + fmtPct(wr) + "</td><td" + (m.kd < 1 ? " class=\"bad\">▼ " : m.kd > 1 ? " class=\"good\">▲ " : ">") + fmtKd(m.kd) + "</td>" + sideCell(side.attack) + sideCell(side.defense) + "</tr>";
      }).join("") + "</table></div>" +
      (ad.overall
        ? "<p>Attack overall: <span class=\"bad\">▼ " + esc(ad.overall.attackWinRate) + " round win rate, " + esc(ad.overall.attackKd) + " K/D</span>. Defense K/D: <span class=\"bad\">▼ " + esc(ad.overall.defenseKd) + "</span>.</p>"
        : "") + asOf(ad)
    : "<p>No season map data yet.</p>";

  /* --- manual sections --- */
  html.operators = operatorsTable(manual.operators) + friendlyFire(manual.friendlyFire, agg);
  html.priorSeason = priorSeason(manual.priorSeason);

  return { tokens: tokens, html: html };
}

function badVal(text, isBad) {
  if (isBad === true) return '<span class="bad">▼ ' + text + "</span>";
  if (isBad === false) return '<span class="good">▲ ' + text + "</span>";
  return '<span class="m">' + text + "</span>";
}

function roughTable(rows) {
  if (!rows || !rows.length) return "";
  return "<div class=\"w\"><table><tr><th>Rough match</th><th>Kills / deaths</th><th>Score</th></tr>" +
    rows.map(function (r) {
      return "<tr><td>" + esc(r.map) + "</td><td class=\"bad\">▼ " + esc(r.kd) + "</td><td>" + esc(r.score) + "</td></tr>";
    }).join("") + "</table></div>";
}

function highlightText(highlights) {
  if (!highlights || !highlights.length) return "";
  return "<p>" + highlights.map(function (h) {
    return "<b>" + esc(h.date) + ":</b> <span class=\"bad\">▼ " + esc(h.text) + "</span>";
  }).join("<br>") + "</p>";
}

function sideCell(pct) {
  if (pct == null) return "<td>—</td>";
  var n = parseFloat(String(pct).replace("%", ""));
  if (!Number.isFinite(n)) return "<td>" + esc(pct) + "</td>";
  if (n < 50) return "<td class=\"bad\">▼ " + esc(pct) + "</td>";
  if (n > 50) return "<td class=\"good\">▲ " + esc(pct) + "</td>";
  return "<td>" + esc(pct) + "</td>";
}

function operatorsTable(ops) {
  if (!ops || !ops.rows) return "";
  var minRounds = ops.minRounds == null ? 5 : ops.minRounds;
  var rows = ops.rows.filter(function (r) { return num(r.rounds) >= minRounds; }).map(function (r) {
    var rw = num(r.roundWinRate);
    var kd = num(r.kd);
    var deaths = num(r.deaths);
    return "<tr><td>" + esc(r.operator) + "</td><td>" + fmtInt(r.rounds) + "</td><td" + (rw != null && rw < 50 ? " class=\"bad\">▼ " : rw != null && rw > 50 ? " class=\"good\">▲ " : ">") + (r.roundWinRate || "—") + "</td><td" + (kd != null && kd < 1 ? " class=\"bad\">▼ " : kd != null && kd > 1 ? " class=\"good\">▲ " : ">") + esc(fmtKd(kd)) + "</td><td class=\"bad\">▼ " + fmtInt(deaths) + "</td></tr>";
  }).join("");
  var notes = (ops.footnotes || []).map(function (f) { return esc(f); }).join(" ");
  return "<div class=\"w\"><table><tr><th>Operator</th><th>Rounds</th><th>Round win %</th><th>K/D</th><th>Deaths</th></tr>" + rows + "</table></div>" +
    "<small>Operators with at least " + minRounds + " rounds." + (notes ? " " + notes + "." : "") + asOf(ops) + "</small>";
}

function friendlyFire(ff, agg) {
  var by = ff && ff.byOperator ? esc(ff.byOperator) : "";
  var tk = agg.teamKills;
  return "<p><span class=\"bad\">▼ " + (agg.teamKillsAmbiguous ? "at least " : "") + fmtInt(tk) + " team kill" + (tk === 1 ? "" : "s") + ".</span>" +
    (by ? " By operator: " + by + "." : "") +
    (agg.teamKillsAmbiguous ? " <small>(a TK tag may cover several team kills)</small>" : "") + "</p>" + asOf(ff);
}

function priorSeason(ps) {
  if (!ps || !ps.rows) return "";
  var rows = ps.rows.map(function (r) {
    return "<tr><td class=\"bad\">▼ " + esc(fmtKd(+r.kd)) + "</td><td class=\"bad\">▼ " + esc(r.winRate) + "</td><td class=\"bad\">▼ " + esc(r.avgKills) + "</td><td class=\"bad\">▼ " + esc(r.latestRp) + "</td><td class=\"bad\">▼ " + esc(r.maxRp) + "</td></tr>";
  }).join("");
  return "<div class=\"w\"><table><tr><th>K/D</th><th>Match win %</th><th>Avg kills</th><th>Latest RP</th><th>Max RP</th></tr>" + rows + "</table></div>" +
    "<small>\"Latest RP\" means latest in that past season.</small>" + asOf(ps);
}

module.exports = { compute: compute, render: render, esc: esc, fmtInt: fmtInt, fmtPct: fmtPct, fmtKd: fmtKd };
