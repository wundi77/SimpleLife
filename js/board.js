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
    carrot: [...row('inv-carrot', 1, 3007, 1093, 6, 88.4), ...row('inv-carrot', 7, 2918, 1185, 7, 88.6)],
    flower: [...row('inv-flower', 1, 3006, 1310, 6, 88.2), ...row('inv-flower', 7, 2919, 1401, 7, 88.2)],
    coin: [...row('inv-coin', 1, 3007, 1517, 6, 88), ...row('inv-coin', 7, 2920, 1609, 7, 88.3)],
    stone: [1178, 1276, 1372, 1468].flatMap((y, i) => row('inv-stone', i * 4 + 1, 3640, y, 4, 88.5)),
    diamond: row('inv-diamond', 1, 3018, 1788, 5, 88.25),
    heart: row('inv-heart', 1, 3018, 1894, 5, 88.5),
    skull: [...row('inv-skull', 1, 3679, 1765, 3, 88.5), ...[1856, 1948, 2044].flatMap((y, i) => row('inv-skull', 4 + i * 4, 3592, y, 4, 88.3))],
  },
  invTools: { x: 3017, y: 2001, dx: 88.67 },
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
    { key: 'lily', name: 'Lily', cost: 1, gift: 'carrot', giftY: 950, heartY: 1050, heartX: [692, 816, 941] },
    { key: 'miles', name: 'Miles', cost: 1, gift: 'stone', giftY: 1171, heartY: 1270, heartX: [692, 816, 941] },
    { key: 'belle', name: 'Belle', cost: 1, gift: 'flower', giftY: 1391, heartY: 1491, heartX: [692, 816, 941] },
    { key: 'harold', name: 'Harold & Nora', cost: 2, gift: 'heart', giftY: 1610, heartY: 1711, heartX: [739, 864] },
  ],
  giftX: 948, folkArea: { x: 380, w: 660 },
  shopBuyY: [1236, 1336, 1441], shopSellY: [1669, 1769, 1876], shopArea: { x: 55, w: 280 },
  toolY: [2006, 2109, 2220, 2328], toolBoxX: [581, 811], toolArea: { x: 400, w: 600 },
  inventory: {
    carrot: row('inv-carrot', 1, 206, 3500, 13, 89.6),
    flower: row('inv-flower', 1, 206, 3606, 13, 89.25),
    stone: [...row('inv-stone', 1, 207, 3709, 13, 89.1), ...row('inv-stone', 14, 119, 3799, 3, 89)],
    coin: row('inv-coin', 1, 206, 3900, 13, 89.25),
    diamond: row('inv-diamond', 1, 1570, 3500, 5, 89),
    heart: row('inv-heart', 1, 1570, 3599, 5, 89),
    skull: [...row('inv-skull', 1, 1557, 3795, 7, 89), ...row('inv-skull', 8, 1468, 3886, 8, 89)],
  },
  invTools: { x: 1570, y: 3692, dx: 89 },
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


