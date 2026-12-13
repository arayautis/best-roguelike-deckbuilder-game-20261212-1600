// Brine & Bloom — The Sunken Conservatory.
// A complete roguelike deckbuilder: choose one of three divers, climb a branching
// 15-floor map of battles, elites, events, shops, rests and treasure, build a deck
// from 50+ cards, collect relics and potions, read enemy intents, and face the
// Drowned Curator. Mouse + keyboard, synthesized sound, zero network requests.

import { CARDS, ENEMIES, ENCOUNTERS, EVENTS, HEROES, NODE_INFO, POTIONS, RELICS } from './data.js';
import { W, H, hsl, rr, circle, drawBackdrop, drawEnemy, drawHero, drawIcon, srand } from './art.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
let view = { scale: 1, ox: 0, oy: 0 };
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
  view.scale = Math.min(canvas.width / W, canvas.height / H);
  view.ox = (canvas.width - W * view.scale) / 2;
  view.oy = (canvas.height - H * view.scale) / 2;
}
addEventListener('resize', resize); resize();

// ---------- seeded RNG (run seed shown on the map; ?seed= reproduces a run) ----------
const params = new URLSearchParams(location.search);
let rngState = (parseInt(params.get('seed') || '0', 10) || (Math.random() * 1e9 | 0)) >>> 0;
const runSeed = rngState;
function rnd() { rngState = (rngState * 1664525 + 1013904223) >>> 0; return rngState / 4294967296; }
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = arr => arr[Math.floor(rnd() * arr.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- synthesized audio (no files) ----------
let audio = null, muted = false;
function beep(freq, dur = 0.12, type = 'sine', gain = 0.05, slide = 0) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + dur);
  } catch (e) { /* audio is decoration */ }
}
const sfx = {
  card: () => beep(520, 0.09, 'triangle', 0.04, 240),
  hit: () => beep(150, 0.16, 'sawtooth', 0.05, -90),
  block: () => beep(240, 0.12, 'square', 0.03, 60),
  hurt: () => beep(110, 0.22, 'sawtooth', 0.06, -50),
  coin: () => { beep(880, 0.08, 'sine', 0.04); setTimeout(() => beep(1320, 0.12, 'sine', 0.04), 70); },
  relic: () => [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.22, 'triangle', 0.05), i * 90)),
  turn: () => beep(330, 0.1, 'triangle', 0.035, -60),
  win: () => [392, 523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'triangle', 0.055), i * 130)),
  lose: () => [330, 262, 196, 131].forEach((f, i) => setTimeout(() => beep(f, 0.36, 'sine', 0.055), i * 180)),
};

// ---------- game state ----------
const S = {
  screen: 'title', t: 0, mouse: { x: 640, y: 360 }, ui: [], particles: [], floaters: [],
  hero: null, hp: 0, maxHp: 0, gold: 99, deck: [], relics: [], potions: [null, null, null],
  map: null, floor: 0, node: null, tide: 0, stats: null, overlay: null, shake: 0,
  combat: null, reward: null, shop: null, event: null, message: '', messageT: 0,
  best: JSON.parse(localStorage.getItem('brine-bloom-best') || '{"score":0,"wins":0,"runs":0}'),
};
let uid = 1;
const mkCard = (id, up = false) => ({ uid: uid++, id, up });
function cardDef(card) {
  const base = CARDS[card.id];
  if (!card.up || !base.up) return base;
  const d = { ...base };
  for (const [k, v] of Object.entries(base.up)) d[k] = (d[k] || 0) + v;
  return d;
}
function cardText(card) {
  const d = cardDef(card), parts = [];
  if (d.unplayable) return 'Unplayable.';
  if (d.dmg) parts.push(`Deal ${d.dmg}${d.hits > 1 ? `×${d.hits}` : ''} damage${d.aoe ? ' to ALL enemies' : ''}.`);
  if (d.randomHits) parts.push(`Deal ${d.dmg} damage to a random enemy ${d.randomHits} times.`);
  if (d.block) parts.push(`Gain ${d.block} Block.`);
  if (d.bloom) parts.push(`Apply ${d.bloom} Bloom${d.aoe ? ' to ALL' : ''}.`);
  if (d.sap) parts.push(`Apply ${d.sap} Sap${d.aoe ? ' to ALL' : ''}.`);
  if (d.exposed) parts.push(`Apply ${d.exposed} Exposed${d.aoe ? ' to ALL' : ''}.`);
  if (d.might) parts.push(`Gain ${d.might} Might.`);
  if (d.dex) parts.push(`Gain ${d.dex} Dexterity.`);
  if (d.thorns) parts.push(`Gain ${d.thorns} Thorns.`);
  if (d.regen) parts.push(`Gain ${d.regen} Regen.`);
  if (d.draw) parts.push(`Draw ${d.draw}.`);
  if (d.energy) parts.push(`Gain ${d.energy} Energy.`);
  if (d.heal) parts.push(`Heal ${d.heal} HP.`);
  if (d.gold) parts.push(`Gain ${d.gold} gold.`);
  if (d.self) parts.push(`Lose ${d.self} HP.`);
  if (d.copyHand) parts.push('Copy a random card in hand.');
  if (d.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}
const hasRelic = id => S.relics.includes(id);
function say(msg) { S.message = msg; S.messageT = 3.2; statusEl.textContent = msg; }
function floater(x, y, text, color = '#fff', size = 26) {
  S.floaters.push({ x, y, text, color, size, life: 1.15, vy: -46 });
}
function burst(x, y, hue, n = 16, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, v = speed * (0.3 + rnd() * 0.9);
    S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.55 + rnd() * 0.5, hue, r: 2 + rnd() * 4 });
  }
}

// ---------- run setup + branching map ----------
function newRun(heroIdx) {
  const hero = HEROES[heroIdx];
  S.hero = hero; S.maxHp = hero.hp; S.hp = hero.hp; S.gold = 99;
  S.deck = hero.deck.map(id => mkCard(id));
  S.relics = [hero.relic]; S.potions = [pick(Object.keys(POTIONS)), null, null];
  S.floor = 0; S.node = null;
  S.stats = { kills: 0, cardsPlayed: 0, goldEarned: 0, elites: 0, damageDealt: 0, turns: 0 };
  S.map = genMap();
  S.screen = 'map'; S.overlay = null;
  say(`${hero.name} descends into the Sunken Conservatory. Choose a room.`);
  sfx.relic();
}
/** 15 floors × 7 columns of rooms; several wandering paths are carved and merged,
 *  then room types are dealt by depth. Floor 14 is a rest, floor 15 the boss. */
function genMap() {
  const FLOORS = 15, COLS = 7, nodes = [];
  for (let f = 0; f < FLOORS; f++) {
    const row = [];
    for (let col = 0; col < COLS; col++)
      row.push({ floor: f, col, type: 'battle', next: [], prev: [], x: 0, y: 0, visited: false, jitter: (rnd() - 0.5) * 26 });
    nodes.push(row);
  }
  // carve 6 paths from the bottom row to the boss
  for (let p = 0; p < 6; p++) {
    let col = ri(0, COLS - 1);
    for (let f = 0; f < FLOORS - 1; f++) {
      const converge = f >= 10 ? Math.sign(3 - col) : 0; // paths funnel toward the boss
      const nextCol = f === FLOORS - 2 ? 3 : clamp(col + ri(-1, 1) + converge, 0, COLS - 1);
      const a = nodes[f][col], b = nodes[f + 1][nextCol];
      if (!a.next.includes(b)) { a.next.push(b); b.prev.push(a); }
      col = nextCol;
    }
  }
  const boss = nodes[FLOORS - 1][3]; boss.type = 'boss';
  for (let f = 0; f < FLOORS - 1; f++) for (const n of nodes[f]) {
    if (!n.next.length && !n.prev.length) continue;
    if (f === 0) n.type = 'battle';
    else if (f === FLOORS - 2) n.type = 'rest';
    else if (f === 7) n.type = rnd() < 0.6 ? 'treasure' : 'rest';
    else {
      const r = rnd();
      n.type = r < 0.44 ? 'battle' : r < 0.58 ? 'event' : r < 0.70 ? 'elite' : r < 0.82 ? 'rest' : r < 0.93 ? 'shop' : 'treasure';
      if (f < 4 && n.type === 'elite') n.type = 'battle';
    }
  }
  return { nodes, floors: FLOORS, cols: COLS };
}
function reachableNodes() {
  if (!S.node) return S.map.nodes[0].filter(n => n.next.length);
  return S.node.next;
}
function enterNode(node) {
  S.node = node; node.visited = true; S.floor = node.floor + 1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node.type);
  else if (node.type === 'shop') { S.shop = genShop(); S.screen = 'shop'; }
  else if (node.type === 'rest') S.screen = 'rest';
  else if (node.type === 'event') { S.event = pick(EVENTS); S.screen = 'event'; }
  else if (node.type === 'treasure') {
    const relic = gainRandomRelic(); const gold = ri(30, 70);
    S.gold += gold; S.stats.goldEarned += gold;
    S.reward = { title: 'Sunken Treasure', gold, relic, cards: null, potion: null, from: 'treasure' };
    S.screen = 'reward'; sfx.coin();
  }
}
function backToMap() {
  S.combat = null; S.reward = null; S.shop = null; S.event = null; S.overlay = null;
  S.screen = 'map';
  say('Choose the next room. The Curator waits at the top.');
}

