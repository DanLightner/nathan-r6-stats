/* Shared parser for Rainbow Six tracker exports (one label per line).
   Used by build.js (Node) and weekly.js (browser). UMD export. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.TrackerParser = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function num(value) {
    if (value == null) return null;
    var n = parseFloat(String(value).replace(/,/g, "").replace(/[^\d.+-]/g, ""));
    return Number.isFinite(n) ? n : null;
  }

  function isDateLine(line) {
    return /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2}(, \d{4})?$/.test(line);
  }

  function matchStart(line) {
    return /^(\d+)(mo|yr|[hdw]) ago(.*)$/i.exec(line);
  }

  function splitRecords(text) {
    var lines = String(text).replace(/^﻿/, "").split(/\r?\n/).map(function (line) {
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
    var hours = unit === "h" ? amount : unit === "d" ? amount * 24 : unit === "w" ? amount * 24 * 7 : unit === "mo" ? amount * 24 * 30 : amount * 24 * 365;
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
      hs: null,
      dayLabel: null,
      date: null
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
        var rp = num(lines[i]);
        if (rp != null) { match.rp = rp; i += 1; }
        var delta = num(lines[i]);
        if (delta != null) { match.rpDelta = delta; i += 1; }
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

  /* Optional line at the top of an export, e.g. "Exported: 2026-11-29 20:00" */
  function exportedAt(text) {
    var found = /^﻿?\s*Exported:\s*(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})[ \t]*(\r?\n|$)/i.exec(String(text));
    return found ? new Date(+found[1], found[2] - 1, +found[3], +found[4], +found[5]) : null;
  }

  function dated(label, year) {
    var m = /^([A-Z][a-z]{2}) (\d{1,2})(?:, (\d{4}))?$/.exec(label);
    if (!m) return null;
    return new Date(m[3] ? +m[3] : year, MONTHS.indexOf(m[1]), +m[2]);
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

  /* Expands "x2"-style repeat markers: each xN duplicates the previous tag N times. */
  function expandTags(tags) {
    var expanded = [];
    tags.forEach(function (tag) {
      var mult = /^x(\d+)$/.exec(tag);
      if (mult && expanded.length) {
        var last = expanded[expanded.length - 1];
        for (var i = 1; i < +mult[1]; i++) expanded.push(last);
      } else {
        expanded.push(tag);
      }
    });
    return expanded;
  }

  /* Number of TK labels on a match, honouring xN repeats. */
  function tkCount(match) {
    return expandTags(match.tags).filter(function (tag) { return tag === "TK"; }).length;
  }

  /* True when a TK label is followed by a repeat marker ("TK", "x2") — count may be >1. */
  function tkAmbiguous(match) {
    var tags = match.tags;
    for (var i = 0; i < tags.length; i++) {
      if (tags[i] === "TK" && i + 1 < tags.length && /^x\d+$/.test(tags[i + 1])) return true;
    }
    return false;
  }

  function clutchCounts(matches) {
    var won = 0;
    var lost = 0;
    matches.forEach(function (match) {
      expandTags(match.tags).forEach(function (tag) {
        if (!/^1v\d/.test(tag)) return;
        if (/clutch/i.test(tag)) won += 1;
        else if (/lost/i.test(tag)) lost += 1;
      });
    });
    return { won: won, lost: lost };
  }

  /* Parse a whole export file. Matches come back newest-first, each with a Date.
     opts.countedModes limits the top-level matches/leading lists to those modes;
     block.matches always keeps every parsed match so day-header counts still verify. */
  function parseExport(text, now, opts) {
    var exported = exportedAt(text);
    now = exported || now || new Date();
    var countedModes = opts && opts.countedModes;
    function counted(match) { return !countedModes || countedModes.indexOf(match.mode) !== -1; }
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
        var label = block.day.dateLabel;
        var explicit = /, (\d{4})$/.test(label) ? +label.slice(-4) : null;
        var month = MONTHS.indexOf(label.split(" ")[0]);
        var day = +label.split(" ")[1].replace(",", "");
        var date;
        if (explicit) {
          date = new Date(explicit, month, day);
          cursor = explicit;
        } else {
          if (previousMonth !== null && month > previousMonth) cursor -= 1;
          date = new Date(cursor, month, day);
        }
        previousMonth = month;
        block.date = date;
        if (!newest) newest = date;
        oldest = date;
      });
      end = newest;
      start = oldest;
    }

    blocks.forEach(function (block) {
      block.matches.forEach(function (match) {
        match.date = block.date;
        match.dateLabel = formatDate(block.date, false);
        match.dayLabel = block.day.dateLabel;
      });
    });
    leading.forEach(function (match) {
      if (exported) {
        var played = new Date(exported.getTime() - match.hoursAgo * 3600000);
        match.date = played;
        match.dateLabel = formatDate(played, false);
        if (!end || played > end) end = played;
        if (!start || played < start) start = played;
      } else {
        match.date = null;
        match.dateLabel = blocks.length ? "After " + blocks[0].day.dateLabel : "Latest";
      }
    });

    var rangeLabel = "Latest matches";
    if (start && end) rangeLabel = formatRange(start, end);
    if (!exported && leading.length && blocks.length) rangeLabel += ", plus newer matches";

    return {
      exportedAt: exported,
      rangeLabel: rangeLabel,
      start: start,
      end: end,
      leading: leading.filter(counted),
      blocks: blocks,
      matches: matches.filter(counted)
    };
  }

  /* Fields compared when lining up overlapping exports. "when"/dates are ignored. */
  function matchKey(match) {
    var score = match.score ? match.score.join(":") : "";
    return [
      match.mode || "",
      match.map || "",
      score,
      match.kills == null ? "" : match.kills,
      match.deaths == null ? "" : match.deaths,
      match.assists == null ? "" : match.assists,
      match.hs == null ? "" : match.hs,
      match.rp == null ? "" : match.rp,
      match.rpDelta == null ? "" : match.rpDelta,
      match.rollback ? "rb" : ""
    ].join("|");
  }

  function sameTags(a, b) {
    if (a.tags.length !== b.tags.length) return false;
    for (var i = 0; i < a.tags.length; i++) if (a.tags[i] !== b.tags[i]) return false;
    return true;
  }

  /* Consecutive identical rollback entries represent one RP drop listed twice.
     Returns { list, pairs } — list has the duplicate removed, pairs records each collapse. */
  function collapseRollbackPairs(matches) {
    var list = [];
    var pairs = [];
    matches.forEach(function (match, index) {
      var prev = list[list.length - 1];
      if (match.rollback && prev && prev.rollback &&
          matchKey(prev) === matchKey(match) && sameTags(prev, match)) {
        pairs.push({ kept: list.length - 1, dropped: index });
        return;
      }
      list.push(match);
    });
    return { list: list, pairs: pairs };
  }

  return {
    MONTHS: MONTHS,
    num: num,
    isDateLine: isDateLine,
    matchStart: matchStart,
    splitRecords: splitRecords,
    parseMatch: parseMatch,
    parseDay: parseDay,
    exportedAt: exportedAt,
    dated: dated,
    formatDate: formatDate,
    formatRange: formatRange,
    addDays: addDays,
    expandTags: expandTags,
    tkCount: tkCount,
    tkAmbiguous: tkAmbiguous,
    clutchCounts: clutchCounts,
    parseExport: parseExport,
    matchKey: matchKey,
    sameTags: sameTags,
    collapseRollbackPairs: collapseRollbackPairs
  };
});
