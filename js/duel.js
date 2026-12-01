// Duell (2-Player Competitive): Regeln, die sich vom klassischen Spiel
// unterscheiden. Alles andere übernimmt rules.js.
//  - 2 eigene + 3 gemeinsame Würfel; gemeinsame stehen im Kalender (cal-<Tag>-<k>)
//  - Ziele werden erst am Tagesende abgehakt, mit „1st“-Kästchen (first-<n>)
//  - Wertung: +5 je erfülltem Ziel, +5 je „1st“; man verliert nicht
//  - Gleichstand: mehr Karotten, dann mehr Münzen, sonst geteilter Sieg
import { MUSEUM, POND, INVENTORY, INV_TOOLS, MUSEUM_POINTS } from './board.js';
import * as R from './rules.js';

export const GOAL_PTS = 5;
export const FIRST_PTS = 5;

// Während des Tages wird nichts automatisch abgehakt.
export function updateGoals() { return []; }

// Ziele, die jetzt erfüllt, aber noch nicht abgehakt sind
export function metToday(s) {
  return s.goals.filter((n) => s.marks[`goal-${n}`] === 'o' && R.goalMet(s, n));
}

// Tagesende: eigene und gegnerische Erfüllungen dieses Tages eintragen.
// Beide Geräte rechnen mit denselben Listen und kommen so zum selben Ergebnis.
export function resolveDay(s, mine, theirs) {
  const out = [];
  for (const n of s.goals) {
    const first = `first-${n}`;
    const iDid = mine.includes(n);
    const theyDid = theirs.includes(n);
    if (iDid) s.marks[`goal-${n}`] = 'ov';
    if (s.marks[first]) continue; // „1st“ ist schon entschieden
    if (iDid) { s.marks[first] = 'v'; out.push({ n, first: true }); } else if (theyDid) { s.marks[first] = 'x'; out.push({ n, first: false }); }
  }
  return out;
}

export function goalsCompleted(s) { return s.goals.filter((n) => s.marks[`goal-${n}`] === 'ov'); }

export function score(s) {
  const m = s.marks;
  const cnt = (res) => R.have(s, res);
  const skullsO = INVENTORY.skull.filter((p) => m[p.id] === 'o').length;
  const skullsX = INVENTORY.skull.filter((p) => m[p.id] === 'x' || m[p.id] === 'ox').length;
  const tools = INV_TOOLS.filter((p) => m[p.id] === 'o').length;
  const arts = MUSEUM.filter((x) => m[x.id] === 'v').length;
  const done = goalsCompleted(s).length;
  const firsts = s.goals.filter((n) => m[`first-${n}`] === 'v').length;
  const parts = {
    heart: cnt('heart') * 5,
    diamond: cnt('diamond') * 5,
    tool: tools * 3,
    coin: cnt('coin') * 2,
    skull: skullsO * 2 - skullsX * 2,
    carrot: cnt('carrot'),
    museum: MUSEUM_POINTS[arts],
    pond: POND.filter((p) => m[p.id] === 'v').reduce((a, p) => a + p.pts, 0),
    goals: done * GOAL_PTS + firsts * FIRST_PTS,
  };
  const total = Object.values(parts).reduce((a, b) => a + b, 0);
  return {
    parts, total, won: true, missing: 0, penalty: 0,
    carrots: cnt('carrot'), coins: cnt('coin'), done, firsts,
    counts: { skullsO, skullsX, tools, arts },
  };
}

// Vergleicht zwei Ergebnisse {total, carrots, coins}: 1 = a gewinnt, -1 = b, 0 = geteilt
export function compare(a, b) {
  if (a.total !== b.total) return a.total > b.total ? 1 : -1;
  if (a.carrots !== b.carrots) return a.carrots > b.carrots ? 1 : -1;
  if (a.coins !== b.coins) return a.coins > b.coins ? 1 : -1;
  return 0;
}
export function tieReason(a, b) {
  if (a.total !== b.total) return '';
  if (a.carrots !== b.carrots) return 'Gleichstand bei den Punkten – entschieden durch die Karotten.';
  if (a.coins !== b.coins) return 'Gleichstand bei Punkten und Karotten – entschieden durch die Münzen.';
  return 'Kompletter Gleichstand – geteilter Sieg!';
}

// Kalender: Wert schreiben bzw. als benutzt streichen ('4' → '4x')
export function writeCommon(s, day, values) {
  values.forEach((v, i) => { s.marks[`cal-${day}-${i + 1}`] = String(v); });
}
export function crossCommon(s, day, k) {
  const id = `cal-${day}-${k}`;
  const v = s.marks[id];
  if (v && !v.endsWith('x')) s.marks[id] = `${v}x`;
}

// Raumcode: 4 Buchstaben + 2 Ziffern, ohne verwechselbare Zeichen
export function newRoomCode() {
  const L = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  const a = new Uint32Array(6);
  crypto.getRandomValues(a);
  const letters = [...a.slice(0, 4)].map((x) => L[x % L.length]).join('');
  const digits = [...a.slice(4)].map((x) => String(2 + (x % 8))).join('');
  return `${letters}-${digits}`;
}
export function normRoom(code) {
  const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return c.length === 6 ? `${c.slice(0, 4)}-${c.slice(4)}` : null;
}