// ================================================================ Winter
// Eigener Aufbau: Bäume statt Felder, Saloon + Residenz, Kamin, Pocket Mine,
// 4 See-Spalten, 12 Teich-Fische, 2 Museen, getrennte Feldfrucht-/Blumensorten.
// Kürzel: c/t/n = Karotte/Tomate/Mais, fs/fm/ff = Frühlings-/Sommer-/Herbstblume,
// st = Stein, $ = Münze, d = Diamant, g = Edelstein, w = Holz, s = Monster.
const W_MINES = [
  [['s', 'art:rock'], ['s', 'w'], ['s', 'd'], ['ff', 'fm'], ['st', 'n'], ['fm', 't']],
  [['s', 'g'], ['s', 'art:scroll'], ['st', 'st'], ['g', 'ff'], ['st', 'c'], ['st', '$']],
  [['s', 'fm'], ['ff', 't'], ['s', 'art:conch'], ['fm', 'fs'], ['d', 'c'], ['n', '$']],
  [['n', 'st'], ['c', 'fm'], ['g', 'fs'], ['s', 'art:star'], ['st', 'st'], ['t', 'c', 'n']],
  [['fs', '$'], ['st', '$'], ['$', 't'], ['ff', '$'], ['s', 'art:tablet'], ['d', '$']],
  [['ff', 'n'], ['d', 'w'], ['fm', 't'], ['fs', 'ff'], ['st', 'g'], ['s', 'art:pot']],
];
const W_LAKE = [
  [['fish:teal'], ['fish:lobster'], ['fish:puffer'], ['fish:red']],
  [['fish:sword'], ['fish:turtle'], ['fish:blue'], ['fish:koi']],
  [['fish:jelly'], ['art:helmet'], ['art:key'], ['fish:octopus']],
];
const W_POND = [
  // [key, Name, Punkte, Spalte, Zeile]
  ['snail', 'Schneckenfisch', 1, 0, 0], ['lobster', 'Hummer', 2, 0, 1], ['teal', 'Türkisfisch', 3, 0, 2],
  ['blue', 'Blaufisch', 4, 0, 3], ['sword', 'Schwertfisch', 5, 0, 4], ['jelly', 'Qualle', 10, 0, 5],
  ['cucumber', 'Seegurke', 1, 1, 0], ['puffer', 'Kugelfisch', 2, 1, 1], ['red', 'Rotfisch', 3, 1, 2],
  ['turtle', 'Schildkröte', 4, 1, 3], ['koi', 'Koi', 5, 1, 4], ['octopus', 'Oktopus', 10, 1, 5],
];
function grid(prefix, xs, ys, start = 1) {
  const out = [];
  ys.forEach((y) => xs.forEach((x) => out.push({ id: `${prefix}-${start + out.length}`, x, y, r: 38 })));
  return out;
}
const W_ROWS = [3443, 3526, 3609, 3692, 3776, 3860];
const W_CROPX = [411, 494, 576];
const W_FLOWX = [727, 808, 888];
const W_SPECX = [1675, 1762, 1850, 1936, 2024, 2108];
const WINTER = {
  key: 'winter',
  engine: 'winter',
  title: 'Winter',
  subtitle: 'Hochformat · eigene Regeln · mit Winterfest',
  file: 'A Simple Life Winter Sheet.pdf',
  W: 2831, H: 4000,
  orientation: 'portrait',
  res: {
    carrot: { name: 'Karotte', plural: 'Karotten', icon: '🥕' },
    flower: { name: 'Blume', plural: 'Blumen', icon: '🌼' },
    skull: { name: 'Monster', plural: 'Monster', icon: '💀' },
  },
  goals: [
    ['Je 3 Karotten, Tomaten und Mais erhalten', '3 je Feldfrucht'],
    ['Alle Herzen der Dorfbewohner', 'Alle Freunde'],
    ['Am Spielende 10 Münzen besitzen', '10 Münzen am Ende'],
    ['9 beliebige Fische fangen', '9 Fische'],
    ['12 Holz erhalten', '12 Holz'],
    ['5 beliebige Artefakte sammeln', '5 Artefakte'],
  ],
  calX: [2232, 2333, 2433, 2534, 2634], calY: [250, 371],
  goalX: 1650, goalY: [115, 201, 288, 374, 460, 544],
  townDie: { x: 278, y: 925 },
  townArea: { x: 100, y: 760, w: 1160, h: 1690 },
  mineX: [1442, 1564, 1688, 1810, 1935, 2053],
  mineY: [1817, 1945, 2069, 2195, 2319, 2443],
  mineColDieY: 1708, mineRowDieX: 1332,
  minesArea: { x: 1277, y: 1662, w: 860, h: 870 },
  lakeX: [409, 582, 746, 929], lakeY: [2820, 2939, 3070], lakeCell: { w: 170, h: 125 },
  lakeArea: { x: 120, y: 2600, w: 1100, h: 570 },
  pondX: [2267, 2550], pondY: [1766, 1867, 1960, 2058, 2157, 2252],
  museum: [
    ['conch', 'Muschelhorn', 2418, 2473, 1], ['key', 'Alter Schlüssel', 2605, 2473, 1],
    ['tablet', 'Steintafel', 2418, 2610, 1], ['rock', 'Kupfererz', 2605, 2610, 1],
    ['helmet', 'Helm', 2418, 2871, 2], ['scroll', 'Schriftrolle', 2605, 2871, 2],
    ['pot', 'Tontopf', 2418, 2990, 2], ['star', 'Sternblume', 2605, 2990, 2],
  ],
  toolY: [2179, 2280, 2380], toolBoxX: [643, 858], toolArea: { x: 465, w: 600 },
  inventory: {
    wood: grid('inv-wood', [158, 244], W_ROWS),
    carrot: grid('inv-carrot', W_CROPX, W_ROWS.slice(0, 2)),
    tomato: grid('inv-tomato', W_CROPX, W_ROWS.slice(2, 4)),
    corn: grid('inv-corn', W_CROPX, W_ROWS.slice(4, 6)),
    fspring: grid('inv-fspring', W_FLOWX, W_ROWS.slice(0, 2)),
    fsummer: grid('inv-fsummer', W_FLOWX, W_ROWS.slice(2, 4)),
    ffall: grid('inv-ffall', W_FLOWX, W_ROWS.slice(4, 6)),
    stone: grid('inv-stone', [1051, 1132], W_ROWS),
    coin: grid('inv-coin', [1284, 1368, 1450, 1531], W_ROWS),
    diamond: grid('inv-diamond', W_SPECX.slice(0, 5), [W_ROWS[0]]),
    gem: grid('inv-gem', W_SPECX.slice(0, 5), [W_ROWS[1]]),
    heart: grid('inv-heart', W_SPECX, [W_ROWS[2]]),
    skull: grid('inv-skull', [1675, 1758, 1840, 1919, 2001, 2085], W_ROWS.slice(4, 6)),
  },
  invToolsW: [['pick', 1675], ['rod', 1760], ['sword', 1848]],
  score: {
    gems: { x: 2398, y: 3447 }, heart: { x: 2398, y: 3529 }, tool: { x: 2398, y: 3615 },
    skull: { x: 2665, y: 3447 }, coin: { x: 2665, y: 3529 }, crop: { x: 2665, y: 3615 },
    museum: { x: 2298, y: 3734 }, pond: { x: 2298, y: 3847 }, total: { x: 2572, y: 3798 },
  },
  festival: { day: 6, name: 'Winterfest', kind: 'gift', text: 'Wichteln: Zu Spielbeginn wird dein Wichtel ausgewürfelt. An Tag 6 streichst du das Wunsch-Symbol deines Wichtels (aus Inventar, Museum oder Teich). Dann würfelst du deinen Schenker aus und erhältst sein Geschenk.' },
  win: {
    trees: [2055, 2247, 2439, 2630].map((x, i) => ({
      i: i + 1, x,
      a: { id: `tree-${i + 1}-a`, x, y: 1074, s: 100 },
      b: { id: `tree-${i + 1}-b`, x, y: 1193, s: 100 },
    })),
    farmArea: { x: 1910, y: 880, w: 860, h: 520 },
    fire: { x: 1663, y: 919 },
    saloon: [
      { key: 'eldon', name: 'Eldon', gift: 'wood', heartX: [566, 679], giftX: 717 },
      { key: 'lily', name: 'Lily', gift: 'carrot', heartX: [876, 986], giftX: 1013 },
      { key: 'miles', name: 'Miles', gift: 'stone', heartX: [1177, 1287], giftX: 1311 },
    ].map((t) => ({
      ...t, giftId: `ts-${t.key}-gift`, giftY: 1074,
      boxes: t.heartX.map((x, i) => ({ id: `ts-${t.key}-${i + 1}`, x, y: 1160, s: 58 })),
    })),
    saloonArea: { x: 447, y: 840, w: 950, h: 375 },
    residence: [
      { key: 'nora', name: 'Nora', wants: 'fsummer', gift: 'tomato', giftY: 1357, heartY: 1476 },
      { key: 'harold', name: 'Harold', wants: 'ffall', gift: 'corn', giftY: 1582, heartY: 1686 },
      { key: 'belle', name: 'Belle', wants: 'fspring', gift: 'anyflower', giftY: 1796, heartY: 1906 },
    ].map((t) => ({
      ...t, giftId: `ts-${t.key}-gift`, giftX: 986,
      boxes: [789, 904, 1031].map((x, i) => ({ id: `ts-${t.key}-${i + 1}`, x, y: t.heartY, s: 58 })),
      area: { x: 447, y: t.giftY - 75, w: 650, h: t.heartY - t.giftY + 135 },
    })),
    shop: {
      buy: [['crop', 1248], ['flower', 1330], ['stone', 1417], ['wood', 1494]],
      sell: [['crop', 1686, 1], ['wood', 1774, 1], ['flower', 1869, 1], ['stone', 1942, 2], ['fish', 2024, 1], ['art', 2103, 1]],
      x: 110, w: 300,
    },
    pocket: {
      items: ['fs', 'c', 'st', '$', 'w', 'g'],
      x: [1350, 1487, 1633, 1776, 1916, 2057], y: 2898, dieY: 2824,
      area: { x: 1277, y: 2770, w: 870, h: 185 },
    },
    chest: [['fish:snail', 2678], ['fish:cucumber', 2784], ['anyflower', 2890], ['st', 2997], ['w', 3098]]
      .map(([item, y], i) => ({ id: `chest-${i + 1}`, item, x: 1135, y, r: 44 })),
  },
};

