// BotArena screens, all driven by the real engine: renderArenaDuel,
// renderReplayStep, runRoundRobinLeaderboard, compareBotVersions,
// exportDuelLog / importDuelLog (developer page). No mock data anywhere.
'use strict';

var E = BotArenaEngine;
var $ = function (id) { return document.getElementById(id); };

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Distinct robot face per bot (shape differs, not only colour).
function botFaceSvg(bot) {
  var c = bot.color;
  var eyes = {
    visor: '<rect x="18" y="34" width="44" height="12" rx="6" fill="#10131c"/><circle cx="32" cy="40" r="3.5" fill="#fff"/><circle cx="48" cy="40" r="3.5" fill="#fff"/>',
    round: '<circle cx="30" cy="38" r="6" fill="#10131c"/><circle cx="50" cy="38" r="6" fill="#10131c"/><circle cx="32" cy="36" r="2" fill="#fff"/><circle cx="52" cy="36" r="2" fill="#fff"/>',
    antenna: '<circle cx="30" cy="40" r="5" fill="#10131c"/><circle cx="50" cy="40" r="5" fill="#10131c"/><line x1="40" y1="16" x2="40" y2="4" stroke="' + c + '" stroke-width="4"/><circle cx="40" cy="5" r="5" fill="' + c + '"/>',
    antenna2: '<rect x="22" y="34" width="12" height="12" rx="3" fill="#10131c"/><rect x="46" y="34" width="12" height="12" rx="3" fill="#10131c"/><line x1="28" y1="16" x2="20" y2="4" stroke="' + c + '" stroke-width="4"/><line x1="52" y1="16" x2="60" y2="4" stroke="' + c + '" stroke-width="4"/><circle cx="19" cy="5" r="4.5" fill="' + c + '"/><circle cx="61" cy="5" r="4.5" fill="' + c + '"/>',
    dice: '<circle cx="28" cy="34" r="4.5" fill="#10131c"/><circle cx="52" cy="34" r="4.5" fill="#10131c"/><circle cx="40" cy="46" r="4.5" fill="#10131c"/>',
    block: '<rect x="20" y="32" width="40" height="8" rx="4" fill="#10131c"/><rect x="30" y="52" width="20" height="5" rx="2.5" fill="#10131c"/>'
  };
  var mouth = bot.face === 'block' ? '' :
    '<path d="M30 56 Q40 63 50 56" stroke="#10131c" stroke-width="4" fill="none" stroke-linecap="round"/>';
  var body = bot.face === 'block'
    ? '<rect x="12" y="14" width="56" height="56" rx="8" fill="' + c + '"/>'
    : bot.face === 'round'
      ? '<circle cx="40" cy="42" r="30" fill="' + c + '"/>'
      : '<rect x="12" y="14" width="56" height="56" rx="18" fill="' + c + '"/>';
  return '<svg class="bot-face" viewBox="0 0 80 80" role="img" aria-label="' + esc(bot.name) + '">' +
    body + (eyes[bot.face] || eyes.round) + mouth + '</svg>';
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

function bidNote(side, order) {
  if (side.valid) return 'valid · profit if wins: ' + (side.bid - order.cost);
  return side.reason;
}

function botCardHtml(bot, seat, entry, runningScore) {
  var side = seat === 'A' ? entry.seatA : entry.seatB;
  var won = entry.winnerSeat === seat;
  var cap = entry.capacityAfter[seat];
  var pips = '';
  for (var i = 0; i < 24; i++) pips += '<i class="' + (i < cap ? 'on' : '') + '"></i>';
  return '<div class="bot-card' + (won ? ' winner' : '') + '" style="--bot:' + bot.color + '">' +
    (won ? '<div class="win-ribbon">WINS ORDER</div>' : '') +
    '<div class="seat">SEAT ' + seat + (seat === 'A' ? ' · tie priority' : '') + '</div>' +
    '<div class="bot-head">' + botFaceSvg(bot) +
    '<div><div class="bot-name">' + esc(bot.name) + '</div><div class="bot-tag">' + esc(bot.tagline) + '</div></div></div>' +
    '<div class="bot-score"><span class="num">' + runningScore + '</span><span class="lbl">RUNNING<br>SCORE</span></div>' +
    '<div class="cap-label"><span>CAPACITY LEFT (LEG ' + entry.leg + ')</span><span>' + cap + ' / 24</span></div>' +
    '<div class="cap-pips">' + pips + '</div>' +
    '<div class="bid-card' + (won ? ' win' : '') + '"><div class="bid-lbl">SEALED BID → REVEALED</div>' +
    '<div class="bid-num">' + (side.bid === null ? 'PASS' : side.bid) + '</div>' +
    '<div class="bid-note">' + esc(bidNote(side, entry)) + '</div></div></div>';
}

function stageHtml(duel, step, timelineClick) {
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
      ? (en.winnerBot ? botById(en.winnerBot).color : '#5a6c92')
      : '#14213d';
    return '<button class="' + cls + '" data-step="' + globalStep + '" title="Order ' + en.index +
      '" style="background:' + bg + '">' + en.index + '</button>';
  }).join('');
  return '<div class="stage">' +
    botCardHtml(botA, 'A', entry, totals[botA.id]) +
    '<div class="order-card">' +
    '<div class="order-kicker">LEG ' + entry.leg + ' · ORDER ' + entry.index + ' / 30</div>' +
    '<div class="parcel">📦</div>' +
    '<div class="order-size">size ' + entry.size + (entry.size === 1 ? ' unit' : ' units') + '</div>' +
    '<div class="order-facts">' +
    '<span class="fact">ceiling <b>' + entry.ceiling + '</b></span>' +
    '<span class="fact">cost 3×' + entry.size + ' = <b>' + entry.cost + '</b></span>' +
    '<span class="fact">valid bid <b>' + (entry.cost + 1) + '–' + entry.ceiling + '</b></span>' +
    '</div>' + verdict +
    '<div class="why-line">' + esc(entry.why) + '</div>' +
    '</div>' +
    botCardHtml(botB, 'B', entry, totals[botB.id]) +
    '</div>' +
    '<div class="timeline" data-timeline="' + timelineClick + '">' + pips + '</div>' +
    '<div class="timeline-legend"><span><i style="background:' + botA.color + '"></i>' + esc(botA.name) + ' won</span>' +
    '<span><i style="background:' + botB.color + '"></i>' + esc(botB.name) + ' won</span>' +
    '<span><i style="background:#5a6c92"></i>no winner</span>' +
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
var arena = { duel: null, step: 22, timer: null };

