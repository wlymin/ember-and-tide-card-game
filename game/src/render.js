// render.js — draws the table: heroes, hands, boards, mana and the log.
// Cards are DOM elements so every value stays crisp and readable at
// thumbnail size; element colour + shape carry the suit at a glance.

import { ELEMENTS, keywordLine } from "./cards.js";
import { canPlay, legalTargets } from "./state.js";
import { keeperIntent } from "./ai.js";

const $ = (id) => document.getElementById(id);

export function cardElement(card, options = {}) {
  const el = ELEMENTS[card.element];
  const node = document.createElement("div");
  node.className = `card el-${card.element}` + (options.extraClass ? ` ${options.extraClass}` : "");
  node.dataset.uid = card.uid;
  node.style.setProperty("--hue", el.hue);
  node.style.setProperty("--deep", el.deep);
  const stats = card.kind === "creature"
    ? `<span class="stat atk">${card.atk}⚔</span><span class="stat hp">${card.hp}♥</span>`
    : `<span class="stat spell-kind">SPELL</span>`;
  node.innerHTML = `
    <div class="card-top"><span class="cost" title="Mana cost">${card.cost}</span>
      <span class="card-name">${card.name}</span></div>
    <div class="card-art"><span class="shape">${el.shape}</span><span class="el-name">${el.name}</span></div>
    <div class="card-keywords">${keywordLine(card) || "—"}</div>
    <div class="card-text">${card.text}</div>
    <div class="card-stats">${stats}</div>`;
  if (options.onClick) node.addEventListener("click", () => options.onClick(card));
  return node;
}

function cardBack(index) {
  const node = document.createElement("div");
  node.className = "card card-back";
  node.innerHTML = `<span class="back-mark">▲●</span><span class="back-mark">◆★</span>`;
  node.style.setProperty("--i", index);
  return node;
}

function renderHeroes(state) {
  $("round-label").textContent = `Round ${state.round}`;
  $("score-label").textContent = `You ${Math.max(state.player.hp, 0)} ♥  ·  Keeper ${Math.max(state.keeper.hp, 0)} ♥`;
  $("keeper-hp").textContent = `${Math.max(state.keeper.hp, 0)} ♥`;
  $("player-hp").textContent = `${Math.max(state.player.hp, 0)} ♥`;
  $("keeper-hp-fill").style.width = `${Math.max(state.keeper.hp, 0) / state.keeper.maxHp * 100}%`;
  $("player-hp-fill").style.width = `${Math.max(state.player.hp, 0) / state.player.maxHp * 100}%`;
  $("keeper-sub").textContent = `Mana ${state.keeper.mana}/${state.keeper.maxMana} · Deck ${state.keeper.deck.length} · Hand ${state.keeper.hand.length}`;
  $("player-sub").textContent = `Mana ${state.player.mana}/${state.player.maxMana} · Deck ${state.player.deck.length} · Hand ${state.player.hand.length}`;
  $("keeper-intent").textContent = keeperIntent(state);
  const pips = $("mana-pips");
  pips.innerHTML = "";
  for (let i = 0; i < state.player.maxMana; i++) {
    const pip = document.createElement("span");
    pip.className = "pip" + (i < state.player.mana ? " full" : "");
    pip.textContent = "◆";
    pips.appendChild(pip);
  }
}

function renderBoards(state, handlers) {
  const targets = state.selected ? legalTargets(state, "player") : [];
  const keeperBoard = $("keeper-board");
  keeperBoard.innerHTML = state.keeper.board.length ? "" : `<div class="empty-slot">Keeper's board is empty</div>`;
  for (const creature of state.keeper.board) {
    const node = cardElement(creature, {
      extraClass: "on-board" + (targets.includes(creature.uid) ? " targetable" : ""),
      onClick: () => handlers.onTarget(creature.uid),
    });
    if (creature.hp < creature.maxHp) node.classList.add("wounded");
    keeperBoard.appendChild(node);
  }
  const playerBoard = $("player-board");
  playerBoard.innerHTML = state.player.board.length ? "" : `<div class="empty-slot">Your board is empty — play a creature from your hand</div>`;
  for (const creature of state.player.board) {
    const ready = creature.ready && state.turn === "player" && !state.winner;
    const node = cardElement(creature, {
      extraClass: "on-board" + (ready ? " ready" : " spent") + (state.selected === creature.uid ? " selected" : ""),
      onClick: () => handlers.onSelectAttacker(creature),
    });
    if (creature.hp < creature.maxHp) node.classList.add("wounded");
    if (ready) node.title = "Ready — click, then choose a target";
    playerBoard.appendChild(node);
  }
  $("keeper-hero").classList.toggle("targetable", targets.includes("hero"));
}

function renderHands(state, handlers) {
  const keeperHand = $("keeper-hand");
  keeperHand.innerHTML = "";
  state.keeper.hand.forEach((card, i) => keeperHand.appendChild(cardBack(i)));
  const playerHand = $("player-hand");
  playerHand.innerHTML = "";
  state.player.hand.forEach((card, i) => {
    const playable = canPlay(state, "player", card);
    const node = cardElement(card, {
      extraClass: "in-hand" + (playable ? " playable" : " unplayable"),
      onClick: () => handlers.onPlayCard(card),
    });
    node.style.setProperty("--i", i);
    const key = document.createElement("span");
    key.className = "key-hint";
    key.textContent = i + 1;
    node.appendChild(key);
    playerHand.appendChild(node);
  });
}

export function render(state, handlers, bannerText) {
  renderHeroes(state);
  renderBoards(state, handlers);
  renderHands(state, handlers);
  $("log").innerHTML = state.log.slice(0, 9).map((line) => `<li>${line}</li>`).join("");
  const endBtn = $("end-turn");
  endBtn.disabled = state.turn !== "player" || Boolean(state.winner) || state.phase !== "play";
  endBtn.textContent = state.turn === "player" ? "End turn ⏎" : "Keeper is thinking…";
  if (bannerText) $("banner").textContent = bannerText;
}

// Floating damage / heal numbers over a hero or board card.
export function floatNumber(anchorEl, text, className) {
  if (!anchorEl) return;
  const rect = anchorEl.getBoundingClientRect();
  const node = document.createElement("div");
  node.className = `float-num ${className}`;
  node.textContent = text;
  node.style.left = `${rect.left + rect.width / 2}px`;
  node.style.top = `${rect.top + 6}px`;
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 1100);
}

export function shake(el) {
  if (!el) return;
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
}
