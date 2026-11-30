// Guarda la app en el teléfono para que funcione sin internet.
// Al publicar una versión nueva, cambiá el número de VERSION.
const PREFIJO = 'adicionales-prueba-v';
const VERSION = `${PREFIJO}7`;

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

// Rutas dentro de esta app que pertenecen a OTRA app del mismo sitio (no se tocan).
const EXCLUIR = ['prueba/'];

function conTiempo(promesa, ms) {
  return new Promise((resolver, rechazar) => {
    const t = setTimeout(() => rechazar(new Error('tiempo')), ms);
    promesa.then((v) => { clearTimeout(t); resolver(v); }, (e) => { clearTimeout(t); rechazar(e); });
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  const base = new URL(self.registration.scope).pathname;
  if (!url.pathname.startsWith(base)) return;
  if (EXCLUIR.some((x) => url.pathname.startsWith(base + x))) return;

  e.respondWith((async () => {
    // Solo la caché PROPIA de esta app (nunca la de otra app del mismo sitio).
    const cache = await caches.open(VERSION);
    if (req.mode === 'navigate') {
      // La página: primero internet (hasta 4 s) para tener siempre la última versión; sin señal, la guardada.
      try {
        const resp = await conTiempo(fetch(req, { cache: 'no-cache' }), 4000);
        if (resp.ok) await cache.put(req, resp.clone());
        return resp;
      } catch {
        return (await cache.match(req, { ignoreSearch: true })) || (await cache.match('index.html')) || Response.error();
      }
    }
    const guardado = await cache.match(req, { ignoreSearch: true });
    if (guardado) return guardado;
    try {
      const resp = await fetch(req);
      if (resp.ok) await cache.put(req, resp.clone());
      return resp;
    } catch {
      return Response.error();
    }
  })());
});
