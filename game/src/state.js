// state.js — the duel's rules: turns, mana, playing cards, combat.
// Pure game logic with no DOM, so the same state can be staged for
// screenshots and driven by the Keeper AI.

import { CARD_BY_ID, DECK_RECIPE, advantageBonus } from "./cards.js";

export const HERO_HP = 30;
export const BOARD_LIMIT = 4;
export const HAND_LIMIT = 7;

let nextUid = 1;

// Small deterministic RNG so a seed always deals the same duel.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shuffledDeck(rng) {
  const deck = DECK_RECIPE.map((id) => ({ ...CARD_BY_ID[id], uid: nextUid++ }));
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function makeSide(rng) {
  return {
    hp: HERO_HP, maxHp: HERO_HP, mana: 0, maxMana: 0,
    deck: shuffledDeck(rng), hand: [], board: [], fatigue: 0,
  };
}

export function newDuel(seed = Date.now() % 100000) {
  const rng = makeRng(seed);
  const state = {
    seed, rng, round: 1, turn: "player", phase: "title",
    player: makeSide(rng), keeper: makeSide(rng),
    selected: null, log: [], winner: null, stats: { played: 0, damage: 0 },
  };
  for (let i = 0; i < 5; i++) { drawCard(state, "player"); drawCard(state, "keeper"); }
  beginTurn(state, "player");
  return state;
}

export function other(who) { return who === "player" ? "keeper" : "player"; }
export function heroName(who) { return who === "player" ? "You" : "The Keeper"; }

export function logLine(state, text) {
  state.log.unshift(text);
  if (state.log.length > 14) state.log.pop();
}

export function drawCard(state, who) {
  const side = state[who];
  if (side.deck.length === 0) {
    side.fatigue += 1;
    hurtHero(state, who, side.fatigue, "an empty deck");
    return null;
  }
  const card = side.deck.pop();
  if (side.hand.length < HAND_LIMIT) side.hand.push(card);
  return card;
}

export function beginTurn(state, who) {
  const side = state[who];
  state.turn = who;
  side.maxMana = Math.min(3 + state.round - 1, 8);
  side.mana = side.maxMana;
  for (const creature of side.board) creature.ready = true;
  state.selected = null;
}

export function canPlay(state, who, card) {
  const side = state[who];
  if (state.phase !== "play" || state.turn !== who || state.winner) return false;
  if (card.cost > side.mana) return false;
  if (card.kind === "creature" && side.board.length >= BOARD_LIMIT) return false;
  return true;
}

export function hurtHero(state, who, amount, source) {
  const side = state[who];
  side.hp -= amount;
  logLine(state, `${heroName(who)} take${who === "player" ? "" : "s"} ${amount} damage from ${source} (${Math.max(side.hp, 0)} ♥ left).`);
  checkWinner(state);
}

export function healHero(state, who, amount) {
  const side = state[who];
  const healed = Math.min(amount, side.maxHp - side.hp);
  side.hp += healed;
  if (healed > 0) logLine(state, `${heroName(who)} heal${who === "player" ? "" : "s"} ${healed} ♥ (${side.hp} ♥).`);
  return healed;
}

function resolveOnPlay(state, who, card) {
  const foe = other(who);
  if (card.spark) hurtHero(state, foe, card.spark, card.name);
  if (card.mend) healHero(state, who, card.mend);
  if (card.draw) for (let i = 0; i < card.draw; i++) drawCard(state, who);
  if (card.blast) {
    for (const creature of [...state[foe].board]) {
      creature.hp -= card.blast + advantageBonus(card.element, creature.element);
    }
    sweepDead(state);
    logLine(state, `${card.name} blasts every enemy creature for ${card.blast} (+2 where its element wins).`);
  }
}

export function playCard(state, who, uid) {
  const side = state[who];
  const index = side.hand.findIndex((card) => card.uid === uid);
  if (index < 0) return false;
  const card = side.hand[index];
  if (!canPlay(state, who, card)) return false;
  side.hand.splice(index, 1);
  side.mana -= card.cost;
  if (who === "player") state.stats.played += 1;
  if (card.kind === "creature") {
    const creature = { ...card, maxHp: card.hp, ready: Boolean(card.swift), justPlayed: !card.swift };
    side.board.push(creature);
    logLine(state, `${heroName(who)} play${who === "player" ? "" : "s"} ${card.name} (${card.atk}⚔/${card.hp}♥, cost ${card.cost}).`);
  } else {
    logLine(state, `${heroName(who)} cast${who === "player" ? "" : "s"} ${card.name} (cost ${card.cost}).`);
  }
  resolveOnPlay(state, who, card);
  checkWinner(state);
  return true;
}

export function guardBlockers(state, defender) {
  return state[defender].board.filter((creature) => creature.guard);
}

// Legal attack targets for a ready creature: Guard creatures first,
// otherwise any enemy creature or the enemy hero ("hero").
export function legalTargets(state, who) {
  const guards = guardBlockers(state, other(who));
  if (guards.length > 0) return guards.map((creature) => creature.uid);
  return [...state[other(who)].board.map((creature) => creature.uid), "hero"];
}

export function attack(state, who, attackerUid, target) {
  const side = state[who];
  const foe = other(who);
  const attacker = side.board.find((creature) => creature.uid === attackerUid);
  if (!attacker || !attacker.ready || state.turn !== who || state.winner) return false;
  if (!legalTargets(state, who).includes(target)) return false;
  attacker.ready = false;
  if (target === "hero") {
    if (who === "player") state.stats.damage += attacker.atk;
    hurtHero(state, foe, attacker.atk, attacker.name);
    if (attacker.drain) healHero(state, who, attacker.atk);
  } else {
    const defender = state[foe].board.find((creature) => creature.uid === target);
    const dealt = attacker.atk + advantageBonus(attacker.element, defender.element);
    const taken = defender.atk + advantageBonus(defender.element, attacker.element);
    defender.hp -= dealt;
    attacker.hp -= taken;
    logLine(state, `${attacker.name} hits ${defender.name} for ${dealt}${dealt > attacker.atk ? " (element advantage +2)" : ""}; takes ${taken} back.`);
    sweepDead(state);
  }
  state.selected = null;
  checkWinner(state);
  return true;
}

export function sweepDead(state) {
  for (const who of ["player", "keeper"]) {
    const dead = state[who].board.filter((creature) => creature.hp <= 0);
    for (const creature of dead) logLine(state, `${creature.name} falls.`);
    state[who].board = state[who].board.filter((creature) => creature.hp > 0);
  }
}

export function checkWinner(state) {
  if (state.winner) return state.winner;
  if (state.keeper.hp <= 0) state.winner = "player";
  else if (state.player.hp <= 0) state.winner = "keeper";
  if (state.winner) {
    state.phase = "over";
    logLine(state, state.winner === "player" ? "The Keeper's lantern goes out. You win!" : "Your lantern goes out. The Keeper wins.");
  }
  return state.winner;
}

export function endTurn(state) {
  if (state.winner) return;
  const next = other(state.turn);
  if (next === "player") state.round += 1;
  drawCard(state, next);
  beginTurn(state, next);
  logLine(state, next === "player" ? `— Round ${state.round}: your move (${state.player.mana} mana).` : "— The Keeper's move.");
}
