// Regeln und Abläufe des Winter-Bogens. Die gemeinsamen Hilfen (Prompt,
// Würfeln, Toast …) kommen als ctx aus main.js – kein Rück-Import nötig.
import {
  WIN, INVENTORY, POND, MUSEUM, MINES, MINE_COL_DIE, MINE_ROW_DIE, LAKE, TOOLS,
  RES, INV_TOOLS, MUSEUM_POINTS, TOWNSFOLK, FESTIVAL, GOALS,
} from './board.js';
import {
  have, gain, lose, markSkull, toolLevel, log,
} from './rules.js';

export const CROPS = ['carrot', 'tomato', 'corn'];
export const FLOWERS = ['fspring', 'fsummer', 'ffall'];
const ITEM = {
  c: 'carrot', t: 'tomato', n: 'corn', fs: 'fspring', fm: 'fsummer', ff: 'ffall',
  st: 'stone', $: 'coin', d: 'diamond', g: 'gem', w: 'wood',
};
const done = (m) => m === 'v' || m === 'vx';
const gained = (s, res) => INVENTORY[res].filter((p) => s.marks[p.id] === 'o' || s.marks[p.id] === 'ox').length;
const ic = (res) => RES[res].icon;

export function itemName(it) {
  if (it.startsWith('fish:')) return `🐟 ${POND.find((p) => p.key === it.slice(5)).name}`;
  if (it.startsWith('art:')) return `🏺 ${MUSEUM.find((m) => m.key === it.slice(4)).name}`;
  if (it === 'anyflower') return '🌸 Blume nach Wahl';
  const res = ITEM[it] || it;
  return RES[res] ? `${RES[res].icon} ${RES[res].name}` : it;
}

// Gewinnt ein Feld-Symbol. Gibt die Beschreibung zurück oder null.
async function gainItem(ctx, s, it) {
  if (it === 's') return null;
  if (it === 'anyflower') {
    const f = await chooseType(ctx, FLOWERS, 'Welche Blume nimmst du?', () => true);
    if (!f) return null;
    return gain(s, f) ? `${ic(f)} ${RES[f].name}` : null;
  }
  if (it.startsWith('fish:')) {
    const id = `pond-${it.slice(5)}`;
    if (done(s.marks[id])) return null;
    s.marks[id] = 'v';
    return itemName(it);
  }
  if (it.startsWith('art:')) {
    const id = `mus-${it.slice(4)}`;
    if (done(s.marks[id])) return null;
    s.marks[id] = 'v';
    return itemName(it);
  }
  const res = ITEM[it];
  if (res && gain(s, res)) return itemName(it);
  return null;
}
async function gainItems(ctx, s, items) {
  const got = [];
  for (const it of items) {
    const g = await gainItem(ctx, s, it);
    if (g) got.push(g);
  }
  return got;
}

// Fragt nach einer Sorte (Feldfrucht/Blume). Bei nur einer Möglichkeit ohne Frage.
async function chooseType(ctx, keys, text, ok) {
  const valid = keys.filter(ok);
  if (!valid.length) return null;
  if (valid.length === 1) return valid[0];
  const res = await ctx.choose({
    text,
    buttons: [...valid.map((k) => ({ key: k, label: `${ic(k)} ${RES[k].name}` })), { key: 'cancel', label: 'Abbrechen', small: true }],
  });
  return res.btn && res.btn !== 'cancel' ? res.btn : null;
}

// ================================================================ Würfel ändern
// Karotte: beliebige geworfene Würfel neu · Tomate: einen Würfel umdrehen (7−x) · Mais: einen ±1
export function modButtons(s) {
  return [
    { key: 'm-re', label: '🥕 Neu würfeln', small: true, disabled: have(s, 'carrot') < 1 },
    { key: 'm-flip', label: '🍅 Umdrehen', small: true, disabled: have(s, 'tomato') < 1 },
    { key: 'm-pm', label: '🌽 ±1', small: true, disabled: have(s, 'corn') < 1 },
  ];
}
export const canModify = (s) => CROPS.some((c) => have(s, c) > 0);

