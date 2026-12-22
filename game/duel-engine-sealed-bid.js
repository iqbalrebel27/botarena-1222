// BotArena sealed-bid duel engine: ordersFromSeed, validateBid, runDuel,
// hashDuelLog, exportDuelLogJson, importDuelLogJson. Pure and deterministic:
// no network, no clock, no Math.random. Same seed + same bots = same log.
'use strict';

var BotArenaEngine = (function () {
  var ORDERS_PER_LEG = 30;
  var CAPACITY_PER_LEG = 24;
  var COST_PER_UNIT = 3;

  // mulberry32: tiny seeded PRNG, identical in every browser and in Node.
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function normalizeSeed(seed) {
    var n = Math.floor(Number(seed));
    if (!isFinite(n)) n = 0;
    return n >>> 0;
  }

  // Exactly 30 orders: size 1-5 capacity units, ceiling 8-28 points.
  function ordersFromSeed(seed) {
    var rand = mulberry32(normalizeSeed(seed));
    var orders = [];
    for (var i = 0; i < ORDERS_PER_LEG; i++) {
      var size = 1 + Math.floor(rand() * 5);
      var ceiling = 8 + Math.floor(rand() * 21);
      orders.push({ index: i + 1, size: size, ceiling: ceiling, cost: COST_PER_UNIT * size });
    }
    return orders;
  }

  // A bid is valid only if it is an integer above cost (3/unit), not above
  // the ceiling, and the bot still has enough capacity. Anything else is a
  // pass, logged with its reason.
  function validateBid(bid, order, capacityLeft) {
    if (bid === null || bid === undefined || bid === 'pass') {
      return { valid: false, bid: null, reason: 'pass' };
    }
    if (typeof bid !== 'number' || !isFinite(bid) || Math.floor(bid) !== bid) {
      return { valid: false, bid: null, reason: 'not an integer bid -> pass' };
    }
    if (capacityLeft < order.size) {
      return { valid: false, bid: bid, reason: 'capacity ' + capacityLeft + ' < size ' + order.size + ' -> pass' };
    }
    if (bid <= order.cost) {
      return { valid: false, bid: bid, reason: 'bid ' + bid + ' not above cost ' + order.cost + ' -> pass' };
    }
    if (bid > order.ceiling) {
      return { valid: false, bid: bid, reason: 'bid ' + bid + ' above ceiling ' + order.ceiling + ' -> pass' };
    }
    return { valid: true, bid: bid, reason: 'valid' };
  }

  function visibleState(order, leg, seat, capacityLeft, score, opponentScore, ordersLeft) {
    return {
      order: { index: order.index, size: order.size, ceiling: order.ceiling, cost: order.cost },
      leg: leg,
      seat: seat,
      capacityLeft: capacityLeft,
      score: score,
      opponentScore: opponentScore,
      ordersLeft: ordersLeft, // including the current order
      ordersTotal: ORDERS_PER_LEG,
      capacityTotal: CAPACITY_PER_LEG,
      costPerUnit: COST_PER_UNIT
    };
  }

  // One playing of the 30-order sequence. Seat A wins equal bids (fixed seat
  // priority). Winner spends capacity and earns bid - cost.
  function runLeg(orders, botSeatA, botSeatB, leg) {
    var capacity = { A: CAPACITY_PER_LEG, B: CAPACITY_PER_LEG };
    var score = { A: 0, B: 0 };
    var entries = [];
    for (var i = 0; i < orders.length; i++) {
      var order = orders[i];
      var ordersLeft = orders.length - i;
      var rawA = botSeatA.bid(visibleState(order, leg, 'A', capacity.A, score.A, score.B, ordersLeft));
      var rawB = botSeatB.bid(visibleState(order, leg, 'B', capacity.B, score.B, score.A, ordersLeft));
      var a = validateBid(rawA, order, capacity.A);
      var b = validateBid(rawB, order, capacity.B);
      var winnerSeat = null;
      var why;
      if (a.valid && b.valid) {
        if (a.bid < b.bid) { winnerSeat = 'A'; why = 'lowest valid bid wins: ' + a.bid + ' < ' + b.bid; }
        else if (b.bid < a.bid) { winnerSeat = 'B'; why = 'lowest valid bid wins: ' + b.bid + ' < ' + a.bid; }
        else { winnerSeat = 'A'; why = 'equal bids ' + a.bid + ' = ' + b.bid + ' -> tie goes to Seat A (fixed seat priority)'; }
      } else if (a.valid) {
        winnerSeat = 'A'; why = 'only Seat A bid valid (' + a.bid + '); Seat B: ' + b.reason;
      } else if (b.valid) {
        winnerSeat = 'B'; why = 'only Seat B bid valid (' + b.bid + '); Seat A: ' + a.reason;
      } else {
        why = 'no valid bid -> nobody wins this order (A: ' + a.reason + '; B: ' + b.reason + ')';
      }
      var profit = 0;
      if (winnerSeat) {
        var winBid = winnerSeat === 'A' ? a.bid : b.bid;
        profit = winBid - order.cost;
        capacity[winnerSeat] -= order.size;
        score[winnerSeat] += profit;
      }
      entries.push({
        leg: leg,
        index: order.index,
        size: order.size,
        ceiling: order.ceiling,
        cost: order.cost,
        seatA: { bot: botSeatA.id, bid: a.bid, valid: a.valid, reason: a.reason },
        seatB: { bot: botSeatB.id, bid: b.bid, valid: b.valid, reason: b.reason },
        winnerSeat: winnerSeat,
        winnerBot: winnerSeat === 'A' ? botSeatA.id : winnerSeat === 'B' ? botSeatB.id : null,
        profit: profit,
        why: why,
        capacityAfter: { A: capacity.A, B: capacity.B },
        scoreAfter: { A: score.A, B: score.B }
      });
    }
    return { leg: leg, seatA: botSeatA.id, seatB: botSeatB.id, entries: entries, score: { A: score.A, B: score.B } };
  }

  // A duel: the same 30 orders played twice, seats swapped, capacity reset
  // to 24 for each leg. Higher total wins; equal totals are a draw.
  function runDuel(seed, botX, botY) {
    var s = normalizeSeed(seed);
    var orders = ordersFromSeed(s);
    var leg1 = runLeg(orders, botX, botY, 1);
    var leg2 = runLeg(orders, botY, botX, 2);
    var totalX = leg1.score.A + leg2.score.B;
    var totalY = leg1.score.B + leg2.score.A;
    var duel = {
      app: 'BotArena',
      version: 1,
      seed: s,
      bots: [botX.id, botY.id],
      orders: orders,
      legs: [leg1, leg2],
      totals: {},
      winner: totalX > totalY ? botX.id : totalY > totalX ? botY.id : null,
      draw: totalX === totalY
    };
    duel.totals[botX.id] = totalX;
    duel.totals[botY.id] = totalY;
    duel.hash = hashDuelLog(duel);
    return duel;
  }

  // FNV-1a 32-bit over the canonical duel core -> 8 hex chars.
  function hashDuelLog(duel) {
    var core = JSON.stringify({
      seed: duel.seed, bots: duel.bots, orders: duel.orders,
      legs: duel.legs, totals: duel.totals, winner: duel.winner
    });
    var h = 0x811c9dc5;
    for (var i = 0; i < core.length; i++) {
      h ^= core.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    var hex = (h >>> 0).toString(16);
    while (hex.length < 8) hex = '0' + hex;
    return hex;
  }

  function exportDuelLogJson(duel) {
    return JSON.stringify(duel, null, 2);
  }

  // Import re-runs the duel from seed + bot ids and verifies the hash, so an
  // imported log is proven identical to a fresh run, never trusted blindly.
  function importDuelLogJson(text, botById) {
    var parsed = JSON.parse(text);
    if (!parsed || parsed.app !== 'BotArena' || !Array.isArray(parsed.bots) || parsed.bots.length !== 2) {
      throw new Error('Not a BotArena duel log (need app, seed, bots[2]).');
    }
    var botX = botById(parsed.bots[0]);
    var botY = botById(parsed.bots[1]);
    if (!botX || !botY) throw new Error('Unknown bot id in log: ' + parsed.bots.join(', '));
    var rerun = runDuel(parsed.seed, botX, botY);
    if (parsed.hash && parsed.hash !== rerun.hash) {
      throw new Error('Hash mismatch: log says ' + parsed.hash + ', re-run gives ' + rerun.hash + '.');
    }
    return rerun;
  }

  return {
    ORDERS_PER_LEG: ORDERS_PER_LEG,
    CAPACITY_PER_LEG: CAPACITY_PER_LEG,
    COST_PER_UNIT: COST_PER_UNIT,
    mulberry32: mulberry32,
    normalizeSeed: normalizeSeed,
    ordersFromSeed: ordersFromSeed,
    validateBid: validateBid,
    runLeg: runLeg,
    runDuel: runDuel,
    hashDuelLog: hashDuelLog,
    exportDuelLogJson: exportDuelLogJson,
    importDuelLogJson: importDuelLogJson
  };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = BotArenaEngine;
