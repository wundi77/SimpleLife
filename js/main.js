import {
  FARM, FARM_AREA, FARM_COL, MINES, MINES_AREA, LAKE, LAKE_AREA, TOWN_AREA, TOWN_DIE, TOWNSFOLK,
  SHOP, TOOLS, GOALS, RES, POND, MUSEUM, MINE_COL_DIE, MINE_ROW_DIE, allSpots,
  SHEETS, SHEET, SHEET_KEY, SHEET_W, SHEET_H, FESTIVAL, useSheet, WIN,
} from './board.js';
import * as R from './rules.js';
import * as W from './winter.js';
import { Overlay, dieFaceHtml } from './overlay.js';
import {
  storedSheet, storeSheet, storedVariants, detectVariant, openSheet, renderSheet,
} from './pdfsheet.js';

// ================================================================ DOM
const $ = (sel) => document.querySelector(sel);
const sheetEl = $('#sheet');
const canvas = $('#sheetCanvas');
const overlay = new Overlay($('#overlay'));
const promptEl = $('#prompt');
const toastEl = $('#toast');
const dlg = $('#dlg');

const SCORE_KEY = 'asl-scores-v1';
const VARIANT_KEY = 'asl-variant';
// Spielstand je Bogen (Klassik behält den alten Schlüssel)
const saveKey = () => (SHEET_KEY === 'classic' ? 'asl-game-v1' : `asl-game-v1-${SHEET_KEY}`);
const spotsList = () => allSpots();
const carrotIcon = () => RES.carrot.icon;

// ================================================================ Zustand
let S = null; // Spielzustand
let history = []; // Undo-Stapel (Snapshots)
let busy = false; // läuft gerade ein Aktions-Ablauf?
const selected = new Set(); // ausgewählte Würfel-IDs
let flowDice = []; // Würfel, die im Ablauf auf dem Bogen liegen
let showGrid = false;

const clone = (o) => JSON.parse(JSON.stringify(o));
const isW = () => SHEET_KEY === 'winter';
const ENG = () => (isW() ? W : R); // Ziele & Wertung des aktiven Bogens
// Schnittstelle für die Winter-Abläufe (winter.js)
const ctx = {
  S: () => S,
  choose: (o) => choose(o),
  rollDice: (l, p, t) => rollDice(l, p, t),
  toast: (t, ms) => toast(t, ms),
  render: () => render(),
  setFlowDice: (l) => { flowDice = l; },
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function save() {
  try {
    localStorage.setItem(saveKey(), JSON.stringify({ S, history: history.slice(-40) }));
  } catch { /* Speicher voll – ignorieren */ }
}
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(saveKey()));
    if (raw && raw.S && raw.S.v === 1) { S = raw.S; history = raw.history || []; return true; }
  } catch { /* defekt */ }
  return false;
}
function pushHistory() {
  history.push(clone(S));
  if (history.length > 40) history.shift();
}

// ================================================================ Anzeige
function toast(text, ms = 2600) {
  const t = document.createElement('div');
  t.className = 'toast-item';
  t.textContent = text;
  toastEl.appendChild(t);
  setTimeout(() => t.classList.add('out'), ms);
  setTimeout(() => t.remove(), ms + 400);
}

function diceIn(where) { return S ? S.dice.filter((d) => d.where === where) : []; }

function renderTrays() {
  const mk = (d) => {
    const b = document.createElement('button');
    b.className = `die${selected.has(d.id) ? ' selected' : ''}${d.rolling ? ' rolling' : ''}`;
    b.innerHTML = dieFaceHtml(d.value);
    b.setAttribute('aria-label', `Würfel ${d.value}`);
    b.addEventListener('click', () => onDieClick(d));
    return b;
  };
  // Alle Würfel bleiben an ihrem Platz; benutzte werden nur ausgegraut
  $('#diceAvail').replaceChildren(...(S ? S.dice : []).map((d) => {
    const b = mk(d);
    if (d.where !== 'avail') {
      b.classList.add('used');
      if (d.where === 'fire') { b.classList.add('fire'); b.title = 'Liegt auf dem Kamin'; }
    }
    return b;
  }));

  const guided = S && S.mode === 'guided';
  const avail = diceIn('avail');
  const reroll = $('#btnReroll');
  if (!S || S.phase !== 'day') {
    reroll.hidden = true;
  } else if (guided) {
    reroll.hidden = false;
    const n = [...selected].filter((id) => avail.some((d) => d.id === id)).length;
    if (isW()) {
      reroll.textContent = '🎲 Würfel ändern';
      reroll.disabled = busy || !avail.length || !W.canModify(S);
    } else {
      reroll.textContent = n ? `${carrotIcon()} ${n} neu würfeln` : `${carrotIcon()} Alle neu würfeln`;
      reroll.disabled = busy || !avail.length || R.have(S, 'carrot') < 1;
    }
  } else {
    reroll.hidden = false;
    reroll.textContent = '🎲 Alle würfeln';
    reroll.disabled = false;
  }
  const end = $('#btnEndDay');
  end.hidden = !S || S.phase !== 'day';
  end.disabled = busy;
  end.textContent = S && S.day >= 10 ? 'Spiel beenden' : (S && S.mode === 'free' ? 'Nächster Tag' : 'Tag beenden');
  end.classList.toggle('glow', !!S && S.phase === 'day' && !busy && !avail.length && !S.townDie);
}

function renderTop() {
  $('#dayLabel').textContent = S && S.day ? `Tag ${S.day}/10` : 'Tag –/10';
  const chips = $('#goalChips');
  chips.replaceChildren();
  if (S) {
    for (const n of S.goals) {
      const c = document.createElement('span');
      const done = S.marks[`goal-${n}`] === 'ov';
      c.className = `chip${done ? ' done' : ''}`;
      c.textContent = `${done ? '✓ ' : ''}${GOALS[n - 1].short}`;
      c.title = GOALS[n - 1].title;
      chips.appendChild(c);
    }
  }
  const inv = $('#invSummary');
  inv.replaceChildren();
  if (S) {
    for (const k of (isW() ? W.INV_KEYS : ['carrot', 'flower', 'stone', 'coin', 'diamond', 'heart'])) {
      if (isW() && !R.have(S, k)) continue; // Winter: viele Sorten – nur Vorhandenes zeigen
      const s = document.createElement('span');
      s.className = 'inv';
      s.title = RES[k].plural;
      s.textContent = `${RES[k].icon}${R.have(S, k)}`;
      inv.appendChild(s);
    }
  }
  $('#btnUndo').disabled = busy || !history.length;
  const mode = $('#btnMode');
  mode.textContent = S && S.mode === 'free' ? '✎ Stift: an' : '✎ Stift';
  mode.classList.toggle('active', !!S && S.mode === 'free');
  mode.disabled = busy || !S || S.phase === 'setup';
}

function render() {
  if (!S) {
    overlay.render({ marks: {} });
    overlay.clearHotspots();
    renderTrays();
    renderTop();
    return;
  }
  const sheetDice = [...flowDice];
  if (S.townDie) sheetDice.push({ ...TOWN_DIE, size: 100, value: Math.max(1, S.townDie.value), cls: 'town' });
  if (WIN) S.dice.filter((d) => d.where === 'fire').forEach((d) => sheetDice.push({ ...WIN.fire, size: 100, value: d.value, cls: 'town' }));
  overlay.render(S, {
    sheetDice,
    score: S.phase === 'over' ? ENG().score(S) : null,
  });
  renderTrays();
  renderTop();
  if (!busy) idleHotspots();
}

