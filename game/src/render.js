// render.js — every screen as HTML: title, the lantern table, win, loss.
// Cards are pure CSS art: suit colour, shape glyph, orbit rings, big numbers.

import { LANES, POOL, SUITS } from './cards.js';
import { comboNotes, lanePower, MAX_ROUND } from './engine.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

export function cardHtml(card, cls = '', extra = '') {
  const s = SUITS[card.suit];
  return `<div class="card ${cls}" ${extra} title="${esc(card.name)} — ${esc(card.text)}"
    style="--suit:${s.color};--deep:${s.deep};--glow:${s.glow}">
    <div class="cost" title="lantern cost">${card.cost}</div>
    <div class="suit-tag">${s.shape} ${s.name.toUpperCase()}</div>
    <div class="art"><div class="stars">✦ · ✦ · ✦</div><div class="orbit"></div><div class="orbit b"></div>
      <div class="glyph">${s.shape}</div></div>
    <div class="cname">${esc(card.name)}</div>
    <div class="ctext">${esc(card.text)}</div>
    <div class="power" title="clash power">${card.power}</div>
  </div>`;
}

function lanterns(s) {
  let out = '';
  for (let i = 0; i < s.maxLanterns; i++) out += i < s.lanterns ? '●' : '<span class="off">○</span>';
  return `<span class="lanterns" title="lanterns">🏮 ${out}</span>`;
}

function hud(g, who) {
  const s = g[who];
  const foe = who === 'foe';
  const backs = foe
    ? `<div class="foe-hand">${s.hand.map((_, i) =>
        `<div class="back" style="--tilt:${(i - (s.hand.length - 1) / 2) * 4}deg">✦</div>`).join('')}</div>`
    : lanterns(s);
  if (!foe) return `<div class="hud player">
    <div class="portrait you">☀</div>
    <div class="who"><div class="name">YOU · LANTERN KEEPER</div>
      <div class="life"><span class="heart">♥</span>${s.life}${s.shield ? `<span class="shield">🛡 ${s.shield}</span>` : ''} ${lanterns(s)}</div>
      <div class="sub">keeper of the ninth lantern</div></div>
    <div class="piles">deck <b>${s.deck.length}</b> · discard <b>${s.discard.length}</b><br>
      damage dealt <b>${s.dealt}</b></div>
  </div>`;
  return `<div class="hud ${who}">
    <div class="portrait ${foe ? 'foe' : 'you'}">${foe ? '☾' : '☀'}</div>
    <div class="who"><div class="name">${foe ? 'THE HOLLOW DEALER' : 'YOU — LANTERN KEEPER'}</div>
      <div class="sub">${foe ? 'it deals from the dark side of the tide' : 'keeper of the ninth lantern'}</div></div>
    <div class="life"><span class="heart">♥</span>${s.life}${s.shield ? `<span class="shield">🛡 ${s.shield}</span>` : ''}</div>
    ${backs}
    <div class="piles">deck <b>${s.deck.length}</b> · discard <b>${s.discard.length}</b><br>
      damage dealt <b>${s.dealt}</b></div>
  </div>`;
}

function laneHtml(g, i) {
  const lane = g.lanes[i];
  const suit = SUITS[LANES[i].suit];
  const targetable = g.phase === 'play' && g.selected >= 0 && lane.player.length < 3;
  const pressed = g.intent && g.intent.kind === 'press' && g.intent.lane === i;
  const foeCards = lane.foe.length
    ? lane.foe.map((c) => cardHtml(c, 'mini foe-card')).join('')
    : '<div class="empty-slot">✦</div>';
  const myCards = lane.player.length
    ? lane.player.map((c) => cardHtml(c, 'mini')).join('')
    : '<div class="empty-slot">▲</div>';
  const notes = [...comboNotes(g, i, 'player'), ...comboNotes(g, i, 'foe').map((n) => `FOE ${n}`)];
  return `<div class="lane ${targetable ? 'targetable' : ''} ${pressed ? 'pressed' : ''}" data-lane="${i}">
    <div class="row">${foeCards}</div>
    <div class="mid">
      <div class="lname" style="color:${suit.color}">${suit.shape} ${LANES[i].name} ${suit.shape}</div>
      <div class="powers"><span class="side-label">DEALER</span> <span class="fp">${lanePower(g, i, 'foe')}</span><span class="vs">⚔ CLASH ⚔</span><span class="pp">${lanePower(g, i, 'player')}</span> <span class="side-label">YOU</span></div>
      <div class="combo">${notes.join(' · ')}</div>
    </div>
    <div class="row">${myCards}</div>
  </div>`;
}

