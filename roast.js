/* roast.js — picks today's roast from window.ROAST_DATA (emitted by build.js
   into dist/roast-data.js), fills {{token}} placeholders, and reloads the page
   when the America/New_York calendar date changes so the roast rotates at
   midnight ET even in a tab left open. */
(function () {
  "use strict";

  var TIMEZONE = "America/New_York";
  /* Rotation epoch: ET calendar date the daily rotation counts from.
     Pinned roasts (date/day/weekday) are excluded from the rotation pool. */
  var EPOCH = { y: 2026, m: 12, d: 1 };
  var DAY_MS = 24 * 3600 * 1000;

  var dtf = typeof Intl !== "undefined" && Intl.DateTimeFormat ?
    new Intl.DateTimeFormat("en-US", {
      timeZone: TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit", weekday: "long"
    }) : null;

  function pad(n) { return (n < 10 ? "0" : "") + n; }

  /* Returns { year, month, day, dayOfMonth, mmdd, weekday, daysSinceEpoch }
     for the given instant, expressed in America/New_York. */
  function etDate(now) {
    now = now || new Date();
    var y, m, d, weekday;
    if (dtf && dtf.formatToParts) {
      var parts = {};
      dtf.formatToParts(now).forEach(function (p) { parts[p.type] = p.value; });
      y = +parts.year; m = +parts.month; d = +parts.day; weekday = parts.weekday;
    } else {
      /* No Intl: fall back to UTC so the page still works. */
      y = now.getUTCFullYear(); m = now.getUTCMonth() + 1; d = now.getUTCDate();
      weekday = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][now.getUTCDay()];
    }
    var daysSinceEpoch = Math.round((Date.UTC(y, m - 1, d) - Date.UTC(EPOCH.y, EPOCH.m - 1, EPOCH.d)) / DAY_MS);
    return {
      year: y, month: m, day: d, dayOfMonth: d,
      mmdd: pad(m) + "-" + pad(d),
      weekday: weekday,
      daysSinceEpoch: daysSinceEpoch
    };
  }

  function etKey(now) {
    var e = etDate(now);
    return e.year + "-" + pad(e.month) + "-" + pad(e.day);
  }

  function isPinned(roast) {
    return !!(roast.date || roast.day != null || roast.weekday);
  }

  /* Pin priority: exact calendar date (MM-DD) > day-of-month > weekday >
     daily rotation over unpinned entries. */
  function selectRoast(roasts, et) {
    if (!roasts || !roasts.length) return null;
    var i;
    for (i = 0; i < roasts.length; i++) {
      if (roasts[i].date && roasts[i].date === et.mmdd) return roasts[i];
    }
    for (i = 0; i < roasts.length; i++) {
      if (roasts[i].day != null && roasts[i].day === et.dayOfMonth) return roasts[i];
    }
    for (i = 0; i < roasts.length; i++) {
      if (roasts[i].weekday && roasts[i].weekday === et.weekday) return roasts[i];
    }
    var pool = roasts.filter(function (r) { return !isPinned(r); });
    if (!pool.length) pool = roasts;
    var idx = ((et.daysSinceEpoch % pool.length) + pool.length) % pool.length;
    return pool[idx];
  }

  /* Same substitution semantics as build.js: known tokens inject raw HTML,
     unknown tokens are left visible so content bugs are obvious. */
  function fill(template, tokens) {
    return String(template).replace(/\{\{([\w.]+)\}\}/g, function (whole, key) {
      return tokens[key] != null ? tokens[key] : whole;
    });
  }

  function renderRoast(data, doc) {
    doc = doc || (typeof document !== "undefined" ? document : null);
    if (!doc) return null;
    var et = etDate();
    var roast = selectRoast(data && data.roasts, et);
    if (!roast) return null;
    var tokens = (data && data.tokens) || {};

    var heading = doc.getElementById("roast-heading");
    if (heading) heading.innerHTML = fill(roast.heading || "", tokens);

    var body = doc.getElementById("roast-body");
    if (body) {
      body.innerHTML = (roast.paragraphs || []).map(function (p) {
        return "<p>" + fill(p, tokens) + "</p>";
      }).join("");
    }

    var section = doc.getElementById("roast-list");
    var title = doc.getElementById("roast-list-title");
    var list = doc.getElementById("roast-items");
    if (section && title && list) {
      var items = roast.items || [];
      section.hidden = items.length === 0;
      if (items.length) {
        title.innerHTML = fill(roast.listTitle || "", tokens);
        list.innerHTML = items.map(function (it) {
          return "<li>" + fill(it, tokens) + "</li>";
        }).join("");
      }
    }
    return roast;
  }

  function init() {
    if (typeof document === "undefined") return;
    if (!document.getElementById("roast-body")) return;
    var data = typeof window !== "undefined" ? window.ROAST_DATA : null;
    if (!data) return; /* roast-data.js missing: static fallback stays */
    renderRoast(data);

    /* Reload when the ET calendar date rolls over (checked every minute —
       cheap, and immune to DST/timezone edge cases). */
    var startKey = etKey();
    setInterval(function () {
      if (etKey() !== startKey) window.location.reload();
    }, 60000);
  }

  if (typeof window !== "undefined") window.ROAST = { selectRoast: selectRoast, etDate: etDate, fill: fill, renderRoast: renderRoast };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { selectRoast: selectRoast, etDate: etDate, fill: fill, renderRoast: renderRoast };
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
})();