// ================================================================ Hotspots im Ruhezustand
function idleHotspots() {
  if (!S || S.phase !== 'day') {
    overlay.clearHotspots();
    if (showGrid) gridHotspots();
    return;
  }
  if (S.mode === 'free') { freeHotspots(); return; }
  const sel = [...selected].map((id) => S.dice.find((d) => d.id === id)).filter(Boolean);
  const list = [];
  const one = sel.length === 1;
  const v = one ? sel[0].value : 0;
  if (isW()) {
    list.push({ key: 'farm', rect: FARM_AREA, cls: one && W.treeTargets(S, v).length ? 'loc ready' : 'loc', label: 'Farm – Bäume (1 Würfel)' });
    list.push({ key: 'lake', rect: LAKE_AREA, cls: one && W.lakeCells(S, v).length ? 'loc ready' : 'loc', label: 'See (1 Würfel)' });
    list.push({ key: 'town', rect: TOWN_AREA, cls: one ? 'loc ready' : 'loc', label: 'Stadt (1 Würfel)' });
    list.push({ key: 'mines', rect: MINES_AREA, cls: sel.length === 2 ? 'loc ready' : 'loc', label: 'Minen (2 Würfel)' });
    list.push({ key: 'pocket', rect: WIN.pocket.area, cls: one && W.pocketFree(S) ? 'loc ready' : 'loc', label: 'Pocket Mine (1 Würfel)' });
    overlay.setHotspots(list, (h) => onLocation(h.key));
    if (showGrid) gridHotspots(true);
    return;
  }
  list.push({ key: 'farm', rect: FARM_AREA, cls: one && R.farmValidColumns(S, v).length ? 'loc ready' : 'loc', label: 'Farm (1 Würfel)' });
  list.push({ key: 'lake', rect: LAKE_AREA, cls: one ? 'loc ready' : 'loc', label: 'See (1 Würfel)' });
  list.push({ key: 'town', rect: TOWN_AREA, cls: one ? 'loc ready' : 'loc', label: 'Stadt (1 Würfel)' });
  list.push({ key: 'mines', rect: MINES_AREA, cls: sel.length === 2 ? 'loc ready' : 'loc', label: 'Minen (2 Würfel)' });
  overlay.setHotspots(list, (h) => onLocation(h.key));
  if (showGrid) gridHotspots(true);
}

function gridHotspots(append) {
  // Hilfsansicht: zeigt alle bekannten Felder (zur Kontrolle der Ausrichtung)
  const g = overlay.gHot;
  if (!append) g.replaceChildren();
  for (const sp of spotsList()) {
    const r = sp.r || (sp.s || 60) / 2;
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', sp.x); c.setAttribute('cy', sp.y); c.setAttribute('r', r);
    c.setAttribute('class', 'grid-dot');
    g.appendChild(c);
  }
}

const CYCLE = {
  box: ['', 'v'], cal: ['', 'x'], goal: ['', 'o', 'ov'], inv: ['', 'o', 'ox', 'x'],
  mine: ['', 'x'], lake: ['', 'o', 'x', 'v'], gift: ['', 'x'], write: ['', '1', '2', '3', '4', '5', '6'],
};
function freeHotspots() {
  const list = spotsList().map((sp) => ({ key: sp.id, x: sp.x, y: sp.y, r: Math.max(sp.r || (sp.s || 60) / 2, 40), cls: 'free', sp }));
  overlay.setHotspots(list, (h) => {
    const seq = CYCLE[h.sp.kind] || ['', 'v'];
    const cur = S.marks[h.sp.id] || '';
    const next = seq[(seq.indexOf(cur) + 1) % seq.length];
    pushHistory();
    if (next) S.marks[h.sp.id] = next; else delete S.marks[h.sp.id];
    save();
    render();
  });
}

// ================================================================ Prompt / Auswahl
// Zeigt eine Frage unten über dem Bogen; optional Hotspots auf dem Bogen.
function choose({ text, hot = [], buttons = [], dice = null }) {
  return new Promise((resolve) => {
    promptEl.hidden = false;
    promptEl.querySelector('.prompt-text').innerHTML = text;
    const diceBox = promptEl.querySelector('.prompt-dice');
    diceBox.replaceChildren();
    if (dice) {
      dice.forEach((d) => {
        const w = document.createElement('div');
        w.className = `pdie${d.rolling ? ' rolling' : ''}${d.cls ? ` ${d.cls}` : ''}`;
        w.innerHTML = dieFaceHtml(d.value) + (d.label ? `<span>${d.label}</span>` : '');
        diceBox.appendChild(w);
      });
    }
    const bb = promptEl.querySelector('.prompt-buttons');
    bb.replaceChildren();
    let finished = false;
    const done = (res) => {
      if (finished) return; // doppelter Klick / veralteter Button
      finished = true;
      promptEl.hidden = true;
      overlay.clearHotspots();
      resolve(res);
    };
    for (const b of buttons) {
      if (b.hidden) continue;
      const btn = document.createElement('button');
      btn.textContent = b.label;
      btn.className = b.primary ? 'primary' : (b.small ? 'small' : '');
      btn.disabled = !!b.disabled;
      btn.addEventListener('click', () => done({ btn: b.key }));
      bb.appendChild(btn);
    }
    overlay.setHotspots(hot, (h) => done({ hot: h }));
    if (hot.length) requestAnimationFrame(revealHotspots);
    renderTop();
    renderTrays();
  });
}

// Würfel-Animation: zeigt kurz zufällige Werte, dann das Ergebnis.
async function rollDice(list, showInPrompt, text) {
  const finals = list.map(() => R.rollValue());
  const t0 = performance.now();
  while (performance.now() - t0 < 650) {
    list.forEach((d) => { d.value = R.rollValue(); d.rolling = true; });
    if (showInPrompt) showRolling(text, list);
    render();
    await sleep(70);
  }
  list.forEach((d, i) => { d.value = finals[i]; d.rolling = false; });
  render();
  return finals;
}
function showRolling(text, list) {
  promptEl.hidden = false;
  promptEl.querySelector('.prompt-text').innerHTML = text || 'Würfeln …';
  const diceBox = promptEl.querySelector('.prompt-dice');
  diceBox.replaceChildren(...list.map((d) => {
    const w = document.createElement('div');
    w.className = 'pdie rolling';
    w.innerHTML = dieFaceHtml(d.value);
    return w;
  }));
  promptEl.querySelector('.prompt-buttons').replaceChildren();
}

