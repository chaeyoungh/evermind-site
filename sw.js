// 새 내용이 먼저, 인터넷이 없으면 저장해 둔 것.
const CACHE = 'ilryeok-v19';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'content.js', 'paper.js', 'pictos.js', 'tips.js', 'more.js', 'info.js', 'extra.js', 'said.js', 'centers.js', 'rides.js', 'memo.html', 'memo.css', 'memo.js', 'print.html', 'print.css', 'print.js', 'art.js', 'manifest.webmanifest', 'icon.svg', 'icon-180.png', 'icon-192.png'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); } return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
