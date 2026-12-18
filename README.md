# Ember & Tide

![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)
![rank](https://make.fun/badge/best-card-game-20261218-0000/wlymin/ember-and-tide-card-game/rank.svg)
![reward](https://make.fun/badge/best-card-game-20261218-0000/wlymin/ember-and-tide-card-game/reward.svg)

A lantern-duel card game for the make.fun
["Make the best card game"](https://make.fun/bounty/best-card-game-20261218-0000)
bounty, built in an AI coding-agent session after the competition opened.

You are the Tidecaller; across the table sits the Lantern Keeper. Spend
mana, field creatures of four elements, and bring the Keeper from 30 ♥
to 0 before your own lantern goes out.

- Four elements, told apart by colour and shape: ▲ Ember (orange),
  ● Tide (blue), ◆ Grove (green), ★ Storm (gold).
- Element advantage deals +2 damage: Ember beats Grove, Grove beats
  Storm, Storm beats Tide, Tide beats Ember.
- Keywords: Guard (must be attacked first), Swift (attacks at once),
  Drain, Spark, Mend, Draw and Blast.
- The Keeper shows its intent before its turn, so every attack can be
  read and countered: field a Guard, hold a Blast, or race its hero.

## Play

Serve `game/` with any static HTTP server and open `index.html` in a
desktop browser. It plays fully offline; every file it loads is under
`game/`. Mouse, or keys 1–6 to play a card, E to end your turn, M for
sound. Screenshot stages live at `?shot=title`, `?shot=play`,
`?shot=win` and `?shot=lose`.

## Layout

- `game/src/cards.js` — elements, the card pool and the deck recipe
- `game/src/state.js` — duel rules: turns, mana, combat, winning
- `game/src/ai.js` — the Lantern Keeper and its readable intent
- `game/src/render.js` — heroes, hands, boards, mana and the duel log
- `game/src/audio.js` — synthesized sound effects, no audio files
- `game/src/shots.js` — deterministic staged states for screenshots
- `game/src/main.js` — input, turn flow and overlays
- `main.ts` — copies `game/` and `screenshots/` out and builds the dossier

MIT licensed; see LICENSE.