// ================================================================ Duell (2-Player Competitive)
// Klassische Regeln, Hochformat. Kalender mit 3 Feldern je Tag (gemeinsame
// Würfel), Ziele mit „1st“-Kästchen, Wertungsfeld „Goals“.
const DUEL = {
  key: 'duel',
  duel: true,
  title: 'Duell',
  subtitle: 'Hochformat · 2 Spieler auf 2 Geräten',
  file: 'A Simple Life v1.3.4 - Competetive Sheet.pdf',
  W: 2831, H: 4000,
  orientation: 'portrait',
  res: CLASSIC.res,
  goals: CLASSIC.goals,
  duelCal: { x: [2068, 2169, 2271, 2505, 2607, 2709], y: [150, 242, 333, 425, 516] },
  goalX: 1307, goalY: [108, 195, 282, 370, 457, 545],
  firstX: 1380, firstY: [113, 200, 287, 375, 462, 550],
  farmX: [1530, 1659, 1783, 1907, 2032, 2160, 2282, 2404, 2529, 2651],
  farmY: { 1: 1397, 2: 1273, 3: 1149 }, farmDieY: 1525, farmCol: { y: 1090, h: 380 },
  farmArea: { x: 1450, y: 1050, w: 1300, h: 540 },
  mineX: [1464, 1588, 1712, 1836, 1961, 2085],
  mineY: [2025, 2155, 2284, 2413, 2542, 2672],
  mineColDieY: 1919, mineRowDieX: 1350,
  minesArea: { x: 1290, y: 1830, w: 900, h: 940 },
  lakeX: [408, 593, 783], lakeY: [2810, 2940, 3069], lakeCell: { w: 184, h: 129 },
  lakeArea: { x: 60, y: 2470, w: 880, h: 740 },
  pond: CLASSIC.pond,
  pondX: 2403, pondY: [1845, 1944, 2029, 2117, 2198, 2275, 2376],
  museum: [
    ['coral', 'Korallen-Figur', 2407, 2589], ['moai', 'Steinkopf', 2596, 2589],
    ['egg', 'Drachenei', 2405, 2714], ['ammonite', 'Ammonit', 2596, 2714],
  ],
  townDie: { x: 222, y: 895 },
  townArea: { x: 0, y: 730, w: 1080, h: 1700 },
  townsfolk: [
    { key: 'lily', name: 'Lily', cost: 1, gift: 'carrot', giftY: 980, heartY: 1077, heartX: [693, 817, 941] },
    { key: 'miles', name: 'Miles', cost: 1, gift: 'stone', giftY: 1197, heartY: 1294, heartX: [693, 817, 941] },
    { key: 'belle', name: 'Belle', cost: 1, gift: 'flower', giftY: 1413, heartY: 1513, heartX: [693, 817, 941] },
    { key: 'harold', name: 'Harold & Nora', cost: 2, gift: 'heart', giftY: 1630, heartY: 1731, heartX: [741, 864] },
  ],
  giftX: 942, folkArea: { x: 400, w: 650 },
  shopBuyY: [1250, 1355, 1465], shopSellY: [1685, 1785, 1890], shopArea: { x: 95, w: 250 },
  toolY: [2023, 2125, 2235, 2342], toolBoxX: [593, 820], toolArea: { x: 420, w: 600 },
  inventory: {
    carrot: row('inv-carrot', 1, 222, 3502, 13, 89),
    flower: row('inv-flower', 1, 221, 3607, 13, 88.4),
    stone: [...row('inv-stone', 1, 224, 3709, 13, 88.2), ...row('inv-stone', 14, 136, 3798, 3, 88)],
    coin: row('inv-coin', 1, 221, 3899, 13, 88.4),
    diamond: row('inv-diamond', 1, 1573, 3502, 5, 88.25),
    heart: row('inv-heart', 1, 1572, 3601, 5, 88.3),
    skull: [...row('inv-skull', 1, 1561, 3793, 7, 88.2), ...row('inv-skull', 8, 1472, 3884, 8, 88.3)],
  },
  invTools: { x: 1572, y: 3692, dx: 88.4 },
  score: {
    heart: { x: 2404, y: 3490 }, diamond: { x: 2404, y: 3575 }, tool: { x: 2404, y: 3660 },
    coin: { x: 2672, y: 3490 }, skull: { x: 2672, y: 3575 }, carrot: { x: 2672, y: 3660 },
    museum: { x: 2292, y: 3782 }, pond: { x: 2292, y: 3897 }, goals: { x: 2430, y: 3897 }, total: { x: 2635, y: 3850 },
  },
  festival: null,
};