// Wendet eine Änderung auf die Würfel an (labels z. B. ['A','B']). true = geändert.
export async function applyMod(ctx, key, dice, labels = []) {
  const s = ctx.S();
  const name = (i) => labels[i] || `Würfel ${i + 1}`;
  const pickOne = async (text, okFn = () => true) => {
    if (dice.length === 1) return okFn(dice[0]) ? dice[0] : null;
    const r = await ctx.choose({
      text,
      dice: dice.map((d, i) => ({ value: d.value, label: name(i) })),
      buttons: [...dice.map((d, i) => ({ key: `d${i}`, label: `${name(i)} (${d.value})`, disabled: !okFn(d) })), { key: 'no', label: 'Doch nicht', small: true }],
    });
    return r.btn && r.btn !== 'no' ? dice[Number(r.btn.slice(1))] : null;
  };
  if (key === 'm-re') {
    let list = dice;
    if (dice.length > 1) {
      const r = await ctx.choose({
        text: 'Welche Würfel neu würfeln? (kostet 1 🥕)',
        dice: dice.map((d, i) => ({ value: d.value, label: name(i) })),
        buttons: [{ key: 'all', label: 'Alle', primary: true }, ...dice.map((d, i) => ({ key: `d${i}`, label: `Nur ${name(i)}` })), { key: 'no', label: 'Doch nicht', small: true }],
      });
      if (!r.btn || r.btn === 'no') return false;
      if (r.btn !== 'all') list = [dice[Number(r.btn.slice(1))]];
    }
    lose(s, 'carrot');
    await ctx.rollDice(list, true, 'Neu würfeln …');
    return true;
  }
  if (key === 'm-flip') {
    const d = await pickOne('Welchen Würfel umdrehen? (kostet 1 🍅)', (x) => x.value !== 7 - x.value);
    if (!d) return false;
    lose(s, 'tomato');
    d.value = 7 - d.value;
    ctx.render();
    return true;
  }
  if (key === 'm-pm') {
    const d = await pickOne('Welchen Würfel um 1 ändern? (kostet 1 🌽)');
    if (!d) return false;
    const r = await ctx.choose({
      text: `Würfel ${d.value} um 1 ändern (kostet 1 🌽)`,
      dice: [{ value: d.value }],
      buttons: [{ key: 'm', label: `−1 → ${d.value - 1}`, disabled: d.value <= 1 }, { key: 'p', label: `+1 → ${d.value + 1}`, disabled: d.value >= 6 }, { key: 'no', label: 'Doch nicht', small: true }],
    });
    if (!r.btn || r.btn === 'no') return false;
    lose(s, 'corn');
    d.value += r.btn === 'p' ? 1 : -1;
    ctx.render();
    return true;
  }
  return false;
}

// Würfel-Leiste: "Würfel ändern" für verfügbare Würfel
export async function trayModify(ctx, avail, selectedIds) {
  const s = ctx.S();
  const sel = avail.filter((d) => selectedIds.has(d.id));
  const r = await ctx.choose({
    text: '<b>Würfel ändern</b> – 🥕 streichen: Würfel neu werfen (ausgewählte oder alle) · 🍅: einen Würfel umdrehen · 🌽: einen Würfel ±1.',
    dice: avail.map((d) => ({ value: d.value, cls: selectedIds.has(d.id) ? 'sel' : '' })),
    buttons: [...modButtons(s), { key: 'no', label: 'Abbrechen' }],
  });
  if (!r.btn || r.btn === 'no') return null;
  if (r.btn === 'm-re') {
    const list = sel.length ? sel : avail;
    lose(s, 'carrot');
    await ctx.rollDice(list, false);
    return `−1 🥕 · neu: ${list.map((d) => d.value).join(' · ')}`;
  }
  const list = sel.length === 1 ? sel : avail;
  const ok = await applyMod(ctx, r.btn, list);
  return ok ? `Würfel geändert: ${avail.map((d) => d.value).join(' · ')}` : null;
}

// Zeigt ein Wurfergebnis mit Änderungs-Knöpfen, bis "Weiter" getippt wird.
async function resultLoop(ctx, d, textFn) {
  const s = ctx.S();
  for (;;) {
    const res = await ctx.choose({
      text: textFn(d.value),
      dice: [{ value: d.value }],
      buttons: [...modButtons(s), { key: 'ok', label: 'Weiter', primary: true }],
    });
    if (res.btn === 'ok') return d.value;
    if (res.btn) await applyMod(ctx, res.btn, [d]);
  }
}

// ================================================================ Bäume (Farm)
export function treeTargets(s, v) {
  const out = [];
  for (const t of WIN.trees) {
    const a = s.marks[t.a.id];
    if (!a) out.push({ tree: t, box: t.a, slot: 'a' });
    else if (!s.marks[t.b.id] && v <= Number(a)) out.push({ tree: t, box: t.b, slot: 'b' });
  }
  return out;
}
export async function flowTrees(ctx, d) {
  const s = ctx.S();
  const tg = treeTargets(s, d.value);
  if (!tg.length) { ctx.toast(`Kein Baum passt zu einer ${d.value} (B muss ≤ A sein).`); return false; }
  const res = await ctx.choose({
    text: `<b>Farm</b> – ${d.value} in ein Feld schreiben. Erst A, dann B (B ≤ A). B bringt 2 ${ic('wood')}.`,
    hot: tg.map((t) => ({ key: t.box.id, t, rect: { x: t.box.x - 55, y: t.box.y - 55, w: 110, h: 110 }, cls: 'pick' })),
    buttons: [{ key: 'cancel', label: 'Abbrechen' }],
  });
  if (!res.hot) return false;
  const { t } = res.hot;
  s.marks[t.box.id] = String(d.value);
  d.where = 'used';
  if (t.slot === 'b') {
    const n = gain(s, 'wood', 2);
    ctx.toast(`Baum ${t.tree.i} gefällt: +${n} ${ic('wood')}`);
  } else ctx.toast(`Baum ${t.tree.i}: A = ${d.value}`);
  return true;
}