// ================================================================ Spielablauf
async function startDay() {
  S.day += 1;
  if (S.day > 10) { endGame(); return; }
  R.markCalendar(S);
  S.dice.forEach((d) => { d.where = 'avail'; });
  selected.clear();
  busy = true;
  if (FESTIVAL && S.festivalOn && S.day === FESTIVAL.day && S.festival == null) {
    S.dice.forEach((d) => { d.where = 'used'; });
    render();
    if (isW()) await W.flowFeast(ctx); else await flowFestival();
    for (const n of ENG().updateGoals(S)) toast(`🎉 Ziel erfüllt: ${GOALS[n - 1].title}`, 4000);
    S.dice.forEach((d) => { d.where = 'avail'; });
  }
  // Winter: ohne Kaminfeuer bleibt ein Würfel liegen
  if (isW() && S.coldNext) { S.dice[S.dice.length - 1].where = 'fire'; S.coldNext = false; }
  await rollDice(S.dice.filter((d) => d.where === 'avail'), false);
  busy = false;
  R.log(S, `Tag ${S.day} beginnt.`);
  save();
  render();
  toast(`Tag ${S.day} – ${diceIn('avail').map((d) => d.value).join(' · ')}${diceIn('fire').length ? ' (1 Würfel am Kamin)' : ''}`);
}

async function endDay() {
  if (busy || S.phase !== 'day') return;
  pushHistory();
  S.dice.forEach((d) => { d.where = 'used'; });
  S.townDie = null;
  selected.clear();
  if (S.day >= 10) { endGame(); return; }
  if (isW() && S.mode === 'guided') {
    busy = true;
    render();
    await W.fireplace(ctx);
    busy = false;
  }
  await startDay();
}

function endGame() {
  S.phase = 'over';
  S.dice.forEach((d) => { d.where = 'used'; });
  ENG().updateGoals(S, true);
  const sc = ENG().score(S);
  S.result = sc;
  const counts = S.relaxed || sc.won;
  if (counts && !S.scoreSaved) {
    const list = JSON.parse(localStorage.getItem(SCORE_KEY) || '[]');
    const key = goalKey(S.goals, S.relaxed, S.festivalOn);
    const same = list.filter((e) => sheetOf(e) === SHEET_KEY && goalKey(e.goals, e.relaxed, e.festival) === key);
    S.prevBest = same.length ? Math.max(...same.map((e) => e.total)) : null;
    list.push({
      date: Date.now(), total: sc.total, goals: S.goals, relaxed: S.relaxed, won: sc.won,
      sheet: SHEET_KEY, festival: !!S.festivalOn,
    });
    list.sort((a, b) => b.total - a.total);
    localStorage.setItem(SCORE_KEY, JSON.stringify(list.slice(0, 200)));
    S.scoreSaved = true;
  }
  save();
  render();
  showResult();
}

function showResult() {
  const sc = ENG().score(S);
  const rk = R.rank(sc.total);
  const p = sc.parts;
  const goalsHtml = S.goals.map((n) => `<li class="${S.marks[`goal-${n}`] === 'ov' ? 'ok' : 'no'}">${S.marks[`goal-${n}`] === 'ov' ? '✓' : '✗'} ${GOALS[n - 1].title}</li>`).join('');
  let head;
  if (sc.won) head = `<p class="big win">Geschafft! Alle Ziele erfüllt.</p>`;
  else if (S.relaxed) head = `<p class="big">Entspannt-Variante: −${sc.penalty} Punkte für offene Ziele.</p>`;
  else head = `<p class="big lose">Nicht alle Ziele erfüllt – laut Regeln zählt die Wertung nicht.</p>`;
  showDialog({
    title: 'Ende von Tag 10',
    html: `${head}<ul class="goals">${goalsHtml}</ul>
      <table class="score">
        ${isW() ? W.scoreRows(p) : `<tr><td>❤️ Herzen</td><td>${p.heart}</td><td>💎 Diamanten</td><td>${p.diamond}</td></tr>
        <tr><td>⬆️ Werkzeuge</td><td>${p.tool}</td><td>🪙 Münzen</td><td>${p.coin}</td></tr>
        <tr><td>${RES.skull.icon} ${RES.skull.plural}</td><td>${p.skull}</td><td>${RES.carrot.icon} ${RES.carrot.plural}</td><td>${p.carrot}</td></tr>
        <tr><td>🏛️ Museum</td><td>${p.museum}</td><td>🐟 Teich</td><td>${p.pond}</td></tr>`}
        ${p.festival != null ? `<tr><td>🎪 ${FESTIVAL.name}</td><td>${p.festival}</td><td></td><td></td></tr>` : ''}
        ${sc.penalty ? `<tr><td>Offene Ziele</td><td>−${sc.penalty}</td><td></td><td></td></tr>` : ''}
        <tr class="sum"><td colspan="3">Gesamt</td><td>${sc.total}</td></tr>
      </table>
      ${S.scoreSaved ? `<p class="record">${S.prevBest === null ? 'Erste Wertung mit diesen Zielen.' : (sc.total > S.prevBest ? `🏆 Neuer Rekord für diese Ziele! (bisher ${S.prevBest})` : `Bestwert für diese Ziele: ${S.prevBest}`)}</p>` : ''}
      ${(sc.won || S.relaxed) ? `<p class="rank"><b>${'★'.repeat(rk.stars) || '·'} ${rk.title}</b><br>${rk.text}</p>` : ''}`,
    buttons: [{ key: 'scores', label: 'Bestenliste' }, { key: 'new', label: 'Neues Spiel', primary: true }, { key: 'close', label: 'Bogen ansehen' }],
  }).then((k) => {
    if (k === 'new') newGameDialog();
    if (k === 'scores') showScores();
  });
}

// ---------------------------------------------------------------- Aktivierung
function onDieClick(d) {
  if (!S || busy) return;
  if (S.mode === 'free') {
    pushHistory();
    d.where = d.where === 'avail' ? 'used' : 'avail';
    save();
    render();
    return;
  }
  if (d.where !== 'avail') return;
  if (selected.has(d.id)) selected.delete(d.id);
  else {
    if (selected.size >= 2) selected.clear();
    selected.add(d.id);
  }
  render();
}

async function onLocation(key) {
  if (busy || S.phase !== 'day') return;
  const sel = [...selected].map((id) => S.dice.find((d) => d.id === id)).filter(Boolean);
  const need = key === 'mines' ? 2 : 1;
  if (sel.length !== need) {
    const avail = diceIn('avail');
    if (avail.length === need && need === 1) { sel.splice(0, sel.length, avail[0]); } else if (avail.length < need) {
      toast(need === 2 ? 'Die Minen brauchen 2 verfügbare Würfel.' : 'Keine Würfel mehr verfügbar.');
      return;
    } else {
      toast(need === 2 ? 'Wähle 2 Würfel für die Minen.' : 'Wähle zuerst einen Würfel (links).');
      return;
    }
  }
  if (key === 'farm' && !isW() && !R.farmValidColumns(S, sel[0].value).length) {
    toast(`Keine freie Farm-Spalte für eine ${sel[0].value}.`);
    return;
  }
  busy = true;
  const snap = clone(S);
  let ok = false;
  try {
    if (isW()) {
      if (key === 'farm') ok = await W.flowTrees(ctx, sel[0]);
      if (key === 'lake') ok = await W.flowLake(ctx, sel[0]);
      if (key === 'mines') ok = await W.flowMines(ctx, sel[0], sel[1]);
      if (key === 'town') ok = await W.flowTown(ctx, sel[0]);
      if (key === 'pocket') ok = await W.flowPocket(ctx, sel[0]);
    } else {
      if (key === 'farm') ok = await flowFarm(sel[0]);
      if (key === 'lake') ok = await flowLake(sel[0]);
      if (key === 'mines') ok = await flowMines(sel[0], sel[1]);
      if (key === 'town') ok = await flowTown(sel[0]);
    }
  } catch (e) {
    console.error(e);
    toast('Fehler im Ablauf – Aktion zurückgesetzt.');
    ok = false;
  }
  flowDice = [];
  if (ok) {
    history.push(snap);
    if (history.length > 40) history.shift();
    afterAction();
  } else {
    S = snap;
  }
  busy = false;
  selected.clear();
  promptEl.hidden = true;
  save();
  render();
}

