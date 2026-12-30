// YeonBase 서비스워커: 화면 파일은 네트워크 우선(새 버전 바로 반영), 오프라인이면 저장해 둔 것으로 열기
const CACHE = 'kong-v228';
const SHELL = ['./', './index.html', './manifest.webmanifest', './student.html', './student.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/logo.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || (req.mode === 'navigate' ? caches.match(/student\.html/.test(new URL(req.url).pathname) ? './student.html' : './index.html') : undefined)))
  );
});

// 휴대폰 알림 (Supabase class-remind 함수가 보냄)
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'YeonBase', {
    body: d.body || 'YeonBase를 확인해 주세요', icon: './icons/icon-192.png', badge: './icons/icon-192.png',
    tag: d.tag || 'yb', renotify: true, data: { url: d.url || './student.html' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './student.html', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const c = l.find(w => w.url.includes('student.html'));
    return c ? c.focus().then(w => (w || c).postMessage('yb-load')) : clients.openWindow(url);
  }));
});
