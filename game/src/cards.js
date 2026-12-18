// cards.js — the four elements and every card in Ember & Tide.
// Each element is told apart by colour AND shape, never by text alone:
// Ember is an orange triangle, Tide a blue disc, Grove a green diamond,
// Storm a gold star. Advantage runs Ember > Grove > Storm > Tide > Ember.

export const ELEMENTS = {
  ember: { name: "Ember", shape: "▲", beats: "grove", hue: "#ff7a3c", deep: "#8f2d0c" },
  tide:  { name: "Tide",  shape: "●", beats: "ember", hue: "#3fa7ff", deep: "#0d3f73" },
  grove: { name: "Grove", shape: "◆", beats: "storm", hue: "#57d977", deep: "#14532a" },
  storm: { name: "Storm", shape: "★", beats: "tide",  hue: "#ffd23c", deep: "#7a5410" },
};

export function advantageBonus(attackerElement, defenderElement) {
  return ELEMENTS[attackerElement].beats === defenderElement ? 2 : 0;
}

// kind: "creature" fields a body with atk/hp; "spell" resolves at once.
// Keywords: guard (must be attacked first), swift (attacks the turn it is
// played), drain (heals its hero for the damage it deals to a hero),
// spark N (deals N damage to the enemy hero when played),
// mend N (heals its hero N), draw N, blast N (N damage to all enemy creatures).
export const CARD_POOL = [
  { id: "cinder-fox",    name: "Cinder Fox",    element: "ember", kind: "creature", cost: 1, atk: 2, hp: 1, swift: true,  text: "Swift. A spark with ears." },
  { id: "ash-golem",     name: "Ash Golem",     element: "ember", kind: "creature", cost: 3, atk: 3, hp: 4, guard: true,  text: "Guard. It remembers being a mountain." },
  { id: "pyre-dancer",   name: "Pyre Dancer",   element: "ember", kind: "creature", cost: 4, atk: 5, hp: 3, spark: 2,     text: "Spark 2: burns the enemy hero for 2 when played." },
  { id: "ember-lord",    name: "Ember Lord",    element: "ember", kind: "creature", cost: 6, atk: 7, hp: 6, guard: true,  text: "Guard. The last coal in the world, crowned." },
  { id: "tide-sprite",   name: "Tide Sprite",   element: "tide",  kind: "creature", cost: 1, atk: 1, hp: 3, mend: 2,      text: "Mend 2: heals your hero for 2 when played." },
  { id: "reef-knight",   name: "Reef Knight",   element: "tide",  kind: "creature", cost: 3, atk: 3, hp: 5, guard: true,  text: "Guard. Coral plate, patient heart." },
  { id: "undertow-eel",  name: "Undertow Eel",  element: "tide",  kind: "creature", cost: 4, atk: 4, hp: 4, drain: true,  text: "Drain: heals your hero when it strikes the enemy hero." },
  { id: "abyss-whale",   name: "Abyss Whale",   element: "tide",  kind: "creature", cost: 7, atk: 8, hp: 9,              text: "It surfaces once a century. Today is the day." },
  { id: "seedling",      name: "Seedling",      element: "grove", kind: "creature", cost: 1, atk: 1, hp: 2, draw: 1,      text: "Draw 1 when played. Small, but listening." },
  { id: "thorn-stag",    name: "Thorn Stag",    element: "grove", kind: "creature", cost: 3, atk: 4, hp: 3, swift: true,  text: "Swift. Antlers like a briar fence." },
  { id: "moss-titan",    name: "Moss Titan",    element: "grove", kind: "creature", cost: 5, atk: 4, hp: 8, guard: true,  text: "Guard. A hill that decided to walk." },
  { id: "bloom-witch",   name: "Bloom Witch",   element: "grove", kind: "creature", cost: 4, atk: 3, hp: 4, mend: 4,      text: "Mend 4: heals your hero for 4 when played." },
  { id: "static-imp",    name: "Static Imp",    element: "storm", kind: "creature", cost: 2, atk: 3, hp: 2, swift: true,  text: "Swift. It giggles in thunder." },
  { id: "gale-rider",    name: "Gale Rider",    element: "storm", kind: "creature", cost: 4, atk: 5, hp: 4,              text: "She races the weather home." },
  { id: "tempest-roc",   name: "Tempest Roc",   element: "storm", kind: "creature", cost: 6, atk: 6, hp: 6, spark: 3,     text: "Spark 3: burns the enemy hero for 3 when played." },
  { id: "lantern-flare", name: "Lantern Flare", element: "ember", kind: "spell",    cost: 2, blast: 2,               text: "Blast 2: deal 2 damage to every enemy creature." },
  { id: "second-wind",   name: "Second Wind",   element: "tide",  kind: "spell",    cost: 2, mend: 6, draw: 1,        text: "Heal your hero for 6 and draw 1." },
  { id: "wild-surge",    name: "Wild Surge",    element: "storm", kind: "spell",    cost: 1, draw: 2,                text: "Draw 2. The storm provides." },
  { id: "root-snare",    name: "Root Snare",    element: "grove", kind: "spell",    cost: 3, blast: 3,               text: "Blast 3: deal 3 damage to every enemy creature." },
];

export const CARD_BY_ID = Object.fromEntries(CARD_POOL.map((card) => [card.id, card]));

// A 26-card deck: cheap plays early, two finishers, answers in every element.
export const DECK_RECIPE = [
  "cinder-fox", "cinder-fox", "tide-sprite", "tide-sprite", "seedling", "seedling",
  "static-imp", "static-imp", "ash-golem", "reef-knight", "thorn-stag", "thorn-stag",
  "pyre-dancer", "undertow-eel", "gale-rider", "bloom-witch",
  "moss-titan", "tempest-roc", "ember-lord", "abyss-whale",
  "lantern-flare", "second-wind", "wild-surge", "wild-surge", "root-snare", "ash-golem",
];

export function keywordLine(card) {
  const words = [];
  if (card.guard) words.push("GUARD");
  if (card.swift) words.push("SWIFT");
  if (card.drain) words.push("DRAIN");
  if (card.spark) words.push(`SPARK ${card.spark}`);
  if (card.mend) words.push(`MEND ${card.mend}`);
  if (card.draw) words.push(`DRAW ${card.draw}`);
  if (card.blast) words.push(`BLAST ${card.blast}`);
  return words.join(" · ");
}