function afterAction() {
  for (const n of ENG().updateGoals(S)) toast(`🎉 Ziel erfüllt: ${GOALS[n - 1].title}`, 4000);
  if (!diceIn('avail').length && !S.townDie) toast('Keine Würfel mehr – „Tag beenden“ tippen.');
}

function carrotBtn(label = `${carrotIcon()} Neu würfeln (−1 ${RES.carrot.name})`) {
  return { key: 'reroll', label, disabled: R.have(S, 'carrot') < 1, small: true };
}

// ---------------------------------------------------------------- Farm
async function flowFarm(d) {
  const cols = R.farmValidColumns(S, d.value);
  const res = await choose({
    text: `<b>Farm</b> – Spalte wählen für Würfel ${d.value}${d.value === 6 ? ' (6 = beliebige Spalte)' : ''}.`,
    hot: cols.map((c) => ({ key: c.col, col: c, rect: { x: c.x - 60, y: FARM_COL.y, w: 120, h: FARM_COL.h }, cls: 'pick' })),
    buttons: [{ key: 'cancel', label: 'Abbrechen' }],
  });
  if (!res.hot) return false;
  const col = res.hot.col;
  const r = R.farmApply(S, col);
  d.where = 'used';
  const crop = RES[col.crop];
  toast(`Farm: ${r.added} Haken${r.harvested.length ? ` – geerntet: ${crop.icon} ${crop.name}` : ''}`);
  return true;
}

// ---------------------------------------------------------------- See
async function flowLake(d) {
  const ci = Math.ceil(d.value / 2) - 1;
  const cells = LAKE.map((row) => row[ci]).filter((c) => !['v', 'x'].includes(S.marks[c.id]));
  if (!cells.length) { toast('In dieser See-Spalte ist kein Ziel mehr frei.'); return false; }
  const res = await choose({
    text: `<b>See</b> – Würfel ${d.value} → Spalte ${ci + 1}. Ziel wählen.`,
    hot: cells.map((c) => ({ key: c.id, cell: c, rect: { x: c.x - c.w / 2 + 6, y: c.y - c.h / 2 + 6, w: c.w - 12, h: c.h - 12 }, cls: 'pick' })),
    buttons: [{ key: 'cancel', label: 'Abbrechen' }],
  });
  if (!res.hot) return false;
  const cell = res.hot.cell;
  d.where = 'flow';
  const rod = R.toolLevel(S, 'rod');
  const fd = { x: cell.x - 50, y: cell.y, size: 80, value: d.value };
  flowDice = [fd];
  for (;;) {
    const [r] = await rollDice([d], true, `Angeln … (benötigt ${cell.need}+)`);
    fd.value = r;
    const total = r + rod;
    const ok = total >= cell.need;
    const choice = await choose({
      text: `<b>See</b> – Wurf ${r}${rod ? ` + ${rod} (Angel) = ${total}` : ''}, benötigt ${cell.need}+ → ${ok ? '<span class="good">Fang!</span>' : `<span class="bad">daneben${S.marks[cell.id] === 'o' ? ' (2. Fehlversuch – Feld wird gestrichen)' : ''}</span>`}`,
      dice: [{ value: r }],
      buttons: [carrotBtn(), { key: 'ok', label: 'Weiter', primary: true }],
    });
    if (choice.btn === 'reroll') { R.lose(S, 'carrot'); continue; }
    if (ok) {
      S.marks[cell.id] = 'v';
      const got = R.gainItems(S, cell.items);
      toast(`Gefangen: ${got.map(itemName).join(', ')}`);
    } else {
      S.marks[cell.id] = S.marks[cell.id] === 'o' ? 'x' : 'o';
    }
    break;
  }
  d.where = 'used';
  return true;
}

function itemName(it) {
  if (it.startsWith('fish:')) return POND.find((p) => p.key === it.slice(5)).name;
  if (it.startsWith('art:')) return MUSEUM.find((m) => m.key === it.slice(4)).name;
  const res = R.ITEM_RES[it];
  return res ? `${RES[res].icon} ${RES[res].name}` : it;
}

// ---------------------------------------------------------------- Minen
async function flowMines(d1, d2) {
  d1.where = 'flow'; d2.where = 'flow';
  await rollDice([d1, d2], true, 'Minen: Würfeln …');
  const pick = R.toolLevel(S, 'pick');
  let adj = [0, 0];
  let cell = null;
  for (;;) {
    const a = d1.value + adj[0];
    const b = d2.value + adj[1];
    const used = adj.filter((x) => x !== 0).length;
    const cand = [];
    cand.push({ col: a, row: b });
    if (a !== b) cand.push({ col: b, row: a });
    const hot = cand.map((c) => {
      const m = MINES[c.row - 1][c.col - 1];
      return { key: m.id, cell: m, rect: { x: m.x - 58, y: m.y - 60, w: 116, h: 120 }, cls: S.marks[m.id] === 'x' ? 'pick dead' : 'pick' };
    });
    flowDice = [
      { ...MINE_COL_DIE[a - 1], size: 80, value: a, cls: 'ghost' },
      { ...MINE_ROW_DIE[b - 1], size: 80, value: b, cls: 'ghost' },
    ];
    if (a !== b) {
      flowDice.push({ ...MINE_COL_DIE[b - 1], size: 80, value: b, cls: 'ghost alt' });
      flowDice.push({ ...MINE_ROW_DIE[a - 1], size: 80, value: a, cls: 'ghost alt' });
    }
    render();
    const btns = [];
    if (pick) {
      [['A', 0, d1.value], ['B', 1, d2.value]].forEach(([n, i, raw]) => {
        // adj ≠ 0: die Gegenrichtung ist nur ein Zurücknehmen und immer erlaubt
        const fresh = adj[i] === 0 && used < pick;
        const canMinus = adj[i] === 1 || (fresh && raw - 1 >= 1);
        const canPlus = adj[i] === -1 || (fresh && raw + 1 <= 6);
        btns.push({ key: `m${i}`, label: `${n} −1`, small: true, disabled: !canMinus });
        btns.push({ key: `p${i}`, label: `${n} +1`, small: true, disabled: !canPlus });
      });
    }
    btns.push(carrotBtn());
    const res = await choose({
      text: `<b>Minen</b> – Feld wählen (Spalte/Zeile tauschbar).${pick ? ` Spitzhacke: ${pick === 1 ? 'einen' : 'beide'} Würfel ±1.` : ''}${hot.some((h) => h.cls.includes('dead')) ? ' Gestrichene Felder bringen nichts.' : ''}`,
      dice: [{ value: a, label: 'A' }, { value: b, label: 'B' }],
      hot,
      buttons: btns,
    });
    if (res.hot) { cell = res.hot.cell; break; }
    if (res.btn === 'reroll') {
      const which = await choose({
        text: `Welche Würfel neu würfeln? (kostet 1 ${RES.carrot.name})`,
        dice: [{ value: d1.value, label: 'A' }, { value: d2.value, label: 'B' }],
        buttons: [{ key: 'both', label: 'Beide', primary: true }, { key: 'a', label: 'Nur A' }, { key: 'b', label: 'Nur B' }, { key: 'no', label: 'Doch nicht' }],
      });
      if (which.btn === 'no') continue;
      R.lose(S, 'carrot');
      const list = which.btn === 'both' ? [d1, d2] : which.btn === 'a' ? [d1] : [d2];
      await rollDice(list, true, 'Neu würfeln …');
      adj = [0, 0];
      continue;
    }
    const i = Number(res.btn.slice(1));
    const delta = res.btn[0] === 'p' ? 1 : -1;
    adj[i] = adj[i] + delta;
  }
  d1.value = Math.min(6, Math.max(1, d1.value + adj[0]));
  d2.value = Math.min(6, Math.max(1, d2.value + adj[1]));
  flowDice = [];
  if (S.marks[cell.id] === 'x') {
    toast('Dieses Feld ist bereits abgebaut – nichts gewonnen.');
  } else {
    S.marks[cell.id] = 'x';
    const got = R.gainItems(S, cell.items);
    if (got.length) toast(`Minen: ${got.map(itemName).join(', ')}`);
    const skulls = cell.items.filter((x) => x === 's').length;
    for (let k = 0; k < skulls; k++) await fight(d1, k + 1, skulls);
  }
  d1.where = 'used'; d2.where = 'used';
  return true;
}

