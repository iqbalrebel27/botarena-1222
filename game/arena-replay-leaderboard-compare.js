// BotArena screens, all driven by the real engine: renderArenaDuel (big
// robot duelists, opened sealed-bid envelopes, bid ladder, score race),
// renderReplayStep (turning points + cumulative profit curve),
// runRoundRobinLeaderboard (8 bots, 28 pairings, 56 duels),
// compareBotVersions (delta bars + changed orders), exportDuelLog /
// importDuelLog (developer page). No mock data anywhere.
'use strict';

var E = BotArenaEngine;
var $ = function (id) { return document.getElementById(id); };

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

var SHORT_NAME = { sprint: 'Spr', marge: 'Mar', taktik1: 'T v1', taktik2: 'T v2', zufall: 'Zuf', stein: 'Ste', verbot: 'Ver', eva: 'EVa' };

/* ---------- robot figures: full bodies, distinct per bot ---------- */
function botEyesSvg(bot, cx, cy, s) {
  var c = bot.color, d = '#10131c';
  function X(v) { return cx + v * s; }
  function Y(v) { return cy + v * s; }
  var eyes = {
    visor: '<rect x="' + X(-17) + '" y="' + Y(-6) + '" width="' + 34 * s + '" height="' + 11 * s + '" rx="' + 5.5 * s + '" fill="' + d + '"/>' +
      '<circle cx="' + X(-8) + '" cy="' + Y(-0.5) + '" r="' + 3 * s + '" fill="#fff"/><circle cx="' + X(8) + '" cy="' + Y(-0.5) + '" r="' + 3 * s + '" fill="#fff"/>',
    round: '<circle cx="' + X(-9) + '" cy="' + Y(-2) + '" r="' + 5.5 * s + '" fill="' + d + '"/><circle cx="' + X(9) + '" cy="' + Y(-2) + '" r="' + 5.5 * s + '" fill="' + d + '"/>' +
      '<circle cx="' + X(-7) + '" cy="' + Y(-4) + '" r="' + 1.8 * s + '" fill="#fff"/><circle cx="' + X(11) + '" cy="' + Y(-4) + '" r="' + 1.8 * s + '" fill="#fff"/>',
    antenna: '<circle cx="' + X(-9) + '" cy="' + Y(0) + '" r="' + 4.5 * s + '" fill="' + d + '"/><circle cx="' + X(9) + '" cy="' + Y(0) + '" r="' + 4.5 * s + '" fill="' + d + '"/>' +
      '<line x1="' + cx + '" y1="' + Y(-19) + '" x2="' + cx + '" y2="' + Y(-30) + '" stroke="' + c + '" stroke-width="' + 3.5 * s + '"/><circle cx="' + cx + '" cy="' + Y(-32) + '" r="' + 4.5 * s + '" fill="' + c + '"/>',
    antenna2: '<rect x="' + X(-15) + '" y="' + Y(-6) + '" width="' + 11 * s + '" height="' + 11 * s + '" rx="' + 3 * s + '" fill="' + d + '"/>' +
      '<rect x="' + X(4) + '" y="' + Y(-6) + '" width="' + 11 * s + '" height="' + 11 * s + '" rx="' + 3 * s + '" fill="' + d + '"/>' +
      '<line x1="' + X(-10) + '" y1="' + Y(-19) + '" x2="' + X(-18) + '" y2="' + Y(-30) + '" stroke="' + c + '" stroke-width="' + 3.5 * s + '"/>' +
      '<line x1="' + X(10) + '" y1="' + Y(-19) + '" x2="' + X(18) + '" y2="' + Y(-30) + '" stroke="' + c + '" stroke-width="' + 3.5 * s + '"/>' +
      '<circle cx="' + X(-19) + '" cy="' + Y(-31) + '" r="' + 4 * s + '" fill="' + c + '"/><circle cx="' + X(19) + '" cy="' + Y(-31) + '" r="' + 4 * s + '" fill="' + c + '"/>',
    dice: '<circle cx="' + X(-10) + '" cy="' + Y(-6) + '" r="' + 4 * s + '" fill="' + d + '"/><circle cx="' + X(10) + '" cy="' + Y(-6) + '" r="' + 4 * s + '" fill="' + d + '"/>' +
      '<circle cx="' + cx + '" cy="' + Y(5) + '" r="' + 4 * s + '" fill="' + d + '"/>',
    block: '<rect x="' + X(-16) + '" y="' + Y(-7) + '" width="' + 32 * s + '" height="' + 7 * s + '" rx="' + 3.5 * s + '" fill="' + d + '"/>' +
      '<rect x="' + X(-8) + '" y="' + Y(9) + '" width="' + 16 * s + '" height="' + 4.5 * s + '" rx="' + 2 * s + '" fill="' + d + '"/>',
    shield: '<path d="M' + X(-16) + ' ' + Y(-8) + ' L' + X(-3) + ' ' + Y(-3) + ' L' + X(-16) + ' ' + Y(3) + ' Z" fill="' + d + '"/>' +
      '<path d="M' + X(16) + ' ' + Y(-8) + ' L' + X(3) + ' ' + Y(-3) + ' L' + X(16) + ' ' + Y(3) + ' Z" fill="' + d + '"/>' +
      '<rect x="' + X(-7) + '" y="' + Y(10) + '" width="' + 14 * s + '" height="' + 4 * s + '" rx="' + 2 * s + '" fill="' + d + '"/>',
    chart: '<path d="M' + X(-16) + ' ' + Y(6) + ' L' + X(-6) + ' ' + Y(-4) + ' L' + X(2) + ' ' + Y(1) + ' L' + X(14) + ' ' + Y(-10) + '" stroke="' + d + '" stroke-width="' + 3.5 * s + '" fill="none" stroke-linecap="round"/>' +
      '<circle cx="' + X(14) + '" cy="' + Y(-10) + '" r="' + 3.5 * s + '" fill="' + d + '"/>' +
      '<rect x="' + X(-14) + '" y="' + Y(11) + '" width="' + 5 * s + '" height="' + 6 * s + '" fill="' + d + '"/>' +
      '<rect x="' + X(-5) + '" y="' + Y(8) + '" width="' + 5 * s + '" height="' + 9 * s + '" fill="' + d + '"/>' +
      '<rect x="' + X(4) + '" y="' + Y(5) + '" width="' + 5 * s + '" height="' + 12 * s + '" fill="' + d + '"/>'
  };
  var mouth = (bot.face === 'block' || bot.face === 'shield' || bot.face === 'chart' || bot.face === 'dice') ? '' :
    '<path d="M' + X(-8) + ' ' + Y(11) + ' Q' + cx + ' ' + Y(17) + ' ' + X(8) + ' ' + Y(11) +
    '" stroke="' + d + '" stroke-width="' + 3.5 * s + '" fill="none" stroke-linecap="round"/>';
  return (eyes[bot.face] || eyes.round) + mouth;
}