// ================================================================ See
export function lakeCols(v) { return v <= 2 ? [0] : v <= 5 ? [1, 2] : [3]; }
export function lakeCells(s, v) {
  return LAKE.flatMap((row) => lakeCols(v).map((c) => row[c])).filter((c) => !['v', 'x'].includes(s.marks[c.id]));
}
export async function flowLake(ctx, d) {
  const s = ctx.S();
  const cells = lakeCells(s, d.value);
  if (!cells.length) { ctx.toast('In diesen See-Spalten ist kein Ziel mehr frei.'); return false; }
  const cols = lakeCols(d.value).map((c) => c + 1).join(' oder ');
  const res = await ctx.choose({
    text: `<b>See</b> – Würfel ${d.value} → Spalte ${cols}. Ziel wählen.`,
    hot: cells.map((c) => ({ key: c.id, cell: c, rect: { x: c.x - c.w / 2 + 6, y: c.y - c.h / 2 + 6, w: c.w - 12, h: c.h - 12 }, cls: 'pick' })),
    buttons: [{ key: 'cancel', label: 'Abbrechen' }],
  });
  if (!res.hot) return false;
  const cell = res.hot.cell;
  d.where = 'flow';
  const rod = toolLevel(s, 'rod');
  const fd = { x: cell.x - 50, y: cell.y, size: 80, value: d.value };
  ctx.setFlowDice([fd]);
  await ctx.rollDice([d], true, `Angeln … (benötigt ${cell.need}+)`);
  const r = await resultLoop(ctx, d, (v) => {
    fd.value = v;
    const tot = v + rod;
    const ok = tot >= cell.need;
    return `<b>See</b> – Wurf ${v}${rod ? ` + ${rod} (Angel) = ${tot}` : ''}, benötigt ${cell.need}+ → ${ok ? '<span class="good">Fang!</span>' : `<span class="bad">daneben${s.marks[cell.id] === 'o' ? ' (2. Fehlversuch – Feld wird gestrichen)' : ''}</span>`}`;
  });
  if (r + rod >= cell.need) {
    s.marks[cell.id] = 'v';
    const got = await gainItems(ctx, s, cell.items);
    ctx.toast(got.length ? `Gefangen: ${got.join(', ')}` : 'Gefangen – war aber schon im Teich/Museum.');
  } else {
    s.marks[cell.id] = s.marks[cell.id] === 'o' ? 'x' : 'o';
    await chestOffer(ctx, s);
  }
  d.where = 'used';
  ctx.setFlowDice([]);
  return true;
}
function chestUsable(s, c) {
  if (s.marks[c.id]) return false;
  if (c.item.startsWith('fish:')) return !done(s.marks[`pond-${c.item.slice(5)}`]);
  return true;
}
async function chestOffer(ctx, s) {
  const avail = WIN.chest.filter((c) => chestUsable(s, c));
  if (!avail.length) return;
  const res = await ctx.choose({
    text: '<b>Schatztruhe</b> – Fehlversuch! Du darfst dir eine Belohnung aus der Truhe nehmen (wird gestrichen).',
    hot: avail.map((c) => ({ key: c.id, c, x: c.x, y: c.y, r: 52, cls: 'pick' })),
    buttons: [...avail.map((c) => ({ key: c.id, label: itemName(c.item), small: true })), { key: 'skip', label: 'Nichts nehmen' }],
  });
  const key = res.hot ? res.hot.key : res.btn;
  const c = avail.find((x) => x.id === key);
  if (!c) return;
  const g = await gainItem(ctx, s, c.item);
  if (!g) return; // z. B. Blumenwahl abgebrochen
  s.marks[c.id] = 'x';
  ctx.toast(`Schatztruhe: ${g}`);
}

// ================================================================ Minen
export async function flowMines(ctx, d1, d2) {
  const s = ctx.S();
  d1.where = 'flow'; d2.where = 'flow';
  await ctx.rollDice([d1, d2], true, 'Minen: Würfeln …');
  const pick = toolLevel(s, 'pick');
  let adj = [0, 0];
  let cell = null;
  for (;;) {
    const a = d1.value + adj[0];
    const b = d2.value + adj[1];
    const used = adj.filter((x) => x !== 0).length;
    const cand = [{ col: a, row: b }];
    if (a !== b) cand.push({ col: b, row: a });
    const hot = cand.map((c) => {
      const m = MINES[c.row - 1][c.col - 1];
      return { key: m.id, cell: m, rect: { x: m.x - 58, y: m.y - 60, w: 116, h: 120 }, cls: s.marks[m.id] === 'x' ? 'pick dead' : 'pick' };
    });
    const fdice = [
      { ...MINE_COL_DIE[a - 1], size: 80, value: a, cls: 'ghost' },
      { ...MINE_ROW_DIE[b - 1], size: 80, value: b, cls: 'ghost' },
    ];
    if (a !== b) {
      fdice.push({ ...MINE_COL_DIE[b - 1], size: 80, value: b, cls: 'ghost alt' });
      fdice.push({ ...MINE_ROW_DIE[a - 1], size: 80, value: a, cls: 'ghost alt' });
    }
    ctx.setFlowDice(fdice);
    ctx.render();
    const btns = [];
    if (pick) {
      [['A', 0, d1.value], ['B', 1, d2.value]].forEach(([n, i, raw]) => {
        const fresh = adj[i] === 0 && used < pick;
        const canMinus = adj[i] === 1 || (fresh && raw - 1 >= 1);
        const canPlus = adj[i] === -1 || (fresh && raw + 1 <= 6);
        btns.push({ key: `a-m${i}`, label: `${n} −1`, small: true, disabled: !canMinus });
        btns.push({ key: `a-p${i}`, label: `${n} +1`, small: true, disabled: !canPlus });
      });
    }
    btns.push(...modButtons(s));
    const res = await ctx.choose({
      text: `<b>Minen</b> – Feld wählen (Spalte/Zeile tauschbar).${pick ? ` Spitzhacke: ${pick === 1 ? 'einen' : 'beide'} Würfel ±1.` : ''}${hot.some((h) => h.cls.includes('dead')) ? ' Gestrichene Felder bringen nichts.' : ''}`,
      dice: [{ value: a, label: 'A' }, { value: b, label: 'B' }],
      hot,
      buttons: btns,
    });
    if (res.hot) { cell = res.hot.cell; break; }
    if (!res.btn) continue;
    if (res.btn.startsWith('m-')) {
      // Änderungen wirken auf die echten Würfel; Spitzhacken-Anpassung neu setzen
      adj = [0, 0];
      await applyMod(ctx, res.btn, [d1, d2], ['A', 'B']);
      continue;
    }
    const i = Number(res.btn.slice(3));
    adj[i] += res.btn[2] === 'p' ? 1 : -1;
  }
  d1.value = Math.min(6, Math.max(1, d1.value + adj[0]));
  d2.value = Math.min(6, Math.max(1, d2.value + adj[1]));
  ctx.setFlowDice([]);
  if (s.marks[cell.id] === 'x') {
    ctx.toast('Dieses Feld ist bereits abgebaut – nichts gewonnen.');
  } else {
    s.marks[cell.id] = 'x';
    const got = await gainItems(ctx, s, cell.items);
    if (got.length) ctx.toast(`Minen: ${got.join(', ')}`);
    const skulls = cell.items.filter((x) => x === 's').length;
    for (let k = 0; k < skulls; k++) await fight(ctx, d1, k + 1, skulls);
  }
  d1.where = 'used'; d2.where = 'used';
  return true;
}
async function fight(ctx, d, k, total) {
  const s = ctx.S();
  const need = 5 - toolLevel(s, 'sword');
  const tag = `Monster${total > 1 ? ` ${k}/${total}` : ''}`;
  await ctx.rollDice([d], true, `${tag}! Kampf … (Treffer ab ${need})`);
  const r = await resultLoop(ctx, d, (v) => `<b>${tag}</b> – Wurf ${v}, Treffer ab ${need} → ${v >= need ? '<span class="good">besiegt!</span>' : '<span class="bad">entkommt</span>'}`);
  markSkull(s, r >= need);
}

