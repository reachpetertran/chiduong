// Dựng từ _build/sw.mau.js, đừng sửa tay public/sw.js.
const BO = 'chiduong-{{MA}}';
const TEP = {{TEP}};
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
