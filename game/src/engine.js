// engine.js — duel rules: lanterns, three shoals, resonance combos,
// a telegraphed opponent, and the clash that ends every round.

import { LANES, makeDeck, mulberry32 } from './cards.js';

export const MAX_ROUND = 9;
// The Dealer answers after seeing your plays, so it runs one lantern
// behind the tide (two on Calm, level on Maelstrom) to keep the duel fair.
export const DIFFICULTY = {
  calm:      { label: 'Calm',      foeLife: 22, foeLag: 2 },
  storm:     { label: 'Storm',     foeLife: 24, foeLag: 1 },
  maelstrom: { label: 'Maelstrom', foeLife: 29, foeLag: 1 },
};

function side(deck, life) {
  return { deck, hand: [], discard: [], life, shield: 0, lanterns: 3, maxLanterns: 3, dealt: 0 };
}

export function newGame(seed = Date.now() % 2147483647, difficulty = 'storm') {
  const rng = mulberry32(seed);
  const d = DIFFICULTY[difficulty];
  const g = {
    rng, seed, difficulty, round: 1, phase: 'title',
    player: side(makeDeck(rng), 24),
    foe: side(makeDeck(rng), d.foeLife),
    lanes: LANES.map(() => ({ player: [], foe: [] })),
    selected: -1, log: [], banner: '', intent: null, winner: null,
    stats: { played: 0, combos: 0, bestHit: 0 },
  };
  g.foe.lanterns = Math.max(2, 3 - d.foeLag);
  draw(g.player, 5); draw(g.foe, 5);
  rollIntent(g);
  return g;
}

export function draw(s, n) {
  for (let i = 0; i < n && s.deck.length; i++) s.hand.push(s.deck.pop());
}

// The Hollow Dealer announces its stance each round: readable, counterable.
export function rollIntent(g) {
  const roll = g.rng();
  if (roll < 0.4) {
    const lane = Math.floor(g.rng() * 3);
    g.intent = { kind: 'press', lane, text: `Intent: PRESS the ${LANES[lane].name} — defend it, or concede it and win the other two.` };
  } else if (roll < 0.7) {
    g.intent = { kind: 'spread', lane: -1, text: 'Intent: SPREAD across all three shoals — one strong card anywhere beats it.' };
  } else {
    g.intent = { kind: 'guard', lane: -1, text: 'Intent: GUARD — it will mend and ward. Burst now, before its life climbs.' };
  }
}

export function lanePower(g, laneIdx, who) {
  const cards = g.lanes[laneIdx][who];
  const foeCards = g.lanes[laneIdx][who === 'player' ? 'foe' : 'player'];
  let total = 0;
  for (const c of cards) {
    let p = c.power;
    if (c.effect === 'surge' && cards.some((o) => o !== c && o.suit === c.suit)) p += 2;
    if (c.effect === 'prism') p += new Set(cards.map((o) => o.suit)).size;
    if (c.suit === LANES[laneIdx].suit) p += 1; // home-water bonus
    total += p;
  }
  const suits = cards.map((c) => c.suit);
  const resonance = suits.some((s, i) => suits.indexOf(s) !== i);
  if (resonance) total += 2;
  if (new Set(suits).size >= 3) total += 3; // prism shoal
  total -= foeCards.filter((c) => c.effect === 'hex').length * 2;
  return Math.max(0, total);
}

export function comboNotes(g, laneIdx, who) {
  const cards = g.lanes[laneIdx][who];
  const notes = [];
  const suits = cards.map((c) => c.suit);
  if (suits.some((s, i) => suits.indexOf(s) !== i)) notes.push('RESONANCE +2');
  if (new Set(suits).size >= 3) notes.push('PRISM +3');
  if (cards.some((c) => c.suit === LANES[laneIdx].suit)) notes.push('HOME WATER +1');
  return notes;
}

function applyEffect(g, who, card, laneIdx) {
  const me = g[who];
  if (card.effect === 'draw') draw(me, 1);
  else if (card.effect === 'mend') me.life = Math.min(30, me.life + 2);
  else if (card.effect === 'shield') me.shield += 3;
  else if (card.effect === 'kindle') me.lanterns = Math.min(9, me.lanterns + 1);
  return laneIdx;
}

export function canPlay(g, handIdx) {
  const c = g.player.hand[handIdx];
  return g.phase === 'play' && c && c.cost <= g.player.lanterns;
}