async function fight(d, k, total) {
  const need = R.swordNeed(S);
  for (;;) {
    const [r] = await rollDice([d], true, `Monster${total > 1 ? ` ${k}/${total}` : ''}! Kampf … (Treffer ab ${need})`);
    const hit = r >= need;
    const res = await choose({
      text: `<b>Monster${total > 1 ? ` ${k}/${total}` : ''}</b> – Wurf ${r}, Treffer ab ${need} → ${hit ? '<span class="good">besiegt!</span>' : '<span class="bad">entkommen</span>'}`,
      dice: [{ value: r }],
      buttons: [carrotBtn(), { key: 'ok', label: 'Weiter', primary: true }],
    });
    if (res.btn === 'reroll') { R.lose(S, 'carrot'); continue; }
    R.markSkull(S, hit);
    return;
  }
}

// ---------------------------------------------------------------- Festival (Halloween: Kürbisfest)
async function flowFestival() {
  const F = FESTIVAL;
  const c = RES.carrot;
  let n = 0;
  const card = () => `<div class="fest-card"><div class="fest-title">🎪 ${F.name}</div>
    <div class="fest-boxes">${Array.from({ length: F.boxes }, (_, i) => `<span class="${i < n ? 'on' : ''}">${i < n ? '✓' : ''}</span>`).join('')}</div>
    <div class="fest-task">${F.task}</div></div>`;
  for (;;) {
    const res = await choose({
      text: `${card()}<b>Tag ${F.day}: ${F.name}!</b> Je Feld 1 ${c.icon} abgeben. Alle ${F.boxes} Felder: +1 ${c.icon} zurück. Wertung: ${F.pointsEach} Punkte je Haken.`,
      buttons: [
        { key: 'add', label: `Feld abhaken (−1 ${c.icon})`, disabled: n >= F.boxes || R.have(S, 'carrot') < 1 },
        { key: 'undo', label: '↶', small: true, hidden: n === 0 },
        { key: 'done', label: n ? 'Fertig' : 'Nicht teilnehmen', primary: true },
      ],
    });
    if (res.btn === 'add') { R.lose(S, 'carrot'); n++; render(); continue; }
    if (res.btn === 'undo') { R.unlose(S, 'carrot'); n--; render(); continue; }
    break;
  }
  S.festival = n;
  if (n === F.boxes) { R.gain(S, 'carrot'); toast(`🎃 Riesenkürbis! +1 ${c.name}`, 3500); }
  else if (n) toast(`${F.name}: ${n} Haken = ${n * F.pointsEach} Punkte`);
  R.log(S, `${F.name}: ${n} Haken`);
}

// ---------------------------------------------------------------- Stadt
async function flowTown(d) {
  S.townDie = { value: d.value, start: d.value };
  d.where = 'town';
  const stack = [];
  let actions = 0;
  for (;;) {
    render();
    if (S.townDie.value <= 0) break;
    const hot = [];
    const btns = [];
    for (const t of TOWNSFOLK) {
      if (R.canGive(S, t)) {
        hot.push({ key: `give-${t.key}`, act: () => R.give(S, t) ? `💛 ${t.name} ist jetzt befreundet! Geschenk erhalten.` : `${t.name} freut sich über ${t.cost} ${t.cost > 1 ? RES.flower.plural : RES.flower.name}.`, rect: t.area, cls: 'pick soft', label: `${t.name}: ${t.cost} ${RES.flower.plural} schenken` });
        btns.push({ key: `give-${t.key}`, label: `${RES.flower.icon}→ ${t.name}`, small: true });
      }
    }
    SHOP.buy.forEach((b) => {
      if (R.canBuy(S, b.res)) {
        hot.push({ key: `buy-${b.res}`, act: () => { R.buy(S, b.res); return `Gekauft: ${RES[b.res].icon} ${RES[b.res].name}`; }, rect: b.area, cls: 'pick soft' });
        btns.push({ key: `buy-${b.res}`, label: `Kaufen ${RES[b.res].icon}`, small: true });
      }
    });
    SHOP.sell.forEach((b) => {
      if (R.canSell(S, b)) {
        hot.push({ key: `sell-${b.res}`, act: () => { R.sell(S, b); return `Verkauft: ${b.n}× ${RES[b.res].icon} → 🪙`; }, rect: b.area, cls: 'pick soft' });
        btns.push({ key: `sell-${b.res}`, label: `Verkaufen ${b.n}${RES[b.res].icon}`, small: true });
      }
    });
    TOOLS.forEach((t) => {
      if (R.canUpgrade(S, t)) {
        hot.push({ key: `up-${t.key}`, act: () => { const lv = R.upgrade(S, t); return `${t.name} auf Stufe ${lv}: ${t.lv[lv - 1]}`; }, rect: t.area, cls: 'pick soft' });
        btns.push({ key: `up-${t.key}`, label: `⬆ ${t.name}`, small: true });
      }
    });
    btns.push({ key: 'back', label: '↶ Zurück', small: true, hidden: !stack.length });
    btns.push({ key: 'leave', label: actions ? 'Stadt verlassen' : 'Abbrechen', primary: actions > 0 });
    const res = await choose({
      text: `<b>Stadt</b> – noch <b>${S.townDie.value}</b> Aktion${S.townDie.value === 1 ? '' : 'en'}. Auf Bewohner, Laden oder Schmiede tippen.${hot.length ? '' : ' <i>(Gerade ist nichts möglich.)</i>'}`,
      hot,
      buttons: btns,
    });
    if (res.btn === 'leave') break;
    if (res.btn === 'back') {
      const prev = stack.pop();
      S.marks = prev.marks; S.townDie = prev.townDie; actions--;
      continue;
    }
    const key = res.hot ? res.hot.key : res.btn;
    const h = hot.find((x) => x.key === key);
    if (!h) continue;
    stack.push({ marks: clone(S.marks), townDie: { ...S.townDie } });
    toast(h.act());
    S.townDie.value -= 1;
    actions++;
    for (const n of R.updateGoals(S)) toast(`🎉 Ziel erfüllt: ${GOALS[n - 1].title}`, 4000);
  }
  S.townDie = null;
  d.where = 'used';
  return actions > 0;
}

