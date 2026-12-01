// Zeichnet alle Markierungen als SVG-Ebene über den Original-Bogen.
import {
  SHEET_W, SHEET_H, SHEET_KEY, allSpots, SCORE_BOX, PRINTED,
} from './board.js';

const NS = 'http://www.w3.org/2000/svg';
// Feldpositionen des aktiven Bogens (wird beim Bogenwechsel neu berechnet)
let spotsKey = null;
let SPOTS = new Map();
function spots() {
  if (spotsKey !== SHEET_KEY) { SPOTS = new Map(allSpots().map((s) => [s.id, s])); spotsKey = SHEET_KEY; }
  return SPOTS;
}

function el(name, attrs = {}, parent) {
  const e = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}

// kleine, deterministische "Handschrift"-Variation je Feld
function jitter(id, amp) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((h % 1000) / 1000) * amp - amp / 2;
}

function sizeOf(sp) {
  if (sp.kind === 'mine') return 54;
  if (sp.kind === 'lake') return 58;
  if (sp.kind === 'gift') return 46;
  if (sp.r) return sp.r;
  return (sp.s || 60) / 2;
}

function drawCheck(g, x0, y0, r, id) {
  // Die Haken-Form ist asymmetrisch: so verschieben, dass ihre Mitte im Kästchen liegt
  const x = x0 - r * 0.1;
  const y = y0 + r * 0.12;
  const j = jitter(id, r * 0.12);
  el('path', {
    d: `M ${x - r * 0.75} ${y - r * 0.05 + j} L ${x - r * 0.2} ${y + r * 0.6} L ${x + r * 0.95} ${y - r * 0.85 - j}`,
    class: 'mk mk-check', 'stroke-width': Math.max(10, r * 0.32),
  }, g);
}
function drawCircle(g, x, y, r, id) {
  const j = jitter(id, 8);
  el('ellipse', {
    cx: x, cy: y, rx: r * 1.08 + j * 0.3, ry: r * 1.0 - j * 0.3,
    transform: `rotate(${j * 3} ${x} ${y})`,
    class: 'mk mk-circle', 'stroke-width': Math.max(8, r * 0.2),
  }, g);
}
function drawCross(g, x, y, r, id) {
  const j = jitter(id, r * 0.15);
  const w = Math.max(10, r * 0.28);
  el('path', { d: `M ${x - r * 0.8} ${y - r * 0.8 + j} L ${x + r * 0.8} ${y + r * 0.8}`, class: 'mk mk-cross', 'stroke-width': w }, g);
  el('path', { d: `M ${x + r * 0.8 + j} ${y - r * 0.8} L ${x - r * 0.8} ${y + r * 0.8 - j}`, class: 'mk mk-cross', 'stroke-width': w }, g);
}

export function drawMark(g, id, mark) {
  const sp = spots().get(id);
  if (!sp || !mark) return;
  const r = sizeOf(sp);
  const { x, y } = sp;
  const dm = /^([1-6])(x?)$/.exec(mark);
  if (dm) {
    // geschriebene Zahl (Winter: Bäume, Duell: gemeinsame Würfel), ggf. gestrichen
    const t = el('text', { x: x + jitter(id, 8), y: y + r * 0.42, class: 'mk-digit', 'font-size': r * 1.25 }, g);
    t.textContent = dm[1];
    if (dm[2]) drawCross(g, x, y, r * 0.62, id);
    return;
  }
  const printed = PRINTED.includes(id);
  if (mark.includes('o') && !printed) drawCircle(g, x, y, r, id);
  if (mark.includes('x')) drawCross(g, x, y, r * (mark === 'ox' ? 0.75 : 1), id);
  if (mark.includes('v')) drawCheck(g, x, y, sp.kind === 'goal' ? r * 1.1 : r, id);
}

// ---------------------------------------------------------------- Würfel
const PIPS = {
  1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
export function dieSvg(g, x, y, size, value, cls = '') {
  const grp = el('g', { class: `sheet-die ${cls}`, transform: `translate(${x} ${y})` }, g);
  el('rect', { x: -size / 2, y: -size / 2, width: size, height: size, rx: size * 0.18, class: 'die-body' }, grp);
  (PIPS[value] || []).forEach(([dx, dy]) => {
    el('circle', { cx: dx * size * 0.26, cy: dy * size * 0.26, r: size * 0.09, class: 'die-pip' }, grp);
  });
  return grp;
}
export function dieFaceHtml(value) {
  const pips = (PIPS[value] || []).map(([dx, dy]) => `<circle cx="${50 + dx * 26}" cy="${50 + dy * 26}" r="9"/>`).join('');
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" rx="18"/>${pips}</svg>`;
}

// ---------------------------------------------------------------- Rendern
export class Overlay {
  constructor(svg) {
    this.svg = svg;
    svg.setAttribute('preserveAspectRatio', 'none');
    this.gMarks = el('g', { class: 'layer-marks' }, svg);
    this.gExtra = el('g', { class: 'layer-extra' }, svg);
    this.gHot = el('g', { class: 'layer-hot' }, svg);
  }

  render(state, extra = {}) {
    this.svg.setAttribute('viewBox', `0 0 ${SHEET_W} ${SHEET_H}`);
    this.gMarks.replaceChildren();
    this.gExtra.replaceChildren();
    for (const [id, m] of Object.entries(state.marks)) drawMark(this.gMarks, id, m);

    // Würfel auf dem Bogen (Stadt-Aktionswürfel, Ziele etc.)
    for (const d of extra.sheetDice || []) dieSvg(this.gExtra, d.x, d.y, d.size || 90, d.value, d.cls || '');

    // Punkte in die Wertungsfelder schreiben
    if (extra.score) {
      const sc = extra.score;
      const put = (key, val, big) => {
        const p = SCORE_BOX[key];
        if (!p) return;
        const t = el('text', { x: p.x, y: p.y + (big ? 30 : 22), class: big ? 'score-total' : 'score-num' }, this.gExtra);
        t.textContent = String(val);
      };
      Object.entries(sc.parts).forEach(([k, v]) => put(k, v));
      put('total', sc.total, true);
    }
  }

  // Interaktive Zielbereiche: [{key, rect:{x,y,w,h}} | {key, x,y,r}], cls
  setHotspots(list, onPick) {
    this.gHot.replaceChildren();
    for (const h of list) {
      let node;
      if (h.rect) {
        node = el('rect', {
          x: h.rect.x, y: h.rect.y, width: h.rect.w, height: h.rect.h, rx: 24,
          class: `hot ${h.cls || ''}`,
        }, this.gHot);
      } else {
        node = el('circle', { cx: h.x, cy: h.y, r: h.r || 60, class: `hot ${h.cls || ''}` }, this.gHot);
      }
      if (h.label) {
        const title = el('title', {}, node);
        title.textContent = h.label;
      }
      node.addEventListener('click', (ev) => { ev.stopPropagation(); onPick(h); });
    }
  }
  clearHotspots() { this.gHot.replaceChildren(); }
}