export function playCard(g, who, handIdx, laneIdx) {
  const me = g[who];
  const card = me.hand[handIdx];
  if (!card || card.cost > me.lanterns) return null;
  if (g.lanes[laneIdx][who].length >= 3) return null;
  me.hand.splice(handIdx, 1);
  me.lanterns -= card.cost;
  g.lanes[laneIdx][who].push(card);
  applyEffect(g, who, card, laneIdx);
  if (who === 'player') g.stats.played++;
  return card;
}

// Greedy but stance-driven: press stacks one shoal, guard favours
// mend/ward cards, spread answers the player's strongest shoal last.
export function foeTurn(g) {
  const foe = g.foe;
  const played = [];
  let guard = 0;
  while (guard++ < 8) {
    let best = null;
    for (let i = 0; i < foe.hand.length; i++) {
      const c = foe.hand[i];
      if (c.cost > foe.lanterns) continue;
      for (let lane = 0; lane < 3; lane++) {
        if (g.lanes[lane].foe.length >= 3) continue;
        let score = c.power * 2 - c.cost;
        if (c.suit === LANES[lane].suit) score += 2;
        if (g.lanes[lane].foe.some((o) => o.suit === c.suit)) score += 3;
        if (c.effect === 'hex' && g.lanes[lane].player.length) score += 3;
        if (g.intent.kind === 'press' && lane === g.intent.lane) score += 6;
        if (g.intent.kind === 'spread' && g.lanes[lane].foe.length === 0) score += 4;
        if (g.intent.kind === 'guard' && (c.effect === 'mend' || c.effect === 'shield')) score += 6;
        const deficit = lanePower(g, lane, 'player') - lanePower(g, lane, 'foe');
        if (deficit > 0 && deficit <= c.power + 2) score += 5; // flip a losing shoal
        score += g.rng() * 1.5;
        if (!best || score > best.score) best = { i, lane, score };
      }
    }
    if (!best) break;
    const card = playCard(g, 'foe', best.i, best.lane);
    if (!card) break;
    played.push({ card, lane: best.lane });
  }
  return played;
}

export function clash(g) {
  const hits = [];
  for (let lane = 0; lane < 3; lane++) {
    const p = lanePower(g, lane, 'player');
    const f = lanePower(g, lane, 'foe');
    if (comboNotes(g, lane, 'player').length) g.stats.combos++;
    if (p > f) hits.push(damage(g, 'foe', p - f, lane));
    else if (f > p) hits.push(damage(g, 'player', f - p, lane));
    else hits.push({ lane, who: null, amount: 0, p, f });
    g.player.discard.push(...g.lanes[lane].player);
    g.foe.discard.push(...g.lanes[lane].foe);
    g.lanes[lane] = { player: [], foe: [] };
  }
  return hits;
}

function damage(g, who, amount, lane) {
  const s = g[who];
  const blocked = Math.min(s.shield, amount);
  s.shield -= blocked;
  const through = amount - blocked;
  s.life -= through;
  const attacker = who === 'player' ? g.foe : g.player;
  attacker.dealt += through;
  if (who === 'foe') g.stats.bestHit = Math.max(g.stats.bestHit, through);
  return { lane, who, amount: through, blocked };
}

export function nextRound(g) {
  if (g.player.life <= 0 || g.foe.life <= 0 || g.round >= MAX_ROUND) {
    g.phase = 'over';
    if (g.foe.life <= 0 && g.player.life > 0) g.winner = 'player';
    else if (g.player.life <= 0) g.winner = 'foe';
    else if (g.player.life !== g.foe.life) g.winner = g.player.life > g.foe.life ? 'player' : 'foe';
    else g.winner = g.player.dealt > g.foe.dealt ? 'player' : 'foe';
    return false;
  }
  g.round++;
  for (const s of [g.player, g.foe]) {
    s.maxLanterns = Math.min(8, s.maxLanterns + 1);
    s.lanterns = s.maxLanterns;
    draw(s, s.hand.length < 3 ? 2 : 1);
  }
  g.foe.lanterns = Math.max(2, g.foe.maxLanterns - DIFFICULTY[g.difficulty].foeLag);
  g.selected = -1;
  g.phase = 'play';
  rollIntent(g);
  return true;
}