export const SHEETS = { classic: CLASSIC, halloween: HALLOWEEN, winter: WINTER, duel: DUEL };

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
export let WIN = null; // Winter-spezifische Orte (sonst null)
export let IS_DUEL = false; // Duell-Bogen aktiv?
export let FIRSTS = []; // Duell: „1st“-Kästchen je Ziel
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
  if (d.engine === 'winter') { useWinter(d); return; }
  WIN = null;
  IS_DUEL = !!d.duel;
  if (IS_DUEL) {
    // je Tag 3 Felder für die gemeinsamen Würfel: cal-<Tag>-<1..3>
    const c = d.duelCal;
    CALENDAR = [];
    for (let day = 1; day <= 10; day++) {
      for (let k = 0; k < 3; k++) {
        CALENDAR.push({ id: `cal-${day}-${k + 1}`, day, k: k + 1, x: c.x[(day > 5 ? 3 : 0) + k], y: c.y[(day - 1) % 5], r: 40 });
      }
    }
    FIRSTS = d.goals.map((_, i) => ({ id: `first-${i + 1}`, n: i + 1, x: d.firstX, y: d.firstY[i], s: 44 }));
  } else {
    CALENDAR = Array.from({ length: 10 }, (_, i) => ({
      id: `cal-${i + 1}`, x: d.calX[i % 5], y: d.calY[i < 5 ? 0 : 1], r: 42,
    }));
    FIRSTS = [];
  }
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

