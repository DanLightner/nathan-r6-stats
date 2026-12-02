/* roast-md.js — parses roast markdown (roasts/*.md) into roast entry objects for build.js.

   Two formats are recognized:

   Full entries (rotation pool, or pinned via Date / Day / Weekday fields):
     ## 12. Some Title
     **Heading:** The heading shown on the page
     **Paragraphs**
     - paragraph one (HTML allowed, {{tokens}} allowed)
     **List title:** Optional list heading
     - item one

   Compact pins (Tier-2 style, paragraphs-only unless indented extras follow):
     - **12-25, Season's Beatings:** "The roast line."
       **List title:** Optional
       - optional item
     - **Monday, Optional Title:** "The roast line."

   Entries are emitted in file order; rotation order = file order. */
"use strict";

var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function unquote(s) {
  s = String(s).trim();
  var m = /^"([\s\S]*)"$/.exec(s);
  return m ? m[1] : s;
}

function parseRoastsMd(text) {
  var lines = String(text).split(/\r?\n/);
  var roasts = [];
  var cur = null;
  var mode = null; /* "entry" | "pin" | null */

  function flush() {
    if (!cur) return;
    /* Drop entries that never got content — e.g. a "## Read first" style
       section accidentally treated as an entry. */
    if (cur.heading || (cur.paragraphs && cur.paragraphs.length)) roasts.push(cur);
    cur = null;
    mode = null;
  }

  function setPin(key, value) {
    if (key === "date") cur.date = value;
    else if (key === "day") cur.day = parseInt(value, 10);
    else if (key === "weekday") cur.weekday = value;
  }

  lines.forEach(function (raw) {
    var line = raw.trim();
    if (!line) return;

    /* Headers: "## <number>." starts a full entry; any other header ends
       whatever was open. "# Tier 2"/"### ..." flush compact pins too. */
    if (/^#{1,6}\s/.test(line)) {
      if (/^##\s+\d/.test(line)) {
        flush();
        cur = { paragraphs: [], items: [] };
        mode = "entry";
      } else {
        flush();
      }
      return;
    }

    /* ---- inside a full "## N." entry ---- */
    if (cur && mode === "entry") {
      var hm = /^\*\*Heading:\*\*\s*(.*)$/.exec(line);
      if (hm) { cur.heading = hm[1].trim(); return; }
      if (/^\*\*Paragraphs\*\*\s*$/.test(line)) { cur._mode = "paragraphs"; return; }
      var lt = /^\*\*List title:\*\*\s*(.*)$/.exec(line);
      if (lt) { cur.listTitle = lt[1].trim(); cur._mode = "items"; return; }
      var pm = /^\*\*(Date|Day|Weekday):\*\*\s*(.*)$/.exec(line);
      if (pm) { setPin(pm[1].toLowerCase(), pm[2].trim()); return; }
      var bm = /^-\s+(.*)$/.exec(line);
      if (bm) {
        if (cur._mode === "items") cur.items.push(bm[1]);
        else cur.paragraphs.push(bm[1]);
        return;
      }
      return; /* ignore anything else inside an entry */
    }

    /* ---- inside a compact pin: only indented lines continue it ---- */
    if (cur && mode === "pin") {
      var ib = /^[ \t]+-\s+(.*)$/.exec(raw);
      if (ib) { cur.items.push(ib[1]); return; }
      var ilt = /^[ \t]+\*\*List title:\*\*\s*(.*)$/.exec(raw);
      if (ilt) { cur.listTitle = ilt[1].trim(); return; }
      flush(); /* non-indented content ends the pin; reprocess below */
    }

    /* ---- loose content: look for compact pin bullets ---- */
    cur = null;
    mode = null;

    var datePin = /^- \*\*(\d{2}-\d{2}),\s*(.+?):\*\*\s*"([\s\S]*)"\s*$/.exec(line);
    if (datePin) {
      cur = { date: datePin[1], heading: datePin[2].trim(), paragraphs: [unquote(datePin[3])], items: [] };
      mode = "pin";
      return;
    }
    var weekdayPin = new RegExp(
      "^- \\*\\*(" + WEEKDAYS.join("|") + ")" +
      "(?:,\\s*(.+?))?:\\*\\*\\s*\"([\\s\\S]*)\"\\s*$"
    ).exec(line);
    if (weekdayPin) {
      cur = {
        weekday: weekdayPin[1],
        heading: (weekdayPin[2] || weekdayPin[1]).trim(),
        paragraphs: [unquote(weekdayPin[3])],
        items: []
      };
      mode = "pin";
    }
  });
  flush();
  return roasts;
}

module.exports = { parseRoastsMd: parseRoastsMd };
