// Dựng từ _build/sw.mau.js, đừng sửa tay public/sw.js.
const BO = 'chiduong-35fd96209c';
const TEP = ["/", "/app.js?v=35fd96209c", "/cong.css?v=35fd96209c", "/data/muc-luc.json?v=35fd96209c", "/ds/fonts.css?v=35fd96209c", "/ds/nen.css?v=35fd96209c", "/fonts/baloo-2-latin-600-normal.woff2", "/fonts/baloo-2-latin-800-normal.woff2", "/fonts/baloo-2-vietnamese-600-normal.woff2", "/fonts/baloo-2-vietnamese-800-normal.woff2", "/fonts/be-vietnam-pro-latin-400-normal.woff2", "/fonts/be-vietnam-pro-latin-600-normal.woff2", "/fonts/be-vietnam-pro-vietnamese-400-normal.woff2", "/fonts/be-vietnam-pro-vietnamese-600-normal.woff2", "/icon-192.png", "/icon-512-day.png", "/icon-512.png", "/icon.svg", "/khan-cap.js?v=35fd96209c", "/manifest.webmanifest", "/tim.js?v=35fd96209c"];
self.addEventListener('install', e => e.waitUntil(
  caches.open(BO).then(c => c.addAll(TEP.map(t => new Request(t, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('chiduong-') && x !== BO).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const tim = e.request.mode === 'navigate' && u.pathname === '/' ? '/' : e.request;
  e.respondWith(caches.open(BO).then(c => c.match(tim, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
