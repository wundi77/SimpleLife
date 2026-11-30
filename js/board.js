// Spielbogen-Daten für "A Simple Life" (v1.3.4): klassischer Querformat-Bogen
// und Halloween-Bogen (Hochformat). Alle Koordinaten beziehen sich auf die
// Pixel eines 4000 px breiten (quer) bzw. 4000 px hohen (hoch) Renderings
// des jeweiligen Original-Bogens und wurden einmalig vermessen.
// Die Bögen selbst sind NICHT Teil dieser App – sie werden vom Nutzer geladen.
//
// Die Exporte sind "live bindings": useSheet(key) schaltet den aktiven Bogen um.

// Inhalt der Minen [Zeile][Spalte]; s = Monster, st = Stein, f = Blume,
// c = Karotte, $ = Münze, d = Diamant, Artefakte: coral, moai, egg.
// Klassik und Halloween haben identischen Inhalt (nur andere Bilder).
const MINE_CONTENT = [
  [['s', 's'], ['s', 's'], ['s'], ['s', 'st'], ['s', 'f'], ['s', 'egg']],
  [['s', 's'], ['s'], ['st'], ['c'], ['st'], ['st', 'st']],
  [['s'], ['s', 'coral'], ['st'], ['f'], ['st', 'st'], ['st', 'st']],
  [['s'], ['st'], ['st'], ['$', '$'], ['moai'], ['c', 'c']],
  [['s', '$'], ['f', 'st'], ['f', '$'], ['f', 'f'], ['d'], ['$', '$']],
  [['c'], ['f'], ['$', 'c'], ['$', '$'], ['d'], ['d', 'd']],
];
const LAKE_NEED = [3, 5, 6];
const LAKE_CONTENT = [
  [['fish:crab'], ['fish:shrimp'], ['fish:shell']],
  [['fish:brown'], ['fish:yellow'], ['fish:clown']],
  [['art:ammonite'], ['fish:legend'], ['d', '$']],
];
const FISH_PTS = { shrimp: 2, crab: 2, shell: 3, yellow: 5, clown: 5, brown: 5, legend: 10 };

const TOOL_DEFS = [
  { key: 'can', name: 'Gießkanne', loc: 'Farm', lv: ['+1 Haken auf der Farm', '+2 Haken auf der Farm'] },
  { key: 'pick', name: 'Spitzhacke', loc: 'Minen', lv: ['±1 auf einen Minen-Würfel', '±1 auf beide Minen-Würfel'] },
  { key: 'rod', name: 'Angel', loc: 'See', lv: ['+1 auf den Angel-Wurf', '+2 auf den Angel-Wurf'] },
  { key: 'sword', name: 'Schwert', loc: 'Minen', lv: ['Treffer ab 4', 'Treffer ab 3'] },
];

function row(prefix, startIdx, x0, y, n, dx) {
  return Array.from({ length: n }, (_, k) => ({ id: `${prefix}-${startIdx + k}`, x: Math.round(x0 + k * dx), y, r: 38 }));
}

