// Lädt den Original-Spielbogen (PDF) des Nutzers, speichert ihn lokal
// in IndexedDB und rendert ihn mit PDF.js auf ein Canvas.
import * as pdfjsLib from '../vendor/pdfjs/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;

const DB = 'a-simple-life';
const STORE = 'files';
// Klassik nutzt den ursprünglichen Schlüssel weiter
const keyOf = (variant) => (variant === 'classic' ? 'sheet' : `sheet-${variant}`);

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const r = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(r && r.result);
    t.onerror = () => reject(t.error);
  });
}
export const storedSheet = (variant) => tx('readonly', (st) => st.get(keyOf(variant)));
export const storeSheet = (variant, rec) => tx('readwrite', (st) => st.put(rec, keyOf(variant)));
export const clearSheet = (variant) => tx('readwrite', (st) => st.delete(keyOf(variant)));
export async function storedVariants() {
  const keys = await tx('readonly', (st) => st.getAllKeys());
  return (keys || []).map((k) => (k === 'sheet' ? 'classic' : String(k).replace(/^sheet-/, '')));
}

// Erkennt anhand von Format und Text, welcher Bogen eine PDF ist.
export async function detectVariant(bytes) {
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(bytes).slice() }).promise;
  const page = await doc.getPage(1);
  const vp = page.getViewport({ scale: 1 });
  const text = (await page.getTextContent()).items.map((i) => i.str).join('').replace(/\s+/g, '').toLowerCase();
  // Duell-Bogen: einzeln (Seite trägt nur die Seitenzahl „10“) oder
  // als Seite 10 im Heft „Different Ways to Play“
  if (doc.numPages >= 10 && text.includes('differentwaystoplay')) return 'duel';
  if (text.includes('2-playercompetitive')) return 'rules';
  if (doc.numPages === 1 && vp.height > vp.width && text === '10') return 'duel';
  // Regelhefte aussortieren (sie liegen oft direkt neben den Bögen)
  if (doc.numPages > 2 || /quickiconguide|quickguide|introduction/.test(text)) return 'rules';
  if (vp.width > vp.height) return 'classic';
  if (text.includes('alloween') || text.includes('hallo') || text.includes('goblin')) return 'halloween';
  if (text.includes('winter') || text.includes('rulesv1.4') || text.includes('fireplace')) {
    // Winter-Bogen und Winter-Regeln haben denselben Text – die Regeln sind fast weiß
    return (await meanLuminance(page)) > 195 ? 'rules' : 'winter';
  }
  return null;
}
async function meanLuminance(page) {
  const vp = page.getViewport({ scale: 80 / page.getViewport({ scale: 1 }).width });
  const c = document.createElement('canvas');
  c.width = Math.round(vp.width);
  c.height = Math.round(vp.height);
  await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let l = 0;
  for (let i = 0; i < d.length; i += 4) l += 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];
  return l / (d.length / 4);
}

let pdfPage = null;

// Prüft und öffnet das PDF. Gibt Warnungen zurück, wenn es nicht nach
// dem erwarteten Bogen aussieht. Im Heft „Different Ways to Play“ ist der
// Duell-Bogen Seite 10.
export async function openSheet(bytes) {
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(bytes).slice() }).promise;
  const page = await doc.getPage(doc.numPages >= 10 ? 10 : 1);
  const vp = page.getViewport({ scale: 1 });
  const ratio = vp.width / vp.height;
  const warnings = [];
  const expect = Math.max(ratio, 1 / ratio);
  if (Math.abs(expect - 4000 / 2831) > 0.03) {
    warnings.push(`Seitenformat ${vp.width.toFixed(0)}×${vp.height.toFixed(0)} pt passt nicht zum erwarteten A4-Bogen. Markierungen könnten verrutschen.`);
  }
  pdfPage = page;
  return { pages: doc.numPages, width: vp.width, height: vp.height, warnings };
}

let renderTask = null;
export async function renderSheet(canvas, cssWidth) {
  if (!pdfPage) return;
  const vp1 = pdfPage.getViewport({ scale: 1 });
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const pxWidth = Math.min(Math.round(cssWidth * dpr), 5000);
  const scale = pxWidth / vp1.width;
  const vp = pdfPage.getViewport({ scale });
  if (renderTask) { try { renderTask.cancel(); } catch { /* egal */ } }
  const off = document.createElement('canvas');
  off.width = Math.round(vp.width);
  off.height = Math.round(vp.height);
  renderTask = pdfPage.render({ canvasContext: off.getContext('2d'), viewport: vp });
  try {
    await renderTask.promise;
  } catch (e) {
    if (e && e.name === 'RenderingCancelledException') return;
    throw e;
  }
  canvas.width = off.width;
  canvas.height = off.height;
  canvas.getContext('2d').drawImage(off, 0, 0);
}
