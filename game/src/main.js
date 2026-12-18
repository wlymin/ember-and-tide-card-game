// main.js — Ember & Tide: wires input, turns and overlays together.
// Click a card in hand (or press 1-6) to play it; click a ready ally,
// then a highlighted target, to attack; E or the button ends your turn
// and the Lantern Keeper answers. First hero to 0 ♥ loses.

import { attack, endTurn, legalTargets, newDuel, playCard } from "./state.js";
import { keeperTakeTurn } from "./ai.js";
import { cardElement, floatNumber, render, shake } from "./render.js";
import { sfx, toggleSound } from "./audio.js";
import { stageShot } from "./shots.js";
import { CARD_BY_ID } from "./cards.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

let state = shot ? stageShot(shot) : newDuel(Number(params.get("seed")) || undefined);
let busy = false;

function banner() {
  if (state.winner === "player") return "Victory — the Keeper's lantern is dark.";
  if (state.winner === "keeper") return "Defeat — your lantern has gone out.";
  if (state.turn === "keeper") return "The Keeper is taking its turn…";
  if (state.selected) {
    const attacker = state.player.board.find((c) => c.uid === state.selected);
    const targets = legalTargets(state, "player");
    return `${attacker.name} ready (${attacker.atk}⚔) — choose a target${targets.includes("hero") ? ", or strike the Keeper directly" : " (Guard blocks the hero)"}.`;
  }
  const ready = state.player.board.filter((c) => c.ready).length;
  return `Your move — ${state.player.mana} mana${ready ? `, ${ready} ally${ready > 1 ? "ies" : ""} ready to attack` : ""}. Play a card or end your turn.`;
}

function refresh() {
  render(state, handlers, banner());
  if (state.phase === "over") showEndOverlay();
}

function heroEl(who) { return $(who === "player" ? "player-hero" : "keeper-hero"); }

function afterAction(before) {
  if (state.player.hp < before.playerHp) { floatNumber(heroEl("player"), `-${before.playerHp - state.player.hp} ♥`, "dmg"); shake(heroEl("player")); sfx.hurt(); }
  if (state.keeper.hp < before.keeperHp) { floatNumber(heroEl("keeper"), `-${before.keeperHp - state.keeper.hp} ♥`, "dmg"); shake(heroEl("keeper")); sfx.hurt(); }
  if (state.player.hp > before.playerHp) { floatNumber(heroEl("player"), `+${state.player.hp - before.playerHp} ♥`, "heal"); sfx.heal(); }
  if (state.keeper.hp > before.keeperHp) { floatNumber(heroEl("keeper"), `+${state.keeper.hp - before.keeperHp} ♥`, "heal"); }
  refresh();
}
function snapshot() { return { playerHp: state.player.hp, keeperHp: state.keeper.hp }; }

const handlers = {
  onPlayCard(card) {
    if (busy || state.phase !== "play") return;
    const before = snapshot();
    if (playCard(state, "player", card.uid)) { sfx.playCard(); afterAction(before); }
    else sfx.error();
  },
  onSelectAttacker(creature) {
    if (busy || state.phase !== "play" || state.turn !== "player") return;
    if (!creature.ready) { sfx.error(); return; }
    state.selected = state.selected === creature.uid ? null : creature.uid;
    sfx.select();
    refresh();
  },
  onTarget(uid) {
    if (busy || !state.selected) return;
    const before = snapshot();
    if (attack(state, "player", state.selected, uid)) { sfx.attack(); afterAction(before); }
    else sfx.error();
  },
};

$("keeper-hero").addEventListener("click", () => handlers.onTarget("hero"));

function playerEndTurn() {
  if (busy || state.phase !== "play" || state.turn !== "player" || state.winner) return;
  busy = true;
  state.selected = null;
  endTurn(state);
  sfx.turn();
  refresh();
  // Let the Keeper's actions land one at a time so they can be read.
  const steps = [];
  const before = snapshot();
  keeperTakeTurn(state, (label) => steps.push(label));
  let i = 0;
  const timer = setInterval(() => {
    i += 1;
    refresh();
    if (i >= Math.max(steps.length, 1) || state.winner) {
      clearInterval(timer);
      if (!state.winner) { endTurn(state); sfx.draw(); }
      busy = false;
      afterAction(before);
    }
  }, 650);
}
$("end-turn").addEventListener("click", playerEndTurn);

function showTitle() {
  $("overlay").classList.add("show");
  $("overlay-art").textContent = "▲ ● ◆ ★";
  $("overlay-title").textContent = "EMBER & TIDE";
  $("overlay-btn").textContent = "Light the lantern — play";
  const showcase = $("overlay-cards");
  showcase.innerHTML = "";
  for (const id of ["ember-lord", "abyss-whale", "moss-titan", "tempest-roc"]) {
    showcase.appendChild(cardElement({ ...CARD_BY_ID[id], uid: id }, { extraClass: "showcase" }));
  }
}

function showEndOverlay() {
  const won = state.winner === "player";
  $("overlay").classList.add("show");
  $("overlay-art").textContent = won ? "★ ▲ ★" : "● ◆ ●";
  $("overlay-title").textContent = won ? "VICTORY" : "DEFEAT";
  $("overlay-text").innerHTML = won
    ? `The Keeper's lantern goes out and the tide goes quiet. You finished at <b>${state.player.hp} ♥</b> in round ${state.round}, playing ${state.stats.played} cards and dealing ${state.stats.damage} damage to the Keeper.`
    : `Your lantern gutters and dies; the Keeper keeps the shore. It finished at <b>${state.keeper.hp} ♥</b> in round ${state.round}. Field a Guard earlier, and hunt element advantage (+2) — the rematch is yours to take.`;
  $("overlay-cards").innerHTML = "";
  $("overlay-btn").textContent = won ? "Play again — new duel" : "Rematch the Keeper";
  if (!shot) (won ? sfx.win : sfx.lose)();
}

$("overlay-btn").addEventListener("click", () => {
  if (state.phase === "title") {
    state.phase = "play";
    $("overlay").classList.remove("show");
    sfx.turn();
    refresh();
  } else {
    state = newDuel();
    state.phase = "play";
    $("overlay").classList.remove("show");
    refresh();
  }
});

$("sound-btn").addEventListener("click", () => {
  $("sound-btn").textContent = toggleSound() ? "♪ Sound on" : "♪ Sound off";
});

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "m") { $("sound-btn").click(); return; }
  if (state.phase === "title" && (key === " " || key === "enter")) { $("overlay-btn").click(); return; }
  if (state.phase !== "play" || busy) return;
  if (key >= "1" && key <= "7") {
    const card = state.player.hand[Number(key) - 1];
    if (card) handlers.onPlayCard(card);
  } else if (key === "e" || key === "enter") playerEndTurn();
  else if (key === "escape") { state.selected = null; refresh(); }
});

// Boot: title first, unless a screenshot stage asks for a frozen moment.
if (shot === "title" || !shot) showTitle();
if (shot === "win" || shot === "lose") showEndOverlay();
refresh();
