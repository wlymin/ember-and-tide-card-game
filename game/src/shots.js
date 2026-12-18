// shots.js — staged, deterministic states for screenshots (?shot=play etc.).
// Each stage is a real duel state built through the same rules the game
// uses, frozen at a readable moment: the title, a mid-duel table with both
// hands and boards, the victory screen and the defeat screen.

import { CARD_BY_ID } from "./cards.js";
import { logLine, newDuel } from "./state.js";

let uid = 9000;
function staged(id, overrides = {}) {
  return { ...CARD_BY_ID[id], uid: uid++, ...overrides };
}
function onBoard(id, hp, ready) {
  const card = staged(id);
  return { ...card, maxHp: card.hp, hp, ready, justPlayed: false };
}

export function stageShot(name) {
  const state = newDuel(20261218);
  state.phase = "play";
  if (name === "title") {
    state.phase = "title";
    return state;
  }
  // A mid-duel table: round 5, both heroes hurt, both boards fielded,
  // a Guard to break, advantage pairs facing each other, full hands.
  state.round = 5;
  state.turn = "player";
  state.player.hp = 21;
  state.keeper.hp = 17;
  state.player.maxMana = 7;
  state.player.mana = 5;
  state.keeper.maxMana = 7;
  state.keeper.mana = 0;
  state.keeper.board = [onBoard("ash-golem", 2, false), onBoard("gale-rider", 4, false), onBoard("static-imp", 2, false)];
  state.player.board = [onBoard("reef-knight", 3, true), onBoard("thorn-stag", 3, true), onBoard("undertow-eel", 4, true)];
  state.player.hand = [staged("pyre-dancer"), staged("lantern-flare"), staged("bloom-witch"), staged("wild-surge"), staged("abyss-whale")];
  state.keeper.hand = [staged("ember-lord"), staged("tide-sprite"), staged("moss-titan"), staged("second-wind")];
  state.player.deck = state.player.deck.slice(0, 12);
  state.keeper.deck = state.keeper.deck.slice(0, 11);
  state.selected = state.player.board[1].uid;
  state.log = [];
  logLine(state, "— Round 5: your move (5 mana).");
  logLine(state, "Thorn Stag hits Ash Golem for 4; takes 3 back.");
  logLine(state, "The Keeper plays Gale Rider (5⚔/4♥, cost 4).");
  logLine(state, "You play Reef Knight (3⚔/5♥, cost 3).");
  logLine(state, "Static Imp struck your hero for 3 (21 ♥ left).");
  if (name === "win") {
    state.keeper.hp = 0;
    state.winner = "player";
    state.phase = "over";
    state.selected = null;
    state.stats = { played: 14, damage: 30 };
    logLine(state, "The Keeper's lantern goes out. You win!");
  }
  if (name === "lose") {
    state.player.hp = 0;
    state.keeper.hp = 9;
    state.winner = "keeper";
    state.phase = "over";
    state.selected = null;
    state.stats = { played: 11, damage: 21 };
    logLine(state, "Your lantern goes out. The Keeper wins.");
  }
  return state;
}
