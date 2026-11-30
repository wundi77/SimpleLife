// Spielbogen-Daten für "A Simple Life – Landscape Sheet v1.3.4".
// Alle Koordinaten beziehen sich auf ein Raster von 4000 × 2831 Einheiten
// (Seitenbreite = 4000). Sie wurden einmalig vom Original-Bogen vermessen.
// Der Bogen selbst ist NICHT Teil dieser App – er wird vom Nutzer geladen.

export const SHEET_W = 4000;
export const SHEET_H = 2831;

// ---------------------------------------------------------------- Ressourcen
export const RES = {
  carrot: { name: 'Karotte', plural: 'Karotten', icon: '🥕' },
  flower: { name: 'Blume', plural: 'Blumen', icon: '🌼' },
  stone: { name: 'Stein', plural: 'Steine', icon: '🪨' },
  coin: { name: 'Münze', plural: 'Münzen', icon: '🪙' },
  diamond: { name: 'Diamant', plural: 'Diamanten', icon: '💎' },
  heart: { name: 'Herz', plural: 'Herzen', icon: '❤️' },
  skull: { name: 'Monster', plural: 'Monster', icon: '💀' },
};

// ---------------------------------------------------------------- Kalender
const calX = [3190, 3293, 3395, 3498, 3600];
export const CALENDAR = Array.from({ length: 10 }, (_, i) => ({
  id: `cal-${i + 1}`, x: calX[i % 5], y: i < 5 ? 520 : 640, r: 42,
}));

// ---------------------------------------------------------------- Ziele
export const GOALS = [
  { n: 1, title: 'Alle Karotten & Blumen ernten', short: 'Ernte komplett' },
  { n: 2, title: 'Alle Dorfbewohner befreunden', short: 'Alle Freunde' },
  { n: 3, title: 'Alle Werkzeuge voll aufrüsten', short: 'Alle Werkzeuge' },
  { n: 4, title: 'Den legendären Fisch fangen', short: 'Legendärer Fisch' },
  { n: 5, title: '5 Monster besiegen', short: '5 Monster' },
  { n: 6, title: 'Alle Artefakte sammeln', short: 'Alle Artefakte' },
].map((g, i) => ({ ...g, id: `goal-${g.n}`, x: 2920, y: 2250 + i * 86, r: 34 }));

// ---------------------------------------------------------------- Farm
// 10 Spalten, je 3 Kästchen (r1 = unten … r3 = oben = Ernte).
const farmX = [1540, 1664, 1789, 1913, 2037, 2162, 2285, 2407, 2530, 2653];
const farmY = { 1: 757, 2: 634, 3: 508 };
export const FARM = farmX.map((x, i) => ({
  col: i + 1,
  value: (i % 5) + 1,
  crop: i < 5 ? 'carrot' : 'flower',
  x,
  dieY: 878,
  boxes: [1, 2, 3].map((r) => ({ id: `farm-c${i + 1}-r${r}`, x, y: farmY[r], s: 84 })),
}));
export const FARM_AREA = { x: 1440, y: 360, w: 1370, h: 640 };

// ---------------------------------------------------------------- Mines
const mineX = [1467, 1592, 1716, 1840, 1965, 2090];
const mineY = [1389, 1517, 1646, 1775, 1905, 2035];
// Inhalt [Zeile][Spalte]; s = Monster, st = Stein, f = Blume, c = Karotte,
// $ = Münze, d = Diamant, Artefakte: coral, moai, egg
const MINE_CONTENT = [
  [['s', 's'], ['s', 's'], ['s'], ['s', 'st'], ['s', 'f'], ['s', 'egg']],
  [['s', 's'], ['s'], ['st'], ['c'], ['st'], ['st', 'st']],
  [['s'], ['s', 'coral'], ['st'], ['f'], ['st', 'st'], ['st', 'st']],
  [['s'], ['st'], ['st'], ['$', '$'], ['moai'], ['c', 'c']],
  [['s', '$'], ['f', 'st'], ['f', '$'], ['f', 'f'], ['d'], ['$', '$']],
  [['c'], ['f'], ['$', 'c'], ['$', '$'], ['d'], ['d', 'd']],
];
export const MINES = MINE_CONTENT.map((row, r) => row.map((items, c) => ({
  id: `mine-r${r + 1}-c${c + 1}`, row: r + 1, col: c + 1,
  x: mineX[c], y: mineY[r], w: 124, h: 129, items,
})));
export const MINE_COL_DIE = mineX.map((x) => ({ x, y: 1262 }));
export const MINE_ROW_DIE = mineY.map((y) => ({ x: 1330, y }));
export const MINES_AREA = { x: 1250, y: 1090, w: 1010, h: 1130 };

