// BotArena reference bots: botSprint, botMarge, botTaktikV1, botTaktikV2,
// botZufallFix, botStein, botVerbot (denial), botEVa (expected value).
// A bot is a function bid(visibleState) -> integer bid or 'pass'. All eight
// are deterministic: same state, same bid, always.
'use strict';

function clampBid(state, bid) {
  var floor = state.order.cost + 1; // lowest valid bid: above cost 3/unit
  if (state.capacityLeft < state.order.size) return 'pass';
  if (floor > state.order.ceiling) return 'pass'; // impossible order
  if (bid < floor) bid = floor;
  if (bid > state.order.ceiling) bid = state.order.ceiling;
  return Math.floor(bid);
}

function marginBid(state, fraction) {
  var span = state.order.ceiling - state.order.cost;
  return clampBid(state, state.order.cost + Math.max(1, Math.round(span * fraction)));
}

// Sprint: bids low (cost + 3) to win volume before capacity runs out.
function botSprint(state) {
  return clampBid(state, state.order.cost + 3);
}

// Marge: bids for a fat margin, happily loses cheap orders.
function botMarge(state) {
  return marginBid(state, 0.62);
}

// Taktik v1: adapts to remaining capacity vs orders left. Capacity-rich ->
// bid low and spend; capacity-poor -> only win at a good margin.
function botTaktikV1(state) {
  var pressure = state.capacityLeft / Math.max(1, state.ordersLeft); // units per order left
  var fraction = pressure >= 1.6 ? 0.18 : pressure >= 1.0 ? 0.34 : pressure >= 0.6 ? 0.52 : 0.72;
  if (state.ordersLeft <= 4 && state.capacityLeft >= state.order.size) fraction = Math.min(fraction, 0.22);
  return marginBid(state, fraction);
}

// Taktik v2: v1 plus selectivity and score awareness. When capacity is
// scarce it passes low-margin orders instead of wasting units, bids a
// richer margin when it does play, and undercuts slightly when behind.
function botTaktikV2(state) {
  var span = state.order.ceiling - state.order.cost;
  var pressure = state.capacityLeft / Math.max(1, state.ordersLeft);
  if (pressure < 0.8 && span < 6) return 'pass';
  var fraction = pressure >= 1.6 ? 0.22 : pressure >= 1.0 ? 0.40 : pressure >= 0.6 ? 0.55 : 0.72;
  if (state.score < state.opponentScore) fraction -= 0.05;
  if (state.ordersLeft <= 4 && span >= 4) fraction = Math.min(fraction, 0.35);
  return marginBid(state, fraction);
}

// Zufall-fix: seeded pseudo-random margin, hashed from the visible state
// only, so replays reproduce it exactly.
function botZufallFix(state) {
  var h = 2166136261;
  var key = [state.leg, state.seat, state.order.index, state.order.size,
    state.order.ceiling, state.capacityLeft, state.score].join(':');
  for (var i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  var unit = ((h >>> 0) % 1000) / 1000;
  return marginBid(state, 0.08 + unit * 0.72);
}

// Stein: patient sniper. Passes unless the margin on offer is large.
function botStein(state) {
  var span = state.order.ceiling - state.order.cost;
  if (span < 8) return 'pass';
  return marginBid(state, 0.8);
}

// Verbot: denial bidder. A fat, small order is exactly what a margin bot
// wants, so Verbot undercuts the expected margin bid (about half the span)
// and steals it at a third of the span: the opponent is denied the profit
// and Verbot still banks a real margin. It only denies when the order is
// cheap in capacity (size 1-2) or it trails on score; otherwise it bids a
// patient margin and passes thin orders while capacity is scarce.
function botVerbot(state) {
  var span = state.order.ceiling - state.order.cost;
  var behind = state.score < state.opponentScore;
  var pressure = state.capacityLeft / Math.max(1, state.ordersLeft);
  if (span >= 10 && state.order.size <= 2) return marginBid(state, 0.32); // denial steal
  if (behind && span >= 8 && state.order.size <= 3) return marginBid(state, 0.4);
  if (pressure < 0.8 && span < 7) return 'pass';
  return marginBid(state, behind ? 0.48 : 0.58);
}

// EVa: expected-value bidder. Prices capacity, not orders: it demands a
// target profit per capacity unit, so a size-5 order must pay roughly five
// times the profit of a size-1 order. The target rises when capacity is
// scarce relative to orders left and falls near the end of the leg (unused
// capacity is worthless). Orders that cannot clear the target are passed.
function botEVa(state) {
  var span = state.order.ceiling - state.order.cost;
  var pressure = state.capacityLeft / Math.max(1, state.ordersLeft);
  var targetPerUnit = pressure >= 1.6 ? 0.7 : pressure >= 1.0 ? 1.1 : pressure >= 0.6 ? 1.6 : 2.2;
  if (state.ordersLeft <= 4) targetPerUnit = Math.min(targetPerUnit, 0.8);
  var wanted = Math.ceil(state.order.size * targetPerUnit);
  if (span < wanted) return 'pass'; // expected value per unit too low
  return clampBid(state, state.order.cost + wanted);
}

var REFERENCE_BOTS = [
  { id: 'sprint', name: 'Sprint', tagline: 'volume: low bids, wins early', color: '#ffb02e', face: 'visor', bid: botSprint },
  { id: 'marge', name: 'Marge', tagline: 'margin first, volume second', color: '#ff5d8f', face: 'round', bid: botMarge },
  { id: 'taktik1', name: 'Taktik v1', tagline: 'adapts to capacity vs orders left', color: '#2fd4c4', face: 'antenna', bid: botTaktikV1 },
  { id: 'taktik2', name: 'Taktik v2', tagline: 'v1 + selective, score-aware', color: '#39c2ff', face: 'antenna2', bid: botTaktikV2 },
  { id: 'zufall', name: 'Zufall-fix', tagline: 'seeded pseudo-random margin', color: '#b78bff', face: 'dice', bid: botZufallFix },
  { id: 'stein', name: 'Stein', tagline: 'patient sniper, high margin only', color: '#9be15d', face: 'block', bid: botStein },
  { id: 'verbot', name: 'Verbot', tagline: 'denial: steals fat orders cheap', color: '#ff7847', face: 'shield', bid: botVerbot },
  { id: 'eva', name: 'EVa', tagline: 'expected value per capacity unit', color: '#00e5a0', face: 'chart', bid: botEVa }
];

function botById(id) {
  for (var i = 0; i < REFERENCE_BOTS.length; i++) {
    if (REFERENCE_BOTS[i].id === id) return REFERENCE_BOTS[i];
  }
  return null;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { REFERENCE_BOTS: REFERENCE_BOTS, botById: botById };
}
