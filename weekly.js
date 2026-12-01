/* Weekly review: parses a tracker export via the shared parser (parser.js)
   and renders the weekly stat review, day-by-day table and match list. */
(function () {
  var P = (typeof window !== "undefined" && window.TrackerParser) ||
    (typeof module !== "undefined" && module.exports ? require("./parser.js") : null);
  var MONTHS = P.MONTHS;
  var num = P.num;
  var exportedAt = P.exportedAt;
  var formatDate = P.formatDate;
  var formatRange = P.formatRange;
  var parseExport = P.parseExport;
  var expandTags = P.expandTags;
  var tkCount = P.tkCount;
  var tkAmbiguous = P.tkAmbiguous;
  var clutchCounts = P.clutchCounts;
  var collapseRollbackPairs = P.collapseRollbackPairs;

  var WEEK_MS = 7 * 24 * 3600 * 1000;

  function parseWeekly(text, now) {
    var model = parseExport(text, now || new Date(), { countedModes: ["Ranked"] });
    var exported = model.exportedAt;
    var effectiveNow = exported || now || new Date();
    var cutoff = new Date(effectiveNow.getTime() - WEEK_MS);

    /* Matches under a day header take that date. Newer ones need the export time. */
    model.blocks.forEach(function (block) {
      block.matches.forEach(function (match) {
        match.dateLabel = formatDate(block.date, false);
      });
    });
    model.leading.forEach(function (match) {
      if (exported) {
        var played = new Date(exported.getTime() - match.hoursAgo * 3600000);
        match.date = played;
        match.dateLabel = formatDate(played, false);
      } else {
        match.dateLabel = model.blocks.length ? "After " + model.blocks[0].day.dateLabel : "Latest";
      }
    });

    /* Only the last 7 days are shown; older history lives in the season sections. */
    function inWeek(match) { return !match.date || match.date >= cutoff; }
    var leading = model.leading.filter(inWeek);
    var blocks = model.blocks.filter(function (block) { return !block.date || block.date >= cutoff; });
    var matches = model.matches.filter(inWeek);

    var weekStart = null;
    var weekEnd = null;
    matches.forEach(function (match) {
      if (match.date) {
        if (!weekStart || match.date < weekStart) weekStart = match.date;
        if (!weekEnd || match.date > weekEnd) weekEnd = match.date;
      }
    });

    var collapsed = collapseRollbackPairs(matches);
    matches = collapsed.list;
    var rollbackPairs = collapsed.pairs.length;

    var ranked = matches.filter(function (match) {
      return match.mode === "Ranked" && !match.rollback && match.score;
    });
    var wins = ranked.filter(function (match) { return match.score[0] > match.score[1]; }).length;
    var losses = ranked.filter(function (match) { return match.score[0] < match.score[1]; }).length;
    var kills = 0;
    var deaths = 0;
    var roundsLost = 0;
    var hsWeight = 0;
    ranked.forEach(function (match) {
      kills += match.kills || 0;
      deaths += match.deaths || 0;
      roundsLost += match.score[1] || 0;
      var hs = num(match.hs);
      if (hs != null && match.kills) hsWeight += hs * match.kills;
    });
    /* Rollback pairs are counted once: the sequence proves RP dropped a single time. */
    var rpDelta = 0;
    var latestRp = null;
    matches.forEach(function (match) {
      if (match.mode !== "Ranked" || match.rpDelta == null) return;
      rpDelta += match.rpDelta;
      if (latestRp == null && match.rp != null) latestRp = match.rp;
    });
    var clutches = clutchCounts(ranked);
    var rollbacks = matches.filter(function (match) { return match.rollback; });
    var rollbackRp = rollbacks.reduce(function (sum, match) { return sum + (match.rpDelta || 0); }, 0);
    var tkTotal = 0;
    var tkMaybe = false;
    matches.forEach(function (match) {
      tkTotal += tkCount(match);
      if (tkAmbiguous(match)) tkMaybe = true;
    });
    var others = {};
    matches.forEach(function (match) {
      if (match.mode && match.mode !== "Ranked") others[match.mode] = (others[match.mode] || 0) + 1;
    });

    var rangeLabel = "Last 7 days";
    if (weekStart && weekEnd) rangeLabel += " · " + formatRange(weekStart, weekEnd);
    if (exported) rangeLabel += " · exported " + formatDate(exported, true);
    else if (model.leading.length && blocks.length) rangeLabel += ", plus newer matches";

    return {
      rangeLabel: rangeLabel,
      end: weekEnd,
      leading: leading,
      blocks: blocks,
      matches: matches,
      rollbackPairs: rollbackPairs,
      ranked: {
        played: ranked.length,
        wins: wins,
        losses: losses,
        kills: kills,
        deaths: deaths,
        kd: deaths ? kills / deaths : kills ? Infinity : 0,
        roundsLost: roundsLost,
        winRate: ranked.length ? wins / ranked.length : 0,
        killsPerMatch: ranked.length ? kills / ranked.length : 0,
        rpDelta: rpDelta,
        latestRp: latestRp,
        hs: kills ? hsWeight / kills : null,
        zeroKills: ranked.filter(function (match) { return match.kills === 0; }).length,
        clutchesWon: clutches.won,
        clutchesLost: clutches.lost,
        rollbacks: rollbacks.length,
        rollbackRp: rollbackRp
      },
      teamKills: tkTotal,
      teamKillsMaybe: tkMaybe,
      others: others
    };
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"]/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[ch];
    });
  }

  function signed(value) {
    var rounded = Math.round(value);
    var text = Math.abs(rounded).toLocaleString("en-US");
    return (rounded > 0 ? "+" : rounded < 0 ? "−" : "") + text;
  }

  function kdText(kd) {
    if (!Number.isFinite(kd)) return "∞";
    return kd.toFixed(2);
  }

  function badNum(text, bad) {
    if (bad === true) return '<span class="bad">▼ ' + text + "</span>";
    if (bad === false) return '<span class="good">▲ ' + text + "</span>";
    return '<span class="m">' + text + "</span>";
  }

  function tile(label, valueHtml, note) {
    return "<section><small>" + esc(label) + "</small><b>" + valueHtml + "</b><small>" + note + "</small></section>";
  }

  function render(model) {
    var asof = document.getElementById("weekly-asof");
    var tiles = document.getElementById("weekly-tiles");
    var days = document.getElementById("weekly-days");
    var matches = document.getElementById("weekly-matches");
    var note = document.getElementById("weekly-note");
    if (!model || (!model.matches.length && !model.blocks.length)) {
      asof.textContent = "No weekly stats are available yet.";
      tiles.hidden = true;
      days.hidden = true;
      matches.hidden = true;
      note.hidden = true;
      return;
    }

    asof.textContent = model.rangeLabel;
    var ranked = model.ranked;
    var kdBad = ranked.kd < 1 ? true : ranked.kd > 1 ? false : null;
    var rpBad = ranked.rpDelta < 0 ? true : ranked.rpDelta > 0 ? false : null;
    var pct = function (ratio) {
      var text = (ratio * 100).toFixed(1);
      if (text.slice(-2) === ".0") text = text.slice(0, -2);
      return text + "%";
    };
    tiles.innerHTML = [
      tile("K/D", badNum(kdText(ranked.kd), kdBad), ranked.kills.toLocaleString("en-US") + " kills, " + ranked.deaths.toLocaleString("en-US") + " deaths"),
      tile("Match win rate", badNum(pct(ranked.winRate), ranked.winRate < 0.5), ranked.wins + "–" + ranked.losses + " in " + ranked.played + " ranked " + (ranked.played === 1 ? "match" : "matches")),
      tile("Kills per match", badNum(ranked.killsPerMatch.toFixed(2), ranked.killsPerMatch < (ranked.played ? ranked.deaths / ranked.played : 0)), "Across " + ranked.played + " ranked matches"),
      tile("Deaths", badNum(ranked.deaths.toLocaleString("en-US"), ranked.deaths > ranked.kills), ranked.kills.toLocaleString("en-US") + " kills"),
      tile("Rounds lost", badNum(String(ranked.roundsLost.toLocaleString("en-US")), true), "Round after round"),
      tile("RP change", badNum(signed(ranked.rpDelta), rpBad), ranked.latestRp == null ? "Ranked RP in this export" : "Now " + ranked.latestRp.toLocaleString("en-US") + " RP"),
      tile("Headshots", ranked.hs == null ? "—" : badNum(ranked.hs.toFixed(1) + "%", ranked.hs < 66), "Weighted by kills"),
      tile("Team kills", badNum(String(model.teamKills) + (model.teamKillsMaybe ? "+" : ""), model.teamKills > 0 ? true : null), model.teamKillsMaybe ? "At least — a TK may cover several" : "Friendly fire")
    ].join("");
    tiles.hidden = false;

    var extra = [];
    if (ranked.zeroKills) extra.push(ranked.zeroKills + " ranked " + (ranked.zeroKills === 1 ? "match" : "matches") + " with zero kills");
    if (ranked.clutchesWon || ranked.clutchesLost) extra.push(ranked.clutchesWon + " tagged clutches won, " + ranked.clutchesLost + " tagged clutches lost (clutch tags may be incomplete)");
    if (ranked.rollbacks) extra.push(ranked.rollbacks + " RP " + (ranked.rollbacks === 1 ? "rollback" : "rollbacks") + " (" + signed(ranked.rollbackRp) + ")" + (model.rollbackPairs ? "; identical pair counted once" : ""));
    Object.keys(model.others).forEach(function (mode) {
      extra.push(model.others[mode] + " " + mode);
    });
    note.hidden = extra.length === 0;
    note.innerHTML = extra.map(esc).join("<br>");

    var dayRows = "";
    if (model.leading.length) {
      var liveKills = 0;
      var liveDeaths = 0;
      var liveRp = 0;
      var liveWins = 0;
      var liveLosses = 0;
      var liveTk = 0;
      model.leading.forEach(function (match) {
        liveKills += match.kills || 0;
        liveDeaths += match.deaths || 0;
        liveTk += tkCount(match);
        if (match.rpDelta != null) liveRp += match.rpDelta;
        if (match.mode === "Ranked" && match.score) {
          if (match.score[0] > match.score[1]) liveWins += 1;
          else if (match.score[0] < match.score[1]) liveLosses += 1;
        }
      });
      var liveKd = liveDeaths ? liveKills / liveDeaths : 0;
      var leadingDates = model.leading.map(function (match) { return match.dateLabel; }).filter(function (date, index, all) {
        return all.indexOf(date) === index;
      });
      var liveLabel = leadingDates.length > 1 ? leadingDates[leadingDates.length - 1] + " – " + leadingDates[0] : leadingDates[0];
      dayRows += "<tr><td>" + esc(liveLabel) + "</td><td>" + model.leading.length + "</td><td>" +
        badNum(liveWins + "–" + liveLosses, liveWins < liveLosses) + "</td><td>" +
        badNum(kdText(liveKd), liveKd < 1) + "</td><td>" + liveKills + "</td><td>" + liveDeaths + "</td><td>—</td><td>" +
        badNum(signed(liveRp), liveRp < 0 ? true : liveRp > 0 ? false : null) + "</td><td>" +
        (liveTk ? '<span class="bad">▼ ' + liveTk + "</span>" : "—") + "</td><td>—</td></tr>";
    }
    model.blocks.forEach(function (block) {
      var day = block.day;
      var dayTk = block.matches.reduce(function (sum, match) { return sum + tkCount(match); }, 0);
      dayRows += "<tr><td>" + esc(day.dateLabel) + "</td><td>" + (day.matchCount == null ? "—" : day.matchCount) + "</td><td>" +
        badNum(day.wins + "–" + day.losses, day.wins < day.losses) + "</td><td>" +
        badNum(day.kd == null ? "—" : day.kd.toFixed(2), day.kd != null && day.kd < 1) + "</td><td>" +
        (day.kills == null ? "—" : day.kills) + "</td><td>" + (day.deaths == null ? "—" : day.deaths) + "</td><td>" +
        esc(day.hs || "—") + "</td><td>" + badNum(signed(day.rpDelta || 0), day.rpDelta < 0 ? true : day.rpDelta > 0 ? false : null) +
        "</td><td>" + (dayTk ? '<span class="bad">▼ ' + dayTk + "</span>" : "—") + "</td><td>" + (day.streak ? day.streak + "W" : "—") + "</td></tr>";
    });
    days.querySelector("tbody").innerHTML = dayRows;
    days.hidden = !dayRows;

    matches.querySelector("tbody").innerHTML = model.matches.map(function (match) {
      var score = match.rollback ? "Rollback" : match.score ? match.score[0] + "–" + match.score[1] : "—";
      var kda = match.kills == null ? "—" : match.kills + " / " + match.deaths + " / " + match.assists;
      var rp = match.rpDelta == null ? "—" : badNum(signed(match.rpDelta), match.rpDelta < 0 ? true : match.rpDelta > 0 ? false : null);
      var kd = match.kd == null ? "—" : badNum(match.kd.toFixed(2), match.kd < 1 ? true : match.kd > 1 ? false : null);
      var notes = match.tags.join(", ");
      if (tkCount(match)) notes = "TK" + (notes ? ", " + notes : "");
      var notesHtml = tkCount(match) ? '<span class="bad">' + esc(notes) + "</span>" : esc(notes || "—");
      return "<tr><td>" + esc(match.dateLabel || match.dayLabel || "—") + "</td><td>" + esc(match.map || "—") + "</td><td>" + esc(match.mode || "—") +
        "</td><td>" + esc(score) + "</td><td>" + esc(kda) + "</td><td>" + kd + "</td><td>" + esc(match.hs || "—") +
        "</td><td>" + rp + "</td><td>" + notesHtml + "</td></tr>";
    }).join("");
    matches.hidden = model.matches.length === 0;
    setupPager(matches);
  }

  /* Paginates the match list, newest first. */
  var PAGE_SIZE = 10;

  function setupPager(section) {
    var prev = document.getElementById("matches-prev");
    var next = document.getElementById("matches-next");
    var label = document.getElementById("matches-page");
    var pager = document.getElementById("matches-pager");
    if (!pager || !prev || !next || !label) return;
    var rows = section.querySelectorAll("tbody tr");
    var page = 0;
    var pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    function show(p) {
      page = Math.max(0, Math.min(p, pages - 1));
      Array.prototype.forEach.call(rows, function (row, index) {
        row.hidden = index < page * PAGE_SIZE || index >= (page + 1) * PAGE_SIZE;
      });
      label.textContent = "Page " + (page + 1) + " of " + pages;
      prev.disabled = page === 0;
      next.disabled = page === pages - 1;
      pager.hidden = rows.length <= PAGE_SIZE;
    }
    prev.onclick = function () { show(page - 1); };
    next.onclick = function () { show(page + 1); };
    show(0);
  }

  function loadText(text) {
    try {
      render(parseWeekly(text));
    } catch (error) {
      document.getElementById("weekly-asof").textContent = "Weekly stats are unavailable right now.";
    }
  }

  async function loadPublished() {
    var response = await fetch("weekly.txt", { cache: "no-store" });
    if (!response.ok) throw new Error("missing weekly.txt");
    loadText(await response.text());
  }

  function init() {
    if (!document.getElementById("weekly")) return;
    loadPublished().catch(function () {
      document.getElementById("weekly-asof").textContent = "Weekly stats are unavailable right now.";
    });
  }

  if (typeof window !== "undefined") window.parseWeekly = parseWeekly;
  if (typeof module !== "undefined" && module.exports) module.exports = { parseWeekly: parseWeekly };
  if (typeof document !== "undefined") init();
})();