// ---------- relics, potions, rewards ----------
function gainRandomRelic() {
  const pool = Object.keys(RELICS).filter(id => !S.relics.includes(id));
  if (!pool.length) { S.gold += 50; return null; }
  const id = pick(pool); S.relics.push(id);
  if (id === 'whaleOil') { S.maxHp += 8; S.hp = Math.min(S.maxHp, S.hp + 8); }
  return id;
}
function gainPotion() {
  const slot = S.potions.indexOf(null);
  if (slot < 0) return null;
  const id = pick(Object.keys(POTIONS)); S.potions[slot] = id; return id;
}
function cardRewardPool() {
  const ids = Object.keys(CARDS).filter(id => ['common', 'uncommon', 'rare'].includes(CARDS[id].rarity));
  const weighted = [];
  for (const id of ids) {
    const w = CARDS[id].rarity === 'rare' ? 1 : CARDS[id].rarity === 'uncommon' ? 3 : 6;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const n = hasRelic('pearlNecklace') ? 4 : 3, out = [];
  while (out.length < n) { const id = pick(weighted); if (!out.includes(id)) out.push(id); }
  return out.map(id => mkCard(id, S.floor >= 9 && rnd() < 0.25));
}
function genShop() {
  const discount = hasRelic('drownedKey') ? 0.8 : 1;
  const price = base => Math.round(base * discount * (0.9 + rnd() * 0.25));
  return {
    cards: cardRewardPool().concat(cardRewardPool().slice(0, 2)).map(card => ({
      card, price: price(CARDS[card.id].rarity === 'rare' ? 150 : CARDS[card.id].rarity === 'uncommon' ? 85 : 55), sold: false })),
    relics: [0, 1].map(() => {
      const pool = Object.keys(RELICS).filter(id => !S.relics.includes(id));
      return pool.length ? { id: pick(pool), price: price(160), sold: false } : null;
    }).filter(Boolean),
    potion: { id: pick(Object.keys(POTIONS)), price: price(50), sold: false },
    removePrice: price(75), removed: false,
  };
}

// ---------- combat ----------
function spawnEnemy(id, scaleHp = 1) {
  const def = ENEMIES[id];
  const hp = Math.round(ri(def.hp[0], def.hp[1]) * scaleHp * (1 + S.tide * 0.08));
  const e = { id, def, hp, maxHp: hp, block: 0, might: 0, bloom: 0, sap: 0, exposed: 0,
    intent: null, hurt: 0, lunge: 0, dead: false, x: 0, y: 0, scale: def.boss ? 1.55 : def.elite ? 1.28 : 1 };
  rollIntent(e);
  return e;
}
function rollIntent(e) {
  const total = e.def.moves.reduce((s, m) => s + m[0], 0);
  let r = rnd() * total;
  for (const [w, move] of e.def.moves) { if ((r -= w) <= 0) { e.intent = { ...move }; return; } }
  e.intent = { ...e.def.moves[0][1] };
}
function intentText(e) {
  const m = e.intent, dmg = v => Math.max(0, Math.floor((v + e.might) * (e.sap > 0 ? 0.75 : 1)));
  switch (m.k) {
    case 'atk': return { icon: 'sword', label: `${dmg(m.d)}`, tip: `Attacks for ${dmg(m.d)}` };
    case 'multi': return { icon: 'sword', label: `${dmg(m.d)}×${m.h}`, tip: `Attacks ${m.h} times for ${dmg(m.d)}` };
    case 'block': return { icon: 'shield', label: `${m.b}`, tip: `Gains ${m.b} Block` };
    case 'buff': return { icon: 'buff', label: `+${m.m}`, tip: `Gains ${m.m} Might` };
    case 'debuff': return { icon: 'debuff', label: m.sap ? `Sap ${m.sap}` : `Exp ${m.exposed}`, tip: 'Weakens you' };
    case 'bloom': return { icon: 'flower', label: `${m.n}`, tip: `Applies ${m.n} Bloom to you` };
    case 'heal': return { icon: 'heal', label: `${m.n}`, tip: `Heals ${m.n} HP` };
    case 'summon': return { icon: 'summon', label: 'Call', tip: 'Summons an ally' };
    default: return { icon: 'question', label: '?', tip: '' };
  }
}
function startCombat(kind) {
  const tier = S.floor <= 4 ? 'early' : S.floor <= 9 ? 'mid' : 'late';
  const group = kind === 'boss' ? ENCOUNTERS.boss[0] : kind === 'elite' ? pick(ENCOUNTERS.elite) : pick(ENCOUNTERS[tier]);
  const C = S.combat = {
    kind, enemies: group.map(id => spawnEnemy(id, 1 + S.floor * 0.022)),
    drawPile: shuffle(S.deck.map(c => ({ ...c }))), hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, block: 0, might: 0, dex: 0, thorns: 0, regen: 0,
    bloom: 0, sap: 0, exposed: 0, turn: 0, selected: -1, busy: 0, playedThisTurn: 0,
    heroHurt: 0, heroLunge: 0, log: [],
  };
  if (hasRelic('pressedFern')) C.block += 6;
  if (hasRelic('ironKelp')) C.might += 1;
  if (hasRelic('thornCrown')) C.thorns += 3;
  if (hasRelic('anchorCharm') && kind !== 'battle') C.dex += 2;
  for (const e of C.enemies) {
    if (hasRelic('sporeLantern')) e.bloom += 2;
    if (hasRelic('rustedBell')) e.sap += 1;
    if (hasRelic('bottledStorm')) damageEnemy(e, 8, true);
  }
  S.screen = 'combat';
  beginTurn(true);
  say(kind === 'boss' ? 'The Drowned Curator rises from its catalogue!' :
      kind === 'elite' ? `Elite: ${C.enemies[0].def.name}!` : 'Enemies approach. Read their intents!');
}
function drawCards(n) {
  const C = S.combat;
  for (let i = 0; i < n; i++) {
    if (!C.drawPile.length) {
      if (!C.discard.length) return;
      C.drawPile = shuffle(C.discard); C.discard = [];
      floater(150, 470, 'Reshuffled!', '#bffcff', 19);
    }
    if (C.hand.length < 10) C.hand.push(C.drawPile.pop());
  }
}
function beginTurn(first = false) {
  const C = S.combat;
  C.turn++; S.stats.turns++;
  C.block = first ? C.block : 0;
  C.energy = C.maxEnergy + (first && hasRelic('tidePearl') ? 1 : 0);
  C.playedThisTurn = 0; C.selected = -1;
  if (C.regen > 0) healPlayer(C.regen);
  if (C.bloom > 0) { hurtPlayer(C.bloom, true); C.bloom--; }
  drawCards(5 + (first && hasRelic('glassSlipper') ? 1 : 0));
  if (C.sap > 0) C.sap--;
  if (C.exposed > 0) C.exposed--;
  sfx.turn();
}
function healPlayer(n) {
  const before = S.hp; S.hp = Math.min(S.maxHp, S.hp + n);
  if (S.hp > before) floater(255, 300, `+${S.hp - before}`, '#8affd1', 24);
}
function hurtPlayer(n, pierce = false) {
  const C = S.combat;
  let dmg = n;
  if (!pierce && C && C.block > 0) { const absorbed = Math.min(C.block, dmg); C.block -= absorbed; dmg -= absorbed; }
  if (dmg > 0) {
    S.hp -= dmg; if (C) C.heroHurt = 1; S.shake = Math.max(S.shake, 7);
    floater(255, 320, `-${dmg}`, '#ff7a7a', 30); sfx.hurt(); burst(255, 380, 0, 12);
  } else if (n > 0) { floater(255, 320, 'Blocked', '#9adcff', 20); sfx.block(); }
  if (S.hp <= 0) { S.hp = 0; endRun(false); }
}
function damageEnemy(e, raw, pierce = false) {
  if (e.dead) return 0;
  let dmg = raw;
  if (e.exposed > 0) dmg = Math.floor(dmg * 1.5);
  if (!pierce && e.block > 0) { const absorbed = Math.min(e.block, dmg); e.block -= absorbed; dmg -= absorbed; }
  e.hp -= dmg; e.hurt = 1; S.stats.damageDealt += dmg;
  floater(e.x, e.y - 215 * e.scale, dmg > 0 ? `-${dmg}` : 'Blocked', dmg > 0 ? '#ffe66d' : '#9adcff', dmg >= 15 ? 34 : 26);
  burst(e.x, e.y - 110 * e.scale, e.def.hue, dmg >= 12 ? 22 : 12);
  if (dmg > 0) sfx.hit();
  if (e.hp <= 0 && !e.dead) {
    e.dead = true; S.stats.kills++;
    burst(e.x, e.y - 100 * e.scale, e.def.hue, 42, 300);
    floater(e.x, e.y - 240 * e.scale, 'Defeated!', '#8affd1', 26);
  }
  return dmg;
}
function playCard(handIdx, target = null) {
  const C = S.combat, card = C.hand[handIdx];
  if (!card || C.busy > 0) return false;
  const d = cardDef(card);
  if (d.unplayable) { say('That curse cannot be played. Remove it at a shop or event.'); return false; }
  if (d.cost > C.energy) { say('Not enough Energy!'); beep(180, 0.12, 'square', 0.04); return false; }
  if (d.target === 'enemy' && !target) { C.selected = handIdx; return false; }
  C.energy -= d.cost; C.hand.splice(handIdx, 1); C.selected = -1;
  C.playedThisTurn++; S.stats.cardsPlayed++;
  C.heroLunge = d.type === 'Attack' ? 26 : 8;
  sfx.card();
  const targets = d.aoe ? C.enemies.filter(e => !e.dead) : target ? [target] : [];
  const calcDmg = () => Math.max(0, Math.floor(((d.dmg || 0) + C.might) * (C.sap > 0 ? 0.75 : 1)));
  if (d.randomHits) {
    for (let i = 0; i < d.randomHits; i++) {
      const alive = C.enemies.filter(e => !e.dead);
      if (alive.length) damageEnemy(pick(alive), calcDmg());
    }
  } else if (d.dmg) {
    for (const e of targets) for (let h = 0; h < (d.hits || 1); h++) if (!e.dead) damageEnemy(e, calcDmg());
  }
  for (const e of targets) {
    if (d.bloom) { e.bloom += d.bloom; floater(e.x, e.y - 255 * e.scale, `Bloom ${d.bloom}`, '#c792ff', 20); }
    if (d.sap) e.sap += d.sap;
    if (d.exposed) e.exposed += d.exposed;
  }
  if (d.block) { C.block += d.block + C.dex; floater(255, 300, `+${d.block + C.dex} Block`, '#9adcff', 22); sfx.block(); }
  if (d.might) { C.might += d.might; floater(255, 275, `+${d.might} Might`, '#ffb35c', 22); }
  if (d.dex) C.dex += d.dex;
  if (d.thorns) C.thorns += d.thorns;
  if (d.regen) C.regen += d.regen;
  if (d.energy) C.energy += d.energy;
  if (d.heal) healPlayer(d.heal);
  if (d.gold) { S.gold += d.gold; S.stats.goldEarned += d.gold; floater(255, 250, `+${d.gold} gold`, '#f2c14e', 22); sfx.coin(); }
  if (d.self) hurtPlayer(d.self, true);
  if (d.copyHand && C.hand.length) C.hand.push({ ...pick(C.hand), uid: uid++ });
  if (d.draw) drawCards(d.draw);
  if (hasRelic('echoShell') && C.playedThisTurn % 3 === 0) drawCards(1);
  (d.exhaust ? C.exhaust : C.discard).push(card);
  checkCombatEnd();
  return true;
}
function usePotion(slot, target = null) {
  const C = S.combat, id = S.potions[slot];
  if (!id || !C) return;
  if (id === 'emberFlask' && !target) { C.selected = -2 - slot; say('Choose an enemy for the Ember Flask.'); return; }
  S.potions[slot] = null; C.selected = -1;
  if (id === 'brineTonic') healPlayer(14);
  if (id === 'emberFlask') damageEnemy(target, 16);
  if (id === 'bloomBomb') C.enemies.filter(e => !e.dead).forEach(e => e.bloom += 8);
  if (id === 'stoneSkin') C.block += 14;
  if (id === 'swiftCurrent') { C.energy += 2; drawCards(2); }
  if (id === 'mightElixir') C.might += 3;
  if (hasRelic('saltCrystal')) healPlayer(6);
  burst(255, 380, POTIONS[id].hue, 20); sfx.relic();
  checkCombatEnd();
}
function endTurn() {
  const C = S.combat;
  if (!C || C.busy > 0) return;
  C.discard.push(...C.hand); C.hand = []; C.selected = -1; C.busy = 0.55;
  // enemy phase, staggered with timers via a queue consumed in update()
  C.queue = C.enemies.filter(e => !e.dead);
  C.phase = 'enemies';
}
function enemyAct(e) {
  const C = S.combat, m = e.intent;
  e.lunge = -34;
  const dmg = v => Math.max(0, Math.floor((v + e.might) * (e.sap > 0 ? 0.75 : 1)));
  const hitPlayer = v => {
    let d = v;
    if (C.exposed > 0) d = Math.floor(d * 1.5);
    hurtPlayer(d);
    if (C.thorns > 0 && !e.dead) damageEnemy(e, C.thorns, true);
  };
  if (m.k === 'atk') hitPlayer(dmg(m.d));
  else if (m.k === 'multi') for (let i = 0; i < m.h; i++) hitPlayer(dmg(m.d));
  else if (m.k === 'block') { e.block += m.b; floater(e.x, e.y - 230 * e.scale, `+${m.b} Block`, '#9adcff', 20); }
  else if (m.k === 'buff') { e.might += m.m; floater(e.x, e.y - 230 * e.scale, `+${m.m} Might`, '#ffb35c', 20); }
  else if (m.k === 'debuff') { if (m.sap) C.sap += m.sap; if (m.exposed) C.exposed += m.exposed; floater(255, 300, m.sap ? 'Sapped!' : 'Exposed!', '#c792ff', 22); }
  else if (m.k === 'bloom') { C.bloom += m.n; floater(255, 300, `Bloom ${m.n}`, '#c792ff', 22); }
  else if (m.k === 'heal') { e.hp = Math.min(e.maxHp, e.hp + m.n); floater(e.x, e.y - 230 * e.scale, `+${m.n}`, '#8affd1', 22); }
  else if (m.k === 'summon' && C.enemies.filter(x => !x.dead).length < 4) {
    C.enemies.push(spawnEnemy(m.who, 0.85)); floater(e.x, e.y - 250 * e.scale, 'Summoned!', '#ffd6ff', 22);
  }
  rollIntent(e);
}
function checkCombatEnd() {
  const C = S.combat;
  if (!C || S.screen !== 'combat') return;
  if (C.enemies.every(e => e.dead)) {
    const kind = C.kind;
    if (hasRelic('coralHeart')) healPlayer(3);
    if (kind === 'boss') { endRun(true); return; }
    let gold = kind === 'elite' ? ri(55, 85) : ri(18, 38);
    if (hasRelic('brassCompass')) gold = Math.round(gold * 1.25);
    S.gold += gold; S.stats.goldEarned += gold;
    if (kind === 'elite') S.stats.elites++;
    S.reward = {
      title: kind === 'elite' ? 'Elite Defeated!' : 'Victory!', gold,
      relic: kind === 'elite' ? gainRandomRelic() : null,
      potion: rnd() < 0.45 ? gainPotion() : null,
      cards: cardRewardPool(), from: kind,
    };
    S.combat = null; S.screen = 'reward'; sfx.coin();
    say('Victory! Choose a card for your deck, or skip.');
  }
}
function scoreRun(won) {
  return S.floor * 100 + S.stats.kills * 25 + S.stats.elites * 150 +
    S.deck.length * 5 + S.relics.length * 40 + (won ? 1000 : 0) + S.hp * 2;
}
function endRun(won) {
  const score = scoreRun(won);
  S.best.runs++; if (won) S.best.wins++;
  S.best.score = Math.max(S.best.score, score);
  localStorage.setItem('brine-bloom-best', JSON.stringify(S.best));
  S.finalScore = score; S.won = won; S.screen = 'over'; S.combat = null;
  if (won) sfx.win(); else sfx.lose();
}

// ---------- drawing helpers ----------
const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
function text(str, x, y, size = 18, color = '#eaf6f2', align = 'left', weight = '600', font = FONT) {
  ctx.font = `${weight} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function wrap(str, x, y, maxW, size, color, align = 'center', lh = null) {
  ctx.font = `600 ${size}px ${FONT}`;
  const words = str.split(' '); let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { text(line.trim(), x, yy, size, color, align); yy += lh || size * 1.28; line = ''; }
    line += w + ' ';
  }
  if (line.trim()) text(line.trim(), x, yy, size, color, align);
  return yy;
}
function panel(x, y, w, h, fill = 'rgba(6,32,42,0.82)', edge = 'rgba(140,230,210,0.35)') {
  rr(ctx, x, y, w, h, 16); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 2; ctx.stroke();
}
function button(x, y, w, h, label, fn, opts = {}) {
  const hover = S.mouse.x >= x && S.mouse.x <= x + w && S.mouse.y >= y && S.mouse.y <= y + h;
  const g = ctx.createLinearGradient(x, y, x, y + h);
  const hue = opts.hue ?? 165;
  g.addColorStop(0, hsl(hue, 62, hover ? 42 : 32)); g.addColorStop(1, hsl(hue, 66, hover ? 28 : 20));
  rr(ctx, x, y, w, h, 13); ctx.fillStyle = opts.disabled ? 'rgba(40,55,60,0.85)' : g; ctx.fill();
  ctx.strokeStyle = hover && !opts.disabled ? '#ffe9a8' : 'rgba(255,255,255,0.35)'; ctx.lineWidth = hover ? 3 : 2; ctx.stroke();
  text(label, x + w / 2, y + h / 2 + 1, opts.size || 19, opts.disabled ? '#8aa' : '#fff', 'center', '800');
  if (!opts.disabled) S.ui.push({ x, y, w, h, fn });
  return hover;
}
const RARITY = { starter: '#9db8ad', common: '#7fd4c1', uncommon: '#6db3ff', rare: '#ffc94d', curse: '#b06a8a' };
/** A full card face: ornate frame, cost orb, art window with icon scene, rules + flavour. */
function drawCard(card, x, y, w, h, opts = {}) {
  const d = cardDef(card), base = CARDS[card.id];
  ctx.save(); ctx.translate(x, y); ctx.rotate(opts.rot || 0);
  if (opts.dim) ctx.globalAlpha = 0.55;
  // shadow + frame
  rr(ctx, -w / 2 + 4, -h / 2 + 7, w, h, 15); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
  const fg = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  fg.addColorStop(0, hsl(d.hue, 42, 30)); fg.addColorStop(0.5, hsl(d.hue, 48, 19)); fg.addColorStop(1, hsl(d.hue, 52, 12));
  rr(ctx, -w / 2, -h / 2, w, h, 15); ctx.fillStyle = fg; ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffe66d' : RARITY[d.rarity]; ctx.lineWidth = opts.selected ? 4.5 : 3; ctx.stroke();
  rr(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 11);
  ctx.strokeStyle = 'rgba(255,235,190,0.4)'; ctx.lineWidth = 1.4; ctx.stroke();
  // name banner
  rr(ctx, -w / 2 + 10, -h / 2 + 9, w - 20, 30, 8); ctx.fillStyle = 'rgba(4,22,30,0.78)'; ctx.fill();
  text(base.name + (card.up ? '+' : ''), 8, -h / 2 + 25, w > 150 ? 16.5 : 14.5, card.up ? '#ffe66d' : '#fff', 'center', '800');
  // cost orb
  const cg = ctx.createRadialGradient(-w / 2 + 8, -h / 2 + 8, 2, -w / 2 + 14, -h / 2 + 14, 21);
  cg.addColorStop(0, '#fff3b0'); cg.addColorStop(0.6, '#f2a93b'); cg.addColorStop(1, '#9a5b14');
  circle(ctx, -w / 2 + 14, -h / 2 + 14, 19, cg);
  ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(-w / 2 + 14, -h / 2 + 14, 19, 0, 7); ctx.stroke();
  text(d.unplayable ? '✕' : d.cost, -w / 2 + 14, -h / 2 + 15, 21, '#3a2405', 'center', '900');
  // art window: little painted scene per card hue
  const ax = -w / 2 + 12, ay = -h / 2 + 46, aw = w - 24, ah = h * 0.34;
  ctx.save(); rr(ctx, ax, ay, aw, ah, 9); ctx.clip();
  const ag = ctx.createLinearGradient(0, ay, 0, ay + ah);
  ag.addColorStop(0, hsl(d.hue, 78, 46)); ag.addColorStop(1, hsl(d.hue + 24, 72, 18));
  ctx.fillStyle = ag; ctx.fillRect(ax, ay, aw, ah);
  const r = srand([...card.id].reduce((s, ch) => s * 31 + ch.charCodeAt(0), 7));
  for (let i = 0; i < 7; i++) { // light rays + bubbles in the art
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath(); ctx.moveTo(ax + r() * aw, ay); ctx.lineTo(ax + r() * aw, ay + ah); ctx.lineTo(ax + r() * aw, ay + ah); ctx.fill();
    circle(ctx, ax + r() * aw, ay + r() * ah, 1.6 + r() * 3.4, 'rgba(255,255,255,0.55)');
  }
  // sea-floor silhouette
  ctx.fillStyle = hsl(d.hue, 55, 13, 0.85);
  ctx.beginPath(); ctx.moveTo(ax, ay + ah);
  for (let i = 0; i <= 5; i++) ctx.quadraticCurveTo(ax + aw * (i + 0.5) / 5, ay + ah - 8 - r() * 15, ax + aw * (i + 1) / 5, ay + ah - 4 - r() * 8);
  ctx.lineTo(ax + aw, ay + ah); ctx.fill();
  drawIcon(ctx, d.icon, 0, ay + ah / 2 - 2, Math.min(46, ah * 0.42), d.hue);
  ctx.restore();
  rr(ctx, ax, ay, aw, ah, 9); ctx.strokeStyle = 'rgba(255,240,200,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  // type ribbon
  const ty = ay + ah + 13;
  rr(ctx, -52, ty - 11, 104, 22, 10); ctx.fillStyle = hsl(d.hue, 60, 26); ctx.fill();
  ctx.strokeStyle = RARITY[d.rarity]; ctx.lineWidth = 1.4; ctx.stroke();
  text(`${d.type} · ${d.rarity}`, 0, ty + 1, 12.5, '#eaf6f2', 'center', '700');
  // rules text + flavour
  wrap(cardText(card), 0, ty + 28, w - 26, w > 150 ? 15 : 13.5, '#f2fbf6', 'center', 18);
  ctx.font = `italic 600 ${w > 150 ? 12 : 11}px Georgia, serif`;
  wrap(`“${base.flavor}”`, 0, h / 2 - 24, w - 28, w > 150 ? 12 : 11, 'rgba(220,240,230,0.62)', 'center', 14);
  ctx.restore();
}
function drawTopBar() {
  panel(14, 12, 1252, 52, 'rgba(4,26,36,0.86)');
  if (S.hero) {
    circle(ctx, 46, 38, 17, S.hero.color);
    drawIcon(ctx, 'heart', 46, 38, 13, 350, '#fff');
    // HP bar
    rr(ctx, 72, 26, 190, 24, 8); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
    const frac = clamp(S.hp / S.maxHp, 0, 1);
    rr(ctx, 74, 28, 186 * frac, 20, 7);
    ctx.fillStyle = frac > 0.5 ? '#57d97a' : frac > 0.25 ? '#f2c14e' : '#ff6b6b'; ctx.fill();
    text(`${S.hp} / ${S.maxHp}`, 167, 39, 16, '#fff', 'center', '800');
    drawIcon(ctx, 'coin', 292, 38, 15, 48);
    text(`${S.gold}`, 314, 39, 19, '#f2c14e', 'left', '800');
    text(`Floor ${Math.max(1, S.floor)} / 15`, 392, 39, 17, '#bffcff', 'left', '700');
    // relics row with hover names
    let rx = 540;
    for (const id of S.relics.slice(0, 12)) {
      const rel = RELICS[id];
      circle(ctx, rx, 38, 17, hsl(rel.hue, 55, 24));
      ctx.strokeStyle = hsl(rel.hue, 85, 66); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rx, 38, 17, 0, 7); ctx.stroke();
      drawIcon(ctx, rel.icon, rx, 38, 13, rel.hue);
      if (Math.hypot(S.mouse.x - rx, S.mouse.y - 38) < 19)
        S.tooltip = `${rel.name} — ${rel.desc}`;
      rx += 40;
    }
    // potions
    let px = 1046;
    S.potions.forEach((id, i) => {
      circle(ctx, px, 38, 17, id ? hsl(POTIONS[id].hue, 55, 26) : 'rgba(255,255,255,0.08)');
      ctx.strokeStyle = id ? hsl(POTIONS[id].hue, 85, 68) : 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(px, 38, 17, 0, 7); ctx.stroke();
      if (id) {
        drawIcon(ctx, POTIONS[id].icon, px, 38, 13, POTIONS[id].hue);
        if (Math.hypot(S.mouse.x - px, S.mouse.y - 38) < 19)
          S.tooltip = `${POTIONS[id].name} — ${POTIONS[id].desc}${S.screen === 'combat' ? ' (click to use)' : ''}`;
        if (S.screen === 'combat') S.ui.push({ x: px - 18, y: 20, w: 36, h: 36, fn: () => usePotion(i) });
      }
      px += 42;
    });
    // deck button
    button(1176, 20, 76, 36, `Deck ${S.deck.length}`, () => { S.overlay = S.overlay === 'deck' ? null : 'deck'; }, { size: 15, hue: 210 });
  } else {
    text('BRINE & BLOOM', 640, 39, 20, '#bffcff', 'center', '800');
  }
}
function drawTooltip() {
  if (!S.tooltip) return;
  ctx.font = `600 15px ${FONT}`;
  const w = Math.min(560, ctx.measureText(S.tooltip).width + 30);
  const x = clamp(S.mouse.x - w / 2, 10, W - w - 10), y = S.mouse.y > 620 ? S.mouse.y - 66 : S.mouse.y + 26;
  panel(x, y, w, 44, 'rgba(3,20,28,0.94)', '#ffe9a8');
  wrap(S.tooltip, x + w / 2, y + 22, w - 22, 15, '#fff6da');
  S.tooltip = null;
}
function drawDeckOverlay(cards, title) {
  ctx.fillStyle = 'rgba(2,14,20,0.88)'; ctx.fillRect(0, 0, W, H);
  text(title, 640, 92, 34, '#ffe9a8', 'center', '800', 'Georgia, serif');
  text(`${cards.length} cards — click anywhere or press Esc / D to close`, 640, 124, 16, '#bffcff', 'center');
  const sorted = [...cards].sort((a, b) => CARDS[a.id].cost - CARDS[b.id].cost || a.id.localeCompare(b.id));
  const perRow = 7, cw = 150, chh = 212;
  sorted.slice(0, 28).forEach((card, i) => {
    const x = 640 + ((i % perRow) - (perRow - 1) / 2) * (cw + 14);
    const y = 258 + Math.floor(i / perRow) * (chh + 12);
    if (y < H + 80) drawCard(card, x, y, cw, chh);
  });
  if (sorted.length > 28) text(`…and ${sorted.length - 28} more`, 640, H - 26, 16, '#bffcff', 'center');
  S.ui.push({ x: 0, y: 0, w: W, h: H, fn: () => { S.overlay = null; }, under: true });
}

// ---------- screens ----------
function drawTitle() {
  drawBackdrop(ctx, S.t, 0);
  // title plaque
  text('BRINE & BLOOM', 640, 92, 74, '#eafff4', 'center', '900', 'Georgia, serif');
  ctx.strokeStyle = 'rgba(140,230,210,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(330, 132); ctx.lineTo(950, 132); ctx.stroke();
  drawIcon(ctx, 'flower', 640, 132, 17, 320);
  text('THE SUNKEN CONSERVATORY · a roguelike deckbuilder', 640, 158, 19, '#bffcff', 'center', '700');
  wrap('A glass garden drowned a century ago still grows — and its Curator still catalogues. ' +
       'Pick a diver, climb 15 floors of branching rooms, build your deck card by card, and read every enemy intent before it lands.',
       640, 192, 880, 16.5, 'rgba(234,246,242,0.92)');
  HEROES.forEach((hero, i) => {
    const x = 268 + i * 372, y = 430, hover = Math.abs(S.mouse.x - x) < 164 && Math.abs(S.mouse.y - y) < 196;
    panel(x - 164, y - 196, 328, 392, hover ? 'rgba(10,48,58,0.92)' : 'rgba(6,32,42,0.85)', hover ? '#ffe66d' : hero.color);
    const g = ctx.createRadialGradient(x, y - 96, 10, x, y - 96, 150);
    g.addColorStop(0, hero.color + '55'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(x - 164, y - 196, 328, 250);
    drawHero(ctx, hero.id, x - 8, y - 8, S.t + i * 2, {});
    text(hero.name, x, y + 30, 25, '#fff', 'center', '800', 'Georgia, serif');
    text(`${hero.title} · ${hero.hp} HP`, x, y + 58, 16, hero.accent, 'center', '700');
    wrap(hero.desc, x, y + 88, 292, 14.5, 'rgba(234,246,242,0.9)');
    const rel = RELICS[hero.relic];
    drawIcon(ctx, rel.icon, x - 140, y + 150, 13, rel.hue);
    text(`${rel.name}: ${rel.desc}`, x + 14, y + 150, 13, '#ffe9a8', 'center', '600');
    if (hover) text('Click to dive  ·  keys 1-3', x, y + 178, 14, '#8affd1', 'center', '800');
    S.ui.push({ x: x - 164, y: y - 196, w: 328, h: 392, fn: () => newRun(i) });
  });
  // tide (difficulty) selector + records
  text(`Tide level (difficulty):`, 470, 676, 16, '#bffcff', 'right', '700');
  for (let i = 0; i <= 3; i++)
    button(492 + i * 62, 658, 54, 36, `${i}`, () => { S.tide = i; },
      { size: 17, hue: S.tide === i ? 45 : 200 });
  text(S.tide === 0 ? 'Calm water' : `Enemies +${S.tide * 8}% HP, score ×${(1 + S.tide * 0.25).toFixed(2)}`,
       760, 676, 15, '#ffe9a8', 'left');
  if (S.best.runs) text(`Best score ${S.best.score} · Wins ${S.best.wins}/${S.best.runs} runs`, 640, 700 - 0, 14, 'rgba(191,252,255,0.75)', 'center');
  text('Mouse: click cards & rooms · Keys: 1-9 play card, Enter end turn, D deck, M map, H help, N mute', 640, 646, 14.5, 'rgba(234,246,242,0.75)', 'center');
}

function mapNodePos(n) {
  return { x: 190 + n.col * 150 + n.jitter, y: 618 - n.floor * 32.5 };
}
function drawMap() {
  drawBackdrop(ctx, S.t, 1);
  panel(96, 76, 1088, 612, 'rgba(8,34,44,0.78)');
  text('THE CONSERVATORY — CHOOSE YOUR ROUTE', 640, 104, 27, '#ffe9a8', 'center', '800', 'Georgia, serif');
  text(`Run seed ${runSeed} · Floor ${Math.max(1, S.floor)} of 15 · glowing rooms are reachable — elites pay relics, rests heal or upgrade`, 640, 132, 15, '#bffcff', 'center');
  const reach = reachableNodes();
  // paths
  for (const row of S.map.nodes) for (const n of row) for (const m of n.next) {
    const a = mapNodePos(n), b = mapNodePos(m);
    const active = reach.includes(m) && (!S.node || S.node === n);
    const walked = n.visited && m.visited;
    ctx.strokeStyle = walked ? 'rgba(255,233,168,0.95)' : active ? 'rgba(138,255,209,0.85)' : 'rgba(170,220,215,0.28)';
    ctx.lineWidth = walked || active ? 4 : 2.4;
    ctx.setLineDash(active ? [9, 7] : []); ctx.lineDashOffset = -S.t * 26;
    ctx.beginPath(); ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 - 6, b.x, b.y); ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const row of S.map.nodes) for (const n of row) {
    if (!n.next.length && !n.prev.length && n.type !== 'boss') continue;
    const { x, y } = mapNodePos(n), info = NODE_INFO[n.type];
    const isReach = reach.includes(n), isHere = S.node === n;
    const r = n.type === 'boss' ? 27 : n.type === 'elite' ? 20 : 17.5;
    if (isReach) { circle(ctx, x, y, r + 9 + Math.sin(S.t * 4) * 3, 'rgba(138,255,209,0.28)'); }
    const g = ctx.createRadialGradient(x - 6, y - 8, 3, x, y, r);
    g.addColorStop(0, hsl(info.hue, 72, isReach || isHere ? 52 : 34));
    g.addColorStop(1, hsl(info.hue, 65, 18));
    circle(ctx, x, y, r, g);
    ctx.strokeStyle = isHere ? '#ffe66d' : isReach ? '#8affd1' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = isHere || isReach ? 3.4 : 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
    drawIcon(ctx, info.icon, x, y, r * 0.62, info.hue, '#fff');
    if (n.visited && !isHere) text('✓', x + r - 2, y - r + 4, 17, '#8affd1', 'center', '900');
    if (isHere) text('YOU', x, y - r - 13, 13, '#ffe66d', 'center', '900');
    if (Math.hypot(S.mouse.x - x, S.mouse.y - y) < r + 4)
      S.tooltip = `Floor ${n.floor + 1}: ${info.label}${isReach ? ' — click to enter' : ''}`;
    if (isReach) S.ui.push({ x: x - r - 4, y: y - r - 4, w: (r + 4) * 2, h: (r + 4) * 2, fn: () => enterNode(n) });
  }
  // legend
  let lx = 150;
  for (const [type, info] of Object.entries(NODE_INFO)) {
    drawIcon(ctx, info.icon, lx, 700 - 38, 13, info.hue);
    text(info.label, lx + 18, 700 - 37, 14, '#eaf6f2', 'left', '600');
    lx += info.label.length * 8.6 + 58;
  }
}

function statusPips(x, y, list) {
  let px = x;
  for (const [icon, val, hue, label] of list) {
    if (!val) continue;
    rr(ctx, px, y - 13, 58, 26, 9); ctx.fillStyle = 'rgba(4,24,32,0.85)'; ctx.fill();
    ctx.strokeStyle = hsl(hue, 85, 64); ctx.lineWidth = 1.6; ctx.stroke();
    drawIcon(ctx, icon, px + 15, y, 11, hue);
    text(`${val}`, px + 40, y + 1, 15, '#fff', 'center', '800');
    if (S.mouse.x >= px && S.mouse.x <= px + 58 && Math.abs(S.mouse.y - y) < 14) S.tooltip = label;
    px += 64;
  }
  return px;
}
function drawCombat() {
  const C = S.combat;
  drawBackdrop(ctx, S.t, C.kind === 'boss' ? 2 : S.floor % 4);
  // hero
  drawHero(ctx, S.hero.id, 255, 498, S.t, { hurt: C.heroHurt, lunge: C.heroLunge });
  text(S.hero.name, 255, 522, 18, '#fff', 'center', '800');
  // hero HP + block
  rr(ctx, 160, 556, 190, 20, 8); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
  rr(ctx, 162, 558, 186 * clamp(S.hp / S.maxHp, 0, 1), 16, 7);
  ctx.fillStyle = S.hp / S.maxHp > 0.35 ? '#57d97a' : '#ff6b6b'; ctx.fill();
  text(`${S.hp} / ${S.maxHp}`, 255, 567, 14.5, '#fff', 'center', '800');
  if (C.block > 0) {
    drawIcon(ctx, 'shield', 366, 566, 17, 200);
    text(`${C.block}`, 366, 567, 16, '#0b2a3a', 'center', '900');
  }
  statusPips(150, 600, [
    ['bolt', C.might, 45, `Might ${C.might}: attacks deal +${C.might}`],
    ['shield', C.dex, 200, `Dexterity ${C.dex}: Block cards give +${C.dex}`],
    ['thorn', C.thorns, 110, `Thorns ${C.thorns}: attackers take ${C.thorns}`],
    ['heart', C.regen, 340, `Regen ${C.regen}: heal ${C.regen} each turn`],
    ['flower', C.bloom, 300, `Bloom ${C.bloom}: lose ${C.bloom} HP each turn`],
    ['debuff', C.sap, 250, `Sap ${C.sap}: your attacks deal 25% less`],
    ['debuff', C.exposed, 8, `Exposed ${C.exposed}: you take 50% more`],
  ]);
  // enemies
  const alive = C.enemies;
  alive.forEach((e, i) => {
    const n = alive.length;
    e.x = n === 1 ? 880 : 640 + (i - (n - 1) / 2) * 300 + 120;
    e.y = 500;
    if (e.dead) return;
    const targetable = C.selected >= 0 || C.selected <= -2;
    if (targetable && Math.abs(S.mouse.x - e.x) < 105 && S.mouse.y > 190 && S.mouse.y < 540)
      circle(ctx, e.x, e.y - 105 * e.scale, 118 * e.scale, 'rgba(255,230,109,0.16)');
    drawEnemy(ctx, e.def.kind, e.def.hue, e.x, e.y, S.t + i * 1.7, e.scale, { hurt: e.hurt, lunge: e.lunge, block: e.block });
    const topY = e.y - (e.def.boss ? 392 : 252) * e.scale;
    // name + HP bar
    text(e.def.name, e.x, topY, e.def.boss ? 21 : 17.5, e.def.elite || e.def.boss ? '#ffc94d' : '#fff', 'center', '800');
    const bw = 190 * e.scale;
    rr(ctx, e.x - bw / 2, topY + 15, bw, 19, 8); ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fill();
    rr(ctx, e.x - bw / 2 + 2, topY + 17, (bw - 4) * clamp(e.hp / e.maxHp, 0, 1), 15, 6);
    ctx.fillStyle = e.hp / e.maxHp > 0.4 ? '#ff8a5c' : '#ff5252'; ctx.fill();
    text(`${Math.max(0, e.hp)} / ${e.maxHp}`, e.x, topY + 25, 14, '#fff', 'center', '800');
    if (e.block > 0) { drawIcon(ctx, 'shield', e.x + bw / 2 + 18, topY + 24, 16, 200); text(`${e.block}`, e.x + bw / 2 + 18, topY + 25, 14, '#0b2a3a', 'center', '900'); }
    // INTENT bubble — the heart of the genre, big and readable
    const intent = intentText(e), iy = topY - 42;
    const pulse = 1 + Math.sin(S.t * 3.4 + i) * 0.05;
    ctx.save(); ctx.translate(e.x, iy); ctx.scale(pulse, pulse);
    rr(ctx, -52, -24, 104, 46, 15);
    ctx.fillStyle = intent.icon === 'sword' ? 'rgba(92,22,22,0.92)' : 'rgba(10,44,58,0.92)'; ctx.fill();
    ctx.strokeStyle = intent.icon === 'sword' ? '#ff8a7a' : '#8affd1'; ctx.lineWidth = 2.6; ctx.stroke();
    drawIcon(ctx, intent.icon, -28, 0, 17, intent.icon === 'sword' ? 8 : 170, '#fff');
    text(intent.label, 14, 1, 22, '#fff', 'center', '900');
    ctx.restore();
    text('intent', e.x, iy - 34, 11.5, 'rgba(234,246,242,0.75)', 'center', '700');
    if (Math.abs(S.mouse.x - e.x) < 56 && Math.abs(S.mouse.y - iy) < 26) S.tooltip = `${e.def.name} intends: ${intent.tip}`;
    statusPips(e.x - 92, topY + 52, [
      ['flower', e.bloom, 300, `Bloom ${e.bloom}: takes ${e.bloom} damage each turn`],
      ['bolt', e.might, 45, `Might ${e.might}`],
      ['debuff', e.sap, 250, `Sap ${e.sap}: deals 25% less`],
      ['debuff', e.exposed, 8, `Exposed ${e.exposed}: takes 50% more`],
    ]);
    S.ui.push({ x: e.x - 105, y: 180, w: 210, h: 360, fn: () => {
      if (C.selected >= 0) playCard(C.selected, e);
      else if (C.selected <= -2) usePotion(-2 - C.selected, e);
    } });
  });
  // energy orb
  const eg = ctx.createRadialGradient(88, 548, 6, 96, 560, 52);
  eg.addColorStop(0, '#fff3b0'); eg.addColorStop(0.55, '#f2a93b'); eg.addColorStop(1, '#8a4d0e');
  circle(ctx, 96, 560, 47, eg);
  ctx.strokeStyle = '#fff0c0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(96, 560, 47, 0, 7); ctx.stroke();
  for (let i = 0; i < C.maxEnergy; i++) {
    const a = -Math.PI / 2 + i * (Math.PI * 2 / C.maxEnergy);
    circle(ctx, 96 + Math.cos(a) * 47, 560 + Math.sin(a) * 47, 6, i < C.energy ? '#8affd1' : 'rgba(0,0,0,0.45)');
  }
  text(`${C.energy}`, 96, 552, 40, '#3a2405', 'center', '900');
  text(`of ${C.maxEnergy} ENERGY`, 96, 582, 12.5, '#5e3a08', 'center', '900');
  // draw / discard piles
  const pile = (x, label, count, icon, hue, fn) => {
    rr(ctx, x - 38, 618, 76, 62, 10); ctx.fillStyle = hsl(hue, 45, 22); ctx.fill();
    ctx.strokeStyle = hsl(hue, 80, 62); ctx.lineWidth = 2; ctx.stroke();
    drawIcon(ctx, icon, x, 640, 17, hue);
    text(`${count}`, x, 666, 17, '#fff', 'center', '900');
    text(label, x, 606, 12.5, '#bffcff', 'center', '700');
    if (fn) S.ui.push({ x: x - 38, y: 618, w: 76, h: 62, fn });
  };
  pile(62, 'DRAW PILE', C.drawPile.length, 'book', 200, () => { S.overlay = 'draw'; });
  pile(1218, 'DISCARD', C.discard.length, 'spiral', 280, () => { S.overlay = 'discard'; });
  if (C.exhaust.length) text(`Exhausted ${C.exhaust.length}`, 1218, 596, 12.5, 'rgba(234,246,242,0.7)', 'center');
  // turn banner + end turn
  text(`Turn ${C.turn} · ${C.kind === 'boss' ? 'BOSS' : C.kind === 'elite' ? 'ELITE' : 'Battle'} · Floor ${S.floor}`, 640, 92, 17, 'rgba(234,246,242,0.9)', 'center', '700');
  button(1092, 520, 158, 58, 'END TURN ⏎', endTurn, { hue: 18, size: 20, disabled: C.busy > 0 });
  text('keys 1-9 play · click enemy to target', 1171, 596, 12.5, 'rgba(234,246,242,0.7)', 'center');
  // hand of cards, fanned
  const n = C.hand.length, cw = 160, chh = 228;
  const spread = Math.min(142, 820 / Math.max(1, n));
  let hoverIdx = -1;
  C.hand.forEach((card, i) => {
    const x = 640 + (i - (n - 1) / 2) * spread;
    if (Math.abs(S.mouse.x - x) < cw / 2 && S.mouse.y > 470) hoverIdx = i;
  });
  C.hand.forEach((card, i) => {
    if (i === hoverIdx || i === C.selected) return;
    const x = 640 + (i - (n - 1) / 2) * spread, rot = (i - (n - 1) / 2) * 0.045;
    drawCard(card, x, 614 + Math.abs(i - (n - 1) / 2) * 6, cw, chh, { rot, dim: cardDef(card).cost > C.energy && !cardDef(card).unplayable });
    text(`${i + 1}`, x - cw / 2 + 14, 614 - chh / 2 - 15, 13, 'rgba(255,255,255,0.75)', 'center', '800');
  });
  const lift = C.selected >= 0 ? C.selected : hoverIdx;
  if (lift >= 0 && C.hand[lift]) {
    const x = 640 + (lift - (n - 1) / 2) * spread;
    drawCard(C.hand[lift], clamp(x, 150, 1130), 548, 196, 278, { selected: C.selected === lift });
    if (C.selected === lift) { // targeting arrow to cursor
      ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 4; ctx.setLineDash([12, 9]); ctx.lineDashOffset = -S.t * 60;
      ctx.beginPath(); ctx.moveTo(clamp(x, 150, 1130), 420);
      ctx.quadraticCurveTo((x + S.mouse.x) / 2, 300, S.mouse.x, S.mouse.y); ctx.stroke(); ctx.setLineDash([]);
      circle(ctx, S.mouse.x, S.mouse.y, 13, 'rgba(255,230,109,0.35)');
      text('Click an enemy · Esc to cancel', 640, 150, 18, '#ffe66d', 'center', '800');
    }
  }
  C.hand.forEach((card, i) => {
    const x = 640 + (i - (n - 1) / 2) * spread;
    S.ui.push({ x: x - spread / 2, y: 500, w: spread, h: 220, fn: () => {
      const d = cardDef(card);
      if (d.target === 'enemy') { if (d.cost <= C.energy) { C.selected = i; sfx.card(); } else playCard(i); }
      else playCard(i);
    } });
  });
}

function drawReward() {
  drawBackdrop(ctx, S.t, 3);
  const R = S.reward;
  panel(190, 88, 900, 584);
  text(R.title, 640, 148, 42, '#ffe9a8', 'center', '900', 'Georgia, serif');
  let y = 196;
  const lines = [];
  if (R.gold) lines.push(`◉ +${R.gold} gold`);
  if (R.relic) lines.push(`✦ Relic: ${RELICS[R.relic].name} — ${RELICS[R.relic].desc}`);
  if (R.potion) lines.push(`⚗ Potion: ${POTIONS[R.potion].name} — ${POTIONS[R.potion].desc}`);
  for (const line of lines) { text(line, 640, y, 18, '#eaf6f2', 'center', '700'); y += 30; }
  if (R.cards) {
    text('Add one card to your deck:', 640, y + 16, 20, '#bffcff', 'center', '800');
    R.cards.forEach((card, i) => {
      const x = 640 + (i - (R.cards.length - 1) / 2) * 232;
      const hover = Math.abs(S.mouse.x - x) < 104 && Math.abs(S.mouse.y - 448) < 148;
      drawCard(card, x, hover ? 448 : 462, 200, 284, { selected: hover });
      S.ui.push({ x: x - 104, y: 300, w: 208, h: 296, fn: () => {
        S.deck.push(card); say(`${CARDS[card.id].name} added to your deck (${S.deck.length} cards).`); sfx.relic(); backToMap();
      } });
    });
    button(540, 612, 200, 48, 'Skip card', backToMap, { hue: 210 });
  } else {
    button(520, 470, 240, 56, 'Continue to map', backToMap, { hue: 165, size: 20 });
  }
}
function drawShop() {
  drawBackdrop(ctx, S.t, 1);
  const shop = S.shop;
  panel(70, 82, 1140, 590);
  text('THE GHOST SHOP', 640, 122, 36, '#ffe9a8', 'center', '900', 'Georgia, serif');
  text(`“Everything must go. We already have.”  ·  You have ◉ ${S.gold}`, 640, 156, 17, '#bffcff', 'center');
  shop.cards.forEach((item, i) => {
    const x = 218 + i * 212;
    if (item.sold) { text('SOLD', x, 330, 26, '#8aa', 'center', '900'); return; }
    const hover = Math.abs(S.mouse.x - x) < 96 && Math.abs(S.mouse.y - 330) < 140;
    drawCard(item.card, x, hover ? 316 : 330, 192, 274, { selected: hover, dim: S.gold < item.price });
    button(x - 62, 478, 124, 40, `◉ ${item.price}`, () => {
      S.gold -= item.price; item.sold = true; S.deck.push(item.card); sfx.coin();
      say(`Bought ${CARDS[item.card.id].name}.`);
    }, { hue: 45, size: 18, disabled: S.gold < item.price });
  });
  let x = 300;
  for (const item of shop.relics) {
    const rel = RELICS[item.id];
    panel(x - 150, 536, 300, 104, 'rgba(4,26,36,0.8)', hsl(rel.hue, 80, 60));
    drawIcon(ctx, rel.icon, x - 112, 588, 26, rel.hue);
    text(rel.name, x + 14, 562, 18, '#fff', 'center', '800');
    wrap(rel.desc, x + 14, 592, 210, 14, 'rgba(234,246,242,0.9)');
    if (item.sold) text('SOLD', x + 14, 620, 15, '#8aa', 'center', '900');
    else button(x - 40, 606, 108, 32, `◉ ${item.price}`, () => {
      S.gold -= item.price; item.sold = true; S.relics.push(item.id);
      if (item.id === 'whaleOil') { S.maxHp += 8; S.hp += 8; }
      sfx.relic(); say(`Relic gained: ${rel.name}`);
    }, { hue: 45, size: 16, disabled: S.gold < item.price });
    x += 340;
  }
  // potion + card removal
  const pot = shop.potion;
  panel(830, 536, 330, 104, 'rgba(4,26,36,0.8)', hsl(POTIONS[pot.id].hue, 80, 60));
  drawIcon(ctx, POTIONS[pot.id].icon, 872, 588, 24, POTIONS[pot.id].hue);
  text(POTIONS[pot.id].name, 1010, 562, 17, '#fff', 'center', '800');
  wrap(POTIONS[pot.id].desc, 1010, 590, 230, 14, 'rgba(234,246,242,0.9)');
  if (!pot.sold) button(946, 606, 108, 32, `◉ ${pot.price}`, () => {
    if (!gainPotion()) { say('Potion belt is full!'); return; }
    S.gold -= pot.price; pot.sold = true; sfx.coin();
  }, { hue: 45, size: 16, disabled: S.gold < pot.price });
  button(96, 610, 300, 46, shop.removed ? 'Removal used' : `Remove a card · ◉ ${shop.removePrice}`,
    () => { S.overlay = 'remove'; }, { hue: 350, size: 17, disabled: shop.removed || S.gold < shop.removePrice });
  button(1020, 96, 160, 44, 'Leave shop →', backToMap, { hue: 165 });
}
function drawRest() {
  drawBackdrop(ctx, S.t, 3);
  panel(240, 110, 800, 470);
  text('REST SITE', 640, 168, 40, '#ffe9a8', 'center', '900', 'Georgia, serif');
  drawIcon(ctx, 'campfire', 640, 262, 58, 35);
  // fire glow + embers
  const g = ctx.createRadialGradient(640, 262, 8, 640, 262, 190);
  g.addColorStop(0, 'rgba(255,180,90,0.4)'); g.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = g; ctx.fillRect(440, 70, 400, 390);
  for (let i = 0; i < 22; i++) {
    const ex = 640 + Math.sin(S.t * 2 + i * 2.7) * (14 + i * 2.2);
    const ey = 300 - ((S.t * 46 + i * 31) % 150);
    circle(ctx, ex, ey, 2.4, `rgba(255,${170 + (i % 4) * 18},90,${0.9 - (300 - ey) / 180})`);
  }
  drawHero(ctx, S.hero.id, 430, 420, S.t, {});
  wrap('A dry alcove, a driftwood fire, and time to think. The garden waits above; ' +
       'so does its Curator. Choose one:', 640, 356, 640, 17, 'rgba(234,246,242,0.92)');
  const healAmt = Math.round(S.maxHp * 0.3);
  button(330, 452, 290, 64, `Rest · heal ${healAmt} HP`, () => {
    healPlayer(healAmt);
    if (hasRelic('seedVault')) upgradeRandomCard();
    if (hasRelic('captainsLog')) S.gold += 15;
    say('Rested. The tide feels kinder.'); backToMap();
  }, { hue: 140, size: 19 });
  button(660, 452, 290, 64, 'Forge · upgrade a card', () => { S.overlay = 'upgrade'; }, { hue: 45, size: 19 });
}
function upgradeRandomCard() {
  const pool = S.deck.filter(c => !c.up && CARDS[c.id].up);
  if (pool.length) { const c = pick(pool); c.up = true; say(`${CARDS[c.id].name} upgraded!`); }
}
function drawEvent() {
  drawBackdrop(ctx, S.t, 2);
  const ev = S.event;
  panel(230, 92, 820, 540);
  text(ev.title.toUpperCase(), 640, 150, 34, '#ffe9a8', 'center', '900', 'Georgia, serif');
  const icons = { fountain: 'wave', gardener: 'sprout', bell: 'bell', market: 'coin', shrine: 'sun', library: 'book', whale: 'whale', mirror: 'mirror' };
  const g = ctx.createRadialGradient(640, 262, 8, 640, 262, 170);
  g.addColorStop(0, 'rgba(150,240,220,0.35)'); g.addColorStop(1, 'rgba(150,240,220,0)');
  ctx.fillStyle = g; ctx.fillRect(460, 90, 360, 350);
  drawIcon(ctx, icons[ev.art] || 'question', 640, 262, 66, 275);
  wrap(ev.text, 640, 368, 700, 18, 'rgba(234,246,242,0.95)');
  ev.choices.forEach((choice, i) => {
    const y = 430 + i * 62;
    const afford = !choice.fx.gold || choice.fx.gold > 0 || S.gold >= -choice.fx.gold;
    button(370, y, 540, 52, `${choice.label} — ${choice.sub}`, () => applyEvent(choice.fx),
      { hue: [165, 275, 45][i % 3], size: 16.5, disabled: !afford });
  });
}
function applyEvent(fx) {
  if (fx.gold) S.gold = Math.max(0, S.gold + fx.gold);
  if (fx.heal) healPlayer(fx.heal);
  if (fx.maxHp) { S.maxHp += fx.maxHp; S.hp += fx.maxHp; }
  if (fx.self) { S.hp -= fx.self; if (S.hp <= 0) { endRun(false); return; } }
  if (fx.relic) { const r = gainRandomRelic(); if (r) say(`Relic gained: ${RELICS[r].name}`); }
  if (fx.potion) for (let i = 0; i < fx.potion; i++) gainPotion();
  if (fx.card) S.deck.push(cardRewardPool()[0]);
  if (fx.rareCard) {
    const rares = Object.keys(CARDS).filter(id => CARDS[id].rarity === 'rare');
    S.deck.push(mkCard(pick(rares)));
  }
  if (fx.curse) S.deck.push(mkCard(pick(['curse_silt', 'curse_bell'])));
  if (fx.upgrade) for (let i = 0; i < fx.upgrade; i++) upgradeRandomCard();
  if (fx.transform && S.deck.length) {
    const i = Math.floor(rnd() * S.deck.length);
    const rares = Object.keys(CARDS).filter(id => CARDS[id].rarity === 'rare');
    S.deck[i] = mkCard(pick(rares));
  }
  if (fx.remove) { S.overlay = 'eventRemove'; S.screen = 'map'; return; }
  if (fx.eliteFight) { startCombat('elite'); return; }
  sfx.relic(); backToMap();
}
function drawOver() {
  drawBackdrop(ctx, S.t, S.won ? 3 : 2);
  panel(290, 96, 700, 540, 'rgba(6,32,42,0.9)', S.won ? '#ffe66d' : '#ff8a7a');
  text(S.won ? 'THE GARDEN IS YOURS' : 'THE TIDE TAKES ANOTHER', 640, 170, 40, S.won ? '#ffe9a8' : '#ffb3a8', 'center', '900', 'Georgia, serif');
  wrap(S.won
    ? 'The Drowned Curator closes its catalogue at last. Sunlight finds the glass dome, and every flower in the Conservatory turns to face you.'
    : `${S.hero.name} becomes part of the collection — pressed, labelled, and quietly blooming on floor ${S.floor}.`,
    640, 224, 600, 17.5, 'rgba(234,246,242,0.94)');
  drawHero(ctx, S.hero.id, 640, 430, S.t, { hurt: S.won ? 0 : 0.35 });
  const rows = [
    ['Final score', Math.round(S.finalScore * (1 + S.tide * 0.25))],
    ['Floors climbed', `${S.floor} / 15`],
    ['Enemies defeated', S.stats.kills],
    ['Elites felled', S.stats.elites],
    ['Cards played', S.stats.cardsPlayed],
    ['Deck size / relics', `${S.deck.length} / ${S.relics.length}`],
    ['Best score', S.best.score],
  ];
  rows.forEach(([k, v], i) => {
    text(k, 470, 466 + i * 27, 17, '#bffcff', 'left', '600');
    text(`${v}`, 810, 466 + i * 27, 17, '#fff', 'right', '800');
  });
  button(470, 656 - 34, 340, 54, 'Dive again (new run)', () => { S.screen = 'title'; S.hero = null; }, { hue: 165, size: 20 });
}
function drawHelp() {
  ctx.fillStyle = 'rgba(2,14,20,0.9)'; ctx.fillRect(0, 0, W, H);
  panel(240, 70, 800, 580);
  text('HOW TO PLAY', 640, 118, 36, '#ffe9a8', 'center', '900', 'Georgia, serif');
  const lines = [
    'Goal: climb 15 floors and defeat the Drowned Curator.',
    'Each turn you draw 5 cards and gain 3 Energy (the amber orb).',
    'Click a card to play it; Attack cards then need an enemy click.',
    'Enemy INTENT bubbles show exactly what they will do next —',
    'Block (shield) absorbs damage but resets each turn.',
    'Bloom = poison over time · Sap = deal 25% less ·',
    'Exposed = take 50% more · Might = +damage · Thorns bites back.',
    'After battles, add 1 of 3 cards (or skip — thin decks win).',
    'Elites drop relics. Rests heal or upgrade. Shops remove cards.',
    'Keys: 1-9 play card · Enter end turn · D deck · M map ·',
    'H help · N mute · Esc cancel / close.',
  ];
  lines.forEach((l, i) => text(l, 640, 172 + i * 36, 18.5, '#eaf6f2', 'center', '600'));
  button(520, 596, 240, 48, 'Close (H)', () => { S.overlay = null; }, { hue: 165 });
}
function drawCardPicker(mode) {
  // upgrade / remove pickers over the current screen
  ctx.fillStyle = 'rgba(2,14,20,0.9)'; ctx.fillRect(0, 0, W, H);
  const titles = { upgrade: 'Choose a card to upgrade', remove: 'Choose a card to remove (shop)', eventRemove: 'Choose a card to remove' };
  text(titles[mode], 640, 96, 32, '#ffe9a8', 'center', '900', 'Georgia, serif');
  const pool = mode === 'upgrade' ? S.deck.filter(c => !c.up && CARDS[c.id].up) : S.deck;
  if (!pool.length) {
    text('Nothing to upgrade — every card already shines.', 640, 300, 20, '#bffcff', 'center');
    button(520, 360, 240, 52, 'Back', () => { S.overlay = null; if (mode === 'upgrade') backToMap(); }, { hue: 165 });
    return;
  }
  pool.slice(0, 21).forEach((card, i) => {
    const perRow = 7, cw = 150, chh = 212;
    const x = 640 + ((i % perRow) - 3) * (cw + 14), y = 240 + Math.floor(i / perRow) * (chh + 12);
    const hover = Math.abs(S.mouse.x - x) < cw / 2 && Math.abs(S.mouse.y - y) < chh / 2;
    drawCard(mode === 'upgrade' && hover ? { ...card, up: true } : card, x, y, cw, chh, { selected: hover });
    S.ui.push({ x: x - cw / 2, y: y - chh / 2, w: cw, h: chh, fn: () => {
      if (mode === 'upgrade') { card.up = true; say(`${CARDS[card.id].name} upgraded!`); S.overlay = null; sfx.relic(); backToMap(); }
      else {
        S.deck.splice(S.deck.indexOf(card), 1);
        if (mode === 'remove') { S.gold -= S.shop.removePrice; S.shop.removed = true; }
        say(`${CARDS[card.id].name} removed from your deck.`); S.overlay = null; sfx.card();
        if (mode === 'eventRemove') backToMap();
      }
    } });
  });
  if (mode === 'remove') button(1090, 84, 150, 44, 'Cancel', () => { S.overlay = null; }, { hue: 210 });
}

// ---------- main loop, input, screenshot staging ----------
let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts; S.t += dt;
  update(dt); render();
  requestAnimationFrame(frame);
}
function update(dt) {
  S.shake = Math.max(0, S.shake - dt * 26);
  if (S.messageT > 0) S.messageT -= dt;
  for (const p of S.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 130 * dt; p.life -= dt; }
  S.particles = S.particles.filter(p => p.life > 0);
  for (const f of S.floaters) { f.y += f.vy * dt; f.vy *= 0.94; f.life -= dt; }
  S.floaters = S.floaters.filter(f => f.life > 0);
  const C = S.combat;
  if (C) {
    C.heroHurt = Math.max(0, C.heroHurt - dt * 2.4);
    C.heroLunge *= Math.pow(0.001, dt);
    for (const e of C.enemies) { e.hurt = Math.max(0, e.hurt - dt * 2.4); e.lunge *= Math.pow(0.001, dt); }
    if (C.phase === 'enemies') {
      C.busy -= dt;
      if (C.busy <= 0) {
        // start-of-enemy-turn Bloom ticks
        if (!C.bloomTicked) {
          C.bloomTicked = true;
          for (const e of C.enemies) if (!e.dead && e.bloom > 0) { damageEnemy(e, e.bloom, true); e.bloom--; }
          C.busy = 0.45;
        } else if (C.queue.length && S.screen === 'combat') {
          const e = C.queue.shift();
          if (!e.dead) enemyAct(e);
          for (const en of C.enemies) { if (en.sap > 0) en.sap--; if (en.exposed > 0) en.exposed--; }
          C.busy = 0.62;
          checkCombatEnd();
        } else if (S.screen === 'combat') {
          C.phase = null; C.bloomTicked = false; C.busy = 0;
          beginTurn();
        }
      }
    }
  }
}
function render() {
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  ctx.fillStyle = '#04141c'; ctx.fillRect(-view.ox / view.scale, -view.oy / view.scale, canvas.width / view.scale, canvas.height / view.scale);
  if (S.shake > 0) ctx.translate((Math.random() - 0.5) * S.shake, (Math.random() - 0.5) * S.shake);
  S.ui = [];
  if (S.screen === 'title') drawTitle();
  else if (S.screen === 'map') drawMap();
  else if (S.screen === 'combat') drawCombat();
  else if (S.screen === 'reward') drawReward();
  else if (S.screen === 'shop') drawShop();
  else if (S.screen === 'rest') drawRest();
  else if (S.screen === 'event') drawEvent();
  else if (S.screen === 'over') drawOver();
  if (S.screen !== 'title') drawTopBar();
  if (S.overlay === 'deck') drawDeckOverlay(S.deck, 'YOUR DECK');
  else if (S.overlay === 'draw' && S.combat) drawDeckOverlay(S.combat.drawPile, 'DRAW PILE (shuffled)');
  else if (S.overlay === 'discard' && S.combat) drawDeckOverlay(S.combat.discard, 'DISCARD PILE');
  else if (S.overlay === 'help') drawHelp();
  else if (['upgrade', 'remove', 'eventRemove'].includes(S.overlay)) drawCardPicker(S.overlay);
  // particles + floaters above everything
  for (const p of S.particles) circle(ctx, p.x, p.y, p.r * Math.min(1, p.life * 2), hsl(p.hue, 90, 68, Math.min(1, p.life * 1.6)));
  for (const f of S.floaters) {
    ctx.globalAlpha = Math.min(1, f.life * 1.8);
    ctx.font = `900 ${f.size}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(2,16,22,0.85)';
    ctx.strokeText(f.text, f.x, f.y); ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
    ctx.globalAlpha = 1;
  }
  if (S.messageT > 0 && S.message) {
    ctx.font = `700 17px ${FONT}`;
    const w = ctx.measureText(S.message).width + 44;
    panel(640 - w / 2, 668, w, 40, 'rgba(3,20,28,0.9)', 'rgba(255,233,168,0.6)');
    text(S.message, 640, 689, 17, '#fff6da', 'center', '700');
  }
  drawTooltip();
}
function toGame(ev) {
  const r = canvas.getBoundingClientRect();
  const dpr = canvas.width / r.width;
  return { x: ((ev.clientX - r.left) * dpr - view.ox) / view.scale,
           y: ((ev.clientY - r.top) * dpr - view.oy) / view.scale };
}
canvas.addEventListener('pointermove', ev => { S.mouse = toGame(ev); });
canvas.addEventListener('pointerdown', ev => {
  S.mouse = toGame(ev);
  // topmost (last registered) first, but 'under' entries last
  const hits = S.ui.filter(u => S.mouse.x >= u.x && S.mouse.x <= u.x + u.w && S.mouse.y >= u.y && S.mouse.y <= u.y + u.h);
  const hit = hits.filter(u => !u.under).pop() || hits.pop();
  if (hit) hit.fn();
  else if (S.combat) S.combat.selected = -1;
});
addEventListener('keydown', ev => {
  const k = ev.key.toLowerCase();
  if (k === 'n') { muted = !muted; say(muted ? 'Sound off' : 'Sound on'); }
  else if (k === 'h') S.overlay = S.overlay === 'help' ? null : 'help';
  else if (k === 'd' && S.hero) S.overlay = S.overlay === 'deck' ? null : 'deck';
  else if (k === 'm' && S.hero && ['combat', 'shop', 'rest', 'event', 'reward'].includes(S.screen)) say('Finish this room first — the map waits beyond it.');
  else if (k === 'escape') { S.overlay = null; if (S.combat) S.combat.selected = -1; }
  else if (S.screen === 'title' && ['1', '2', '3'].includes(k)) newRun(+k - 1);
  else if (S.screen === 'combat' && S.combat) {
    if (k === 'enter' || k === ' ') { ev.preventDefault(); endTurn(); }
    else if (/^[1-9]$/.test(k)) {
      const i = +k - 1, card = S.combat.hand[i];
      if (card) {
        const d = cardDef(card);
        if (d.target === 'enemy') {
          const first = S.combat.enemies.find(e => !e.dead);
          if (S.combat.selected === i && first) playCard(i, first);
          else if (d.cost <= S.combat.energy) S.combat.selected = i;
          else playCard(i);
        } else playCard(i);
      }
    }
  }
});