// ================================================================ Klassik
const CLASSIC = {
  key: 'classic',
  title: 'Klassisch',
  subtitle: 'Original-Bogen, Querformat',
  file: 'A Simple Life Landscape Sheets - v1.3.4.pdf',
  W: 4000, H: 2831,
  orientation: 'landscape',
  res: {
    carrot: { name: 'Karotte', plural: 'Karotten', icon: '🥕' },
    flower: { name: 'Blume', plural: 'Blumen', icon: '🌼' },
    skull: { name: 'Monster', plural: 'Monster', icon: '💀' },
  },
  goals: [
    ['Alle Karotten & Blumen ernten', 'Ernte komplett'],
    ['Alle Dorfbewohner befreunden', 'Alle Freunde'],
    ['Alle Werkzeuge voll aufrüsten', 'Alle Werkzeuge'],
    ['Den legendären Fisch fangen', 'Legendärer Fisch'],
    ['5 Monster besiegen', '5 Monster'],
    ['Alle Artefakte sammeln', 'Alle Artefakte'],
  ],
  calX: [3190, 3293, 3395, 3498, 3600], calY: [520, 640],
  goalX: 2920, goalY: [2250, 2336, 2422, 2508, 2594, 2680],
  farmX: [1540, 1664, 1789, 1913, 2037, 2162, 2285, 2407, 2530, 2653],
  farmY: { 1: 757, 2: 634, 3: 508 }, farmDieY: 878, farmCol: { y: 440, h: 490 },
  farmArea: { x: 1440, y: 360, w: 1370, h: 640 },
  mineX: [1467, 1592, 1716, 1840, 1965, 2090],
  mineY: [1389, 1517, 1646, 1775, 1905, 2035],
  mineColDieY: 1262, mineRowDieX: 1330,
  minesArea: { x: 1250, y: 1090, w: 1010, h: 1130 },
  lakeX: [411, 596, 782], lakeY: [2173, 2302, 2431], lakeCell: { w: 184, h: 129 },
  lakeArea: { x: 60, y: 1830, w: 880, h: 720 },
  pond: [
    ['shrimp', 'Garnele'], ['crab', 'Krabbe'], ['shell', 'Muschel'],
    ['yellow', 'Gelbfisch'], ['clown', 'Clownfisch'], ['brown', 'Braunfisch'],
    ['legend', 'Legendärer Fisch'],
  ],
  pondX: 2407, pondY: [1208, 1300, 1392, 1475, 1559, 1648, 1738],
  museum: [
    ['coral', 'Korallen-Figur', 2411, 1951], ['moai', 'Steinkopf', 2600, 1951],
    ['egg', 'Drachenei', 2409, 2077], ['ammonite', 'Ammonit', 2600, 2077],
  ],
  townDie: { x: 224, y: 267 },
  townArea: { x: 0, y: 0, w: 1080, h: 1820 },
  townsfolk: [
    { key: 'lily', name: 'Lily', cost: 1, gift: 'carrot', giftY: 339, heartY: 437, heartX: [705, 828, 953] },
    { key: 'miles', name: 'Miles', cost: 1, gift: 'stone', giftY: 561, heartY: 653, heartX: [705, 828, 953] },
    { key: 'belle', name: 'Belle', cost: 1, gift: 'flower', giftY: 783, heartY: 869, heartX: [705, 828, 953] },
    { key: 'harold', name: 'Harold & Nora', cost: 2, gift: 'heart', giftY: 1005, heartY: 1091, heartX: [755, 878] },
  ],
  giftX: 944, folkArea: { x: 410, w: 640 },
  shopBuyY: [603, 715, 819], shopSellY: [1048, 1147, 1248], shopArea: { x: 70, w: 270 },
  toolY: [1385, 1487, 1597, 1704], toolBoxX: [595, 824], toolArea: { x: 420, w: 600 },
  inventory: {
    carrot: [...row('inv-carrot', 1, 3005, 1096, 6, 88.5), ...row('inv-carrot', 7, 2917, 1184, 7, 88.5)],
    flower: [...row('inv-flower', 1, 3005, 1304, 6, 88.5), ...row('inv-flower', 7, 2917, 1384, 7, 88.5)],
    coin: [...row('inv-coin', 1, 3005, 1515, 6, 88.5), ...row('inv-coin', 7, 2917, 1608, 7, 88.5)],
    stone: [1176, 1272, 1368, 1467].flatMap((y, i) => row('inv-stone', i * 4 + 1, 3642, y, 4, 89)),
    diamond: row('inv-diamond', 1, 3021, 1768, 5, 87),
    heart: row('inv-heart', 1, 3021, 1888, 5, 87),
    skull: [...row('inv-skull', 1, 3672, 1752, 3, 88), ...[1848, 1936, 2027].flatMap((y, i) => row('inv-skull', 4 + i * 4, 3586, y, 4, 88))],
  },
  invTools: { x: 3021, y: 1979, dx: 87 },
  score: {
    heart: { x: 3633, y: 2303 }, diamond: { x: 3633, y: 2385 }, tool: { x: 3633, y: 2471 },
    coin: { x: 3902, y: 2303 }, skull: { x: 3902, y: 2385 }, carrot: { x: 3902, y: 2471 },
    museum: { x: 3520, y: 2593 }, pond: { x: 3520, y: 2710 }, total: { x: 3808, y: 2659 },
  },
  festival: null,
};