function botHeadSvg(bot, cx, cy, s) {
  var c = bot.color;
  var head = bot.face === 'round'
    ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + 24 * s + '" fill="' + c + '"/>'
    : bot.face === 'shield'
      ? '<path d="M' + (cx - 23 * s) + ' ' + (cy - 20 * s) + ' L' + (cx + 23 * s) + ' ' + (cy - 20 * s) + ' L' + (cx + 23 * s) + ' ' + (cy + 6 * s) +
        ' Q' + cx + ' ' + (cy + 30 * s) + ' ' + (cx - 23 * s) + ' ' + (cy + 6 * s) + ' Z" fill="' + c + '"/>'
      : '<rect x="' + (cx - 24 * s) + '" y="' + (cy - 22 * s) + '" width="' + 48 * s + '" height="' + 46 * s + '" rx="' +
        (bot.face === 'block' ? 6 : 15) * s + '" fill="' + c + '"/>';
  var ears = '<rect x="' + (cx - 30 * s) + '" y="' + (cy - 6 * s) + '" width="' + 7 * s + '" height="' + 14 * s + '" rx="' + 3 * s + '" fill="' + c + '" opacity=".65"/>' +
    '<rect x="' + (cx + 23 * s) + '" y="' + (cy - 6 * s) + '" width="' + 7 * s + '" height="' + 14 * s + '" rx="' + 3 * s + '" fill="' + c + '" opacity=".65"/>';
  return ears + head + botEyesSvg(bot, cx, cy, s);
}

// Big duelist: head, torso with chest gauge, winner throws one arm up,
// loser droops with a sweat drop, the other hand holds its opened
// sealed-bid envelope, legs on a plinth.
function botFigureSvg(bot, won, lost) {
  var c = bot.color;
  var freeArm = won
    ? '<path d="M40 84 Q18 74 14 48" stroke="' + c + '" stroke-width="11" fill="none" stroke-linecap="round"/>' +
      '<circle cx="13" cy="44" r="7.5" fill="#fffdf6" stroke="#17203a" stroke-width="2.5"/>' +
      '<path d="M4 30 l-3 -8 M14 28 l0 -9 M24 30 l4 -8" stroke="#ffb02e" stroke-width="3.5" stroke-linecap="round"/>'
    : '<path d="M40 84 Q22 96 20 116" stroke="' + c + '" stroke-width="11" fill="none" stroke-linecap="round"/>' +
      '<circle cx="20" cy="118" r="7" fill="#fffdf6" stroke="#17203a" stroke-width="2.5"/>';
  var sweat = lost
    ? '<path d="M104 22 q7 11 0 16 q-7 -5 0 -16" fill="#4dabf7" stroke="#1971c2" stroke-width="1.8"/>'
    : '';
  return '<svg class="bot-figure" viewBox="0 0 132 158" role="img" aria-label="' + esc(bot.name) + ' robot duelist">' +
    '<ellipse cx="66" cy="150" rx="46" ry="6" fill="rgba(23,32,58,.18)"/>' +
    '<rect x="48" y="122" width="13" height="24" rx="5" fill="#17203a"/><rect x="72" y="122" width="13" height="24" rx="5" fill="#17203a"/>' +
    '<rect x="42" y="143" width="24" height="7" rx="3.5" fill="' + c + '" stroke="#17203a" stroke-width="1.8"/><rect x="68" y="143" width="24" height="7" rx="3.5" fill="' + c + '" stroke="#17203a" stroke-width="1.8"/>' +
    freeArm +
    '<rect x="38" y="74" width="56" height="54" rx="14" fill="#fffdf6" stroke="#17203a" stroke-width="3"/>' +
    '<rect x="48" y="86" width="36" height="22" rx="6" fill="#17203a"/>' +
    '<rect x="52" y="98" width="5" height="7" fill="' + c + '"/><rect x="60" y="94" width="5" height="11" fill="' + c + '"/>' +
    '<rect x="68" y="90" width="5" height="15" fill="' + c + '"/><rect x="76" y="95" width="5" height="10" fill="' + c + '"/>' +
    '<circle cx="66" cy="118" r="5" fill="' + (won ? '#12b76a' : c) + '" stroke="#17203a" stroke-width="1.8"/>' +
    '<path d="M92 84 Q110 92 112 106" stroke="' + c + '" stroke-width="11" fill="none" stroke-linecap="round"/>' +
    '<g transform="rotate(-8 108 112)">' +
    '<rect x="88" y="100" width="42" height="28" rx="3" fill="#f4ecd8"/>' +
    '<path d="M88 102 L109 118 L130 102" stroke="#c9b98a" stroke-width="2.5" fill="none"/>' +
    '<path d="M88 100 L109 86 L130 100" fill="#e7dcc0" stroke="#c9b98a" stroke-width="2"/>' +
    '<circle cx="109" cy="114" r="6" fill="#c0392b"/><circle cx="109" cy="114" r="2.6" fill="#e74c3c"/>' +
    '</g>' +
    botHeadSvg(bot, 66, 42, 1.15) + sweat +
    '</svg>';
}

function botFaceSvg(bot) {
  return '<svg class="bot-face" viewBox="0 0 80 84" role="img" aria-label="' + esc(bot.name) + '">' +
    botHeadSvg(bot, 40, 44, 1.05) + '</svg>';
}

// Opened sealed envelope with the revealed bid on the letter.
function envelopeSvg(bidText, won) {
  return '<svg class="envelope" viewBox="0 0 92 66" aria-hidden="true">' +
    '<path d="M6 22 L46 4 L86 22" fill="#e7dcc0" stroke="#c9b98a" stroke-width="2"/>' +
    '<rect x="18" y="12" width="56" height="34" rx="3" fill="#fffdf4" stroke="#d8cdaa"/>' +
    '<text x="46" y="38" text-anchor="middle" font-size="21" font-weight="900" fill="#191104">' + esc(bidText) + '</text>' +
    '<rect x="4" y="24" width="84" height="38" rx="4" fill="#f4ecd8" stroke="#c9b98a" stroke-width="2"/>' +
    '<path d="M4 26 L46 50 L88 26" stroke="#c9b98a" stroke-width="2.5" fill="none"/>' +
    '<circle cx="46" cy="50" r="7" fill="' + (won ? '#27ae60' : '#c0392b') + '"/>' +
    '<text x="46" y="54.5" text-anchor="middle" font-size="10" font-weight="900" fill="#fff">' + (won ? '✓' : '✕') + '</text></svg>';
}

function crateSvg(size) {
  var pips = '';
  for (var i = 0; i < size; i++) pips += '<rect x="' + (19 + i * 13) + '" y="48" width="11" height="12" rx="2.5" fill="#ffd166" stroke="#4a2c10" stroke-width="1.5"/>';
  return '<svg class="crate" viewBox="0 0 96 72" aria-hidden="true">' +
    '<rect x="10" y="14" width="76" height="50" rx="6" fill="#8a5a2b"/>' +
    '<rect x="10" y="14" width="76" height="13" rx="6" fill="#a9713a"/>' +
    '<line x1="10" y1="40" x2="86" y2="40" stroke="#6e451f" stroke-width="3"/>' +
    '<rect x="41" y="14" width="14" height="50" fill="#6e451f" opacity=".35"/>' + pips + '</svg>';
}

