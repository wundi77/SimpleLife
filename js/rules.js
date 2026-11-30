// Spielzustand und Regeln. Der Zustand ist im Kern der Bogen selbst:
// marks[id] enthält, was auf dem Papier stünde:
//   'v' = Haken, 'o' = Kreis, 'x' = Kreuz, 'ox' = Kreis + Kreuz (verloren)
import {
  INVENTORY, INV_TOOLS, PRINTED, FARM, TOWNSFOLK, TOOLS, POND, MUSEUM,
  MUSEUM_POINTS, GOALS, CALENDAR, SCORE_CHART, FESTIVAL,
} from './board.js';

export const ITEM_RES = { c: 'carrot', f: 'flower', st: 'stone', $: 'coin', d: 'diamond', heart: 'heart' };

export function newGame({ goalCount = 1, relaxed = false } = {}) {
  const marks = {};
  PRINTED.forEach((id) => { marks[id] = 'o'; });
  return {
    v: 1,
    mode: 'guided',
    marks,
    day: 0,
    phase: 'setup', // setup → day → over
    goalCount,
    relaxed,
    goals: [],
    dice: [],
    townDie: null,
    log: [],
    result: null,
    startedAt: Date.now(),
  };
}

export function rollValue() {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return (a[0] % 6) + 1;
}

export function log(s, text) {
  s.log.push({ day: s.day, text });
  if (s.log.length > 200) s.log.shift();
}

// ---------------------------------------------------------------- Inventar
export function have(s, res) {
  return INVENTORY[res].filter((sp) => s.marks[sp.id] === 'o').length;
}
export function space(s, res) {
  return INVENTORY[res].filter((sp) => !s.marks[sp.id]).length;
}
export function gain(s, res, n = 1) {
  let got = 0;
  for (let i = 0; i < n; i++) {
    const sp = INVENTORY[res].find((p) => !s.marks[p.id]);
    if (!sp) break;
    s.marks[sp.id] = 'o';
    got++;
  }
  if (got < n) log(s, `Inventar voll: ${n - got}× ${res} verfällt.`);
  return got;
}
export function lose(s, res, n = 1) {
  const owned = INVENTORY[res].filter((sp) => s.marks[sp.id] === 'o');
  if (owned.length < n) return false;
  owned.slice(-n).forEach((sp) => { s.marks[sp.id] = 'ox'; });
  return true;
}
// Nimmt das zuletzt gestrichene Inventar-Feld zurück (für Rückgängig im Ablauf)
export function unlose(s, res) {
  const lost = INVENTORY[res].filter((sp) => s.marks[sp.id] === 'ox');
  if (!lost.length) return;
  s.marks[lost[lost.length - 1].id] = 'o';
}
// Monster: 'o' = besiegt, 'x' = entkommen (jeweils nächstes freies Feld)
export function markSkull(s, defeated) {
  const sp = INVENTORY.skull.find((p) => !s.marks[p.id]);
  if (sp) s.marks[sp.id] = defeated ? 'o' : 'x';
}

export function toolLevel(s, key) {
  if (s.marks[`bs-${key}-2`] === 'v') return 2;
  if (s.marks[`bs-${key}-1`] === 'v') return 1;
  return 0;
}
export function swordNeed(s) { return 5 - toolLevel(s, 'sword'); }

// Gewinnt Gegenstände aus Minen-/See-Feldern (ohne Monster)
export function gainItems(s, items) {
  const got = [];
  for (const it of items) {
    if (it === 's') continue;
    if (ITEM_RES[it]) { if (gain(s, ITEM_RES[it])) got.push(it); continue; }
    if (it.startsWith('fish:')) { s.marks[`pond-${it.slice(5)}`] = 'v'; got.push(it); continue; }
    const art = it.startsWith('art:') ? it.slice(4) : it;
    if (MUSEUM.some((m) => m.key === art)) { s.marks[`mus-${art}`] = 'v'; got.push(`art:${art}`); }
  }
  return got;
}

// ---------------------------------------------------------------- Farm
export function farmColumnFree(s, col) {
  return col.boxes.some((b) => s.marks[b.id] !== 'v');
}
export function farmValidColumns(s, value) {
  return FARM.filter((c) => (value === 6 || c.value === value) && farmColumnFree(s, c));
}
export function farmApply(s, col) {
  const n = 1 + toolLevel(s, 'can');
  const harvested = [];
  let added = 0;
  for (const b of col.boxes) {
    if (added >= n) break;
    if (s.marks[b.id] === 'v') continue;
    s.marks[b.id] = 'v';
    added++;
    if (b.id.endsWith('-r3')) { gain(s, col.crop); harvested.push(col.crop); }
  }
  return { added, harvested };
}

