// cards.js — the four suits and the 24-card pool both duelists draw from.
// Every card: lantern cost, clash power, one readable effect, original art
// described by a seed the renderer turns into layered suit-shapes.

export const SUITS = {
  ember: { name: 'Ember', shape: '▲', color: '#ff7a3c', deep: '#7a2408', glow: 'rgba(255,122,60,.55)' },
  tide:  { name: 'Tide',  shape: '●', color: '#2fd4e8', deep: '#075a6b', glow: 'rgba(47,212,232,.55)' },
  gale:  { name: 'Gale',  shape: '◆', color: '#9be15d', deep: '#2f5c12', glow: 'rgba(155,225,93,.5)' },
  dusk:  { name: 'Dusk',  shape: '✦', color: '#c792ff', deep: '#451a75', glow: 'rgba(199,146,255,.55)' },
};

export const LANES = [
  { name: 'Ember Shoal', suit: 'ember' },
  { name: 'Tide Shoal', suit: 'tide' },
  { name: 'Gale Shoal', suit: 'gale' },
];

// effect kinds: none | draw | mend | shield | hex | kindle | surge | prism
export const POOL = [
  { id: 'cinder-imp',    name: 'Cinder Imp',      suit: 'ember', cost: 1, power: 2, effect: 'none',   text: 'Small, loud, first to the fire.' },
  { id: 'lantern-fox',   name: 'Lantern Fox',     suit: 'ember', cost: 2, power: 3, effect: 'kindle', text: 'Kindle: gain 1 lantern.' },
  { id: 'ash-duelist',   name: 'Ash Duelist',     suit: 'ember', cost: 2, power: 4, effect: 'surge',  text: 'Surge: +2 power beside an Ember ally.' },
  { id: 'magma-tortoise',name: 'Magma Tortoise',  suit: 'ember', cost: 3, power: 4, effect: 'shield', text: 'Ward: gain 3 shield.' },
  { id: 'pyre-choir',    name: 'Pyre Choir',      suit: 'ember', cost: 4, power: 6, effect: 'surge',  text: 'Surge: +2 power beside an Ember ally.' },
  { id: 'ninth-flame',   name: 'The Ninth Flame', suit: 'ember', cost: 6, power: 9, effect: 'hex',    text: 'Hex: enemy cards here lose 2 power.' },
  { id: 'pearl-diver',   name: 'Pearl Diver',     suit: 'tide',  cost: 1, power: 2, effect: 'draw',   text: 'Draw a card.' },
  { id: 'reef-singer',   name: 'Reef Singer',     suit: 'tide',  cost: 2, power: 3, effect: 'mend',   text: 'Mend: restore 2 life.' },
  { id: 'undertow',      name: 'Undertow',        suit: 'tide',  cost: 2, power: 3, effect: 'hex',    text: 'Hex: enemy cards here lose 2 power.' },
  { id: 'glass-whale',   name: 'Glass Whale',     suit: 'tide',  cost: 4, power: 6, effect: 'shield', text: 'Ward: gain 3 shield.' },
  { id: 'moon-jelly',    name: 'Moon Jelly Court',suit: 'tide',  cost: 3, power: 4, effect: 'draw',   text: 'Draw a card.' },
  { id: 'leviathan',     name: 'Bell Leviathan',  suit: 'tide',  cost: 6, power: 9, effect: 'mend',   text: 'Mend: restore 2 life.' },
  { id: 'kite-thief',    name: 'Kite Thief',      suit: 'gale',  cost: 1, power: 3, effect: 'none',   text: 'Steals the wind, keeps the change.' },
  { id: 'seed-runner',   name: 'Seed Runner',     suit: 'gale',  cost: 1, power: 2, effect: 'kindle', text: 'Kindle: gain 1 lantern.' },
  { id: 'storm-heron',   name: 'Storm Heron',     suit: 'gale',  cost: 3, power: 5, effect: 'surge',  text: 'Surge: +2 power beside a Gale ally.' },
  { id: 'briar-knight',  name: 'Briar Knight',    suit: 'gale',  cost: 3, power: 4, effect: 'shield', text: 'Ward: gain 3 shield.' },
  { id: 'cyclone-twins', name: 'Cyclone Twins',   suit: 'gale',  cost: 5, power: 7, effect: 'draw',   text: 'Draw a card.' },
  { id: 'world-tree',    name: 'Sapling of Hours',suit: 'gale',  cost: 5, power: 6, effect: 'mend',   text: 'Mend: restore 2 life.' },
  { id: 'moth-oracle',   name: 'Moth Oracle',     suit: 'dusk',  cost: 2, power: 3, effect: 'draw',   text: 'Draw a card.' },
  { id: 'velvet-bat',    name: 'Velvet Bat',      suit: 'dusk',  cost: 2, power: 4, effect: 'none',   text: 'Hears your plan. Smiles anyway.' },
  { id: 'eclipse-hound', name: 'Eclipse Hound',   suit: 'dusk',  cost: 3, power: 5, effect: 'hex',    text: 'Hex: enemy cards here lose 2 power.' },
  { id: 'star-cartog',   name: 'Star Cartographer',suit:'dusk',  cost: 3, power: 4, effect: 'kindle', text: 'Kindle: gain 1 lantern.' },
  { id: 'prism-queen',   name: 'Prism Queen',     suit: 'dusk',  cost: 5, power: 6, effect: 'prism',  text: 'Prism: +1 power per suit in this shoal.' },
  { id: 'hollow-crown',  name: 'The Hollow Crown',suit: 'dusk',  cost: 7, power: 10,effect: 'hex',    text: 'Hex: enemy cards here lose 2 power.' },
];

let uid = 0;
export function makeDeck(rng) {
  const deck = [];
  for (const c of POOL) deck.push({ ...c, uid: ++uid });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