function setChip(duel) {
  $('chip-seed').textContent = duel.seed;
  $('chip-hash').textContent = duel.hash;
}

function renderArenaDuel() {
  var duel = arena.duel, step = arena.step;
  $('arena-stage').innerHTML = stageHtml(duel, step, 'arena');
  var legIdx = step <= 30 ? 0 : 1;
  $('arena-position').textContent = 'Leg ' + (legIdx + 1) + ' · order ' + ((step - 1) % 30 + 1) + ' / 30' +
    (step === 60 ? ' · final: ' + duel.totals[duel.bots[0]] + '–' + duel.totals[duel.bots[1]] +
      (duel.draw ? ' · DRAW' : ' · ' + botById(duel.winner).name + ' wins the duel') : '');
  var rows = [];
  for (var s = Math.max(1, step - 4); s <= step; s++) {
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
var replay = { duel: null, step: 22 };

function renderReplayStep() {
  var duel = replay.duel, step = replay.step;
  $('replay-seed').textContent = duel.seed;
  $('replay-hash').textContent = duel.hash;
  $('replay-verdict').innerHTML = esc(botById(duel.bots[0]).name) + ' <b>' + duel.totals[duel.bots[0]] +
    '</b> — <b>' + duel.totals[duel.bots[1]] + '</b> ' + esc(botById(duel.bots[1]).name) +
    (duel.draw ? ' · DRAW' : ' · ' + esc(botById(duel.winner).name) + ' wins');
  $('replay-stage').innerHTML = stageHtml(duel, step, 'replay');
  var entry = duel.legs[step <= 30 ? 0 : 1].entries[(step - 1) % 30];
  $('replay-position').textContent = 'Step ' + step + ' / 60 · leg ' + entry.leg + ' order ' + entry.index;
  $('replay-slider').value = step;
  $('replay-why').innerHTML = '<div class="why-main">' + esc(entry.why) + '</div>' +
    '<div class="why-sub">Seat A (' + esc(botById(entry.seatA.bot).name) + '): ' + esc(entry.seatA.reason) +
    ' · Seat B (' + esc(botById(entry.seatB.bot).name) + '): ' + esc(entry.seatB.reason) +
    ' · capacity after: A ' + entry.capacityAfter.A + ', B ' + entry.capacityAfter.B +
    ' · leg score after: A ' + entry.scoreAfter.A + ', B ' + entry.scoreAfter.B +
    ' · replaying seed ' + duel.seed + ' always reproduces hash ' + duel.hash + '.</div>';
  setChip(duel);
  bindTimeline('replay', function (s) { replay.step = s; renderReplayStep(); });
}

function openReplay(step) {
  replay.duel = E.runDuel(Number($('replay-seed-input').value), botById($('replay-a').value), botById($('replay-b').value));
  replay.step = step || 1;
  renderReplayStep();
}

/* ---------------- Leaderboard ---------------- */
function runRoundRobinLeaderboard() {
  var base = Number($('league-seed').value) || 0;
  var table = {};
  REFERENCE_BOTS.forEach(function (b) { table[b.id] = { bot: b, p: 0, w: 0, d: 0, l: 0, pts: 0, score: 0 }; });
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
        matrix[a.id + '>' + b.id] = (matrix[a.id + '>' + b.id] || 0) + (duel.draw ? 1 : duel.winner === a.id ? 3 : 0);
        matrix[b.id + '>' + a.id] = (matrix[b.id + '>' + a.id] || 0) + (duel.draw ? 1 : duel.winner === b.id ? 3 : 0);
      });
      pair++;
    }
  }
  var rows = Object.keys(table).map(function (k) { return table[k]; })
    .sort(function (x, y) { return y.pts - x.pts || (y.score / y.p) - (x.score / x.p); });
  $('league-table').innerHTML = '<table><tr><th>#</th><th>BOT</th><th>P</th><th>W</th><th>D</th><th>L</th><th>PTS</th><th>AVG SCORE</th></tr>' +
    rows.map(function (r, idx) {
      return '<tr class="' + (idx === 0 ? 'champion' : '') + '"><td>' + (idx + 1) + '</td>' +
        '<td><span class="dot" style="background:' + r.bot.color + '"></span><b>' + esc(r.bot.name) + '</b></td>' +
        '<td>' + r.p + '</td><td>' + r.w + '</td><td>' + r.d + '</td><td>' + r.l + '</td>' +
        '<td class="pts">' + r.pts + '</td><td>' + (r.score / r.p).toFixed(1) + '</td></tr>';
    }).join('') + '</table>';
  $('league-matrix').innerHTML = '<table class="matrix"><tr><th></th>' +
    REFERENCE_BOTS.map(function (b) { return '<th>' + esc(b.name.replace('Taktik ', 'T')) + '</th>'; }).join('') + '</tr>' +
    REFERENCE_BOTS.map(function (a) {
      return '<tr><th><span class="dot" style="background:' + a.color + '"></span>' + esc(a.name) + '</th>' +
        REFERENCE_BOTS.map(function (b) {
          return a.id === b.id ? '<td class="self">—</td>' : '<td>' + (matrix[a.id + '>' + b.id] || 0) + '</td>';
        }).join('') + '</tr>';
    }).join('') + '</table>';
  $('bot-cards').innerHTML = REFERENCE_BOTS.map(function (b) {
    return '<div class="mini-card" style="--bot:' + b.color + '">' + botFaceSvg(b) +
      '<div class="mn">' + esc(b.name) + '</div><div class="mt">' + esc(b.tagline) + '</div></div>';
  }).join('');
}