function fillBotSelect(sel, value) {
  sel.innerHTML = REFERENCE_BOTS.map(function (b) {
    return '<option value="' + b.id + '"' + (b.id === value ? ' selected' : '') + '>' + esc(b.name) + '</option>';
  }).join('');
}

// Cumulative score per bot identity up to a global step (1..60).
function runningTotals(duel, step) {
  var legIdx = step <= 30 ? 0 : 1;
  var entry = duel.legs[legIdx].entries[(step - 1) % 30];
  var totals = {};
  totals[duel.bots[0]] = 0; totals[duel.bots[1]] = 0;
  if (legIdx === 1) {
    totals[duel.legs[0].seatA] += duel.legs[0].score.A;
    totals[duel.legs[0].seatB] += duel.legs[0].score.B;
  }
  totals[duel.legs[legIdx].seatA] += entry.scoreAfter.A;
  totals[duel.legs[legIdx].seatB] += entry.scoreAfter.B;
  return totals;
}

// Cumulative score series per bot identity, steps 0..60.
function cumulativeSeries(duel) {
  var series = {};
  series[duel.bots[0]] = [0]; series[duel.bots[1]] = [0];
  for (var step = 1; step <= 60; step++) {
    var t = runningTotals(duel, step);
    series[duel.bots[0]].push(t[duel.bots[0]]);
    series[duel.bots[1]].push(t[duel.bots[1]]);
  }
  return series;
}

// Two-line score race. Arena: lines run to the current step. Replay:
// full faint lines plus bold lines to the active step with a marker.
function scoreRaceSvg(duel, step, full, width, height) {
  var series = cumulativeSeries(duel);
  var a = botById(duel.bots[0]), b = botById(duel.bots[1]);
  var W = width || 1180, H = height || 64, padL = 8, padR = 40, padT = 10, padB = 14;
  var maxV = Math.max(10, duel.totals[a.id], duel.totals[b.id]);
  function X(s) { return padL + (W - padL - padR) * s / 60; }
  function Y(v) { return H - padB - (H - padT - padB) * v / maxV; }
  function line(bot, upto, width, opacity) {
    var pts = [];
    for (var s = 0; s <= upto; s++) pts.push(X(s).toFixed(1) + ',' + Y(series[bot.id][s]).toFixed(1));
    return '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + bot.color +
      '" stroke-width="' + width + '" opacity="' + opacity + '" stroke-linejoin="round"/>';
  }
  function area(bot, upto) {
    var pts = [X(0).toFixed(1) + ',' + Y(0).toFixed(1)];
    for (var s = 0; s <= upto; s++) pts.push(X(s).toFixed(1) + ',' + Y(series[bot.id][s]).toFixed(1));
    pts.push(X(upto).toFixed(1) + ',' + Y(0).toFixed(1));
    return '<polygon points="' + pts.join(' ') + '" fill="' + bot.color + '" opacity="0.16"/>';
  }
  var totals = runningTotals(duel, step);
  var legSplit = '<line x1="' + X(30) + '" y1="' + padT + '" x2="' + X(30) + '" y2="' + (H - padB) +
    '" stroke="#b8a878" stroke-dasharray="3 4"/><text x="' + (X(30) + 4) + '" y="' + (H - 3) +
    '" font-size="10" fill="#8a7a52">leg 2 · seats swap</text>';
  var marker = '<line x1="' + X(step) + '" y1="' + padT + '" x2="' + X(step) + '" y2="' + (H - padB) + '" stroke="#17203a" stroke-width="1.5" opacity=".55"/>' +
    [a, b].map(function (bot) {
      return '<circle cx="' + X(step) + '" cy="' + Y(series[bot.id][step]) + '" r="4.5" fill="' + bot.color + '" stroke="#17203a" stroke-width="2"/>';
    }).join('');
  var lx = step > 44 ? X(step) - 9 : X(step) + 9;
  var anchor = step > 44 ? ' text-anchor="end"' : '';
  var labels = [a, b].map(function (bot) {
    var y = Math.max(13, Math.min(H - 4, Y(series[bot.id][step]) + 4));
    return '<text x="' + lx + '" y="' + y + '"' + anchor + ' font-size="15" font-weight="900" fill="' + bot.color + '">' +
      esc(bot.name) + ' ' + totals[bot.id] + '</text>';
  }).join('');
  if (Math.abs(Y(series[a.id][step]) - Y(series[b.id][step])) < 15) {
    labels = '<text x="' + lx + '" y="' + Math.max(12, Y(series[a.id][step]) - 6) + '"' + anchor + ' font-size="15" font-weight="900" fill="' + a.color + '" stroke="#fffdf6" stroke-width="3.5" paint-order="stroke">' + esc(a.name) + ' ' + totals[a.id] + '</text>' +
      '<text x="' + lx + '" y="' + Math.min(H - 2, Y(series[b.id][step]) + 17) + '"' + anchor + ' font-size="15" font-weight="900" fill="' + b.color + '" stroke="#fffdf6" stroke-width="3.5" paint-order="stroke">' + esc(b.name) + ' ' + totals[b.id] + '</text>';
  }
  return '<svg class="race" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="Cumulative score race">' +
    legSplit + area(a, step) + area(b, step) +
    (full ? line(a, 60, 2, 0.3) + line(b, 60, 2, 0.3) : '') +
    line(a, step, 3.4, 1) + line(b, step, 3.4, 1) + marker + labels + '</svg>';
}

// Bid ladder: cost floor .. ceiling scale, valid zone shaded, both bid
// markers (A above, B below), winner ringed. Lowest valid bid wins.
function bidLadderHtml(entry, botA, botB) {
  var lo = entry.cost, hi = Math.max(entry.ceiling, entry.cost + 1);
  function pct(v) { return Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)); }
  function marker(side, bot, seat, above) {
    if (side.bid === null) {
      return '<span class="ladder-pass ' + (above ? 'above' : 'below') + '" style="--bot:' + bot.color + '">' +
        seat + ' PASS</span>';
    }
    var won = entry.winnerSeat === seat;
    return '<span class="ladder-marker ' + (above ? 'above' : 'below') + (won ? ' won' : '') +
      '" style="left:' + pct(side.bid) + '%;--bot:' + bot.color + '">' +
      '<b>' + seat + ' ' + side.bid + '</b><i>' + (above ? '▼' : '▲') + '</i></span>';
  }
  var validFrom = pct(entry.cost + 1);
  return '<div class="ladder">' +
    '<div class="ladder-title">BID LADDER · lowest valid bid wins</div>' +
    '<div class="ladder-track">' +
    '<span class="ladder-invalid" style="width:' + validFrom + '%"></span>' +
    '<span class="ladder-valid" style="left:' + validFrom + '%;width:' + (100 - validFrom) + '%"></span>' +
    marker(entry.seatA, botA, 'A', true) + marker(entry.seatB, botB, 'B', false) +
    '</div>' +
    '<div class="ladder-axis"><span>cost floor <b>' + entry.cost + '</b></span>' +
    '<span class="ladder-zone">valid zone <b>' + (entry.cost + 1) + '–' + entry.ceiling + '</b></span>' +
    '<span>ceiling <b>' + entry.ceiling + '</b></span></div></div>';
}