// ---------------------------------------------------------------- Lake
const lakeX = [411, 596, 782];
const lakeY = [2173, 2302, 2431];
const LAKE_NEED = [3, 5, 6];
const LAKE_CONTENT = [
  [['fish:crab'], ['fish:shrimp'], ['fish:shell']],
  [['fish:brown'], ['fish:yellow'], ['fish:clown']],
  [['art:ammonite'], ['fish:legend'], ['d', '$']],
];
export const LAKE = LAKE_CONTENT.map((row, r) => row.map((items, c) => ({
  id: `lake-r${r + 1}-c${c + 1}`, row: r + 1, col: c + 1, need: LAKE_NEED[r],
  x: lakeX[c], y: lakeY[r], w: 184, h: 129, items,
})));
export const LAKE_AREA = { x: 60, y: 1830, w: 880, h: 720 };

// ---------------------------------------------------------------- Pond
export const POND = [
  ['shrimp', 'Garnele', 2], ['crab', 'Krabbe', 2], ['shell', 'Muschel', 3],
  ['yellow', 'Gelbfisch', 5], ['clown', 'Clownfisch', 5], ['brown', 'Braunfisch', 5],
  ['legend', 'Legendärer Fisch', 10],
].map(([key, name, pts], i) => ({
  key, name, pts, id: `pond-${key}`, x: 2407, y: [1208, 1300, 1392, 1475, 1559, 1648, 1738][i], s: 50,
}));

// ---------------------------------------------------------------- Museum
export const MUSEUM = [
  ['coral', 'Korallen-Figur', 2411, 1951], ['moai', 'Steinkopf', 2600, 1951],
  ['egg', 'Drachenei', 2409, 2077], ['ammonite', 'Ammonit', 2600, 2077],
].map(([key, name, x, y]) => ({ key, name, id: `mus-${key}`, x, y, s: 50 }));
export const MUSEUM_POINTS = [0, 3, 8, 15, 25];

// ---------------------------------------------------------------- Town
export const TOWN_DIE = { x: 224, y: 267, s: 110 };
export const TOWN_AREA = { x: 0, y: 0, w: 1080, h: 1820 };

export const TOWNSFOLK = [
  { key: 'lily', name: 'Lily', cost: 1, gift: 'carrot', giftY: 339, heartY: 437, heartX: [705, 828, 953] },
  { key: 'miles', name: 'Miles', cost: 1, gift: 'stone', giftY: 561, heartY: 653, heartX: [705, 828, 953] },
  { key: 'belle', name: 'Belle', cost: 1, gift: 'flower', giftY: 783, heartY: 869, heartX: [705, 828, 953] },
  { key: 'harold', name: 'Harold & Nora', cost: 2, gift: 'heart', giftY: 1005, heartY: 1091, heartX: [755, 878] },
].map((t) => ({
  ...t,
  giftId: `ts-${t.key}-gift`, giftX: 944,
  boxes: t.heartX.map((x, i) => ({ id: `ts-${t.key}-${i + 1}`, x, y: t.heartY, s: 58 })),
  area: { x: 410, y: t.giftY - 80, w: 640, h: t.heartY - t.giftY + 150 },
}));

export const SHOP = {
  buy: [
    { res: 'carrot', y: 603 }, { res: 'flower', y: 715 }, { res: 'stone', y: 819 },
  ].map((b) => ({ ...b, area: { x: 70, y: b.y - 50, w: 270, h: 100 } })),
  sell: [
    { res: 'carrot', n: 1, y: 1048 }, { res: 'flower', n: 2, y: 1147 }, { res: 'stone', n: 2, y: 1248 },
  ].map((b) => ({ ...b, area: { x: 70, y: b.y - 50, w: 270, h: 100 } })),
};

export const TOOLS = [
  { key: 'can', name: 'Gießkanne', loc: 'Farm', y: 1385, lv: ['+1 Haken auf der Farm', '+2 Haken auf der Farm'] },
  { key: 'pick', name: 'Spitzhacke', loc: 'Minen', y: 1487, lv: ['±1 auf einen Minen-Würfel', '±1 auf beide Minen-Würfel'] },
  { key: 'rod', name: 'Angel', loc: 'See', y: 1597, lv: ['+1 auf den Angel-Wurf', '+2 auf den Angel-Wurf'] },
  { key: 'sword', name: 'Schwert', loc: 'Minen', y: 1704, lv: ['Treffer ab 4', 'Treffer ab 3'] },
].map((t) => ({
  ...t,
  boxes: [{ id: `bs-${t.key}-1`, x: 595, y: t.y, s: 48 }, { id: `bs-${t.key}-2`, x: 824, y: t.y, s: 48 }],
  area: { x: 420, y: t.y - 50, w: 600, h: 100 },
}));