// ---------------------------------------------------------------- Neu würfeln (Karotte bzw. Kürbis)
async function rerollTray() {
  if (busy || !S || S.phase !== 'day') return;
  const avail = diceIn('avail');
  if (S.mode === 'free') {
    pushHistory();
    S.dice.forEach((d) => { d.where = 'avail'; });
    busy = true;
    await rollDice(S.dice, false);
    busy = false;
    save(); render();
    return;
  }
  if (isW()) {
    if (!avail.length) return;
    if (!W.canModify(S)) { toast('Keine 🥕, 🍅 oder 🌽 zum Ändern der Würfel.'); return; }
    const snap = clone(S);
    busy = true;
    const msg = await W.trayModify(ctx, avail, selected);
    busy = false;
    promptEl.hidden = true;
    if (msg) { history.push(snap); toast(msg); } else S = snap;
    selected.clear();
    save(); render();
    return;
  }
  if (R.have(S, 'carrot') < 1) { toast(`Kein(e) ${RES.carrot.name} zum Neuwürfeln.`); return; }
  let list = avail.filter((d) => selected.has(d.id));
  if (!list.length) list = avail;
  if (!list.length) return;
  pushHistory();
  R.lose(S, 'carrot');
  busy = true;
  await rollDice(list, false);
  busy = false;
  selected.clear();
  save(); render();
  toast(`−1 ${carrotIcon()} · neu: ${list.map((d) => d.value).join(' · ')}`);
}

// ================================================================ Neues Spiel
async function newGameDialog() {
  const k = await showDialog({
    title: 'Neues Spiel',
    html: `<p>Ein Ziel wird ausgewürfelt. Mehr Ziele = schwerer.</p>
      <div class="opts">
        <label>Anzahl Ziele
          <select id="optGoals"><option value="1">1 Ziel</option><option value="2">2 Ziele</option><option value="3">3 Ziele</option><option value="6">Alle 6 (Sandbox)</option></select>
        </label>
        <label class="check"><input type="checkbox" id="optRelaxed"> Entspannt-Variante (man kann nicht verlieren, −10 Punkte je offenem Ziel)</label>
        ${FESTIVAL ? `<label class="check"><input type="checkbox" id="optFestival" checked> ${FESTIVAL.name} an Tag ${FESTIVAL.day} (optional${FESTIVAL.kind === 'gift' ? ', Wichteln' : ', Bonuspunkte'})</label>` : ''}
      </div>`,
    buttons: [{ key: 'cancel', label: 'Abbrechen' }, { key: 'go', label: 'Ziel auswürfeln', primary: true }],
    read: () => ({
      goals: Number($('#optGoals').value),
      relaxed: $('#optRelaxed').checked,
      festival: !!FESTIVAL && $('#optFestival').checked,
    }),
  });
  if (!k || k.key !== 'go') return;
  if (S && S.phase !== 'setup') history = [];
  S = R.newGame({ goalCount: k.values.goals, relaxed: k.values.relaxed });
  S.sheet = SHEET_KEY;
  if (k.values.festival) { S.festivalOn = true; S.marks[`cal-${FESTIVAL.day}`] = 'o'; }
  S.dice = Array.from({ length: 5 }, (_, i) => ({ id: `d${i + 1}`, value: i + 1, where: 'used' }));
  history = [];
  selected.clear();
  render();
  busy = true;
  if (isW() && S.festivalOn) await W.feastSetup(ctx);
  const goalDie = { value: 1 };
  while (S.goals.length < S.goalCount) {
    if (S.goalCount === 6) { S.goals = [1, 2, 3, 4, 5, 6]; break; }
    const [g] = await rollDice([goalDie], true, 'Ziel auswürfeln …');
    if (!S.goals.includes(g)) {
      S.goals.push(g);
      S.marks[`goal-${g}`] = 'o';
      render();
      toast(`Ziel ${g}: ${GOALS[g - 1].title}`, 3500);
    }
    await sleep(500);
  }
  S.goals.forEach((g) => { S.marks[`goal-${g}`] = 'o'; });
  await choose({
    text: `<b>Deine Ziele:</b> ${S.goals.map((g) => GOALS[g - 1].title).join(' · ')}`,
    buttons: [{ key: 'go', label: 'Tag 1 beginnen', primary: true }],
  });
  S.phase = 'day';
  busy = false;
  await startDay();
}

// ================================================================ Dialoge
function showDialog({ title, html, buttons, read }) {
  return new Promise((resolve) => {
    dlg.querySelector('.dlg-title').textContent = title;
    dlg.querySelector('.dlg-body').innerHTML = html;
    const bb = dlg.querySelector('.dlg-buttons');
    bb.replaceChildren();
    for (const b of buttons) {
      const btn = document.createElement('button');
      btn.textContent = b.label;
      if (b.primary) btn.className = 'primary';
      btn.addEventListener('click', () => {
        const values = read ? read() : null;
        dlg.close();
        resolve(read ? { key: b.key, values } : b.key);
      });
      bb.appendChild(btn);
    }
    // Nur Escape (cancel) zählt als Abbruch. Das asynchrone 'close'-Event
    // würde sonst einen direkt danach geöffneten Dialog fälschlich beenden.
    dlg.oncancel = () => resolve(null);
    if (dlg.open) dlg.close();
    dlg.showModal();
  });
}

function goalKey(goals, relaxed, festival) {
  return `${[...goals].sort((a, b) => a - b).join('-')}${relaxed ? 'r' : ''}${festival ? 'f' : ''}`;
}
const sheetOf = (e) => e.sheet || 'classic';

