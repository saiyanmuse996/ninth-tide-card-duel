// main.js — input, turn flow, particle sparks, and screen routing.
// Mouse: click a card, click a shoal. Keyboard: 1-6, Q/W/E, Space, H, M, R.

import { clash, foeTurn, newGame, nextRound, playCard } from './engine.js';
import { helpHtml, overHtml, tableHtml, titleHtml } from './render.js';
import { shotScene, TITLE_FAN } from './shots.js';
import { isMuted, sfx, toggleMute } from './audio.js';

const app = document.getElementById('app');
const stage = document.getElementById('stage');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let g = shot ? shotScene(shot) : newGame();
let screen = shot === 'title' || !shot ? 'title' : shot === 'table' ? 'table' : 'over';
if (shot) document.body.classList.add('shot-mode');
let helpOpen = false;
let busy = false;

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function render() {
  if (helpOpen) app.innerHTML = helpHtml();
  else if (screen === 'title') app.innerHTML = titleHtml(TITLE_FAN);
  else if (screen === 'over') app.innerHTML = overHtml(g);
  else app.innerHTML = tableHtml(g);
  status.textContent = screen === 'table'
    ? `Round ${g.round}. You ${g.player.life} life, dealer ${g.foe.life}. ${g.intent.text}`
    : 'Ninth Tide';
  if (shot) requestAnimationFrame(() => { window.__shotReady = true; });
}

function banner(text) {
  const el = document.getElementById('banner');
  if (!el) return;
  el.textContent = text;
  el.className = '';
  void el.offsetWidth;
  el.className = 'pop';
}

function floater(x, y, text, color) {
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.cssText = `left:${x}px;top:${y}px;color:${color}`;
  app.appendChild(el);
  setTimeout(() => el.remove(), 1300);
}

// --- particle sparks on the fx canvas ---
const fx = document.getElementById('fx').getContext('2d');
let sparks = [];
function burst(x, y, color, n = 26) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 1 + Math.random() * 4.2;
    sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.4, life: 1, color });
  }
}
(function tickFx() {
  fx.clearRect(0, 0, 1280, 720);
  sparks = sparks.filter((s) => s.life > 0);
  for (const s of sparks) {
    s.x += s.vx; s.y += s.vy; s.vy += 0.09; s.life -= 0.022;
    fx.globalAlpha = Math.max(0, s.life);
    fx.fillStyle = s.color;
    fx.beginPath(); fx.arc(s.x, s.y, 3.2 * s.life + 0.6, 0, 7); fx.fill();
  }
  fx.globalAlpha = 1;
  requestAnimationFrame(tickFx);
})();

const laneCenter = (i) => [375, 640, 905][i];

function startDuel(difficulty) {
  g = newGame(Date.now() % 2147483647, difficulty);
  g.phase = 'play';
  screen = 'table';
  helpOpen = false;
  render();
  document.querySelectorAll('#hand .card').forEach((el, i) => {
    el.classList.add('dealt');
    el.style.setProperty('--d', `${i * 0.09}s`);
  });
  banner('ROUND 1 — LIGHT YOUR LANTERNS');
  sfx.combo();
}

function pick(handIdx) {
  if (busy || screen !== 'table' || g.phase !== 'play') return;
  const card = g.player.hand[handIdx];
  if (!card) return;
  if (card.cost > g.player.lanterns) { banner('NOT ENOUGH LANTERNS 🏮'); sfx.hurt(); return; }
  g.selected = g.selected === handIdx ? -1 : handIdx;
  sfx.pick();
  render();
}

function playInto(laneIdx) {
  if (busy || g.selected < 0) return;
  const card = playCard(g, 'player', g.selected, laneIdx);
  if (!card) { banner('THAT SHOAL IS FULL'); return; }
  g.selected = -1;
  sfx.play();
  render();
  const laneEl = document.querySelector(`[data-lane="${laneIdx}"]`);
  const played = laneEl?.querySelectorAll('.row')[1]?.lastElementChild;
  if (played) played.classList.add('slam');
  burst(laneCenter(laneIdx), 430, '#ffd76a', 16);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function endTurn() {
  if (busy || screen !== 'table' || g.phase !== 'play') return;
  busy = true;
  g.selected = -1;
  g.phase = 'foe';
  render();
  banner('THE DEALER ANSWERS…');
  await sleep(650);
  const played = foeTurn(g);
  for (const p of played) {
    sfx.flip();
    render();
    burst(laneCenter(p.lane), 250, '#c792ff', 12);
    await sleep(420);
  }
  banner('⚔ CLASH ⚔');
  sfx.clash();
  await sleep(700);
  const hits = clash(g);
  render();
  for (const h of hits) {
    if (!h.who) { floater(laneCenter(h.lane) - 30, 320, 'DRAW', '#d8b25a'); continue; }
    const foeHurt = h.who === 'foe';
    floater(laneCenter(h.lane) - 34, foeHurt ? 120 : 470,
      `-${h.amount} ♥${h.blocked ? ` (🛡${h.blocked})` : ''}`, foeHurt ? '#8ff0fb' : '#ff8fa3');
    burst(laneCenter(h.lane), 340, foeHurt ? '#2fd4e8' : '#ff5d73', 30);
    if (!foeHurt) { app.classList.add('shaking'); setTimeout(() => app.classList.remove('shaking'), 650); }
  }
  if (hits.some((h) => h.who === 'foe' && h.amount >= 5)) { banner('A CRUSHING TIDE!'); sfx.combo(); }
  await sleep(1250);
  const continues = nextRound(g);
  busy = false;
  if (!continues) {
    screen = 'over';
    render();
    if (g.winner === 'player') { sfx.win(); burst(640, 300, '#ffd76a', 90); }
    else sfx.lose();
    return;
  }
  render();
  banner(`ROUND ${g.round}`);
  document.querySelectorAll('#hand .card').forEach((el, i) => {
    el.classList.add('dealt');
    el.style.setProperty('--d', `${i * 0.06}s`);
  });
}

app.addEventListener('click', (e) => {
  const diff = e.target.closest('[data-diff]');
  if (diff) return startDuel(diff.dataset.diff);
  const again = e.target.closest('[data-again]');
  if (again) return again.dataset.again === 'title'
    ? (screen = 'title', render()) : startDuel(g.difficulty);
  if (e.target.closest('[data-close-help]')) { helpOpen = false; return render(); }
  if (e.target.closest('#end-turn')) return endTurn();
  const handEl = e.target.closest('[data-hand]');
  if (handEl) return pick(Number(handEl.dataset.hand));
  const laneEl = e.target.closest('[data-lane]');
  if (laneEl && g.selected >= 0) return playInto(Number(laneEl.dataset.lane));
});

addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'm') { banner(toggleMute() ? 'MUTED' : 'SOUND ON'); return; }
  if (k === 'h') { helpOpen = !helpOpen; return render(); }
  if (screen === 'title' && (k === 'enter' || k === ' ')) return startDuel('storm');
  if (screen === 'over' && k === 'r') return startDuel(g.difficulty);
  if (screen !== 'table') return;
  if (k >= '1' && k <= '9') pick(Number(k) - 1);
  else if (k === 'q') playInto(0);
  else if (k === 'w') playInto(1);
  else if (k === 'e') playInto(2);
  else if (k === ' ') { e.preventDefault(); endTurn(); }
  else if (k === 'escape') { g.selected = -1; render(); }
});

render();
