// Ambil yang terbaru bila ada internet, pakai simpanan bila tidak ada.
const N = 'data-santri-4', F = ['./', 'gaya.css', 'app.js', 'logika.js', 'manifest.webmanifest', 'logo.svg', 'mandala.svg', 'cinzel.woff2', 'ikon-192.png', 'ikon-512.png', 'ikon-apple.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(N).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('data-santri-') && x !== N).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.cache === 'no-store' || !e.request.url.startsWith(self.registration.scope)) return;
  e.respondWith((async () => {
    const c = await caches.open(N), lama = () => c.match(e.request, { ignoreSearch: true });
    try {
      // no-cache: tanyakan website apakah berkas berubah, jangan pakai salinan lama browser (website menyimpannya 10 menit).
      const r = await fetch(e.request, { cache: 'no-cache', signal: AbortSignal.timeout(5000) });
      if (r.ok) { const s = r.clone(); e.waitUntil(c.put(e.request, s)); return r; }
      return (await lama()) || r;
    } catch (x) { const r = await lama(); if (r) return r; throw x; }
  })());
});