function showScores() {
  const all = JSON.parse(localStorage.getItem(SCORE_KEY) || '[]');
  const list = all.filter((e) => sheetOf(e) === SHEET_KEY);
  // Gruppiert nach Ziel-Kombination – so vergleicht man Partien mit gleichen Zielen
  const groups = new Map();
  for (const e of list) {
    const k = goalKey(e.goals, e.relaxed, e.festival);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(e);
  }
  const html = [...groups.values()]
    .sort((a, b) => b[0].total - a[0].total)
    .map((entries) => {
      const e0 = entries[0];
      const title = `${[...e0.goals].sort((a, b) => a - b).map((g) => GOALS[g - 1].short).join(' + ')}${e0.relaxed ? ' (entspannt)' : ''}${e0.festival ? ` + ${FESTIVAL ? FESTIVAL.name : 'Fest'}` : ''}`;
      const rows = entries.slice(0, 5).map((e, i) => `<tr><td>${i + 1}.</td><td><b>${e.total}</b></td><td>${R.rank(e.total).title}</td><td>${new Date(e.date).toLocaleDateString('de-DE')}</td></tr>`).join('');
      return `<h3 class="sgroup">${title}</h3><table class="scores">${rows}</table>`;
    }).join('');
  showDialog({
    title: `Bestenliste – ${SHEET.title}`,
    html: list.length ? html : '<p>Noch keine gewerteten Partien mit diesem Bogen.</p>',
    buttons: [{ key: 'clear', label: 'Liste löschen' }, { key: 'close', label: 'Schließen', primary: true }],
  }).then(async (k) => {
    if (k === 'clear') {
      const ok = await showDialog({ title: 'Bestenliste löschen?', html: `<p>Alle gespeicherten Ergebnisse für „${SHEET.title}“ werden entfernt.</p>`, buttons: [{ key: 'no', label: 'Abbrechen' }, { key: 'yes', label: 'Löschen', primary: true }] });
      if (ok === 'yes') localStorage.setItem(SCORE_KEY, JSON.stringify(all.filter((e) => sheetOf(e) !== SHEET_KEY)));
    }
  });
}

function rulesHtml() {
  if (isW()) return W.rulesHtml();
  const c = RES.carrot;
  const f = RES.flower;
  const m = RES.skull;
  return `
<div class="rules">
<p><b>Ablauf:</b> 10 Tage. Zu Beginn jedes Tages werden 5 Würfel geworfen. Würfel antippen, dann einen Ort auf dem Bogen antippen.</p>
<ul>
<li><b>Farm</b> (1 Würfel): Haken in eine Spalte mit passendem Würfelwert (6 = beliebig). Der oberste Haken erntet ${c.name} bzw. ${f.name}.</li>
<li><b>See</b> (1 Würfel): 1–2 / 3–4 / 5–6 bestimmt die Spalte. Ziel wählen, Würfel wird neu geworfen: ≥ Zeilenwert = Fang. 1. Fehlversuch Kreis, 2. Kreuz.</li>
<li><b>Minen</b> (2 Würfel): beide neu würfeln, einer ist Spalte, einer Zeile. Feld wird gestrichen, Inhalt gewonnen. ${m.plural}: Treffer ab 5.</li>
<li><b>Stadt</b> (1 Würfel): Würfelwert = Anzahl Aktionen. ${f.plural} verschenken, im Laden kaufen/verkaufen, Werkzeuge für 2 Steine aufrüsten.</li>
<li><b>Neu würfeln:</b> jederzeit 1 ${c.name} abgeben, um beliebige geworfene Würfel neu zu würfeln.</li>
${FESTIVAL ? `<li><b>${FESTIVAL.name}</b> (optional, Beginn von Tag ${FESTIVAL.day}): ${FESTIVAL.text}</li>` : ''}
</ul>
<p><b>Wertung:</b> ❤️ 5 · 💎 5 · ⬆️ 3 · 🪙 2 · ${c.icon} 1 · besiegte(r) ${m.name} +2, entkommen −2 · Museum 3/8/15/25 · Teich: Summe der Fische. Gewertet wird nur, wenn alle Ziele erfüllt sind.</p>
<p><b>Stift-Modus:</b> Freies Markieren wie mit dem Bleistift – zum Korrigieren oder um ganz ohne Regelhilfe zu spielen. Antippen wechselt Haken/Kreis/Kreuz.</p>
</div>`;
}

async function menu() {
  const k = await showDialog({
    title: 'Menü',
    html: '<p class="muted">A Simple Life – ein Roll & Write von Clint Ghosn. Diese App ist ein privater digitaler Begleiter und nutzt deinen eigenen Spielbogen.</p>',
    buttons: [
      { key: 'new', label: 'Neues Spiel', primary: true },
      { key: 'scores', label: 'Bestenliste' },
      { key: 'rules', label: 'Kurzregeln' },
      { key: 'grid', label: showGrid ? 'Feld-Raster aus' : 'Feld-Raster zeigen' },
      { key: 'sheet', label: 'Spielbogen wechseln' },
      { key: 'close', label: 'Schließen' },
    ],
  });
  if (k === 'new') newGameDialog();
  if (k === 'scores') showScores();
  if (k === 'rules') showDialog({ title: `Kurzregeln – ${SHEET.title}`, html: rulesHtml(), buttons: [{ key: 'ok', label: 'OK', primary: true }] });
  if (k === 'grid') { showGrid = !showGrid; render(); }
  if (k === 'sheet') showChooser();
}

// ================================================================ Bogen laden / wählen
async function activate(variant, bytes) {
  useSheet(variant);
  localStorage.setItem(VARIANT_KEY, variant);
  document.body.dataset.sheet = variant;
  document.body.dataset.orient = SHEET.orientation;
  S = null;
  history = [];
  selected.clear();
  flowDice = [];
  const info = await openSheet(bytes);
  $('#welcome').hidden = true;
  $('#app').hidden = false;
  lastW = 0;
  render();
  await layoutSheet(true);
  if (info.warnings.length) toast(info.warnings.join(' '), 7000);
  start();
}

// Liest eine PDF, erkennt den Bogen und speichert ihn unter dieser Variante.
async function onFile(file, expected) {
  if (!file) return;
  $('#welcomeError').textContent = '';
  const bytes = await file.arrayBuffer();
  try {
    const variant = await detectVariant(bytes);
    if (!variant || !SHEETS[variant]) {
      $('#welcomeError').textContent = variant === 'rules'
        ? 'Das ist ein Regelheft – bitte die PDF mit dem Spielbogen wählen („… Sheet(s) …“).'
        : 'Diese PDF sieht nicht nach einem bekannten „A Simple Life“-Bogen aus.';
      return;
    }
    if (expected && expected !== variant) toast(`Erkannt als „${SHEETS[variant].title}“.`, 4000);
    await storeSheet(variant, { name: file.name, bytes, added: Date.now() });
    await activate(variant, bytes);
  } catch (e) {
    console.error(e);
    $('#welcomeError').textContent = 'Die Datei konnte nicht als PDF geöffnet werden.';
  }
}

let pickFor = null;
async function showChooser() {
  if (busy) return;
  const have = await storedVariants();
  const list = $('#sheetList');
  list.replaceChildren();
  const variants = Object.values(SHEETS);
  for (const v of variants) {
    const card = document.createElement('div');
    card.className = `sheet-card${have.includes(v.key) ? ' ready' : ''}${v.soon ? ' soon' : ''}`;
    card.innerHTML = `<div class="sc-thumb ${v.orientation || 'portrait'}">${v.key === 'halloween' ? '🎃' : v.key === 'winter' ? '❄️' : '🥕'}</div>
      <div class="sc-text"><b>${v.title}</b><span>${v.subtitle}</span>
      <small>${v.soon ? 'in Arbeit' : (have.includes(v.key) ? '✓ Bogen geladen' : 'PDF noch nicht geladen')}</small></div>`;
    if (!v.soon) {
      const play = document.createElement('button');
      play.className = 'primary small';
      play.textContent = have.includes(v.key) ? 'Spielen' : 'PDF wählen';
      play.addEventListener('click', async () => {
        if (have.includes(v.key)) {
          const rec = await storedSheet(v.key);
          await activate(v.key, rec.bytes);
        } else {
          pickFor = v.key;
          $('#fileInput').click();
        }
      });
      card.appendChild(play);
      if (have.includes(v.key)) {
        const repl = document.createElement('button');
        repl.className = 'link';
        repl.textContent = 'PDF ersetzen';
        repl.addEventListener('click', () => { pickFor = v.key; $('#fileInput').click(); });
        card.appendChild(repl);
      }
    }
    list.appendChild(card);
  }
  $('#welcomeBack').hidden = !S;
  $('#app').hidden = true;
  $('#welcome').hidden = false;
}

