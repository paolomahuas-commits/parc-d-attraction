// Le service worker : il rend le parc installable, et jouable sans connexion après une première visite.
// Il ne sert que lorsque le jeu est hébergé sur sa propre adresse (GitHub Pages, par exemple).
const CACHE = 'parc-v1';
const HOSTS = ['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const ours = (url) => url.origin === self.location.origin || HOSTS.includes(url.host);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('parc-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()),
));

// La page envoie la liste de ce qu'elle a chargé à la première visite.
self.addEventListener('message', (e) => {
  if (!Array.isArray(e.data?.keep)) return;
  e.waitUntil(caches.open(CACHE).then((cache) => Promise.all(e.data.keep
    .filter((u) => ours(new URL(u, self.location.href)))
    .map(async (u) => (await cache.match(u)) || cache.add(u).catch(() => {})))));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !ours(url) || e.request.headers.has('range')) return;
  const local = url.origin === self.location.origin;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    // Les bibliothèques et les polices ne changent pas : la réserve d'abord.
    if (!local) {
      const hit = await cache.match(e.request);
      if (hit) return hit;
    }
    // Les fichiers du jeu : le réseau d'abord, pour suivre les mises à jour ; la réserve sans connexion.
    try {
      const res = await fetch(e.request);
      if (res.status === 200 || res.type === 'opaque') cache.put(e.request, res.clone());
      return res;
    } catch (error) {
      const hit = await cache.match(e.request, { ignoreSearch: local });
      if (hit) return hit;
      throw error;
    }
  }));
});
