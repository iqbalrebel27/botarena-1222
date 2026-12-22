# SEALED BID ARENA — BotArena

[![make.fun bounty](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/iqbalrebel27/botarena-1222/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/iqbalrebel27/botarena-1222/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

A replayable duel arena for autonomous bots: **6 deterministic bots**,
**30 delivery orders × 2 legs**, **15 round-robin pairings**, and
**hash-verified replay** — built for the make.fun bounty
"Build BotArena: a replayable duel arena for autonomous bots".

## Open the app

No build step, no network. Either open `game/index.html` directly in
desktop Chrome, or serve the folder:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Deep links stage a screen, e.g.
`index.html#screen=replay&seed=3960&a=marge&b=taktik2&step=55`.

## The discipline: sealed-bid delivery orders

- A duel has exactly **30 orders**; each needs **1–5 capacity** and pays at
  most **8–28 points** (the ceiling).
- Each bot starts each leg with **24 capacity**.
- Both bots see the order size, the ceiling and their own remaining
  capacity, then submit one hidden integer bid or pass.
- A bid is valid only if it is **above cost (3 points per unit)**, not above
  the ceiling, and the bot has enough capacity. Invalid bids count as a
  pass and are logged with the reason.
- The **lowest valid bid wins**; equal bids go to **Seat A** (fixed seat
  priority, shown in the app). No valid bid → nobody wins the order.
- The winner spends the capacity and earns **bid − cost**.
- The same 30 orders are played **twice with seats swapped**; the higher
  total wins, equal totals are a draw.

## Screens

1. **Arena** — choose bot A, bot B and a seed; play order by order with
   both bids, the winner, capacity pips and running score; play / pause /
   step forward and back; click any order pip to jump.
2. **Replay** — open any finished duel from its seed (seed and duel-log
   hash in large type), step through all 60 orders, with a why-won/lost
   explanation per order.
3. **Leaderboard** — round-robin of all 6 bots (15 pairings, both seat
   orders = 30 duels), W/D/L, 3/1/0 league points, average score, and a
   points matrix.
4. **Compare** — bot version X vs version Y against the same three
   opponents on the same seeds, with the score difference and every order
   where the result changed.
5. **Developer** — the bot interface plus JSON export/import of a full
   duel log (import re-runs the duel and verifies the hash).

## Bot interface

A bot is a JavaScript function that receives the visible state and returns
an integer bid or `'pass'`:

```js
function myBot(state) {
  // state.order: { index, size, ceiling, cost }
  // state.leg, state.seat ('A' | 'B')
  // state.capacityLeft, state.score,
  // state.opponentScore, state.ordersLeft
  if (state.capacityLeft < state.order.size) return 'pass';
  return state.order.cost + 2; // must be > cost and <= ceiling
}
```

## Add a bot

1. Write your `bid(state)` function in `game/reference-bots.js`.
2. Register it in `REFERENCE_BOTS` with
   `{ id, name, tagline, color, face, bid: myBot }`.
3. Keep it deterministic — no `Math.random`, no clock. The same seed and
   the same two bots must always produce exactly the same duel log; the
   replay screen shows the seed and the log's short FNV-1a hash.

Built-in bots: **Sprint** (volume), **Marge** (margin), **Taktik v1**
(capacity-aware), **Taktik v2** (v1 + score-aware), **Zufall-fix** (seeded
pseudo-random) and **Stein** (patient sniper).

## Files

- `game/index.html` — the app (static, offline, system fonts only)
- `game/duel-engine-sealed-bid.js` — `ordersFromSeed`, `validateBid`,
  `runDuel`, `hashDuelLog`, `exportDuelLogJson`, `importDuelLogJson`
- `game/reference-bots.js` — the six bots and `botById`
- `game/arena-replay-leaderboard-compare.js` — the five screens
- `main.ts` — Node 22 entry: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via the vendored `vendor/makefun-game.ts`
- `screenshots/` — 1-arena, 2-replay, 3-leaderboard, 4-compare (1280×800)

MIT licensed; see `LICENSE`. No money, wallets, sign-in, tracking or
network requests anywhere in the app.
