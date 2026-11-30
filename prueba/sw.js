// Guarda la app en el teléfono para que funcione sin internet.
// Al publicar una versión nueva, cambiá el número de VERSION.
const PREFIJO = 'adicionales-prueba-v';
const VERSION = `${PREFIJO}5`;

const ARCHIVOS = [
  './',
  'index.html',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((claves) => Promise.all(claves.filter((k) => k !== VERSION && k.startsWith(PREFIJO)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((enCache) => enCache || fetch(req).then((resp) => {
      if (resp.ok) {
        const copia = resp.clone();
        caches.open(VERSION).then((c) => c.put(req, copia));
      }
      return resp;
    }).catch(() => (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))),
  );
});