/* ---------------- Compare ---------------- */
function compareBotVersions() {
  var x = botById($('compare-x').value), y = botById($('compare-y').value);
  var opps = [$('compare-o1').value, $('compare-o2').value, $('compare-o3').value].map(botById);
  var base = Number($('compare-seed').value) || 0;
  var changed = [];
  var totalX = 0, totalY = 0;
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
    return '<tr><td><span class="dot" style="background:' + opp.color + '"></span><b>' + esc(opp.name) + '</b><br><small>seed ' + seed + '</small></td>' +
      '<td>' + dx.totals[x.id] + ' <small>(' + (dx.draw ? 'draw' : dx.winner === x.id ? 'win' : 'loss') + ')</small></td>' +
      '<td>' + dy.totals[y.id] + ' <small>(' + (dy.draw ? 'draw' : dy.winner === y.id ? 'win' : 'loss') + ')</small></td>' +
      '<td class="' + (delta > 0 ? 'delta-pos' : delta < 0 ? 'delta-neg' : '') + '">' + (delta > 0 ? '+' : '') + delta + '</td></tr>';
  }).join('');
  var totalDelta = totalY - totalX;
  $('compare-table').innerHTML = '<table><tr><th>OPPONENT</th><th>' + esc(x.name) + '</th><th>' + esc(y.name) + '</th><th>Δ Y−X</th></tr>' +
    rows + '<tr class="champion"><td><b>TOTAL (3 duels)</b></td><td><b>' + totalX + '</b></td><td><b>' + totalY + '</b></td>' +
    '<td class="' + (totalDelta > 0 ? 'delta-pos' : totalDelta < 0 ? 'delta-neg' : '') + '">' + (totalDelta > 0 ? '+' : '') + totalDelta + '</td></tr></table>' +
    '<p class="dev-note">' + esc(y.name) + ' vs ' + esc(x.name) + ' against the same three opponents on the same seeds: ' +
    changed.length + ' of 180 orders changed result, bid or profit.</p>';
  function sideText(cat, entry, bid, versionName, oppName) {
    var who = cat === 'version' ? versionName : cat === 'opp' ? oppName : 'nobody';
    return 'bid <b>' + (bid === null ? 'pass' : bid) + '</b> → ' + esc(who) + (entry.profit ? ' +' + entry.profit : '');
  }
  $('compare-changed').innerHTML = '<div class="scroll-box">' + (changed.length ? changed.map(function (c) {
    return '<div class="changed-row"><span>vs ' + esc(c.opp.name) + '<br>L' + c.leg + ' #' + c.index + '</span>' +
      '<span>' + esc(x.name) + ': ' + sideText(c.catX, c.ex, c.bidX, x.name, c.opp.name) + '</span>' +
      '<span>' + esc(y.name) + ': ' + sideText(c.catY, c.ey, c.bidY, y.name, c.opp.name) + '</span></div>';
  }).join('') : '<p class="dev-note">No order changed.</p>') + '</div>';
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
}

