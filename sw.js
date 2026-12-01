// Service Worker: macht die App offline-fähig. Der Spielbogen liegt
// separat in IndexedDB und wird hier nicht zwischengespeichert.
// Nur eigene Caches (asl-) löschen: andere Spiele teilen sich die Domain.
const CACHE = 'asl-v9';
const FILES = [
  './', './index.html', './css/app.css', './manifest.webmanifest',
  './js/main.js', './js/board.js', './js/rules.js', './js/overlay.js', './js/pdfsheet.js', './js/winter.js', './js/duel.js', './js/net.js',
  './vendor/pdfjs/pdf.min.mjs', './vendor/pdfjs/pdf.worker.min.mjs', './vendor/peerjs/peerjs.min.js',
  './icons/icon.svg', './icons/icon-180.png', './icons/icon-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('asl-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Netzwerk zuerst (damit Updates ankommen), sonst Cache.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});
