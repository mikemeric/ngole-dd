// Service worker : met tout le simulateur en cache pour un usage hors ligne.
const CACHE = 'ngole-dd-1.2.0-6e6cc9b7';
const FILES = [
 "./",
 "./css/app.css",
 "./enseignant.html",
 "./fonts/Caladea-Bold.woff2",
 "./fonts/Carlito-Bold.woff2",
 "./fonts/Carlito-Regular.woff2",
 "./icons/icon-192.png",
 "./icons/icon-512.png",
 "./icons/icon.svg",
 "./img/logo_inubil.png",
 "./img/logo_limoges.png",
 "./index.html",
 "./js/app.js",
 "./js/case/data.js",
 "./js/case/items.js",
 "./js/case/models.js",
 "./js/case/simulate.js",
 "./js/case/terrain.js",
 "./js/core/store.js",
 "./js/missions.js",
 "./js/scene/scene.js",
 "./js/teacher/teacher.js",
 "./js/ui/items-ui.js",
 "./js/ui/report.js",
 "./manifest.webmanifest",
 "./vendor/CSS2DRenderer.js",
 "./vendor/OrbitControls.js",
 "./vendor/RoomEnvironment.js",
 "./vendor/three.module.min.js"
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ngole-dd-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).then((resp) => {
    if (resp.ok && new URL(e.request.url).origin === location.origin) { const cp = resp.clone(); caches.has(CACHE).then((h) => h && caches.open(CACHE).then((c) => c.put(e.request, cp))); } // jamais recréer un cache supprimé par une version plus récente
    return resp;
  }).catch(() => caches.match('./index.html'))));
});
