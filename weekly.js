/* Parses a Rainbow Six tracker export (one label per line) into a weekly review. */
(function () {
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function num(value) {
    if (value == null) return null;
    var n = parseFloat(String(value).replace(/,/g, "").replace(/[^\d.+-]/g, ""));
    return Number.isFinite(n) ? n : null;
  }

  function isDateLine(line) {
    return /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2}$/.test(line);
  }

  function matchStart(line) {
    return /^(\d+)([hdw]) ago(.*)$/i.exec(line);
  }

  function splitRecords(text) {
    var lines = String(text).replace(/^\uFEFF/, "").split(/\r?\n/).map(function (line) {
      return line.trim();
    }).filter(Boolean);
    var records = [];
    var current = null;
    lines.forEach(function (line) {
      if (isDateLine(line) || matchStart(line)) {
        if (current) records.push(current);
        current = [line];
      } else if (current) {
        current.push(line);
      }
    });
    if (current) records.push(current);
    return records;
  }

  function parseMatch(lines) {
    var head = matchStart(lines[0]);
    var amount = +head[1];
    var unit = head[2].toLowerCase();
    var hours = unit === "h" ? amount : unit === "d" ? amount * 24 : amount * 24 * 7;
    var match = {
      type: "match",
      when: amount + unit + " ago",
      hoursAgo: hours,
      map: head[3].trim(),
      mode: lines[1] || "",
      tags: [],
      score: null,
      rollback: false,
      rp: null,
      rpDelta: null,
      kd: null,
      kills: null,
      deaths: null,
      assists: null,
      hs: null
    };
    var i = 2;
    if (lines[i] === "Score") {
      i += 1;
      var left = num(lines[i]);
      i += 1;
      if (lines[i] === ":") i += 1;
      var right = num(lines[i]);
      i += 1;
      match.score = [left, right];
    }
    while (i < lines.length) {
      if (lines[i] === "RP" && lines[i + 1] === "Rollback") {
        match.rollback = true;
        i += 2;
      } else if (lines[i] === "RP") {
        i += 1;
        if (lines[i] === "RP") i += 1;
        match.rp = num(lines[i]);
        i += 1;
        match.rpDelta = num(lines[i]);
        i += 1;
      } else if (lines[i] === "K/D") {
        i += 1;
        match.kd = num(lines[i]);
        i += 1;
      } else if (lines[i] === "K/D/A") {
        i += 1;
        match.kills = num(lines[i]);
        i += 1;
        match.deaths = num(lines[i]);
        i += 1;
        match.assists = num(lines[i]);
        i += 1;
      } else if (lines[i] === "HS %" || lines[i] === "HS%") {
        i += 1;
        match.hs = lines[i] || null;
        i += 1;
      } else {
        match.tags.push(lines[i]);
        i += 1;
      }
    }
    return match;
  }

  function parseDay(lines) {
    var i = 1;
    var matchCount = num(lines[i]);
    i += 1;
    var streak = null;
    if (lines[i] !== "RPΔ") {
      streak = num(lines[i]);
      while (i < lines.length && lines[i] !== "RPΔ") i += 1;
    }
    i += 1;
    var rpDelta = num(lines[i]);
    i += 1;
    var wins = parseInt(lines[i], 10);
    i += 1;
    var losses = parseInt(lines[i], 10);
    i += 1;
    i += 1;
    var kd = num(lines[i]);
    i += 1;
    i += 1;
    var kills = num(lines[i]);
    i += 1;
    i += 1;
    var deaths = num(lines[i]);
    i += 1;
    i += 1;
    return {
      type: "day",
      dateLabel: lines[0],
      matchCount: matchCount,
      streak: streak,
      rpDelta: rpDelta,
      wins: wins,
      losses: losses,
      kd: kd,
      kills: kills,
      deaths: deaths,
      hs: lines[i] || null
    };
  }

  /* Optional line at the top of weekly.txt, e.g. "Exported: 2026-11-29 20:00" */
  function exportedAt(text) {
    var found = /^\uFEFF?\s*Exported:\s*(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})[ \t]*(\r?\n|$)/i.exec(String(text));
    return found ? new Date(+found[1], found[2] - 1, +found[3], +found[4], +found[5]) : null;
  }

  function dated(label, year) {
    var parts = label.split(" ");
    return new Date(year, MONTHS.indexOf(parts[0]), +parts[1]);
  }

  function formatDate(date, withYear) {
    var text = MONTHS[date.getMonth()] + " " + date.getDate();
    return withYear ? text + ", " + date.getFullYear() : text;
  }

  function formatRange(start, end) {
    var sameDay = start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth() && start.getDate() === end.getDate();
    if (sameDay) return "Updated as of " + formatDate(start, true);
    if (start.getFullYear() === end.getFullYear()) {
      return "Updated as of " + formatDate(start, false) + " – " + formatDate(end, true);
    }
    return "Updated as of " + formatDate(start, true) + " – " + formatDate(end, true);
  }

  function addDays(date, days) {
    var next = new Date(date.getTime());
    next.setDate(next.getDate() + days);
    return next;
  }

  function clutchCounts(matches) {
    var won = 0;
    var lost = 0;
    matches.forEach(function (match) {
      var expanded = [];
      match.tags.forEach(function (tag) {
        if (tag === "x2" && expanded.length) expanded.push(expanded[expanded.length - 1]);
        else expanded.push(tag);
      });
      expanded.forEach(function (tag) {
        if (!/^1v\d/.test(tag)) return;
        if (/clutch/i.test(tag)) won += 1;
        else if (/lost/i.test(tag)) lost += 1;
      });
    });
    return { won: won, lost: lost };
  }

  function parseWeekly(text, now) {
    var exported = exportedAt(text);
    now = exported || now || new Date();
    var leading = [];
    var blocks = [];
    var seenDay = false;
    var current = null;
    splitRecords(text).forEach(function (lines) {
      if (matchStart(lines[0])) {
        var match = parseMatch(lines);
        if (!seenDay) leading.push(match);
        else current.matches.push(match);
        return;
      }
      if (!isDateLine(lines[0])) return;
      seenDay = true;
      current = { day: parseDay(lines), matches: [] };
      blocks.push(current);
    });

    var matches = leading.slice();
    blocks.forEach(function (block) {
      matches = matches.concat(block.matches);
    });

    var end = null;
    var start = null;
    if (blocks.length) {
      var year = now.getFullYear();
      var firstMonth = MONTHS.indexOf(blocks[0].day.dateLabel.split(" ")[0]);
      if (firstMonth > now.getMonth()) year -= 1;
      var cursor = year;
      var previousMonth = null;
      var newest = null;
      var oldest = null;
      blocks.forEach(function (block) {
        var month = MONTHS.indexOf(block.day.dateLabel.split(" ")[0]);
        if (previousMonth !== null && month > previousMonth) cursor -= 1;
        previousMonth = month;
        var date = dated(block.day.dateLabel, cursor);
        block.date = date;
        if (!newest) newest = date;
        oldest = date;
      });
      end = newest;
      start = oldest;
    }

    /* Matches under a day header take that date. Newer ones need the export time. */
    blocks.forEach(function (block) {
      block.matches.forEach(function (match) {
        match.date = formatDate(block.date, false);
      });
    });
    leading.forEach(function (match) {
      if (exported) {
        var played = new Date(exported.getTime() - match.hoursAgo * 3600000);
        match.date = formatDate(played, false);
        if (!end || played > end) end = played;
        if (!start || played < start) start = played;
      } else {
        match.date = blocks.length ? "After " + blocks[0].day.dateLabel : "Latest";
      }
    });

    var ranked = matches.filter(function (match) {
      return match.mode === "Ranked" && !match.rollback && match.score;
    });
    var wins = ranked.filter(function (match) { return match.score[0] > match.score[1]; }).length;
    var losses = ranked.filter(function (match) { return match.score[0] < match.score[1]; }).length;
    var kills = 0;
    var deaths = 0;
    var hsWeight = 0;
    ranked.forEach(function (match) {
      kills += match.kills || 0;
      deaths += match.deaths || 0;
      var hs = num(match.hs);
      if (hs != null && match.kills) hsWeight += hs * match.kills;
    });
    var rpDelta = 0;
    var latestRp = null;
    matches.forEach(function (match) {
      if (match.mode !== "Ranked" || match.rpDelta == null) return;
      rpDelta += match.rpDelta;
      if (latestRp == null && match.rp != null) latestRp = match.rp;
    });
    var clutches = clutchCounts(ranked);
    var rollbacks = matches.filter(function (match) { return match.rollback; });
    var others = {};
    matches.forEach(function (match) {
      if (match.mode && match.mode !== "Ranked") others[match.mode] = (others[match.mode] || 0) + 1;
    });

    var rangeLabel = "Latest matches";
    if (start && end) rangeLabel = formatRange(start, end);
    if (!exported && leading.length && blocks.length) rangeLabel += ", plus newer matches";

    return {
      rangeLabel: rangeLabel,
      end: end,
      leading: leading,
      blocks: blocks,
      matches: matches,
      ranked: {
        played: ranked.length,
        wins: wins,
        losses: losses,
        kills: kills,
        deaths: deaths,
        kd: deaths ? kills / deaths : kills ? Infinity : 0,
        rpDelta: rpDelta,
        latestRp: latestRp,
        hs: kills ? hsWeight / kills : null,
        zeroKills: ranked.filter(function (match) { return match.kills === 0; }).length,
        clutchesWon: clutches.won,
        clutchesLost: clutches.lost,
        rollbacks: rollbacks.length,
        rollbackRp: rollbacks.reduce(function (sum, match) { return sum + (match.rpDelta || 0); }, 0)
      },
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
    if (bad === false) return '<span class="good">' + text + "</span>";
    return text;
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
    var recordBad = ranked.wins < ranked.losses;
    var kdBad = ranked.kd < 1;
    var rpBad = ranked.rpDelta < 0 ? true : ranked.rpDelta > 0 ? false : null;
    tiles.innerHTML = [
      tile("Ranked record", badNum(ranked.wins + "–" + ranked.losses, recordBad), ranked.played + " ranked " + (ranked.played === 1 ? "match" : "matches")),
      tile("Ranked K/D", badNum(kdText(ranked.kd), kdBad), ranked.kills.toLocaleString("en-US") + " kills, " + ranked.deaths.toLocaleString("en-US") + " deaths"),
      tile("RP change", badNum(signed(ranked.rpDelta), rpBad), ranked.latestRp == null ? "Ranked RP in this export" : "Now " + ranked.latestRp.toLocaleString("en-US") + " RP"),
      tile("Headshots", ranked.hs == null ? "—" : ranked.hs.toFixed(1) + "%", "Weighted by kills")
    ].join("");
    tiles.hidden = false;

    var extra = [];
    if (ranked.zeroKills) extra.push(ranked.zeroKills + " ranked " + (ranked.zeroKills === 1 ? "match" : "matches") + " with zero kills");
    if (ranked.clutchesWon || ranked.clutchesLost) extra.push(ranked.clutchesWon + " clutches won, " + ranked.clutchesLost + " clutches lost");
    if (ranked.rollbacks) extra.push(ranked.rollbacks + " RP " + (ranked.rollbacks === 1 ? "rollback" : "rollbacks") + " (" + signed(ranked.rollbackRp) + ")");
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
      model.leading.forEach(function (match) {
        liveKills += match.kills || 0;
        liveDeaths += match.deaths || 0;
        if (match.rpDelta != null) liveRp += match.rpDelta;
        if (match.mode === "Ranked" && match.score) {
          if (match.score[0] > match.score[1]) liveWins += 1;
          else if (match.score[0] < match.score[1]) liveLosses += 1;
        }
      });
      var liveKd = liveDeaths ? liveKills / liveDeaths : 0;
      var leadingDates = model.leading.map(function (match) { return match.date; }).filter(function (date, index, all) {
        return all.indexOf(date) === index;
      });
      var liveLabel = leadingDates.length > 1 ? leadingDates[leadingDates.length - 1] + " – " + leadingDates[0] : leadingDates[0];
      dayRows += "<tr><td>" + esc(liveLabel) + "</td><td>" + model.leading.length + "</td><td>" +
        badNum(liveWins + "–" + liveLosses, liveWins < liveLosses) + "</td><td>" +
        badNum(kdText(liveKd), liveKd < 1) + "</td><td>" + liveKills + "</td><td>" + liveDeaths + "</td><td>—</td><td>" +
        badNum(signed(liveRp), liveRp < 0 ? true : liveRp > 0 ? false : null) + "</td><td>—</td></tr>";
    }
    model.blocks.forEach(function (block) {
      var day = block.day;
      dayRows += "<tr><td>" + esc(day.dateLabel) + "</td><td>" + (day.matchCount == null ? "—" : day.matchCount) + "</td><td>" +
        badNum(day.wins + "–" + day.losses, day.wins < day.losses) + "</td><td>" +
        badNum(day.kd == null ? "—" : day.kd.toFixed(2), day.kd != null && day.kd < 1) + "</td><td>" +
        (day.kills == null ? "—" : day.kills) + "</td><td>" + (day.deaths == null ? "—" : day.deaths) + "</td><td>" +
        esc(day.hs || "—") + "</td><td>" + badNum(signed(day.rpDelta || 0), day.rpDelta < 0 ? true : day.rpDelta > 0 ? false : null) +
        "</td><td>" + (day.streak ? day.streak + "W" : "—") + "</td></tr>";
    });
    days.querySelector("tbody").innerHTML = dayRows;
    days.hidden = !dayRows;

    matches.querySelector("tbody").innerHTML = model.matches.map(function (match) {
      var score = match.rollback ? "Rollback" : match.score ? match.score[0] + "–" + match.score[1] : "—";
      var kda = match.kills == null ? "—" : match.kills + " / " + match.deaths + " / " + match.assists;
      var rp = match.rpDelta == null ? "—" : badNum(signed(match.rpDelta), match.rpDelta < 0 ? true : match.rpDelta > 0 ? false : null);
      var kd = match.kd == null ? "—" : badNum(match.kd.toFixed(2), match.kd < 1);
      var notes = match.tags.join(", ");
      return "<tr><td>" + esc(match.date) + "</td><td>" + esc(match.map || "—") + "</td><td>" + esc(match.mode || "—") +
        "</td><td>" + esc(score) + "</td><td>" + esc(kda) + "</td><td>" + kd + "</td><td>" + esc(match.hs || "—") +
        "</td><td>" + rp + "</td><td>" + esc(notes || "—") + "</td></tr>";
    }).join("");
    matches.hidden = model.matches.length === 0;
    setupToggle(matches);
  }

  /* Shows the newest matches first, with a button to expand and collapse the rest. */
  var PREVIEW_COUNT = 5;

  function setupToggle(section) {
    var button = document.getElementById("matches-toggle");
    if (!button) return;
    var rows = section.querySelectorAll("tbody tr");
    function show(all) {
      Array.prototype.forEach.call(rows, function (row, index) {
        row.hidden = !all && index >= PREVIEW_COUNT;
      });
      button.textContent = all ? "Show less ▲" : "Show all " + rows.length + " matches ▼";
      button.setAttribute("aria-expanded", String(all));
    }
    button.hidden = rows.length <= PREVIEW_COUNT;
    button.onclick = function () {
      var expand = button.getAttribute("aria-expanded") !== "true";
      show(expand);
      if (!expand) button.scrollIntoView({ block: "nearest" });
    };
    show(false);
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