// ================================================================ Pocket Mine
export const pocketFree = (s) => WIN.pocket.items.some((_, i) => !s.marks[`pocket-${i + 1}`]);
export function pocketTarget(s, v) {
  const free = (c) => c >= 1 && c <= 6 && !s.marks[`pocket-${c}`];
  if (free(v)) return v;
  for (let c = v - 1; c >= 1; c--) if (free(c)) return c;
  for (let c = v + 1; c <= 6; c++) if (free(c)) return c;
  return null;
}
export async function flowPocket(ctx, d) {
  const s = ctx.S();
  if (!pocketFree(s)) { ctx.toast('Die Pocket Mine ist leer.'); return false; }
  d.where = 'flow';
  const P = WIN.pocket;
  await ctx.rollDice([d], true, 'Pocket Mine: Würfeln …');
  const v = await resultLoop(ctx, d, (x) => {
    const c = pocketTarget(s, x);
    ctx.setFlowDice([{ x: P.x[c - 1], y: P.dieY, size: 70, value: x, cls: 'ghost' }]);
    ctx.render();
    return `<b>Pocket Mine</b> – Wurf ${x} → ${c !== x ? `Spalte ${x} ist schon gestrichen, daher Spalte ${c}: ` : ''}${itemName(P.items[c - 1])}`;
  });
  const c = pocketTarget(s, v);
  s.marks[`pocket-${c}`] = 'x';
  const g = await gainItem(ctx, s, P.items[c - 1]);
  ctx.toast(g ? `Pocket Mine: ${g}` : 'Pocket Mine: Inventar voll.');
  ctx.setFlowDice([]);
  d.where = 'used';
  return true;
}

// ================================================================ Stadt
const befriended = (s, t) => s.marks[t.boxes[t.boxes.length - 1].id] === 'v';
async function befriend(ctx, s, t) {
  gain(s, 'heart');
  s.marks[t.giftId] = 'x';
  if (t.gift === 'anyflower') {
    const f = await chooseType(ctx, FLOWERS, `${t.name} schenkt dir eine Blume – welche?`, () => true);
    if (f) gain(s, f);
    return `💛 ${t.name} ist befreundet! ❤️ + ${f ? ic(f) : ''}`;
  }
  gain(s, t.gift);
  return `💛 ${t.name} ist befreundet! ❤️ + ${ic(t.gift)} ${RES[t.gift].name}`;
}
function addCheck(s, t) {
  const box = t.boxes.find((b) => s.marks[b.id] !== 'v');
  s.marks[box.id] = 'v';
  return box === t.boxes[t.boxes.length - 1];
}