function init() {
  var params = new URLSearchParams(location.hash.replace(/^#/, ''));
  fillBotSelect($('arena-a'), params.get('a') || 'marge');
  fillBotSelect($('arena-b'), params.get('b') || 'taktik2');
  fillBotSelect($('replay-a'), params.get('a') || 'marge');
  fillBotSelect($('replay-b'), params.get('b') || 'taktik2');
  fillBotSelect($('compare-x'), params.get('x') || 'taktik1');
  fillBotSelect($('compare-y'), params.get('y') || 'taktik2');
  fillBotSelect($('compare-o1'), 'sprint');
  fillBotSelect($('compare-o2'), 'marge');
  fillBotSelect($('compare-o3'), 'stein');
  if (params.get('seed')) {
    $('arena-seed').value = params.get('seed');
    $('replay-seed-input').value = params.get('seed');
    $('compare-seed').value = params.get('seed');
  }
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
  $('compare-run').addEventListener('click', compareBotVersions);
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

  var startStep = Math.min(60, Math.max(1, Number(params.get('step')) || 22));
  newArenaDuel(startStep);
  openReplay(startStep);
  runRoundRobinLeaderboard();
  compareBotVersions();
  exportDuelLog();
  showScreen(params.get('screen') || 'arena');
}

document.addEventListener('DOMContentLoaded', init);