/** Screenshot staging (?shot=combat|map|title|reward): builds a real mid-run state
 *  through the game's own systems — a grown deck, relics, potions, a floor-9 fight
 *  with three intent bubbles — so screenshots are honest renders of play. */
function stageShot(name) {
  if (name === 'title') return;
  newRun(0);
  S.message = ''; S.messageT = 0; S.mouse = { x: 24, y: 700 };
  S.floor = 9; S.gold = 237; S.hp = 54;
  S.deck = ['shear', 'shear', 'kelpwrap', 'kelpwrap', 'seedshot', 'tideturn', 'glassknife',
    'coraljab', 'abyssalbloom', 'stormlantern', 'riptide', 'pressurehull', 'venomgraft',
    'thorncoat', 'adrenaline', 'whirlpool', 'leechseed', 'barnacle', 'lanternswing']
    .map((id, i) => mkCard(id, i % 5 === 0));
  S.relics = ['pressedFern', 'tidePearl', 'coralHeart', 'echoShell', 'bottledStorm'];
  S.potions = ['emberFlask', 'bloomBomb', 'swiftCurrent'];
  // mark a believable walked path up the map
  let node = S.map.nodes[0].find(n => n.next.length);
  for (let f = 0; f < 8 && node; f++) { node.visited = true; node = node.next[0]; }
  S.node = node;
  if (name === 'map') { S.screen = 'map'; return; }
  if (name === 'reward') {
    S.reward = { title: 'Elite Defeated!', gold: 72, relic: 'thornCrown', potion: 'mightElixir',
      cards: [mkCard('leviathan'), mkCard('heartofreef', true), mkCard('maelstrom')], from: 'elite' };
    S.relics.push('thornCrown'); S.screen = 'reward'; return;
  }
  // combat cover shot
  S.node = { floor: 8, col: 3, type: 'elite', next: [], visited: true };
  startCombat('battle');
  const C = S.combat;
  C.enemies = [spawnEnemy('kelpHydra'), spawnEnemy('anglerNun'), spawnEnemy('lanternJelly')];
  C.enemies[0].hp = 31; C.enemies[0].bloom = 6; C.enemies[0].intent = { k: 'multi', d: 4, h: 3 };
  C.enemies[1].hp = 28; C.enemies[1].block = 9; C.enemies[1].intent = { k: 'atk', d: 10 };
  C.enemies[2].hp = 19; C.enemies[2].exposed = 2; C.enemies[2].intent = { k: 'bloom', n: 3 };
  C.hand = [mkCard('riptide', true), mkCard('abyssalbloom'), mkCard('pressurehull'),
            mkCard('glassknife'), mkCard('stormlantern'), mkCard('seedshot')];
  C.energy = 3; C.block = 9; C.might = 2; C.thorns = 3; C.turn = 4;
  C.discard = [mkCard('shear'), mkCard('kelpwrap'), mkCard('tideturn'), mkCard('coraljab')];
  C.drawPile = S.deck.slice(0, 9).map(c => ({ ...c }));
  S.mouse = { x: 880, y: 330 };
  S.message = ''; S.messageT = 0;
}
const shot = params.get('shot');
if (shot) stageShot(shot);
requestAnimationFrame(frame);
