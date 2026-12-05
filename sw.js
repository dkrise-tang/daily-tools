// 健康档案·独立版 离线缓存 Service Worker
// 页面本体：缓存优先 + 后台更新（先秒开本地缓存，后台拉新版，下次打开就是新版）；离线时同样用缓存。
// 其余资源（库、图标）：缓存优先，首次访问时写入缓存。
const CACHE = 'jkda-family-v2';
const CORE = ['./', 'index.html', 'apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const accept = req.headers.get('accept') || '';
  const isDoc = req.mode === 'navigate' || accept.includes('text/html');
  if (isDoc) {
    e.respondWith(
      caches.match('index.html', { ignoreSearch: true }).then((cached) => {
        const network = fetch(req)
          .then((res) => {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put('index.html', copy));
            return res;
          })
          .catch(() => cached);
        // 有缓存先秒开，后台继续更新；没缓存才等网络
        return cached || network;
      })
    );
    return;
  }
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res && (res.status === 200 || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
    )
  );
});