export function tableHtml(g) {
  const hand = g.player.hand.map((c, i) => {
    const tilt = (i - (g.player.hand.length - 1) / 2) * 3.2;
    const cls = `${i === g.selected ? 'selected' : ''} ${c.cost > g.player.lanterns ? 'unaffordable' : ''}`;
    return cardHtml(c, cls, `data-hand="${i}" style="--tilt:${tilt}deg;--suit:${SUITS[c.suit].color};--deep:${SUITS[c.suit].deep};--glow:${SUITS[c.suit].glow}"`)
      .replace('</div>\n  </div>', `</div><div class="key">${i + 1}</div></div>`);
  }).join('');
  return `
  ${hud(g, 'foe')}
  <div class="round-badge"><div class="r">ROUND ${g.round} / ${MAX_ROUND}</div>
    <div class="score">tide score — you <b>${g.player.dealt}</b> · dealer <i>${g.foe.dealt}</i></div></div>
  <div id="intent"><b>${g.intent.kind.toUpperCase()}</b> · ${esc(g.intent.text.replace(/^Intent: [A-Z]+ ?/, ''))}</div>
  <div id="lanes">${[0, 1, 2].map((i) => laneHtml(g, i)).join('')}</div>
  <div id="hint"><b>Click a card</b>, then a shoal.<br>Keys <b>1–6</b> pick · <b>Q W E</b> play · <b>Space</b> end turn · <b>H</b> help · <b>M</b> mute.<br>
    Same suit together: <b>RESONANCE +2</b>. Three suits: <b>PRISM +3</b>. Home shoal: <b>+1</b>.</div>
  ${hud(g, 'player')}
  <div id="hand">${hand}</div>
  <button id="end-turn" ${g.phase !== 'play' ? 'disabled' : ''}>END TURN ⚔<br><small>clash all shoals</small></button>
  <div id="banner"></div>`;
}

export function titleHtml(sampleCards) {
  const fan = sampleCards.map((c, i) =>
    cardHtml(c, '', `style="--tilt:${(i - 2) * 7}deg;--ty:${Math.abs(i - 2) * 12}px;--suit:${SUITS[c.suit].color};--deep:${SUITS[c.suit].deep};--glow:${SUITS[c.suit].glow}"`)).join('');
  return `<div class="overlay">
    <div style="font-size:26px;letter-spacing:14px;color:#d8b25a">▲ ● ◆ ✦</div>
    <h1>NINTH TIDE</h1>
    <div class="tag">a lantern card duel against the Hollow Dealer — nine rounds, three shoals, one tide</div>
    <div class="fan">${fan}</div>
    <div class="rules">
      <div class="rule-chip"><b>🏮 SPEND LANTERNS</b>Play cards into the Ember, Tide and Gale shoals. Lanterns grow every round.</div>
      <div class="rule-chip"><b>⚔ WIN THE CLASH</b>Higher power in a shoal deals the difference as damage. ♥ 24 life each.</div>
      <div class="rule-chip"><b>✦ COMBINE SUITS</b>Resonance +2, Prism +3, home water +1 — and the Dealer telegraphs its intent.</div>
    </div>
    <div class="diff-row">
      <button class="diff-btn" data-diff="calm">CALM<small>dealer ♥ 22 · learn the tide</small></button>
      <button class="diff-btn" data-diff="storm">STORM<small>dealer ♥ 24 · the true duel</small></button>
      <button class="diff-btn" data-diff="maelstrom">MAELSTROM<small>dealer ♥ 29 · the deep dark</small></button>
    </div>
    <div class="foot">mouse or keyboard · 1–6 pick a card · Q W E choose a shoal · Space ends the turn</div>
  </div>`;
}