const W_TOOL_DEFS = [
  { key: 'pick', name: 'Spitzhacke', loc: 'Minen', lv: ['±1 auf einen Minen-Würfel', '±1 auf beide Minen-Würfel'] },
  { key: 'rod', name: 'Angel', loc: 'See', lv: ['+1 auf den Angel-Wurf', '+2 auf den Angel-Wurf'] },
  { key: 'sword', name: 'Schwert', loc: 'Minen', lv: ['Treffer ab 4', 'Treffer ab 3'] },
];
function useWinter(d) {
  IS_DUEL = false;
  FIRSTS = [];
  RES = {
    wood: { name: 'Holz', plural: 'Holz', icon: '🪵' },
    carrot: { name: 'Karotte', plural: 'Karotten', icon: '🥕' },
    tomato: { name: 'Tomate', plural: 'Tomaten', icon: '🍅' },
    corn: { name: 'Mais', plural: 'Mais', icon: '🌽' },
    fspring: { name: 'Frühlingsblume', plural: 'Frühlingsblumen', icon: '🌼' },
    fsummer: { name: 'Sommerblume', plural: 'Sommerblumen', icon: '🍀' },
    ffall: { name: 'Herbstblume', plural: 'Herbstblumen', icon: '🪻' },
    flower: { name: 'Blume', plural: 'Blumen', icon: '🌼' },
    stone: { name: 'Stein', plural: 'Steine', icon: '🪨' },
    coin: { name: 'Münze', plural: 'Münzen', icon: '🪙' },
    diamond: { name: 'Diamant', plural: 'Diamanten', icon: '💎' },
    gem: { name: 'Edelstein', plural: 'Edelsteine', icon: '🔮' },
    heart: { name: 'Herz', plural: 'Herzen', icon: '❤️' },
    skull: d.res.skull,
  };
  CALENDAR = Array.from({ length: 10 }, (_, i) => ({
    id: `cal-${i + 1}`, x: d.calX[i % 5], y: d.calY[i < 5 ? 0 : 1], r: 42,
  }));
  GOALS = d.goals.map(([title, short], i) => ({
    n: i + 1, title, short, id: `goal-${i + 1}`, x: d.goalX, y: d.goalY[i], r: 34,
  }));
  FARM = [];
  FARM_AREA = d.win.farmArea;
  FARM_COL = null;
  MINES = W_MINES.map((r0, r) => r0.map((items, c) => ({
    id: `mine-r${r + 1}-c${c + 1}`, row: r + 1, col: c + 1,
    x: d.mineX[c], y: d.mineY[r], w: 122, h: 125, items,
  })));
  MINE_COL_DIE = d.mineX.map((x) => ({ x, y: d.mineColDieY }));
  MINE_ROW_DIE = d.mineY.map((y) => ({ x: d.mineRowDieX, y }));
  MINES_AREA = d.minesArea;
  LAKE = W_LAKE.map((r0, r) => r0.map((items, c) => ({
    id: `lake-r${r + 1}-c${c + 1}`, row: r + 1, col: c + 1, need: LAKE_NEED[r],
    x: d.lakeX[c], y: d.lakeY[r], w: d.lakeCell.w, h: d.lakeCell.h, items,
  })));
  LAKE_AREA = d.lakeArea;
  POND = W_POND.map(([key, name, pts, col, row]) => ({
    key, name, pts, id: `pond-${key}`, x: d.pondX[col], y: d.pondY[row], s: 50,
  }));
  MUSEUM = d.museum.map(([key, name, x, y, museum]) => ({ key, name, museum, id: `mus-${key}`, x, y, s: 50 }));
  TOWN_DIE = { ...d.townDie, s: 110 };
  TOWN_AREA = d.townArea;
  TOWNSFOLK = [...d.win.saloon, ...d.win.residence];
  SHOP = { buy: [], sell: [] };
  TOOLS = W_TOOL_DEFS.map((t, i) => ({
    ...t,
    y: d.toolY[i],
    boxes: [{ id: `bs-${t.key}-1`, x: d.toolBoxX[0], y: d.toolY[i], s: 48 }, { id: `bs-${t.key}-2`, x: d.toolBoxX[1], y: d.toolY[i], s: 48 }],
    area: { x: d.toolArea.x, y: d.toolY[i] - 50, w: d.toolArea.w, h: 100 },
  }));
  INVENTORY = d.inventory;
  INV_TOOLS = d.invToolsW.map(([k, x]) => ({ id: `inv-tool-${k}`, tool: k, x, y: 3692, r: 38 }));
  PRINTED = ['inv-wood-1', 'inv-carrot-1', 'inv-fspring-1', 'inv-coin-1'];
  SCORE_BOX = d.score;
  FESTIVAL = d.festival;
  WIN = d.win;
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
  CALENDAR.forEach((s) => spots.push({ ...s, kind: IS_DUEL ? 'calw' : 'cal' }));
  FIRSTS.forEach((s) => spots.push({ ...s, kind: 'first' }));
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
  if (WIN) {
    WIN.trees.forEach((t) => { spots.push({ ...t.a, kind: 'write' }); spots.push({ ...t.b, kind: 'write' }); });
    WIN.pocket.items.forEach((_, i) => spots.push({ id: `pocket-${i + 1}`, x: WIN.pocket.x[i], y: WIN.pocket.y, r: 50, kind: 'gift' }));
    WIN.chest.forEach((c) => spots.push({ id: c.id, x: c.x, y: c.y, r: c.r, kind: 'gift' }));
  }
  return spots;
}