// ---------------------------------------------------------------- Inventar
function row(prefix, startIdx, x0, y, n, dx = 88.5) {
  return Array.from({ length: n }, (_, k) => ({ id: `${prefix}-${startIdx + k}`, x: x0 + k * dx, y, r: 38 }));
}
export const INVENTORY = {
  carrot: [...row('inv-carrot', 1, 3005, 1096, 6), ...row('inv-carrot', 7, 2917, 1184, 7)],
  flower: [...row('inv-flower', 1, 3005, 1304, 6), ...row('inv-flower', 7, 2917, 1384, 7)],
  coin: [...row('inv-coin', 1, 3005, 1515, 6), ...row('inv-coin', 7, 2917, 1608, 7)],
  stone: [1176, 1272, 1368, 1467].flatMap((y, i) => row('inv-stone', i * 4 + 1, 3642, y, 4, 89)),
  diamond: row('inv-diamond', 1, 3021, 1768, 5, 87),
  heart: row('inv-heart', 1, 3021, 1888, 5, 87),
  skull: [...row('inv-skull', 1, 3672, 1752, 3, 88), ...[1848, 1936, 2027].flatMap((y, i) => row('inv-skull', 4 + i * 4, 3586, y, 4, 88))],
};
export const INV_TOOLS = ['can', 'pick', 'rod', 'sword'].map((k, i) => ({ id: `inv-tool-${k}`, tool: k, x: 3021 + i * 87, y: 1979, r: 38 }));
// Auf dem Bogen bereits vorgedruckte Start-Kreise
export const PRINTED = ['inv-carrot-1', 'inv-flower-1', 'inv-coin-1'];

// ---------------------------------------------------------------- Wertung
export const SCORE_BOX = {
  heart: { x: 3633, y: 2303 }, diamond: { x: 3633, y: 2385 }, tool: { x: 3633, y: 2471 },
  coin: { x: 3902, y: 2303 }, skull: { x: 3902, y: 2385 }, carrot: { x: 3902, y: 2471 },
  museum: { x: 3520, y: 2593 }, pond: { x: 3520, y: 2710 }, total: { x: 3808, y: 2659 },
};

export const SCORE_CHART = [
  [0, 'Neu im Dorf', 'Du bist noch nicht richtig angekommen – vielleicht war das Stadtleben doch nicht so schlecht?'],
  [40, 'Durchatmen', 'Du genießt das einfache Leben fern der Stadt. Frische Luft füllt deine Lungen.'],
  [80, 'Landprofi', 'Du hast das einfache Leben gemeistert. Wer weiß – vielleicht wirst du eines Tages Bürgermeister.'],
  [120, 'Berufung', 'Beliebt im Dorf, Top-Ernte, volle Sammlungen: Die Stadt zu verlassen war die beste Entscheidung deines Lebens.'],
];

// Alle markierbaren Stellen (für den freien Stift-Modus)
export function allSpots() {
  const spots = [];
  CALENDAR.forEach((s) => spots.push({ ...s, kind: 'cal' }));
  GOALS.forEach((s) => spots.push({ id: s.id, x: s.x, y: s.y, r: s.r, kind: 'goal' }));
  FARM.forEach((c) => c.boxes.forEach((b) => spots.push({ ...b, kind: 'box' })));
  MINES.flat().forEach((m) => spots.push({ id: m.id, x: m.x, y: m.y, s: 100, kind: 'mine' }));
  LAKE.flat().forEach((l) => spots.push({ id: l.id, x: l.x, y: l.y, s: 110, kind: 'lake' }));
  POND.forEach((p) => spots.push({ ...p, kind: 'box' }));
  MUSEUM.forEach((m) => spots.push({ ...m, kind: 'box' }));
  TOWNSFOLK.forEach((t) => {
    t.boxes.forEach((b) => spots.push({ ...b, kind: 'box' }));
    spots.push({ id: t.giftId, x: t.giftX, y: t.giftY, s: 90, kind: 'gift' });
  });
  TOOLS.forEach((t) => t.boxes.forEach((b) => spots.push({ ...b, kind: 'box' })));
  Object.values(INVENTORY).flat().forEach((s) => spots.push({ ...s, kind: 'inv' }));
  INV_TOOLS.forEach((s) => spots.push({ ...s, kind: 'inv' }));
  return spots;
}