export function overHtml(g) {
  const won = g.winner === 'player';
  const fanIds = won ? ['ninth-flame', 'glass-whale', 'prism-queen', 'cyclone-twins', 'hollow-crown']
                     : ['eclipse-hound', 'undertow', 'velvet-bat', 'moth-oracle', 'hollow-crown'];
  const fan = fanIds.map((id, i) => {
    const c = POOL.find((x) => x.id === id);
    return cardHtml(c, '', `style="--tilt:${(i - 2) * 7}deg;--ty:${Math.abs(i - 2) * 9}px;--suit:${SUITS[c.suit].color};--deep:${SUITS[c.suit].deep};--glow:${SUITS[c.suit].glow}"`);
  }).join('');
  return `<div class="overlay">
    <div class="trophy">${won ? '🏆' : '☾'}</div>
    <h2>${won ? 'THE TIDE IS YOURS' : 'THE DEALER KEEPS THE DARK'}</h2>
    <div class="tag">${won
      ? 'Nine lanterns lit, and the Hollow Dealer folds into the foam.'
      : 'Your lanterns gutter out — but the tide always comes back.'}</div>
    <div class="final-score">final life — you <b>♥ ${Math.max(0, g.player.life)}</b> · dealer <i>♥ ${Math.max(0, g.foe.life)}</i></div>
    <div class="final-score" style="font-size:19px">damage dealt <b>${g.player.dealt}</b> · cards played <b>${g.stats.played}</b> ·
      combos lit <b>${g.stats.combos}</b> · biggest hit <b>${g.stats.bestHit}</b></div>
    <div class="fan small">${fan}</div>
    <div class="diff-row"><button class="big-btn" data-again="storm">↻ DUEL AGAIN</button>
    <button class="big-btn" data-again="title">TITLE</button></div>
    <div class="foot">press R for a rematch</div>
  </div>`;
}

export function helpHtml() {
  return `<div class="overlay">
    <h2 style="font-size:44px">HOW THE TIDE TURNS</h2>
    <div class="rules" style="flex-wrap:wrap;justify-content:center;max-width:900px">
      <div class="rule-chip"><b>THE ROUND</b>You play any cards you can afford, then END TURN. The Dealer answers, then all three shoals clash at once.</div>
      <div class="rule-chip"><b>DAMAGE</b>The higher power in a shoal deals the difference to the loser's ♥ life. Shields 🛡 absorb first. Cards then burn to the discard.</div>
      <div class="rule-chip"><b>COMBOS</b>Two of a suit in one shoal: RESONANCE +2. Three suits: PRISM +3. A card on its home shoal: +1. Surge, Hex, Mend, Ward, Kindle and Draw bend the maths further.</div>
      <div class="rule-chip"><b>READ THE DEALER</b>Its intent is announced every round — PRESS one shoal, SPREAD wide, or GUARD and heal. Counter it; it cannot change its mind.</div>
      <div class="rule-chip"><b>WINNING</b>Drop the Dealer to ♥ 0, or hold more life after round ${MAX_ROUND}. Ties go to whoever dealt more damage.</div>
      <div class="rule-chip"><b>KEYS</b>1–6 pick · Q W E play into a shoal · Space end turn · H help · M mute · R rematch.</div>
    </div>
    <div class="diff-row"><button class="big-btn" data-close-help="1">BACK TO THE TABLE</button></div>
  </div>`;
}