function bidNote(side, order) {
  if (side.valid) return 'valid · profit +' + (side.bid - order.cost);
  return side.reason;
}

function botCardHtml(bot, seat, entry, runningScore) {
  var side = seat === 'A' ? entry.seatA : entry.seatB;
  var won = entry.winnerSeat === seat;
  var cap = entry.capacityAfter[seat];
  var pips = '';
  for (var i = 0; i < 24; i++) pips += '<i class="' + (i < cap ? 'on' : '') + '"></i>';
  var confetti = '';
  if (won) {
    var cols = ['#ffb02e', '#ff5d8f', '#2fd4c4', '#39c2ff', '#9be15d'];
    confetti = '<div class="confetti" aria-hidden="true">';
    for (var k = 0; k < 12; k++) {
      confetti += '<i style="left:' + ((k * 61) % 94 + 2) + '%;top:' + ((k * 37) % 34 + 58) +
        '%;background:' + cols[k % 5] + ';transform:rotate(' + ((k * 47) % 80 - 40) + 'deg)"></i>';
    }
    confetti += '</div>';
  }
  return '<div class="bot-card' + (won ? ' winner' : entry.winnerSeat ? ' loser' : '') + '" style="--bot:' + bot.color + '">' +
    confetti +
    (won ? '<div class="win-stamp">WINS +' + entry.profit + '</div>' : '') +
    '<div class="seat">SEAT ' + seat + (seat === 'A' ? ' · tie priority' : '') + '</div>' +
    '<div class="bot-head"><div><div class="bot-name">' + esc(bot.name) + '</div>' +
    '<div class="bot-tag">' + esc(bot.tagline) + '</div></div>' +
    '<div class="bot-score"><span class="num">' + runningScore + '</span><span class="lbl">RUNNING<br>SCORE</span></div></div>' +
    '<div class="bot-body">' + botFigureSvg(bot, won, !!entry.winnerSeat && !won) +
    '<div class="bot-side">' +
    '<div class="cap-label"><span>CAPACITY (LEG ' + entry.leg + ')</span><span>' + cap + ' / 24</span></div>' +
    '<div class="cap-pips">' + pips + '</div>' +
    '<div class="bid-card' + (won ? ' win' : '') + '">' + envelopeSvg(side.bid === null ? 'PASS' : String(side.bid), won) +
    '<div class="bid-text"><div class="bid-lbl">SEALED → REVEALED</div>' +
    '<div class="bid-num">' + (side.bid === null ? 'PASS' : side.bid) + '</div>' +
    '<div class="bid-note">' + esc(bidNote(side, entry)) + '</div></div></div>' +
    '</div></div></div>';
}

function stageHtml(duel, step, timelineClick, showRace) {
  var legIdx = step <= 30 ? 0 : 1;
  var leg = duel.legs[legIdx];
  var entry = leg.entries[(step - 1) % 30];
  var botA = botById(leg.seatA), botB = botById(leg.seatB);
  var totals = runningTotals(duel, step);
  var verdict = entry.winnerSeat
    ? '<div class="verdict">' + esc(botById(entry.winnerBot).name) + ' wins · <span class="profit">+' + entry.profit + ' profit</span></div>'
    : '<div class="verdict none">NO WINNER — no valid bid</div>';
  var pips = leg.entries.map(function (en, i) {
    var globalStep = legIdx * 30 + i + 1;
    var cls = globalStep < step ? 'done' : globalStep === step ? 'done current' : '';
    var bg = globalStep <= step
      ? (en.winnerBot ? botById(en.winnerBot).color : '#c9ced6')
      : '#efe6cf';
    return '<button class="' + cls + '" data-step="' + globalStep + '" title="Order ' + en.index +
      '" style="background:' + bg + '">' + en.index + '</button>';
  }).join('');
  return '<div class="stage">' +
    botCardHtml(botA, 'A', entry, totals[botA.id]) +
    '<div class="order-card">' +
    '<div class="order-kicker">LEG ' + entry.leg + ' · ORDER ' + entry.index + ' / 30</div>' +
    '<div class="order-top">' + crateSvg(entry.size) +
    '<div><div class="order-size">size ' + entry.size + (entry.size === 1 ? ' unit' : ' units') + '</div>' +
    '<div class="order-sub">delivery order · sealed bids opened</div></div></div>' +
    '<div class="order-facts">' +
    '<span class="fact">ceiling <b>' + entry.ceiling + '</b></span>' +
    '<span class="fact">cost 3×' + entry.size + ' = <b>' + entry.cost + '</b></span>' +
    '<span class="fact">valid bid <b>' + (entry.cost + 1) + '–' + entry.ceiling + '</b></span>' +
    '</div>' +
    bidLadderHtml(entry, botA, botB) + verdict +
    '<div class="why-line">' + esc(entry.why) + '</div>' +
    '</div>' +
    botCardHtml(botB, 'B', entry, totals[botB.id]) +
    '</div>' +
    (showRace ? '<div class="race-strip"><span class="race-title">SCORE RACE · cumulative profit, step ' + step + ' / 60</span>' +
      scoreRaceSvg(duel, step, false) + '</div>' : '') +
    '<div class="timeline" data-timeline="' + timelineClick + '">' + pips + '</div>' +
    '<div class="timeline-legend"><span><i style="background:' + botA.color + '"></i>' + esc(botA.name) + ' won</span>' +
    '<span><i style="background:' + botB.color + '"></i>' + esc(botB.name) + ' won</span>' +
    '<span><i style="background:#c9ced6"></i>no winner</span>' +
    '<span>Leg ' + entry.leg + ' of 2 · seats swap in leg 2 · capacity resets to 24</span></div>';
}

function logRowHtml(entry) {
  var win = entry.winnerBot ? botById(entry.winnerBot).name : 'nobody';
  return '<div class="log-row"><span>Leg ' + entry.leg + ' · #' + entry.index + '</span>' +
    '<span>size <b>' + entry.size + '</b> · ceiling <b>' + entry.ceiling + '</b> · bids <b>' +
    (entry.seatA.bid === null ? 'pass' : entry.seatA.bid) + '</b> vs <b>' +
    (entry.seatB.bid === null ? 'pass' : entry.seatB.bid) + '</b> → <b>' + esc(win) + '</b></span>' +
    '<span class="lp">' + (entry.profit ? '+' + entry.profit : '—') + '</span></div>';
}

/* ---------------- Arena ---------------- */
var arena = { duel: null, step: 47, timer: null };

function setChip(duel) {
  $('chip-seed').textContent = duel.seed;
  $('chip-hash').textContent = duel.hash;
}

