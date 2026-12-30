// Speichert die App und jedes einmal angesehene Bild auf dem Gerät.
const APP = 'pflanzen-app-v9';
const FOTOS = 'pflanzen-fotos';
const BILDQUELLE = /(^|\.)wikimedia\.org$|^inaturalist-open-data\.s3\.amazonaws\.com$/;
const DATEIEN = ['./', 'index.html', 'style.css', 'logik.js', 'app.js', 'daten/pflanzen.js', 'daten/bilder.js',
  'stammbaum/index.html', 'stammbaum/stil.css', 'stammbaum/daten.js', 'stammbaum/bluete.js', 'stammbaum/baum.js',
  'manifest.webmanifest', 'symbol-192.png', 'symbol-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(APP).then((c) => c.addAll(DATEIEN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((namen) => Promise.all(namen.filter((n) => n.startsWith('pflanzen-') && n !== APP && n !== FOTOS).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});

// Fotos: zuerst vom Gerät, sonst laden und ablegen.
async function foto(anfrage) {
  const lager = await caches.open(FOTOS);
  const da = await lager.match(anfrage.url);
  if (da) return da;
  const antwort = await fetch(anfrage);
  if (antwort.ok) await lager.put(anfrage.url, antwort.clone()).catch(() => { /* Speicher voll */ });
  return antwort;
}

// App-Dateien: zuerst aus dem Netz, damit Neuerungen ankommen, sonst vom Gerät.
async function app(anfrage) {
  const lager = await caches.open(APP);
  try {
    const antwort = await fetch(anfrage);
    if (antwort.ok) await lager.put(anfrage, antwort.clone());
    return antwort;
  } catch (fehler) {
    const da = await lager.match(anfrage, { ignoreSearch: true });
    if (da) return da;
    throw fehler;
  }
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const { hostname, origin } = new URL(e.request.url);
  if (BILDQUELLE.test(hostname) && e.request.destination === 'image') e.respondWith(foto(e.request));
  else if (origin === self.location.origin) e.respondWith(app(e.request));
});
