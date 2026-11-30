/* tracker-tabs.js — parses columnar tracker tab exports (operators, maps).
   Node-only; used to refresh manual.json sections from tracker/ files. */
"use strict";

function isNumLine(line) {
  return /^-?[\d.,]+%?$/.test(line.trim());
}

function parseValue(line) {
  var t = line.trim();
  if (t.slice(-1) === "%") return parseFloat(t.slice(0, -1));
  return parseFloat(t.replace(/,/g, ""));
}

/* Operators tab: blocks of <name> + 11 values + "Operator".
   Columns: rounds, win%, kd, hs%, wins, losses, kills, deaths, assists, aces, tks */
function parseOperatorsTab(text) {
  var lines = String(text).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  var ops = [];
  var i = 0;
  while (i < lines.length) {
    var name = lines[i];
    i += 1;
    if (!name || name === "Operator" || isNumLine(name)) continue;
    var vals = [];
    while (i < lines.length && vals.length < 11 && isNumLine(lines[i])) {
      vals.push(parseValue(lines[i]));
      i += 1;
    }
    if (vals.length === 11) {
      ops.push({
        operator: name,
        rounds: vals[0],
        roundWinRate: vals[1] + "%",
        kd: vals[2],
        hs: vals[3] + "%",
        wins: vals[4],
        losses: vals[5],
        kills: vals[6],
        deaths: vals[7],
        assists: vals[8],
        aces: vals[9],
        teamKills: vals[10]
      });
    }
    if (lines[i] === "Operator") i += 1;
  }
  return ops;
}

/* Maps tab: blocks of <name> + 9 values, no trailing label.
   Columns: matches, win%, wins, losses, kd, atkWin%, detWin%, hs%, esr */
function parseMapsTab(text) {
  var lines = String(text).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
  var maps = [];
  var i = 0;
  while (i < lines.length) {
    var name = lines[i];
    i += 1;
    if (!name || isNumLine(name)) continue;
    var vals = [];
    while (i < lines.length && vals.length < 9 && isNumLine(lines[i])) {
      vals.push(parseValue(lines[i]));
      i += 1;
    }
    if (vals.length === 9) {
      maps.push({
        map: name,
        matches: vals[0],
        winRate: vals[1] + "%",
        wins: vals[2],
        losses: vals[3],
        kd: vals[4],
        attackWinRate: vals[5] + "%",
        defenseWinRate: vals[6] + "%",
        hs: vals[7] + "%",
        esr: vals[8]
      });
    }
  }
  return maps;
}

module.exports = { parseOperatorsTab: parseOperatorsTab, parseMapsTab: parseMapsTab };