// Giant match banner: who vs who, the running score race, DEAD HEAT /
// leader state, and the seed + duel-log hash in thumbnail-readable type.
function matchBannerHtml(duel, step) {
  var legIdx = step <= 30 ? 0 : 1;
  var leg = duel.legs[legIdx];
  var botA = botById(leg.seatA), botB = botById(leg.seatB);
  var totals = runningTotals(duel, step);
  var sa = totals[botA.id], sb = totals[botB.id];
  var state = sa === sb
    ? '<span class="mb-state">DEAD HEAT</span>'
    : '<span class="mb-state lead">' + esc((sa > sb ? botA : botB).name) + ' LEADS BY ' + Math.abs(sa - sb) + '</span>';
  function side(bot, seat, score, right) {
    var face = '<svg class="mb-face" viewBox="0 0 80 84" aria-hidden="true">' + botHeadSvg(bot, 40, 44, 1.05) + '</svg>';
    var name = '<div><div class="mb-seat">SEAT ' + seat + (seat === 'A' ? ' · TIE PRIORITY' : '') + '</div>' +
      '<div class="mb-name">' + esc(bot.name) + '</div></div>';
    var num = '<div class="mb-score">' + score + '</div>';
    return '<div class="mb-side' + (right ? ' right' : '') + '" style="--bot:' + bot.color + '">' +
      (right ? num + name + face : face + name + num) + '</div>';
  }
  return '<div class="match-banner">' + side(botA, 'A', sa, false) +
    '<div class="mb-mid">' + state +
    '<div class="mb-seedhash">SEED <b>' + duel.seed + '</b> · HASH <b class="hh">' + duel.hash + '</b></div></div>' +
    side(botB, 'B', sb, true) + '</div>';
}

function renderArenaDuel() {
  var duel = arena.duel, step = arena.step;
  $('arena-banner').innerHTML = matchBannerHtml(duel, step);
  $('arena-stage').innerHTML = stageHtml(duel, step, 'arena', true);
  var legIdx = step <= 30 ? 0 : 1;
  $('arena-position').textContent = 'Leg ' + (legIdx + 1) + ' · order ' + ((step - 1) % 30 + 1) + ' / 30' +
    (step === 60 ? ' · final: ' + duel.totals[duel.bots[0]] + '–' + duel.totals[duel.bots[1]] +
      (duel.draw ? ' · DRAW' : ' · ' + botById(duel.winner).name + ' wins the duel') : '');
  var rows = [];
  for (var s = Math.max(1, step - 3); s <= step; s++) {
    rows.push(logRowHtml(duel.legs[s <= 30 ? 0 : 1].entries[(s - 1) % 30]));
  }
  $('arena-log').innerHTML = rows.join('');
  $('arena-log-note').textContent = '· seed ' + duel.seed + ' · hash ' + duel.hash;
  setChip(duel);
  bindTimeline('arena', function (s) { arena.step = s; renderArenaDuel(); });
}

function newArenaDuel(step) {
  arena.duel = E.runDuel(Number($('arena-seed').value), botById($('arena-a').value), botById($('arena-b').value));
  arena.step = step || 1;
  stopPlay();
  renderArenaDuel();
}

function stopPlay() {
  if (arena.timer) { clearInterval(arena.timer); arena.timer = null; $('arena-play').textContent = '▶ Play'; }
}

/* ---------------- Replay ---------------- */
var replay = { duel: null, step: 56 };

// The three orders with the largest score swing (winner's profit moves the
// gap by that much). Clicking one jumps the replay to that step.
function turningPoints(duel) {
  var all = [];
  duel.legs.forEach(function (leg, li) {
    leg.entries.forEach(function (en, i) {
      if (en.profit > 0) all.push({ step: li * 30 + i + 1, entry: en });
    });
  });
  return all.sort(function (x, y) { return y.entry.profit - x.entry.profit || x.step - y.step; }).slice(0, 3);
}

function renderReplayStep() {
  var duel = replay.duel, step = replay.step;
  $('replay-seed').textContent = duel.seed;
  $('replay-hash').textContent = duel.hash;
  $('replay-verdict').innerHTML = esc(botById(duel.bots[0]).name) + ' <b>' + duel.totals[duel.bots[0]] +
    '</b> — <b>' + duel.totals[duel.bots[1]] + '</b> ' + esc(botById(duel.bots[1]).name) +
    (duel.draw ? ' · DRAW' : ' · ' + esc(botById(duel.winner).name) + ' wins');
  $('replay-stage').innerHTML = stageHtml(duel, step, 'replay', false);
  var entry = duel.legs[step <= 30 ? 0 : 1].entries[(step - 1) % 30];
  $('replay-position').textContent = 'Step ' + step + ' / 60 · leg ' + entry.leg + ' order ' + entry.index;
  $('replay-slider').value = step;
  $('replay-why').innerHTML = '<div class="why-main">' + esc(entry.why) + '</div>' +
    '<div class="why-sub">Seat A (' + esc(botById(entry.seatA.bot).name) + '): ' + esc(entry.seatA.reason) +
    ' · Seat B (' + esc(botById(entry.seatB.bot).name) + '): ' + esc(entry.seatB.reason) +
    ' · capacity after: A ' + entry.capacityAfter.A + ', B ' + entry.capacityAfter.B +
    ' · replaying seed ' + duel.seed + ' always reproduces hash ' + duel.hash + '.</div>';
  $('replay-turning').innerHTML = turningPoints(duel).map(function (tp) {
    var en = tp.entry;
    return '<button class="turning' + (tp.step === step ? ' active' : '') + '" data-turning="' + tp.step + '">' +
      '<span class="tp-swing">+' + en.profit + '</span><span>Leg ' + en.leg + ' #' + en.index + ' · ' +
      esc(botById(en.winnerBot).name) + ' bid ' + (en.winnerSeat === 'A' ? en.seatA.bid : en.seatB.bid) +
      ' vs ' + (en.winnerSeat === 'A' ? (en.seatB.bid === null ? 'pass' : en.seatB.bid) : (en.seatA.bid === null ? 'pass' : en.seatA.bid)) +
      '<br><small>swing ' + en.profit + ' · step ' + tp.step + ' / 60 — click to jump</small></span></button>';
  }).join('');
  document.querySelectorAll('[data-turning]').forEach(function (btn) {
    btn.addEventListener('click', function () { replay.step = Number(btn.dataset.turning); renderReplayStep(); });
  });
  $('replay-curve').innerHTML = scoreRaceSvg(duel, step, true, 540, 118);
  setChip(duel);
  bindTimeline('replay', function (s) { replay.step = s; renderReplayStep(); });
}

function openReplay(step) {
  replay.duel = E.runDuel(Number($('replay-seed-input').value), botById($('replay-a').value), botById($('replay-b').value));
  replay.step = step || 1;
  renderReplayStep();
}

