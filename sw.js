const C = 'dosa-v' + 1796020894;
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate' || /\.(html|js)$|\/$/.test(u.pathname)) {   // 화면·코드는 항상 새로(고친 게 바로 보이게), 인터넷 없을 때만 저장본
    e.respondWith(caches.open(C).then(c => fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })
      .catch(() => c.match(e.request, {ignoreSearch: true}))));
    return;
  }
  if (e.request.mode === 'navigate' || /\.(html|js)$|\/$/.test(u.pathname)) {   // 화면·코드는 항상 새로(고친 게 바로 보이게), 인터넷 없을 때만 저장본
    e.respondWith(caches.open(C).then(c => fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })
      .catch(() => c.match(e.request, {ignoreSearch: true}))));
    return;
  }
  e.respondWith(caches.open(C).then(c => c.match(e.request, {ignoreSearch: true}).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  })));
});
