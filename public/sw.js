// Minimal offline shell: cache-first for static assets, network-first for everything else.
const CACHE = 'akira-v1';
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['/']))));
self.addEventListener('activate', (e) =>
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))),
);
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // /sb/* is the live Supabase proxy: never cache API responses.
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/sb/')) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const copy = r.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return r;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('/'))),
  );
});
