/* Service worker mínimo: permite instalar la app (PWA) y abrir la interfaz sin red.
   Nunca guarda respuestas de la API (/api) ni de tiempo real (/ws): los datos siempre vienen del servidor. */
const CACHE = 'klassroom-shell-v2'
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/favicon-32.png', '/icon-192.png']

// Al instalar se guarda la interfaz y los archivos de arranque que referencia index.html (JS/CSS con hash),
// para que la app abra aunque no haya red. Las pantallas diferidas se guardan la primera vez que se visitan.
async function precache() {
  const cache = await caches.open(CACHE)
  await cache.addAll(SHELL)
  const html = await (await fetch('/index.html', { cache: 'no-store' })).text()
  const assets = [...new Set([...html.matchAll(/["'](\/assets\/[^"']+)["']/g)].map(m => m[1]))]
  await Promise.all(assets.map(a => cache.add(a).catch(() => {})))
}
self.addEventListener('install', e => { e.waitUntil(precache().then(() => self.skipWaiting())) })
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()))
})

self.addEventListener('fetch', e => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  if (url.pathname.startsWith('/api') || url.pathname.startsWith('/ws')) return

  // Navegación: red primero (para recibir siempre la última versión), y la interfaz guardada si no hay red.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('/index.html')))
    return
  }
  // Recursos estáticos (JS/CSS/fuentes con hash): caché primero.
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)) }
    return res
  })))
})
