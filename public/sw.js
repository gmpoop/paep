// Service worker de PAEP Trainer.
// - Precarga toda la app al instalarse: funciona sin conexión desde la primera visita.
// - Página: red primero (con límite de 3 s) para tomar versiones nuevas; si no hay red, la copia guardada.
// - Archivos con hash (/assets/): caché primero (nunca cambian).
// El build reemplaza VERSION y la lista de PRECACHE (ver vite.config.ts).
const VERSION = 'dev'
const PRECACHE = ['./' /*PRECACHE*/]
const CACHE = `paep-trainer-${VERSION}`
const SHELL = new URL('./', self.location).href

self.addEventListener('install', (e) => {
  self.skipWaiting()
  e.waitUntil(
    caches.open(CACHE).then((c) => Promise.all(PRECACHE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

const put = (req, res) => {
  if (res && res.ok && res.type === 'basic') {
    const copy = res.clone()
    caches.open(CACHE).then((c) => c.put(req, copy))
  }
  return res
}

const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return

  if (req.mode === 'navigate') {
    const net = fetch(req).then((res) => put(SHELL, res))
    e.respondWith(
      Promise.race([net, timeout(3000)]).catch(() =>
        caches.match(SHELL).then((r) => r || net),
      ),
    )
    return
  }

  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((res) => put(req, res))))
    return
  }

  // Resto (íconos, manifest): copia guardada al instante y se actualiza en segundo plano.
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      const net = fetch(req)
        .then((res) => put(req, res))
        .catch(() => cached)
      return cached || net
    }),
  )
})