let lastW = 0;
// Zoom: 1 = ganzer Bogen sichtbar, 2 = halbe Bogenhöhe sichtbar (scrollbar)
let zoom = Number(localStorage.getItem('asl-zoom')) === 2 ? 2 : 1;
async function layoutSheet(force) {
  const wrap = $('#sheetScroll');
  const availW = wrap.clientWidth - 8;
  const availH = wrap.clientHeight - 8;
  const ratio = SHEET_W / SHEET_H;
  const fit = Math.min(availW, availH * ratio);
  let w = fit;
  if (zoom === 2) {
    // höchstens halbe Bogenhöhe sichtbar, höchstens doppelte Größe
    w = Math.min(availH * 2 * ratio, fit * 2);
    // Hochformat: lieber nicht seitlich scrollen müssen
    // (außer die Breite ist ohnehin schon ausgeschöpft – z. B. iPad hochkant)
    if (ratio < 1 && Math.max(fit, availW) > fit * 1.15) w = Math.min(w, availW);
    w = Math.max(fit, w);
  }
  w = Math.floor(w);
  if (w < 50) return; // noch nicht sichtbar – ResizeObserver ruft erneut auf
  sheetEl.style.width = `${w}px`;
  sheetEl.style.height = `${Math.floor(w / ratio)}px`;
  if (force || Math.abs(w - lastW) > 40) {
    lastW = w;
    await renderSheet(canvas, w);
  }
}

async function setZoom(z) {
  const sc = $('#sheetScroll');
  // Mittelpunkt des sichtbaren Ausschnitts merken und danach wiederherstellen
  const fx = (sc.scrollLeft + sc.clientWidth / 2) / Math.max(1, sc.scrollWidth);
  const fy = (sc.scrollTop + sc.clientHeight / 2) / Math.max(1, sc.scrollHeight);
  zoom = z;
  localStorage.setItem('asl-zoom', String(z));
  updateZoomBtn();
  await layoutSheet(true);
  sc.scrollLeft = fx * sc.scrollWidth - sc.clientWidth / 2;
  sc.scrollTop = fy * sc.scrollHeight - sc.clientHeight / 2;
}
function updateZoomBtn() {
  const b = $('#btnZoom');
  b.textContent = zoom === 2 ? '🔍－' : '🔍＋';
  b.title = zoom === 2 ? 'Ganzen Bogen zeigen (Taste −)' : 'Bogen vergrößern (Taste +)';
  b.classList.toggle('active', zoom === 2);
}
// Bei Zoom: Auswahlfelder eines Ablaufs in den sichtbaren Bereich holen
function revealHotspots() {
  if (zoom !== 2) return;
  const nodes = [...overlay.gHot.children];
  if (!nodes.length) return;
  const sc = $('#sheetScroll');
  const view = sc.getBoundingClientRect();
  const boxes = nodes.map((n) => n.getBoundingClientRect());
  if (boxes.some((r) => r.top >= view.top && r.bottom <= view.bottom && r.left >= view.left && r.right <= view.right)) return;
  const top = Math.min(...boxes.map((r) => r.top));
  const bottom = Math.max(...boxes.map((r) => r.bottom));
  const left = Math.min(...boxes.map((r) => r.left));
  const right = Math.max(...boxes.map((r) => r.right));
  sc.scrollBy({
    top: (top + bottom) / 2 - (view.top + view.height / 2),
    left: (left + right) / 2 - (view.left + view.width / 2),
    behavior: 'smooth',
  });
}

function start() {
  if (load() && S) {
    render();
    if (S.phase === 'over') showResult();
    if (S.phase === 'setup') newGameDialog();
  } else {
    newGameDialog();
  }
}

// ================================================================ Init
function bind() {
  $('#btnUndo').addEventListener('click', () => {
    if (busy || !history.length) return;
    S = history.pop();
    selected.clear();
    save();
    render();
    toast('Rückgängig gemacht.');
  });
  $('#btnMode').addEventListener('click', () => {
    if (busy || !S) return;
    S.mode = S.mode === 'free' ? 'guided' : 'free';
    selected.clear();
    save();
    render();
    toast(S.mode === 'free'
      ? 'Stift-Modus: Felder antippen zum Markieren, Würfel antippen = benutzt/verfügbar.'
      : 'Geführter Modus: Würfel wählen, dann Ort antippen.', 4000);
  });
  $('#btnMenu').addEventListener('click', menu);
  $('#btnZoom').addEventListener('click', () => setZoom(zoom === 2 ? 1 : 2));
  updateZoomBtn();
  document.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || dlg.open || $('#app').hidden) return;
    if ((e.key === '+' || e.key === '=') && zoom !== 2) setZoom(2);
    if ((e.key === '-' || e.key === '_') && zoom !== 1) setZoom(1);
  });
  $('#btnReroll').addEventListener('click', rerollTray);
  $('#btnEndDay').addEventListener('click', async () => {
    if (S.phase !== 'day' || busy) return;
    const left = diceIn('avail').length;
    if (left && S.mode === 'guided') {
      const k = await showDialog({ title: 'Tag beenden?', html: `<p>Es sind noch ${left} Würfel verfügbar. Trotzdem beenden?</p>`, buttons: [{ key: 'no', label: 'Weiterspielen' }, { key: 'yes', label: 'Tag beenden', primary: true }] });
      if (k !== 'yes') return;
    }
    await endDay();
  });
  $('#fileInput').addEventListener('change', (e) => { onFile(e.target.files[0], pickFor); e.target.value = ''; });
  $('#welcomeBack').addEventListener('click', () => { $('#welcome').hidden = true; $('#app').hidden = false; layoutSheet(true); });
  const drop = $('#welcome');
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('drag'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('drag'); onFile(e.dataTransfer.files[0]); });
  let rt;
  new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => layoutSheet(lastW === 0), 120); }).observe($('#sheetScroll'));
}

async function init() {
  bind();
  // Safari löscht sonst ggf. lokale Daten (PDF, Spielstand) ungenutzter Seiten
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
  try {
    const variant = SHEETS[localStorage.getItem(VARIANT_KEY)] ? localStorage.getItem(VARIANT_KEY) : 'classic';
    const rec = await storedSheet(variant);
    if (rec && rec.bytes) {
      await activate(variant, rec.bytes);
      return;
    }
  } catch (e) {
    console.error(e);
  }
  showChooser();
}

// Für Tests/Debugging
window.ASL = {
  get state() { return S; }, activate, start, render, showChooser,
  async loadFile(bytes, name = 'test.pdf') { await onFile(new File([bytes], name)); },
  grid() { showGrid = !showGrid; render(); },
};

init();