// Saloon: 1 Aktion, beliebig viele Münzen → je Münze ein Haken bei Saloon-Gästen
async function saloon(ctx, s) {
  const msgs = [];
  let n = 0;
  for (;;) {
    const open = WIN.saloon.filter((t) => !befriended(s, t));
    const canPay = have(s, 'coin') > 0;
    const hot = canPay ? open.map((t) => {
      const b = t.boxes.find((x) => s.marks[x.id] !== 'v');
      return { key: t.key, t, rect: { x: b.x - 45, y: b.y - 45, w: 90, h: 90 }, cls: 'pick' };
    }) : [];
    const res = await ctx.choose({
      text: `<b>Saloon – Runde ausgeben</b>: Je 🪙 ein Haken bei Eldon, Lily oder Miles. Bisher ${n} 🪙.${!canPay ? ' <i>(Keine Münzen mehr.)</i>' : ''}`,
      hot,
      buttons: [...hot.map((h) => ({ key: h.key, label: `🪙→ ${h.t.name}`, small: true })), { key: 'done', label: n ? 'Fertig' : 'Abbrechen', primary: n > 0 }],
    });
    const key = res.hot ? res.hot.key : res.btn;
    if (key === 'done' || !key) break;
    const h = hot.find((x) => x.key === key);
    if (!h) continue;
    lose(s, 'coin');
    n++;
    if (addCheck(s, h.t)) msgs.push(await befriend(ctx, s, h.t));
    ctx.render();
  }
  if (!n) return null;
  return [`Saloon: ${n}× 🪙 ausgegeben`, ...msgs].join(' · ');
}

function sellables(s) {
  const out = [];
  const shop = WIN.shop;
  for (const [what, y, n] of shop.sell) {
    let ok = false;
    if (what === 'crop') ok = CROPS.some((c) => have(s, c) > 0);
    if (what === 'flower') ok = FLOWERS.some((c) => have(s, c) > 0);
    if (what === 'wood' || what === 'stone') ok = have(s, what) >= n;
    if (what === 'fish') ok = POND.some((p) => s.marks[p.id] === 'v');
    if (what === 'art') ok = MUSEUM.some((m) => s.marks[m.id] === 'v');
    out.push({ what, y, n, ok });
  }
  return out;
}
const label = {
  crop: () => '🥕🍅🌽 Feldfrucht', flower: () => '🌼🍀🪻 Blume', stone: (n) => `${n > 1 ? `${n}×` : ''}🪨 Stein`,
  wood: () => '🪵 Holz', fish: () => '🐟 Fisch', art: () => '🏺 Artefakt',
};
async function pickMarked(ctx, list, text) {
  const res = await ctx.choose({
    text,
    hot: list.map((p) => ({ key: p.id, p, x: p.x, y: p.y, r: 46, cls: 'pick' })),
    buttons: [...list.map((p) => ({ key: p.id, label: p.name, small: true })), { key: 'cancel', label: 'Abbrechen' }],
  });
  const key = res.hot ? res.hot.key : res.btn;
  return list.find((p) => p.id === key) || null;
}

async function doBuy(ctx, s, what) {
  let res = what;
  if (what === 'crop') res = await chooseType(ctx, CROPS, 'Welche Feldfrucht kaufen?', (k) => INVENTORY[k].some((p) => !s.marks[p.id]));
  if (what === 'flower') res = await chooseType(ctx, FLOWERS, 'Welche Blume kaufen?', (k) => INVENTORY[k].some((p) => !s.marks[p.id]));
  if (!res) return null;
  lose(s, 'coin');
  gain(s, res);
  return `Gekauft: ${ic(res)} ${RES[res].name}`;
}
async function doSell(ctx, s, it) {
  if (it.what === 'crop' || it.what === 'flower') {
    const keys = it.what === 'crop' ? CROPS : FLOWERS;
    const res = await chooseType(ctx, keys, `Welche ${it.what === 'crop' ? 'Feldfrucht' : 'Blume'} verkaufen?`, (k) => have(s, k) > 0);
    if (!res) return null;
    lose(s, res);
    gain(s, 'coin');
    return `Verkauft: ${ic(res)} → 🪙`;
  }
  if (it.what === 'fish' || it.what === 'art') {
    const list = it.what === 'fish' ? POND.filter((p) => s.marks[p.id] === 'v') : MUSEUM.filter((m) => s.marks[m.id] === 'v');
    const p = await pickMarked(ctx, list, `Welchen ${it.what === 'fish' ? 'Fisch' : 'Artefakt'} verkaufen? (wird gestrichen und zählt nicht mehr bei der Wertung)`);
    if (!p) return null;
    s.marks[p.id] = 'vx';
    gain(s, 'coin');
    return `Verkauft: ${p.name} → 🪙`;
  }
  lose(s, it.what, it.n);
  gain(s, 'coin');
  return `Verkauft: ${it.n}× ${ic(it.what)} → 🪙`;
}
function canUpgrade(s, t) { return toolLevel(s, t.key) < 2 && have(s, 'stone') >= 2; }
function upgradeTool(s, t) {
  const lvl = toolLevel(s, t.key) + 1;
  s.marks[`bs-${t.key}-${lvl}`] = 'v';
  if (lvl === 1) s.marks[`inv-tool-${t.key}`] = 'o';
  return `${t.name} auf Stufe ${lvl}: ${t.lv[lvl - 1]}`;
}

