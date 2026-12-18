# ninth-tide-card-duel

[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/saiyanmuse996/ninth-tide-card-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/saiyanmuse996/ninth-tide-card-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Ninth Tide** — a lantern card duel against the Hollow Dealer. Nine rounds,
three shoals (Ember ▲, Tide ●, Gale ◆, with Dusk ✦ wild in your hand), one
tide. Spend lanterns to play cards into the shoals; when you end your turn
the Dealer answers and all three shoals clash at once — the higher power in
each shoal deals the difference as damage to the loser's life total.

Every hand is a decision: two cards of a suit in one shoal light
**Resonance +2**, three suits make a **Prism +3**, a card on its home shoal
gains **+1**, and Surge, Hex, Mend, Ward, Kindle and Draw effects bend the
maths further. The Dealer telegraphs its intent every round — PRESS one
shoal, SPREAD across all three, or GUARD and heal — so its choices can be
read and countered, never merely endured. Three difficulties (Calm, Storm,
Maelstrom), a 24-card original pool, CSS card art told apart by colour and
shape, synthesized WebAudio sounds, particle sparks, and full keyboard play
(1–6 pick, Q/W/E play, Space ends the turn, H help, M mute, R rematch).

## Play it

Static files, no build step, no network:

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` through any static file server. `main.ts`
(Node 22) hands the entry in: it copies `game/` and `screenshots/` to
`/output` and writes `dossier.json` with the vendored make.fun library.
Screenshots are real renders of the game's own code (`?shot=table|title|win|loss`
builds each scene deterministically through the engine).

Source layout: `game/src/cards.js` (suits and the card pool),
`game/src/engine.js` (rules, combos, the Dealer's brain),
`game/src/render.js` (every screen), `game/src/audio.js` (synth sounds),
`game/src/shots.js` (screenshot scenes), `game/src/main.js` (input and flow).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
