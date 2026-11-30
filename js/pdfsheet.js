// Lädt den Original-Spielbogen (PDF) des Nutzers, speichert ihn lokal
// in IndexedDB und rendert ihn mit PDF.js auf ein Canvas.
import * as pdfjsLib from '../vendor/pdfjs/pdf.min.mjs';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;

const DB = 'a-simple-life';
const STORE = 'files';
const KEY = 'sheet';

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
export const storedSheet = () => tx('readonly', (st) => st.get(KEY));
export const storeSheet = (rec) => tx('readwrite', (st) => st.put(rec, KEY));
export const clearSheet = () => tx('readwrite', (st) => st.delete(KEY));

let pdfPage = null;

// Prüft und öffnet das PDF. Gibt Warnungen zurück, wenn es nicht nach
// dem erwarteten Querformat-Bogen aussieht.
export async function openSheet(bytes) {
  const doc = await pdfjsLib.getDocument({ data: new Uint8Array(bytes).slice() }).promise;
  const page = await doc.getPage(1);
  const vp = page.getViewport({ scale: 1 });
  const ratio = vp.width / vp.height;
  const warnings = [];
  if (Math.abs(ratio - 4000 / 2831) > 0.03) {
    warnings.push(`Seitenformat ${vp.width.toFixed(0)}×${vp.height.toFixed(0)} pt passt nicht zum erwarteten Querformat-Bogen (A4 quer). Markierungen könnten verrutschen.`);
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