export async function flowTown(ctx, d) {
  const s = ctx.S();
  s.townDie = { value: d.value, start: d.value };
  d.where = 'town';
  const stack = [];
  let actions = 0;
  const shopX = WIN.shop.x;
  const shopW = WIN.shop.w;
  for (;;) {
    ctx.render();
    if (s.townDie.value <= 0) break;
    const hot = [];
    const btns = [];
    const add = (key, act, rect, btn) => { hot.push({ key, act, rect, cls: 'pick soft' }); btns.push({ key, label: btn, small: true }); };
    if (have(s, 'coin') > 0 && WIN.saloon.some((t) => !befriended(s, t))) {
      add('saloon', () => saloon(ctx, s), WIN.saloonArea, '🍺 Saloon');
    }
    for (const t of WIN.residence) {
      if (!befriended(s, t) && have(s, t.wants) > 0) {
        add(`give-${t.key}`, async () => {
          lose(s, t.wants);
          if (addCheck(s, t)) return befriend(ctx, s, t);
          return `${t.name} freut sich über ${ic(t.wants)} ${RES[t.wants].name}.`;
        }, t.area, `${ic(t.wants)}→ ${t.name}`);
      }
    }
    if (have(s, 'coin') > 0) {
      for (const [what, y] of WIN.shop.buy) {
        const keys = what === 'crop' ? CROPS : what === 'flower' ? FLOWERS : [what];
        if (keys.some((k) => INVENTORY[k].some((p) => !s.marks[p.id]))) {
          add(`buy-${what}`, () => doBuy(ctx, s, what), { x: shopX, y: y - 42, w: shopW, h: 84 }, `Kaufen ${label[what](1)}`);
        }
      }
    }
    if (INVENTORY.coin.some((p) => !s.marks[p.id])) {
      for (const it of sellables(s)) {
        if (it.ok) add(`sell-${it.what}`, () => doSell(ctx, s, it), { x: shopX, y: it.y - 42, w: shopW, h: 84 }, `Verkaufen ${label[it.what](it.n)}`);
      }
    }
    for (const t of TOOLS) {
      if (canUpgrade(s, t)) {
        add(`up-${t.key}`, () => { lose(s, 'stone', 2); return upgradeTool(s, t); }, t.area, `⬆ ${t.name}`);
      }
    }
    btns.push({ key: 'back', label: '↶ Zurück', small: true, hidden: !stack.length });
    btns.push({ key: 'leave', label: actions ? 'Stadt verlassen' : 'Abbrechen', primary: actions > 0 });
    const res = await ctx.choose({
      text: `<b>Stadt</b> – noch <b>${s.townDie.value}</b> Aktion${s.townDie.value === 1 ? '' : 'en'}. Saloon, Residenz, Laden oder Schmiede antippen.${hot.length ? '' : ' <i>(Gerade ist nichts möglich.)</i>'}`,
      hot,
      buttons: btns,
    });
    if (res.btn === 'leave' || (!res.btn && !res.hot)) break;
    if (res.btn === 'back') {
      const prev = stack.pop();
      s.marks = prev.marks; s.townDie = prev.townDie; actions--;
      continue;
    }
    const key = res.hot ? res.hot.key : res.btn;
    const h = hot.find((x) => x.key === key);
    if (!h) continue;
    const snap = { marks: JSON.parse(JSON.stringify(s.marks)), townDie: { ...s.townDie } };
    const msg = await h.act();
    if (!msg) { s.marks = snap.marks; continue; } // abgebrochen
    stack.push(snap);
    ctx.toast(msg);
    s.townDie.value -= 1;
    actions++;
    for (const n of updateGoals(s)) ctx.toast(`🎉 Ziel erfüllt: ${GOALS[n - 1].title}`, 4000);
  }
  s.townDie = null;
  d.where = 'used';
  return actions > 0;
}

// ================================================================ Kamin
// Ende des Tages: 1 Holz verbrennen – sonst morgen ein Würfel weniger.
export async function fireplace(ctx) {
  const s = ctx.S();
  if (have(s, 'wood') < 1) {
    await ctx.choose({
      text: '<b>Kamin</b> – Kein 🪵 Holz zum Heizen. Ein Würfel bleibt morgen auf dem Kamin liegen (4 statt 5 Würfel).',
      buttons: [{ key: 'ok', label: 'OK', primary: true }],
    });
    s.coldNext = true;
    return;
  }
  const res = await ctx.choose({
    text: '<b>Kamin</b> – Feuer für die Nacht anzünden? 1 🪵 streichen – sonst hast du morgen einen Würfel weniger.',
    buttons: [{ key: 'cold', label: 'Kein Holz verbrennen (morgen 4 Würfel)' }, { key: 'burn', label: '🔥 1 Holz verbrennen', primary: true }],
  });
  if (res.btn === 'burn') { lose(s, 'wood'); s.coldNext = false; } else s.coldNext = true;
}

