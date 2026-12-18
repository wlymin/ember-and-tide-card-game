// ai.js — the Lantern Keeper: a readable opponent.
// Its intent line tells the player what it plans to do next turn, and its
// choices follow rules the player can learn and counter: clear Guard first,
// trade only when the trade is favourable or lethal is near, otherwise go
// for the hero. Element advantage (+2) is always priced into its trades.

import { advantageBonus } from "./cards.js";
import { attack, canPlay, legalTargets, playCard } from "./state.js";

function boardPower(board) {
  return board.reduce((sum, creature) => sum + creature.atk, 0);
}

// What the Keeper will try to do on its turn, shown before it happens.
export function keeperIntent(state) {
  const keeper = state.keeper;
  const ready = keeper.board.filter((creature) => creature.ready);
  const face = boardPower(ready);
  const guards = state.player.board.filter((creature) => creature.guard);
  if (state.player.hp <= face && guards.length === 0) return "Intent: lethal — it will strike your hero for the win!";
  if (guards.length > 0) return `Intent: break your Guard (${guards.map((g) => g.name).join(", ")}) first.`;
  const big = [...keeper.hand].filter((card) => card.cost <= keeper.maxMana + 1)
    .sort((a, b) => b.cost - a.cost)[0];
  if (big && keeper.board.length < 4) return `Intent: play ${big.name} (cost ${big.cost}), then attack your hero for ${face}.`;
  if (face > 0) return `Intent: attack your hero for ${face} unless you field a Guard.`;
  return "Intent: build its board and wait.";
}

function bestTrade(state, attacker) {
  let best = null;
  for (const uid of legalTargets(state, "keeper")) {
    if (uid === "hero") continue;
    const defender = state.player.board.find((creature) => creature.uid === uid);
    const dealt = attacker.atk + advantageBonus(attacker.element, defender.element);
    const taken = defender.atk + advantageBonus(defender.element, attacker.element);
    const kills = dealt >= defender.hp;
    const survives = taken < attacker.hp;
    // Score a trade: killing a bigger threat while surviving is best.
    const score = (kills ? defender.atk * 2 + defender.cost : dealt) - (survives ? 0 : attacker.atk + attacker.cost);
    if (!best || score > best.score) best = { uid, score, kills, survives };
  }
  return best;
}

// Plays the Keeper's whole turn, calling `step` after each action so the
// UI can animate them one at a time. Returns the list of actions taken.
export function keeperTakeTurn(state, step) {
  const actions = [];
  const act = (label) => { actions.push(label); if (step) step(label); };

  // 1. Play cards: biggest affordable creature first, spells when they matter.
  let guard = 0;
  while (guard++ < 8 && !state.winner) {
    const playable = state.keeper.hand.filter((card) => canPlay(state, "keeper", card));
    if (playable.length === 0) break;
    const enemyBoard = state.player.board.length;
    const choice = playable.sort((a, b) => {
      const value = (card) => card.cost
        + (card.kind === "spell" && card.blast ? enemyBoard * 1.5 : 0)
        + (card.mend && state.keeper.hp < 18 ? 2 : 0)
        - (card.kind === "spell" && card.blast && enemyBoard === 0 ? 99 : 0);
      return value(b) - value(a);
    })[0];
    if (choice.kind === "spell" && choice.blast && enemyBoard === 0) break;
    if (!playCard(state, "keeper", choice.uid)) break;
    act(`played ${choice.name}`);
  }

  // 2. Attack with every ready creature, largest first.
  const attackers = [...state.keeper.board].filter((creature) => creature.ready)
    .sort((a, b) => b.atk - a.atk);
  for (const attacker of attackers) {
    if (state.winner || !attacker.ready) continue;
    const targets = legalTargets(state, "keeper");
    const trade = bestTrade(state, attacker);
    const faceOpen = targets.includes("hero");
    const lethalSoon = state.player.hp <= boardPower(state.keeper.board.filter((c) => c.ready));
    if (faceOpen && (lethalSoon || !trade || trade.score < attacker.atk)) {
      attack(state, "keeper", attacker.uid, "hero");
      act(`${attacker.name} struck your hero`);
    } else if (trade) {
      attack(state, "keeper", attacker.uid, trade.uid);
      act(`${attacker.name} traded into your board`);
    } else if (faceOpen) {
      attack(state, "keeper", attacker.uid, "hero");
      act(`${attacker.name} struck your hero`);
    }
  }
  return actions;
}
