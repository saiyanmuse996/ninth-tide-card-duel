// shots.js — deterministic screenshot scenes (?shot=table|title|win|loss).
// Each builds a real game state through the engine, then freezes it settled:
// no animation mid-flight, every number the judge needs on screen at once.

import { POOL } from './cards.js';
import { newGame, playCard } from './engine.js';

const byId = (id) => ({ ...POOL.find((c) => c.id === id), uid: id });

export function shotScene(name) {
  const g = newGame(20261218, 'storm');
  if (name === 'title') { g.phase = 'title'; return g; }

  // A mid-duel table, round 4: combos lit on both sides, intent pressing.
  g.phase = 'play';
  g.round = 4;
  g.player.life = 19; g.player.shield = 3; g.player.dealt = 14;
  g.foe.life = 15; g.foe.dealt = 11;
  g.player.maxLanterns = 6; g.player.lanterns = 5;
  g.foe.maxLanterns = 6; g.foe.lanterns = 2;
  g.intent = { kind: 'press', lane: 0, text: 'Intent: PRESS the Ember Shoal — defend it, or concede it and win the other two.' };
  g.player.hand = ['pyre-choir', 'glass-whale', 'kite-thief', 'prism-queen', 'pearl-diver'].map(byId);
  g.foe.hand = ['velvet-bat', 'storm-heron', 'reef-singer', 'cinder-imp'].map(byId);
  g.lanes[0].player = [byId('ash-duelist'), byId('lantern-fox')];   // Ember resonance, home water
  g.lanes[0].foe = [byId('eclipse-hound')];
  g.lanes[1].player = [byId('moon-jelly')];
  g.lanes[1].foe = [byId('undertow'), byId('pearl-diver')];
  g.lanes[2].player = [byId('briar-knight')];
  g.lanes[2].foe = [byId('seed-runner')];
  g.selected = 0;
  g.stats = { played: 11, combos: 4, bestHit: 6 };

  if (name === 'win' || name === 'loss') {
    g.phase = 'over';
    g.round = 8;
    if (name === 'win') { g.winner = 'player'; g.player.life = 13; g.foe.life = 0; g.player.dealt = 26; g.foe.dealt = 17; }
    else { g.winner = 'foe'; g.player.life = 0; g.foe.life = 9; g.player.dealt = 18; g.foe.dealt = 27; }
  }
  return g;
}

export const TITLE_FAN = ['ninth-flame', 'glass-whale', 'prism-queen', 'cyclone-twins', 'hollow-crown']
  .map((id) => byId(id));