// ================================================================ Ziele & Wertung
export function goalMet(s, n, final = false) {
  const m = s.marks;
  switch (n) {
    case 1: return CROPS.every((c) => gained(s, c) >= 3);
    case 2: return TOWNSFOLK.every((t) => befriended(s, t));
    case 3: return final && have(s, 'coin') >= 10;
    case 4: return POND.filter((p) => done(m[p.id])).length >= 9;
    case 5: return gained(s, 'wood') >= 12;
    case 6: return MUSEUM.filter((x) => done(m[x.id])).length >= 5;
    default: return false;
  }
}
export function updateGoals(s, final = false) {
  const out = [];
  for (const n of s.goals) {
    const id = `goal-${n}`;
    if (s.marks[id] === 'o' && goalMet(s, n, final)) { s.marks[id] = 'ov'; out.push(n); }
  }
  return out;
}
export function score(s) {
  const m = s.marks;
  const skullsO = INVENTORY.skull.filter((p) => m[p.id] === 'o').length;
  const skullsX = INVENTORY.skull.filter((p) => m[p.id] === 'x' || m[p.id] === 'ox').length;
  const tools = INV_TOOLS.filter((p) => m[p.id] === 'o').length;
  const museum = [1, 2].reduce((a, k) => a + MUSEUM_POINTS[MUSEUM.filter((x) => x.museum === k && m[x.id] === 'v').length], 0);
  const parts = {
    gems: have(s, 'diamond') * 5 + have(s, 'gem') * 3,
    heart: have(s, 'heart') * 5,
    tool: tools * 4,
    skull: skullsO * 3 - skullsX * 2,
    coin: have(s, 'coin') * 2,
    crop: CROPS.reduce((a, c) => a + have(s, c), 0),
    museum,
    pond: POND.filter((p) => m[p.id] === 'v').reduce((a, p) => a + p.pts, 0),
  };
  let total = Object.values(parts).reduce((a, b) => a + b, 0);
  const missing = s.goals.length - s.goals.filter((n) => m[`goal-${n}`] === 'ov').length;
  let penalty = 0;
  if (s.relaxed) { penalty = missing * 10; total -= penalty; }
  return { parts, total, won: missing === 0, missing, penalty, counts: { skullsO, skullsX, tools } };
}
export function scoreRows(p) {
  return `
    <tr><td>💎🔮 Diamanten/Edelsteine</td><td>${p.gems}</td><td>💀 Monster</td><td>${p.skull}</td></tr>
    <tr><td>❤️ Herzen</td><td>${p.heart}</td><td>🪙 Münzen</td><td>${p.coin}</td></tr>
    <tr><td>⬆️ Werkzeuge</td><td>${p.tool}</td><td>🥕🍅🌽 Feldfrüchte</td><td>${p.crop}</td></tr>
    <tr><td>🏛️ Museen</td><td>${p.museum}</td><td>🐟 Teich</td><td>${p.pond}</td></tr>`;
}
export const INV_KEYS = ['wood', 'carrot', 'tomato', 'corn', 'fspring', 'fsummer', 'ffall', 'stone', 'coin', 'gem', 'diamond', 'heart'];

// ================================================================ Winterfest (Wichteln)
// Reihenfolge = Würfelwert 1–6
export const FEAST = [
  { key: 'eldon', name: 'Eldon', want: 'art:scroll', gift: 'skull2' },
  { key: 'belle', name: 'Belle', want: 'art:any', gift: 'coin2' },
  { key: 'miles', name: 'Miles', want: 'art:rock', gift: 'tool' },
  { key: 'harold', name: 'Harold', want: 'fish:red', gift: 'art:any' },
  { key: 'nora', name: 'Nora', want: 'fish:turtle', gift: 'fish:any' },
  { key: 'lily', name: 'Lily', want: 'gem', gift: 'diamond' },
];
const WANT_TEXT = {
  'art:scroll': '🏺 Schriftrolle', 'art:any': '🏺 ein beliebiges Artefakt', 'art:rock': '🏺 Kupfererz',
  'fish:red': '🐟 Rotfisch', 'fish:turtle': '🐟 Schildkröte', gem: '🔮 Edelstein',
};
const GIFT_TEXT = {
  skull2: '2 besiegte Monster', coin2: '2 🪙', tool: 'eine kostenlose Werkzeug-Stufe',
  'art:any': 'ein Artefakt nach Wahl', 'fish:any': 'einen Fisch nach Wahl', diamond: '1 💎',
};
export async function feastSetup(ctx) {
  const s = ctx.S();
  const die = { value: 1 };
  const [v] = await ctx.rollDice([die], true, 'Winterfest: Wichtel auswürfeln …');
  s.giftee = v;
  const f = FEAST[v - 1];
  await ctx.choose({
    text: `<b>❄️ Winterfest – Wichteln</b><br>Dein Wichtel ist <b>${f.name}</b> (Würfel ${v}). An Tag 6 schenkst du ${f.name} <b>${WANT_TEXT[f.want]}</b> – falls du es dann besitzt.`,
    dice: [{ value: v }],
    buttons: [{ key: 'ok', label: 'Weiter', primary: true }],
  });
}
function wantOptions(s, want) {
  if (want === 'gem') return have(s, 'gem') > 0 ? [{ id: 'gem', name: '🔮 Edelstein' }] : [];
  if (want === 'art:any') return MUSEUM.filter((m) => s.marks[m.id] === 'v');
  const [kind, key] = want.split(':');
  const id = kind === 'art' ? `mus-${key}` : `pond-${key}`;
  return s.marks[id] === 'v' ? [kind === 'art' ? MUSEUM.find((m) => m.id === id) : POND.find((p) => p.id === id)] : [];
}
export async function flowFeast(ctx) {
  const s = ctx.S();
  const f = FEAST[(s.giftee || 1) - 1];
  const opts = wantOptions(s, f.want);
  const res = await ctx.choose({
    text: `<div class="fest-card"><div class="fest-title">❄️ ${FESTIVAL.name}</div><div class="fest-task">Wichteln: ${f.name} wünscht sich ${WANT_TEXT[f.want]}.</div></div>
      ${opts.length ? 'Du hast es! Streichen und verschenken? Danach würfelst du aus, wer dir etwas schenkt.' : `Du hast leider nichts davon (gestrichene Symbole zählen nicht).`}`,
    buttons: opts.length
      ? [{ key: 'skip', label: 'Nicht teilnehmen' }, { key: 'give', label: `🎁 An ${f.name} verschenken`, primary: true }]
      : [{ key: 'skip', label: 'Weiter', primary: true }],
  });
  if (res.btn !== 'give') { s.festival = 0; log(s, 'Winterfest: nicht teilgenommen'); return; }
  let item = opts[0];
  if (opts.length > 1) {
    item = await pickMarked(ctx, opts, 'Welches Artefakt verschenkst du?');
    if (!item) { s.festival = 0; return; }
  }
  if (item.id === 'gem') lose(s, 'gem'); else s.marks[item.id] = 'vx';
  ctx.render();
  const die = { value: 1 };
  const [v] = await ctx.rollDice([die], true, 'Wer beschenkt dich? …');
  const g = FEAST[v - 1];
  const got = await feastGift(ctx, s, g.gift);
  s.festival = 1;
  await ctx.choose({
    text: `<b>🎁 ${g.name}</b> beschenkt dich (Würfel ${v}): ${got || `${GIFT_TEXT[g.gift]} – leider nicht möglich`}.`,
    dice: [{ value: v }],
    buttons: [{ key: 'ok', label: 'Weiter', primary: true }],
  });
  log(s, `Winterfest: an ${f.name} verschenkt, Geschenk von ${g.name}`);
}
async function feastGift(ctx, s, gift) {
  if (gift === 'skull2') { markSkull(s, true); markSkull(s, true); return '2 besiegte Monster'; }
  if (gift === 'coin2') { const n = gain(s, 'coin', 2); return `${n} 🪙`; }
  if (gift === 'diamond') return gain(s, 'diamond') ? '1 💎' : null;
  if (gift === 'tool') {
    const list = TOOLS.filter((t) => toolLevel(s, t.key) < 2);
    if (!list.length) return null;
    const res = await ctx.choose({
      text: 'Welches Werkzeug wird kostenlos aufgerüstet?',
      hot: list.map((t) => ({ key: t.key, t, rect: t.area, cls: 'pick soft' })),
      buttons: list.map((t) => ({ key: t.key, label: `⬆ ${t.name}` })),
    });
    const key = res.hot ? res.hot.key : res.btn;
    const t = list.find((x) => x.key === key) || list[0];
    return upgradeTool(s, t);
  }
  const list = (gift === 'art:any' ? MUSEUM : POND).filter((x) => !s.marks[x.id]);
  if (!list.length) return null;
  let p = null;
  while (!p) p = await pickMarked(ctx, list, `Welche${gift === 'art:any' ? 's Artefakt' : 'n Fisch'} bekommst du?`);
  s.marks[p.id] = 'v';
  return p.name;
}

