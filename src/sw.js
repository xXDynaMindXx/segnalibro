// App: prima la rete, così gli aggiornamenti arrivano; se non c'è o è lenta, la copia salvata.
// Elenco anime: cambia solo quando cambia il numero in fondo all'indirizzo.
const A = 'segnalibro-app', E = 'segnalibro-elenco', C = 'segnalibro-copertine'
const FILE = ['./', 'manifest.webmanifest', 'icona-180.png', 'icona-192.png', 'icona-512.png', 'font/barlow-400.woff2', 'font/barlow-500.woff2', 'font/barlow-600.woff2', 'font/barlowsemicondensed-600.woff2', 'font/barlowsemicondensed-700.woff2']
self.addEventListener('install', e => e.waitUntil(caches.open(A).then(c => c.addAll(FILE.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())))
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return
  if (u.origin !== location.origin) { if (q.destination === 'image') e.respondWith(caches.open(C).then(c => c.match(q.url)).then(r => r || fetch(q))); return }
  if (!u.href.startsWith(self.registration.scope)) return
  if (u.pathname.endsWith('/elenco.json')) return e.respondWith((async () => {
    const c = await caches.open(E), r = await c.match(q.url); if (r) return r
    try { const n = await fetch(q.url); if (n.ok) { await c.put(q.url, n.clone()); for (const k of await c.keys()) if (k.url !== q.url) await c.delete(k) } return n } catch (x) { const v = await c.match(q.url, { ignoreSearch: true }); if (v) return v; throw x }
  })())
  const chiave = q.mode === 'navigate' ? self.registration.scope : u.origin + u.pathname
  e.respondWith((async () => {
    const c = await caches.open(A), rete = fetch(chiave, { cache: 'no-cache' }).then(async r => { if (r.ok) await c.put(chiave, r.clone()); return r })
    e.waitUntil(rete.catch(() => { }))
    const v = await c.match(chiave); if (!v) return rete
    try { const r = await Promise.race([rete, new Promise((_, no) => setTimeout(no, 3500, 'lenta'))]); return r.ok ? r : v } catch { return v }
  })())
})