// ================================================================ Halloween
const HALLOWEEN = {
  key: 'halloween',
  title: 'Halloween',
  subtitle: 'Hochformat · mit Kürbisfest',
  file: 'A Simple Life - v1.3.4 - Halloween_Sheet.pdf',
  W: 2827, H: 4000,
  orientation: 'portrait',
  res: {
    carrot: { name: 'Kürbis', plural: 'Kürbisse', icon: '🎃' },
    flower: { name: 'Bonbon', plural: 'Bonbons', icon: '🍬' },
    skull: { name: 'Geist', plural: 'Geister', icon: '👻' },
  },
  goals: [
    ['Alle Kürbisse & Bonbons ernten', 'Ernte komplett'],
    ['Alle Dorfbewohner befreunden', 'Alle Freunde'],
    ['Alle Werkzeuge voll aufrüsten', 'Alle Werkzeuge'],
    ['Das Tentakelmonster angeln', 'Tentakelmonster'],
    ['5 Geister besiegen', '5 Geister'],
    ['Alle Artefakte sammeln', 'Alle Artefakte'],
  ],
  calX: [2238, 2340, 2442, 2543, 2645], calY: [220, 347],
  goalX: 1637, goalY: [82, 170, 258, 346, 434, 525],
  farmX: [1527, 1658, 1783, 1909, 2034, 2164, 2287, 2410, 2537, 2660],
  farmY: { 1: 1374, 2: 1248, 3: 1117 }, farmDieY: 1502, farmCol: { y: 1060, h: 380 },
  farmArea: { x: 1450, y: 1030, w: 1300, h: 540 },
  mineX: [1461, 1586, 1712, 1838, 1963, 2089],
  mineY: [2010, 2140, 2270, 2401, 2531, 2664],
  mineColDieY: 1896, mineRowDieX: 1344,
  minesArea: { x: 1290, y: 1820, w: 900, h: 940 },
  lakeX: [395, 582, 775], lakeY: [2802, 2932, 3062], lakeCell: { w: 184, h: 126 },
  lakeArea: { x: 60, y: 2480, w: 880, h: 720 },
  pond: [
    ['shrimp', 'Fischskelett'], ['crab', 'Alter Stiefel'], ['shell', 'Blobfisch'],
    ['brown', 'Seestern'], ['yellow', 'Schwamm'], ['clown', 'Anglerfisch'],
    ['legend', 'Tentakelmonster'],
  ],
  pondX: 2410, pondY: [1827, 1926, 2013, 2101, 2182, 2261, 2363],
  museum: [
    ['coral', 'Eule', 2413, 2577], ['moai', 'Schwarze Katze', 2604, 2577],
    ['egg', 'Fledermaus', 2411, 2704], ['ammonite', 'Schattengeist', 2604, 2704],
  ],
  townDie: { x: 192, y: 883 },
  townArea: { x: 0, y: 600, w: 1060, h: 1850 },
  townsfolk: [
    { key: 'lily', name: 'Lily', cost: 1, gift: 'carrot', giftY: 950, heartY: 1050, heartX: [683, 807, 932] },
    { key: 'miles', name: 'Miles', cost: 1, gift: 'stone', giftY: 1171, heartY: 1270, heartX: [683, 807, 932] },
    { key: 'belle', name: 'Belle', cost: 1, gift: 'flower', giftY: 1391, heartY: 1491, heartX: [683, 807, 932] },
    { key: 'harold', name: 'Harold & Nora', cost: 2, gift: 'heart', giftY: 1610, heartY: 1711, heartX: [730, 855] },
  ],
  giftX: 948, folkArea: { x: 380, w: 660 },
  shopBuyY: [1236, 1336, 1441], shopSellY: [1669, 1769, 1876], shopArea: { x: 55, w: 280 },
  toolY: [2006, 2109, 2220, 2328], toolBoxX: [581, 811], toolArea: { x: 400, w: 600 },
  inventory: {
    carrot: row('inv-carrot', 1, 208, 3503, 13, 89.25),
    flower: row('inv-flower', 1, 208, 3608, 13, 89.25),
    stone: [...row('inv-stone', 1, 208, 3709, 13, 89.25), ...row('inv-stone', 14, 119, 3800, 3, 89.25)],
    coin: row('inv-coin', 1, 208, 3901, 13, 89.25),
    diamond: row('inv-diamond', 1, 1571, 3498, 5, 89.25),
    heart: row('inv-heart', 1, 1571, 3597, 5, 89.25),
    skull: [...row('inv-skull', 1, 1529, 3798, 7, 89), ...row('inv-skull', 8, 1440, 3890, 8, 89)],
  },
  invTools: { x: 1572, y: 3698, dx: 89.25 },
  score: {
    heart: { x: 2409, y: 3488 }, diamond: { x: 2409, y: 3574 }, tool: { x: 2409, y: 3659 },
    coin: { x: 2681, y: 3488 }, skull: { x: 2681, y: 3574 }, carrot: { x: 2681, y: 3659 },
    museum: { x: 2303, y: 3783 }, pond: { x: 2303, y: 3899 }, total: { x: 2640, y: 3850 },
  },
  // Kürbisfest (Festival-Probe aus der Halloween-Regel-PDF)
  festival: {
    day: 6,
    name: 'Kürbisfest',
    task: 'Lass einen Riesenkürbis wachsen!',
    text: 'Für jedes Feld, das du abhaken willst, streichst du 1 Kürbis aus deinem Inventar. '
      + 'Hakst du alle 5 Felder ab, bekommst du sofort 1 Kürbis zurück. Bei der Wertung zählt jeder Haken 2 Punkte.',
    boxes: 5,
    pointsEach: 2,
  },
};