// ---------------------------------------------------------------- Town
export function befriended(s, t) { return s.marks[t.boxes[t.boxes.length - 1].id] === 'v'; }
export function canGive(s, t) { return !befriended(s, t) && have(s, 'flower') >= t.cost; }
export function give(s, t) {
  lose(s, 'flower', t.cost);
  const box = t.boxes.find((b) => s.marks[b.id] !== 'v');
  s.marks[box.id] = 'v';
  if (box === t.boxes[t.boxes.length - 1]) {
    gain(s, 'heart');
    s.marks[t.giftId] = 'x';
    gain(s, t.gift);
    return true;
  }
  return false;
}
export function canBuy(s, res) { return have(s, 'coin') >= 1 && space(s, res) > 0; }
export function buy(s, res) { lose(s, 'coin', 1); gain(s, res); }
export function canSell(s, item) { return have(s, item.res) >= item.n && space(s, 'coin') > 0; }
export function sell(s, item) { lose(s, item.res, item.n); gain(s, 'coin'); }
export function canUpgrade(s, tool) { return toolLevel(s, tool.key) < 2 && have(s, 'stone') >= 2; }
export function upgrade(s, tool) {
  lose(s, 'stone', 2);
  const lvl = toolLevel(s, tool.key) + 1;
  s.marks[`bs-${tool.key}-${lvl}`] = 'v';
  if (lvl === 1) s.marks[`inv-tool-${tool.key}`] = 'o';
  return lvl;
}

// ---------------------------------------------------------------- Ziele
export function goalMet(s, n) {
  const m = s.marks;
  switch (n) {
    case 1: return FARM.every((c) => m[c.boxes[2].id] === 'v');
    case 2: return TOWNSFOLK.every((t) => befriended(s, t));
    case 3: return TOOLS.every((t) => m[`bs-${t.key}-2`] === 'v');
    case 4: return m['pond-legend'] === 'v';
    case 5: return INVENTORY.skull.filter((p) => m[p.id] === 'o').length >= 5;
    case 6: return MUSEUM.every((x) => m[x.id] === 'v');
    default: return false;
  }
}
// Prüft aktive Ziele und hakt erfüllte ab. Gibt neu erfüllte zurück.
export function updateGoals(s) {
  const done = [];
  for (const n of s.goals) {
    const id = `goal-${n}`;
    if (s.marks[id] === 'o' && goalMet(s, n)) { s.marks[id] = 'ov'; done.push(n); }
  }
  return done;
}
export function goalsCompleted(s) { return s.goals.filter((n) => s.marks[`goal-${n}`] === 'ov'); }

// ---------------------------------------------------------------- Wertung
export function score(s) {
  const m = s.marks;
  const cnt = (res) => have(s, res);
  const skullsO = INVENTORY.skull.filter((p) => m[p.id] === 'o').length;
  const skullsX = INVENTORY.skull.filter((p) => m[p.id] === 'x' || m[p.id] === 'ox').length;
  const tools = INV_TOOLS.filter((p) => m[p.id] === 'o').length;
  const arts = MUSEUM.filter((x) => m[x.id] === 'v').length;
  const parts = {
    heart: cnt('heart') * 5,
    diamond: cnt('diamond') * 5,
    tool: tools * 3,
    coin: cnt('coin') * 2,
    skull: skullsO * 2 - skullsX * 2,
    carrot: cnt('carrot'),
    museum: MUSEUM_POINTS[arts],
    pond: POND.filter((p) => m[p.id] === 'v').reduce((a, p) => a + p.pts, 0),
  };
  if (FESTIVAL && s.festivalOn) parts.festival = (s.festival || 0) * FESTIVAL.pointsEach;
  let total = Object.values(parts).reduce((a, b) => a + b, 0);
  const missing = s.goals.length - goalsCompleted(s).length;
  const won = missing === 0;
  let penalty = 0;
  if (s.relaxed) { penalty = missing * 10; total -= penalty; }
  return { parts, total, won, missing, penalty, counts: { skullsO, skullsX, tools, arts } };
}
export function rank(total) {
  let r = SCORE_CHART[0];
  for (const row of SCORE_CHART) if (total >= row[0]) r = row;
  return { title: r[1], text: r[2], stars: SCORE_CHART.indexOf(r) };
}

export function markCalendar(s) {
  const c = CALENDAR[s.day - 1];
  if (c) s.marks[c.id] = s.marks[c.id] === 'o' ? 'ox' : 'x';
}
export function goalById(n) { return GOALS[n - 1]; }
