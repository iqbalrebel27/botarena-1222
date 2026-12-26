# SEALED BID ARENA — BotArena

[![make.fun bounty](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/iqbalrebel27/botarena-1222/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/iqbalrebel27/botarena-1222/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

A replayable duel arena for autonomous bots: **lowest sealed bid wins —
too high loses, too low starves.** **8 deterministic bots**,
**30 delivery orders × 2 legs**, **28 round-robin pairings (56 duels)**,
a giant match banner (score race + seed + log hash), a **bid ladder** and
**score race** on every duel, a **podium leaderboard** with per-bot order
stats, and **hash-verified replay** with turning points — built for the
make.fun bounty "Build BotArena: a replayable duel arena for autonomous bots".

## Open the app

No build step, no network. Either open `game/index.html` directly in
desktop Chrome, or serve the folder:

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Deep links stage a screen, e.g.
`index.html#screen=arena&seed=202&a=marge&b=taktik2&step=47` (cover:
140–140 dead heat, bids 21 vs 20, Marge wins the order for +14,
seed 202, hash 7a07340f) or
`index.html#screen=replay&rseed=6397&ra=taktik2&rb=taktik1&rstep=56`
(equal bids 21 = 21, tie to Seat A, seed 6397, hash 5771c11f).
Keyboard: ←/→ step an order, space plays/pauses, 1–5 switch screens.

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

1. **Arena** — choose bot A, bot B and a seed; a giant match banner shows
   both duelists, the running score (DEAD HEAT / leader state) and the
   seed + duel-log hash in large type. Two big robot duelists open their
   sealed-bid envelopes order by order — the winner throws an arm up under
   a WINS stamp and confetti, the loser droops. A bid ladder shows the
   cost floor, the valid zone, the ceiling and both bid markers (lowest
   valid wins), a score-race strip plots cumulative profit, and capacity
   pips + running score stay visible. Play / pause / step; click any
   order pip to jump.
2. **Replay** — open any finished duel from its seed (seed and duel-log
   hash in large type), step through all 60 orders with a why-won/lost
   explanation per order, jump to the three turning points (largest
   score swings), and follow the cumulative profit curve with the active
   step marked.
3. **Leaderboard** — round-robin of all 8 bots (28 pairings, both seat
   orders = 56 duels) under a medal podium for the top three: W/D/L,
   win %, 3/1/0 league points with mini bars, average score, profit per
   order, an 8×8 points matrix, ranked bot stat cards (orders won %,
   average winning margin) and a one-click CSV export.
4. **Compare** — bot version X vs version Y against the same three
   opponents on the same seeds, opened by a verdict banner (total delta,
   changed orders, flipped winners), with a diverging delta bar per
   opponent and every order where the result changed, listed in full
   (winner flips highlighted).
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
pseudo-random), **Stein** (patient sniper), **Verbot** (denial: undercuts
the expected margin bid to steal fat, small orders) and **EVa**
(expected value: prices profit per capacity unit, passes orders that
cannot clear its target).

## Files

- `game/index.html` — the app (static, offline, system fonts only)
- `game/duel-engine-sealed-bid.js` — `ordersFromSeed`, `validateBid`,
  `runDuel`, `hashDuelLog`, `exportDuelLogJson`, `importDuelLogJson`
- `game/reference-bots.js` — the eight bots and `botById`
- `game/arena-replay-leaderboard-compare.js` — the five screens
- `main.ts` — Node 22 entry: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via the vendored `vendor/makefun-game.ts`
- `screenshots/` — 1-arena, 2-replay, 3-leaderboard, 4-compare (1280×800)
- `tests/duel-engine.test.mjs` — engine rules, determinism (112 duels
  byte-identical), seat swap, tamper rejection; run
  `node --test tests/duel-engine.test.mjs`

MIT licensed; see `LICENSE`. No money, wallets, sign-in, tracking or
network requests anywhere in the app.