export function rulesHtml() {
  return `
<div class="rules">
<p><b>Ablauf:</b> 10 Tage, je 5 Würfel. Würfel antippen, dann einen Ort auf dem Bogen antippen.</p>
<ul>
<li><b>Farm – Bäume fällen</b> (1 Würfel): Würfelwert in ein Feld schreiben – erst A, dann B. B muss ≤ A sein und bringt 2 🪵.</li>
<li><b>See</b> (1 Würfel): 1–2 → Spalte 1, 3–5 → Spalte 2 oder 3, 6 → Spalte 4. Ziel wählen, Würfel wird neu geworfen (Angel +1/+2). 1. Fehlversuch Kreis, 2. Kreuz. Bei jedem Fehlversuch darfst du dir etwas aus der Schatztruhe nehmen.</li>
<li><b>Minen</b> (2 Würfel): beide neu würfeln, einer ist Spalte, einer Zeile. Feld streichen, Inhalt gewinnen. 💀: Kampf, Treffer ab 5 (Schwert 4/3).</li>
<li><b>Pocket Mine</b> (1 Würfel): neu würfeln, Symbol der Spalte streichen und erhalten. Schon gestrichen → nächste niedrigere freie Spalte, sonst nächste höhere.</li>
<li><b>Stadt</b> (1 Würfel = so viele Aktionen): Saloon (1 Aktion: beliebig viele 🪙 → je ein Haken bei Eldon/Lily/Miles), Residenz (je Haken eine passende Blume: Nora 🍀, Harold 🪻, Belle 🌼), Laden (1 🪙 ↔ Feldfrucht/Blume/Holz/Stein; Verkauf auch von 2 Steinen, Fisch, Artefakt), Schmiede (2 🪨 je Stufe).</li>
<li><b>Kamin:</b> Am Tagesende 1 🪵 verbrennen – sonst liegt am nächsten Tag ein Würfel auf dem Kamin.</li>
<li><b>Würfel ändern</b> (jederzeit für geworfene Würfel): 🥕 streichen = neu würfeln, 🍅 = einen Würfel umdrehen, 🌽 = einen Würfel ±1.</li>
<li><b>Winterfest</b> (optional, Beginn von Tag 6): ${FESTIVAL.text}</li>
</ul>
<p><b>Wertung:</b> 💎 5 · 🔮 3 · ❤️ 5 · ⬆️ 4 · besiegte Monster 3, entkommene −2 · 🪙 2 · Feldfrucht 1 · je Museum 3/8/15/25 · Teich: Summe der Fische. „Erhalten“-Ziele zählen auch Ausgegebenes, „Besitzen“ nur Vorhandenes.</p>
<p><b>Stift-Modus:</b> Freies Markieren wie mit dem Bleistift. Baum-Felder: Antippen schaltet 1–6 durch.</p>
</div>`;
}