/* ---------------- Leaderboard: 8 bots, 28 pairings x 2 = 56 duels ---------------- */
function runRoundRobinLeaderboard() {
  var base = Number($('league-seed').value) || 0;
  var table = {};
  REFERENCE_BOTS.forEach(function (b) {
    table[b.id] = { bot: b, p: 0, w: 0, d: 0, l: 0, pts: 0, score: 0, ordersWon: 0, ordersPlayed: 0, winMargin: 0 };
  });
  var matrix = {};
  var pair = 0;
  for (var i = 0; i < REFERENCE_BOTS.length; i++) {
    for (var j = i + 1; j < REFERENCE_BOTS.length; j++) {
      var a = REFERENCE_BOTS[i], b = REFERENCE_BOTS[j];
      // Each pair, both seat orders: duel(a,b) and duel(b,a).
      [E.runDuel(base + pair * 37, a, b), E.runDuel(base + pair * 37 + 5000, b, a)].forEach(function (duel) {
        [a, b].forEach(function (bot) {
          var row = table[bot.id];
          row.p++; row.score += duel.totals[bot.id];
          if (duel.draw) { row.d++; row.pts += 1; }
          else if (duel.winner === bot.id) { row.w++; row.pts += 3; }
          else row.l++;
        });
        duel.legs.forEach(function (leg) {
          leg.entries.forEach(function (en) {
            table[a.id].ordersPlayed++; table[b.id].ordersPlayed++;
            if (en.winnerBot) { table[en.winnerBot].ordersWon++; table[en.winnerBot].winMargin += en.profit; }
          });
        });
        matrix[a.id + '>' + b.id] = (matrix[a.id + '>' + b.id] || 0) + (duel.draw ? 1 : duel.winner === a.id ? 3 : 0);
        matrix[b.id + '>' + a.id] = (matrix[b.id + '>' + a.id] || 0) + (duel.draw ? 1 : duel.winner === b.id ? 3 : 0);
      });
      pair++;
    }
  }
  var rows = Object.keys(table).map(function (k) { return table[k]; })
    .sort(function (x, y) { return y.pts - x.pts || (y.score / y.p) - (x.score / x.p); });
  var maxPts = Math.max.apply(null, rows.map(function (r) { return r.pts; }).concat([1]));
  leagueRows = rows;
  // Podium: champion centre and tallest, silver left, bronze right.
  var podiumOrder = [rows[1], rows[0], rows[2]];
  var medals = ['silver', 'gold', 'bronze'];
  var places = [2, 1, 3];
  $('league-podium').innerHTML = '<div class="podium">' + podiumOrder.map(function (r, i) {
    if (!r) return '<div></div>';
    return '<div class="podium-card' + (places[i] === 1 ? ' first' : '') + '" style="--bot:' + r.bot.color + '">' +
      '<span class="medal ' + medals[i] + '">' + places[i] + '</span>' +
      botFigureSvg(r.bot, places[i] === 1, false) +
      '<div><div class="podium-name">' + esc(r.bot.name) + (places[i] === 1 ? ' ♛' : '') + '</div>' +
      '<div class="podium-tag">' + esc(r.bot.tagline) + '</div>' +
      '<div class="podium-stats">' + r.w + 'W · ' + r.d + 'D · ' + r.l + 'L · avg ' + (r.score / r.p).toFixed(1) + '</div></div>' +
      '<div class="podium-pts"><div class="n">' + r.pts + '</div><div class="l">POINTS</div></div></div>';
  }).join('') + '</div>';
  $('league-table').innerHTML = '<table><tr><th>#</th><th>BOT</th><th>P</th><th>W</th><th>D</th><th>L</th><th>WIN %</th><th>PTS</th><th>AVG SCORE</th><th>PROFIT / ORDER</th></tr>' +
    rows.map(function (r, idx) {
      return '<tr class="' + (idx === 0 ? 'champion' : '') + '"><td>' + (idx + 1) + '</td>' +
        '<td><span class="dot" style="background:' + r.bot.color + '"></span><b>' + esc(r.bot.name) + '</b></td>' +
        '<td>' + r.p + '</td><td>' + r.w + '</td><td>' + r.d + '</td><td>' + r.l + '</td>' +
        '<td>' + Math.round(r.w / r.p * 100) + '%</td>' +
        '<td class="pts-cell"><span class="pts">' + r.pts + '</span><span class="pts-bar"><i style="width:' +
        Math.round(r.pts / maxPts * 100) + '%;background:' + r.bot.color + '"></i></span></td>' +
        '<td>' + (r.score / r.p).toFixed(1) + '</td><td>' + (r.score / (r.p * 60)).toFixed(2) + '</td></tr>';
    }).join('') + '</table>';
  $('league-matrix').innerHTML = '<table class="matrix"><tr><th></th>' +
    REFERENCE_BOTS.map(function (b) { return '<th title="' + esc(b.name) + '">' + SHORT_NAME[b.id] + '</th>'; }).join('') + '</tr>' +
    REFERENCE_BOTS.map(function (a) {
      return '<tr><th><span class="dot" style="background:' + a.color + '"></span>' + esc(a.name) + '</th>' +
        REFERENCE_BOTS.map(function (b) {
          if (a.id === b.id) return '<td class="self">—</td>';
          var v = matrix[a.id + '>' + b.id] || 0;
          return '<td class="' + (v >= 6 ? 'm6' : v >= 3 ? 'm3' : v > 0 ? 'm1' : 'm0') + '">' + v + '</td>';
        }).join('') + '</tr>';
    }).join('') + '</table>';
  $('bot-cards').innerHTML = rows.map(function (r, idx) {
    var b = r.bot;
    var orderWinPct = r.ordersPlayed ? Math.round(r.ordersWon / r.ordersPlayed * 100) : 0;
    var avgMargin = r.ordersWon ? (r.winMargin / r.ordersWon).toFixed(1) : '0.0';
    return '<div class="mini-card" style="--bot:' + b.color + '">' + botFaceSvg(b) +
      '<div><div class="mn">#' + (idx + 1) + ' ' + esc(b.name) + '</div>' +
      '<div class="mt">wins ' + orderWinPct + '% of orders · avg margin +' + avgMargin + '</div></div></div>';
  }).join('');
}

var leagueRows = [];