export const SHEETS = { classic: CLASSIC, halloween: HALLOWEEN };

// ================================================================ aktive Daten
export let SHEET_KEY = 'classic';
export let SHEET = CLASSIC;
export let SHEET_W = 4000;
export let SHEET_H = 2831;
export let RES;
export let CALENDAR;
export let GOALS;
export let FARM;
export let FARM_AREA;
export let FARM_COL;
export let MINES;
export let MINE_COL_DIE;
export let MINE_ROW_DIE;
export let MINES_AREA;
export let LAKE;
export let LAKE_AREA;
export let POND;
export let MUSEUM;
export let TOWN_DIE;
export let TOWN_AREA;
export let TOWNSFOLK;
export let SHOP;
export let TOOLS;
export let INVENTORY;
export let INV_TOOLS;
export let PRINTED;
export let SCORE_BOX;
export let FESTIVAL;
export const MUSEUM_POINTS = [0, 3, 8, 15, 25];

export function useSheet(key) {
  const d = SHEETS[key] || CLASSIC;
  SHEET_KEY = d.key;
  SHEET = d;
  SHEET_W = d.W;
  SHEET_H = d.H;
  RES = {
    carrot: d.res.carrot,
    flower: d.res.flower,
    stone: { name: 'Stein', plural: 'Steine', icon: '🪨' },
    coin: { name: 'Münze', plural: 'Münzen', icon: '🪙' },
    diamond: { name: 'Diamant', plural: 'Diamanten', icon: '💎' },
    heart: { name: 'Herz', plural: 'Herzen', icon: '❤️' },
    skull: d.res.skull,
  };
  CALENDAR = Array.from({ length: 10 }, (_, i) => ({
    id: `cal-${i + 1}`, x: d.calX[i % 5], y: d.calY[i < 5 ? 0 : 1], r: 42,
  }));
  GOALS = d.goals.map(([title, short], i) => ({
    n: i + 1, title, short, id: `goal-${i + 1}`, x: d.goalX, y: d.goalY[i], r: 34,
  }));
  FARM = d.farmX.map((x, i) => ({
    col: i + 1,
    value: (i % 5) + 1,
    crop: i < 5 ? 'carrot' : 'flower',
    x,
    dieY: d.farmDieY,
    boxes: [1, 2, 3].map((r) => ({ id: `farm-c${i + 1}-r${r}`, x, y: d.farmY[r], s: 84 })),
  }));
  FARM_AREA = d.farmArea;
  FARM_COL = d.farmCol;
  MINES = MINE_CONTENT.map((r0, r) => r0.map((items, c) => ({
    id: `mine-r${r + 1}-c${c + 1}`, row: r + 1, col: c + 1,
    x: d.mineX[c], y: d.mineY[r], w: 124, h: 129, items,
  })));
  MINE_COL_DIE = d.mineX.map((x) => ({ x, y: d.mineColDieY }));
  MINE_ROW_DIE = d.mineY.map((y) => ({ x: d.mineRowDieX, y }));
  MINES_AREA = d.minesArea;
  LAKE = LAKE_CONTENT.map((r0, r) => r0.map((items, c) => ({
    id: `lake-r${r + 1}-c${c + 1}`, row: r + 1, col: c + 1, need: LAKE_NEED[r],
    x: d.lakeX[c], y: d.lakeY[r], w: d.lakeCell.w, h: d.lakeCell.h, items,
  })));
  LAKE_AREA = d.lakeArea;
  POND = d.pond.map(([key, name], i) => ({
    key, name, pts: FISH_PTS[key], id: `pond-${key}`, x: d.pondX, y: d.pondY[i], s: 50,
  }));
  MUSEUM = d.museum.map(([key, name, x, y]) => ({ key, name, id: `mus-${key}`, x, y, s: 50 }));
  TOWN_DIE = { ...d.townDie, s: 110 };
  TOWN_AREA = d.townArea;
  TOWNSFOLK = d.townsfolk.map((t) => ({
    ...t,
    giftId: `ts-${t.key}-gift`, giftX: d.giftX,
    boxes: t.heartX.map((x, i) => ({ id: `ts-${t.key}-${i + 1}`, x, y: t.heartY, s: 58 })),
    area: { x: d.folkArea.x, y: t.giftY - 80, w: d.folkArea.w, h: t.heartY - t.giftY + 150 },
  }));
  const sa = d.shopArea;
  SHOP = {
    buy: ['carrot', 'flower', 'stone'].map((res, i) => ({ res, y: d.shopBuyY[i], area: { x: sa.x, y: d.shopBuyY[i] - 50, w: sa.w, h: 100 } })),
    sell: [['carrot', 1], ['flower', 2], ['stone', 2]].map(([res, n], i) => ({ res, n, y: d.shopSellY[i], area: { x: sa.x, y: d.shopSellY[i] - 50, w: sa.w, h: 100 } })),
  };
  TOOLS = TOOL_DEFS.map((t, i) => ({
    ...t,
    y: d.toolY[i],
    boxes: [{ id: `bs-${t.key}-1`, x: d.toolBoxX[0], y: d.toolY[i], s: 48 }, { id: `bs-${t.key}-2`, x: d.toolBoxX[1], y: d.toolY[i], s: 48 }],
    area: { x: d.toolArea.x, y: d.toolY[i] - 50, w: d.toolArea.w, h: 100 },
  }));
  INVENTORY = d.inventory;
  INV_TOOLS = ['can', 'pick', 'rod', 'sword'].map((k, i) => ({
    id: `inv-tool-${k}`, tool: k, x: Math.round(d.invTools.x + i * d.invTools.dx), y: d.invTools.y, r: 38,
  }));
  PRINTED = ['inv-carrot-1', 'inv-flower-1', 'inv-coin-1'];
  SCORE_BOX = d.score;
  FESTIVAL = d.festival;
}
useSheet('classic');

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
