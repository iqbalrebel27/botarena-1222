// BotArena engine tests: exact sealed-bid rules, determinism, seat swap,
// capacity reset, hash-verified export/import, deterministic bots.
// Run: node --test tests/duel-engine.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const E = require('../game/duel-engine-sealed-bid.js');
const { REFERENCE_BOTS, botById } = require('../game/reference-bots.js');

test('orders: exactly 30, size 1-5, ceiling 8-28, cost 3x size', () => {
  for (const seed of [0, 1, 202, 6397, 999999]) {
    const orders = E.ordersFromSeed(seed);
    assert.equal(orders.length, 30);
    for (const o of orders) {
      assert.ok(o.size >= 1 && o.size <= 5);
      assert.ok(o.ceiling >= 8 && o.ceiling <= 28);
      assert.equal(o.cost, 3 * o.size);
    }
  }
});

test('validateBid: cost, ceiling, capacity, integer, pass', () => {
  const order = { index: 1, size: 2, ceiling: 20, cost: 6 };
  assert.equal(E.validateBid(7, order, 24).valid, true);
  assert.equal(E.validateBid(6, order, 24).valid, false); // not above cost
  assert.equal(E.validateBid(21, order, 24).valid, false); // above ceiling
  assert.equal(E.validateBid(10, order, 1).valid, false); // capacity < size
  assert.equal(E.validateBid(10.5, order, 24).valid, false); // non-integer
  assert.equal(E.validateBid('pass', order, 24).valid, false);
  assert.match(E.validateBid(6, order, 24).reason, /not above cost/);
});

test('tie goes to Seat A; no valid bid means nobody wins', () => {
  const orders = [{ index: 1, size: 1, ceiling: 28, cost: 3 }];
  const fixed = (bid) => ({ id: 'x' + bid, bid: () => bid });
  const tie = E.runLeg(orders, fixed(21), fixed(21), 1);
  assert.equal(tie.entries[0].winnerSeat, 'A');
  assert.equal(tie.entries[0].profit, 18);
  const none = E.runLeg(orders, fixed('pass'), fixed(3), 1);
  assert.equal(none.entries[0].winnerSeat, null);
  assert.equal(none.entries[0].profit, 0);
});

test('seat swap, capacity reset, accounting, lowest-valid-wins', () => {
  const duel = E.runDuel(202, botById('marge'), botById('taktik2'));
  assert.equal(duel.legs[0].seatA, 'marge');
  assert.equal(duel.legs[1].seatA, 'taktik2'); // seats swapped
  assert.equal(duel.legs[1].seatB, 'marge');
  for (const leg of duel.legs) {
    let capA = 24, capB = 24, scoreA = 0, scoreB = 0;
    for (const en of leg.entries) {
      if (en.seatA.valid && en.seatB.valid) {
        const expected = en.seatA.bid <= en.seatB.bid ? 'A' : 'B';
        assert.equal(en.winnerSeat, expected);
      }
      if (en.winnerSeat === 'A') { capA -= en.size; scoreA += en.profit; }
      if (en.winnerSeat === 'B') { capB -= en.size; scoreB += en.profit; }
      assert.equal(en.capacityAfter.A, capA);
      assert.equal(en.capacityAfter.B, capB);
      assert.equal(en.scoreAfter.A, scoreA);
      assert.equal(en.scoreAfter.B, scoreB);
      if (en.winnerSeat) {
        const winBid = en.winnerSeat === 'A' ? en.seatA.bid : en.seatB.bid;
        assert.equal(en.profit, winBid - en.cost);
      }
    }
    assert.equal(leg.score.A, scoreA);
    assert.equal(leg.score.B, scoreB);
  }
  assert.equal(duel.totals.marge, duel.legs[0].score.A + duel.legs[1].score.B);
});

test('determinism: 112 duels byte-identical on re-run, hash stable', () => {
  let count = 0;
  for (const a of REFERENCE_BOTS) {
    for (const b of REFERENCE_BOTS) {
      if (a.id === b.id) continue;
      for (const seed of [7, 202]) {
        const d1 = E.runDuel(seed, a, b);
        const d2 = E.runDuel(seed, a, b);
        assert.equal(JSON.stringify(d1), JSON.stringify(d2));
        assert.equal(d1.hash, E.hashDuelLog(d1));
        assert.match(d1.hash, /^[0-9a-f]{8}$/);
        count++;
      }
    }
  }
  assert.equal(count, 112);
});

test('export/import roundtrip; tampered hash rejected', () => {
  const duel = E.runDuel(6397, botById('taktik2'), botById('taktik1'));
  const json = E.exportDuelLogJson(duel);
  const back = E.importDuelLogJson(json, botById);
  assert.equal(back.hash, duel.hash);
  assert.equal(JSON.stringify(back), JSON.stringify(duel));
  const tampered = JSON.parse(json);
  tampered.hash = 'deadbeef';
  assert.throws(() => E.importDuelLogJson(JSON.stringify(tampered), botById), /Hash mismatch/);
  assert.throws(() => E.importDuelLogJson('{"app":"Nope"}', botById), /Not a BotArena/);
});

test('all 8 bots deterministic and never crash on edge states', () => {
  assert.equal(REFERENCE_BOTS.length, 8);
  for (const bot of REFERENCE_BOTS) {
    for (const size of [1, 5]) {
      for (const ceiling of [8, 28]) {
        const state = {
          order: { index: 30, size, ceiling, cost: 3 * size },
          leg: 2, seat: 'B', capacityLeft: 0, score: 0,
          opponentScore: 999, ordersLeft: 1, ordersTotal: 30,
          capacityTotal: 24, costPerUnit: 3
        };
        assert.equal(bot.bid(state), bot.bid(state));
        assert.equal(bot.bid(state), 'pass'); // no capacity
      }
    }
  }
});

test('cover staging facts: seed 202 step 47 is 140-140, Marge +14', () => {
  const duel = E.runDuel(202, botById('marge'), botById('taktik2'));
  assert.equal(duel.hash, '7a07340f');
  const en = duel.legs[1].entries[16]; // leg 2 order 17 = step 47
  assert.equal(en.seatA.bid, 21);
  assert.equal(en.seatB.bid, 20);
  assert.equal(en.winnerBot, 'marge');
  assert.equal(en.profit, 14);
  const marge = duel.legs[0].score.A + en.scoreAfter.B;
  const taktik = duel.legs[0].score.B + en.scoreAfter.A;
  assert.equal(marge, 140);
  assert.equal(taktik, 140);
});