// Leaderboard as CSV: rank, bot, record, points and per-order stats.
function exportLeaderboardCsv() {
  var lines = ['rank,bot,played,won,drawn,lost,win_pct,points,avg_score,profit_per_order,orders_won_pct,avg_win_margin'];
  leagueRows.forEach(function (r, idx) {
    lines.push([idx + 1, r.bot.name, r.p, r.w, r.d, r.l, Math.round(r.w / r.p * 100), r.pts,
      (r.score / r.p).toFixed(1), (r.score / (r.p * 60)).toFixed(2),
      r.ordersPlayed ? Math.round(r.ordersWon / r.ordersPlayed * 100) : 0,
      r.ordersWon ? (r.winMargin / r.ordersWon).toFixed(1) : '0.0'].join(','));
  });
  var blob = new Blob([lines.join('\n')], { type: 'text/csv' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'botarena-leaderboard-seed-' + ($('league-seed').value || '0') + '.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ---------------- Compare ---------------- */
function compareBotVersions() {
  var x = botById($('compare-x').value), y = botById($('compare-y').value);
  var opps = [$('compare-o1').value, $('compare-o2').value, $('compare-o3').value].map(botById);
  var base = Number($('compare-seed').value) || 0;
  var changed = [];
  var totalX = 0, totalY = 0;
  var deltas = [];
  var rows = opps.map(function (opp, i) {
    var seed = base + i * 1000; // identical seed for X and Y
    var dx = E.runDuel(seed, x, opp);
    var dy = E.runDuel(seed, y, opp);
    totalX += dx.totals[x.id]; totalY += dy.totals[y.id];
    for (var leg = 0; leg < 2; leg++) {
      for (var k = 0; k < 30; k++) {
        var ex = dx.legs[leg].entries[k], ey = dy.legs[leg].entries[k];
        var catX = ex.winnerBot === x.id ? 'version' : ex.winnerBot ? 'opp' : 'none';
        var catY = ey.winnerBot === y.id ? 'version' : ey.winnerBot ? 'opp' : 'none';
        var bidX = leg === 0 ? ex.seatA.bid : ex.seatB.bid;
        var bidY = leg === 0 ? ey.seatA.bid : ey.seatB.bid;
        if (catX !== catY || ex.profit !== ey.profit || bidX !== bidY) {
          changed.push({ opp: opp, seed: seed, leg: leg + 1, index: k + 1, ex: ex, ey: ey, bidX: bidX, bidY: bidY, catX: catX, catY: catY });
        }
      }
    }
    var delta = dy.totals[y.id] - dx.totals[x.id];
    deltas.push({ label: 'vs ' + opp.name, delta: delta, color: opp.color });
    return '<tr><td><span class="dot" style="background:' + opp.color + '"></span><b>' + esc(opp.name) + '</b><br><small>seed ' + seed + '</small></td>' +
      '<td>' + dx.totals[x.id] + ' <small>(' + (dx.draw ? 'draw' : dx.winner === x.id ? 'win' : 'loss') + ')</small></td>' +
      '<td>' + dy.totals[y.id] + ' <small>(' + (dy.draw ? 'draw' : dy.winner === y.id ? 'win' : 'loss') + ')</small></td>' +
      '<td class="' + (delta > 0 ? 'delta-pos' : delta < 0 ? 'delta-neg' : '') + '">' + (delta > 0 ? '+' : '') + delta + '</td></tr>';
  }).join('');
  var totalDelta = totalY - totalX;
  deltas.push({ label: 'TOTAL', delta: totalDelta, color: '#ffb02e' });
  var flips = changed.filter(function (c) { return c.catX !== c.catY; }).length;
  function cvSide(bot, total, right) {
    var face = '<svg class="cv-face" viewBox="0 0 80 84" aria-hidden="true">' + botHeadSvg(bot, 40, 44, 1.05) + '</svg>';
    var name = '<div><div class="cv-name">' + esc(bot.name) + '</div>' +
      '<div class="cv-total">total <b>' + total + '</b> vs same 3 opponents</div></div>';
    return '<div class="cv-side' + (right ? ' right' : '') + '">' + (right ? name + face : face + name) + '</div>';
  }
  $('compare-verdict').innerHTML = '<div class="compare-verdict">' + cvSide(x, totalX, false) +
    '<div class="cv-mid"><div class="cv-delta' + (totalDelta < 0 ? ' neg' : '') + '">' +
    (totalDelta > 0 ? '+' : '') + totalDelta + '</div>' +
    '<div class="cv-sub">' + esc(y.name) + ' vs ' + esc(x.name) + ' · same seeds · ' +
    changed.length + '/180 orders changed · ' + flips + ' flipped winner</div></div>' +
    cvSide(y, totalY, true) + '</div>';
  $('compare-table').innerHTML = '<table><tr><th>OPPONENT</th><th>' + esc(x.name) + '</th><th>' + esc(y.name) + '</th><th>Δ Y−X</th></tr>' +
    rows + '<tr class="champion"><td><b>TOTAL (3 duels)</b></td><td><b>' + totalX + '</b></td><td><b>' + totalY + '</b></td>' +
    '<td class="' + (totalDelta > 0 ? 'delta-pos' : totalDelta < 0 ? 'delta-neg' : '') + '">' + (totalDelta > 0 ? '+' : '') + totalDelta + '</td></tr></table>' +
    '<p class="dev-note">' + esc(y.name) + ' vs ' + esc(x.name) + ' against the same three opponents on the same seeds: ' +
    changed.length + ' of 180 orders changed result, bid or profit.</p>';
  var maxAbs = Math.max.apply(null, deltas.map(function (d) { return Math.abs(d.delta); }).concat([1]));
  $('compare-chart').innerHTML = '<div class="delta-chart">' + deltas.map(function (d) {
    var w = Math.abs(d.delta) / maxAbs * 50;
    var bar = d.delta >= 0
      ? '<span class="dc-bar pos" style="left:50%;width:' + w + '%;background:' + d.color + '"></span>'
      : '<span class="dc-bar neg" style="left:' + (50 - w) + '%;width:' + w + '%;background:' + d.color + '"></span>';
    return '<div class="dc-row"><span class="dc-label">' + esc(d.label) + '</span>' +
      '<span class="dc-track"><span class="dc-zero"></span>' + bar + '</span>' +
      '<span class="dc-val ' + (d.delta > 0 ? 'delta-pos' : d.delta < 0 ? 'delta-neg' : '') + '">' +
      (d.delta > 0 ? '+' : '') + d.delta + '</span></div>';
  }).join('') + '<div class="dc-axis"><span>◀ ' + esc(x.name) + ' better</span><span>Δ score Y−X</span><span>' + esc(y.name) + ' better ▶</span></div></div>';
  function sideText(cat, entry, bid, versionName, oppName) {
    var who = cat === 'version' ? versionName : cat === 'opp' ? oppName : 'nobody';
    return 'bid <b>' + (bid === null ? 'pass' : bid) + '</b> → ' + esc(who) + (entry.profit ? ' +' + entry.profit : '');
  }
  $('compare-changed').innerHTML = '<div class="scroll-box">' + (changed.length ? changed.map(function (c) {
    return '<div class="changed-row' + (c.catX !== c.catY ? ' flip' : '') + '"><span>vs ' + esc(c.opp.name) + '<br>L' + c.leg + ' #' + c.index + '</span>' +
      '<span>' + esc(x.name) + ': ' + sideText(c.catX, c.ex, c.bidX, x.name, c.opp.name) + '</span>' +
      '<span>' + esc(y.name) + ': ' + sideText(c.catY, c.ey, c.bidY, y.name, c.opp.name) + '</span></div>';
  }).join('') : '<p class="dev-note">No order changed.</p>') + '</div>' +
    '<p class="dev-note">' + changed.length + ' changed orders listed in full — scroll to read every one.</p>';
}

/* ---------------- Developer ---------------- */
function exportDuelLog() {
  $('dev-json').value = E.exportDuelLogJson(arena.duel);
  $('dev-message').textContent = 'Exported seed ' + arena.duel.seed + ' · hash ' + arena.duel.hash +
    ' · ' + arena.duel.bots.join(' vs ') + '. Import re-runs the duel and verifies the hash.';
}
function importDuelLog() {
  try {
    var duel = E.importDuelLogJson($('dev-json').value, botById);
    arena.duel = duel; arena.step = 60; stopPlay();
    $('arena-a').value = duel.bots[0]; $('arena-b').value = duel.bots[1]; $('arena-seed').value = duel.seed;
    replay.duel = duel; replay.step = 60;
    $('replay-a').value = duel.bots[0]; $('replay-b').value = duel.bots[1]; $('replay-seed-input').value = duel.seed;
    renderArenaDuel(); renderReplayStep();
    $('dev-message').textContent = 'Import OK: re-run reproduces hash ' + duel.hash + ' exactly. Loaded into Arena + Replay.';
  } catch (err) {
    $('dev-message').textContent = 'Import failed: ' + err.message;
  }
}

/* ---------------- wiring ---------------- */
function bindTimeline(which, go) {
  var box = document.querySelector('[data-timeline="' + which + '"]');
  if (!box) return;
  box.querySelectorAll('button').forEach(function (btn) {
    btn.addEventListener('click', function () { go(Number(btn.dataset.step)); });
  });
}

function showScreen(name) {
  document.querySelectorAll('.screen').forEach(function (s) { s.classList.remove('active'); });
  document.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('active', t.dataset.screen === name); });
  $('screen-' + name).classList.add('active');
  if (name === 'replay' && replay.duel) setChip(replay.duel);
  else if (arena.duel) setChip(arena.duel);
}

function init() {
  var params = new URLSearchParams(location.hash.replace(/^#/, ''));
  // Cover staging: Marge vs Taktik v2, seed 202, step 47 — running score
  // 140-140 DEAD HEAT, bids 21 vs 20 for a size-2 ceiling-28 order,
  // Marge wins it for +14, hash 7a07340f.
  fillBotSelect($('arena-a'), params.get('a') || 'marge');
  fillBotSelect($('arena-b'), params.get('b') || 'taktik2');
  // Replay staging: Taktik v2 vs Taktik v1, seed 6397, step 56 — equal
  // bids 21 = 21, tie goes to Seat A, +18 profit.
  var replayFromArena = params.get('screen') === 'replay' && !params.get('ra') && params.get('a');
  fillBotSelect($('replay-a'), params.get('ra') || (replayFromArena ? params.get('a') : 'taktik2'));
  fillBotSelect($('replay-b'), params.get('rb') || (replayFromArena ? params.get('b') : 'taktik1'));
  fillBotSelect($('compare-x'), params.get('x') || 'taktik1');
  fillBotSelect($('compare-y'), params.get('y') || 'taktik2');
  fillBotSelect($('compare-o1'), params.get('o1') || 'marge');
  fillBotSelect($('compare-o2'), params.get('o2') || 'verbot');
  fillBotSelect($('compare-o3'), params.get('o3') || 'eva');
  if (params.get('seed')) $('arena-seed').value = params.get('seed');
  if (params.get('rseed')) $('replay-seed-input').value = params.get('rseed');
  else if (replayFromArena && params.get('seed')) $('replay-seed-input').value = params.get('seed');
  if (params.get('compare')) $('compare-seed').value = params.get('compare');
  if (params.get('league')) $('league-seed').value = params.get('league');

  document.querySelectorAll('.tab').forEach(function (t) {
    t.addEventListener('click', function () { showScreen(t.dataset.screen); });
  });
  $('arena-new').addEventListener('click', function () { newArenaDuel(1); });
  $('arena-fwd').addEventListener('click', function () { stopPlay(); arena.step = Math.min(60, arena.step + 1); renderArenaDuel(); });
  $('arena-back').addEventListener('click', function () { stopPlay(); arena.step = Math.max(1, arena.step - 1); renderArenaDuel(); });
  $('arena-play').addEventListener('click', function () {
    if (arena.timer) { stopPlay(); return; }
    if (arena.step >= 60) arena.step = 1;
    $('arena-play').textContent = '⏸ Pause';
    arena.timer = setInterval(function () {
      if (arena.step >= 60) { stopPlay(); return; }
      arena.step++; renderArenaDuel();
    }, 900);
  });
  $('strip-export').addEventListener('click', function () { showScreen('developer'); exportDuelLog(); });
  $('strip-open-dev').addEventListener('click', function () { showScreen('developer'); });
  $('replay-open').addEventListener('click', function () { openReplay(1); });
  $('replay-fwd').addEventListener('click', function () { replay.step = Math.min(60, replay.step + 1); renderReplayStep(); });
  $('replay-back').addEventListener('click', function () { replay.step = Math.max(1, replay.step - 1); renderReplayStep(); });
  $('replay-slider').addEventListener('input', function () { replay.step = Number(this.value); renderReplayStep(); });
  $('league-run').addEventListener('click', runRoundRobinLeaderboard);
  $('league-csv').addEventListener('click', exportLeaderboardCsv);
  $('compare-run').addEventListener('click', compareBotVersions);
  // Keyboard: arrows step the active duel, space plays/pauses the arena,
  // 1-5 switch screens. Ignored while typing in a form field.
  document.addEventListener('keydown', function (ev) {
    var tag = (ev.target && ev.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    var active = document.querySelector('.screen.active');
    var screen = active ? active.id.replace('screen-', '') : 'arena';
    if (ev.key >= '1' && ev.key <= '5') {
      showScreen(['arena', 'replay', 'leaderboard', 'compare', 'developer'][Number(ev.key) - 1]);
    } else if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
      var d = ev.key === 'ArrowRight' ? 1 : -1;
      if (screen === 'replay') { replay.step = Math.min(60, Math.max(1, replay.step + d)); renderReplayStep(); }
      else if (screen === 'arena') { stopPlay(); arena.step = Math.min(60, Math.max(1, arena.step + d)); renderArenaDuel(); }
      ev.preventDefault();
    } else if (ev.key === ' ' && screen === 'arena') {
      $('arena-play').click();
      ev.preventDefault();
    }
  });
  $('dev-export').addEventListener('click', exportDuelLog);
  $('dev-import').addEventListener('click', importDuelLog);
  $('dev-copy').addEventListener('click', function () {
    $('dev-json').select();
    if (navigator.clipboard) navigator.clipboard.writeText($('dev-json').value);
    $('dev-message').textContent = 'Copied duel JSON to clipboard.';
  });
  $('dev-download').addEventListener('click', function () {
    if (!$('dev-json').value) exportDuelLog();
    var blob = new Blob([$('dev-json').value], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'botarena-duel-seed-' + arena.duel.seed + '-' + arena.duel.hash + '.json';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  var startStep = Math.min(60, Math.max(1, Number(params.get('step')) || 47));
  var replayStep = Math.min(60, Math.max(1, Number(params.get('rstep')) ||
    (replayFromArena ? Number(params.get('step')) || 56 : 56)));
  newArenaDuel(startStep);
  openReplay(replayStep);
  runRoundRobinLeaderboard();
  compareBotVersions();
  exportDuelLog();
  showScreen(params.get('screen') || 'arena');
}

document.addEventListener('DOMContentLoaded', init);
