// 版ごとに全ファイルをまとめて保存し、いつも同じ版のファイルだけで動かす
const V = 'shiokaze-__VER__', FONT = 'shiokaze-fonts', FILES = __FILES__;
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('shiokaze-') && n !== V && n !== FONT).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url); if (q.method !== 'GET') return;
  if (u.href.startsWith(self.registration.scope)) {
    const saved = m => caches.open(V).then(c => c.match(m, { ignoreSearch: true }));
    // ページ本体はいつも最新を取りにいく。電波がないか遅いときだけ保存した版を使う
    if (q.mode === 'navigate') e.respondWith(Promise.race([fetch(u.href, { cache: 'no-cache' }).then(r => { if (!r.ok) throw r; return r; }), new Promise((_, no) => setTimeout(no, 4000))]).catch(() => saved('./').then(r => r || fetch(q))));
    else e.respondWith(saved(q).then(r => r || fetch(q)));
  }
  else if (/^fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) e.respondWith(caches.open(FONT).then(async c => { const h = await c.match(q); if (h) return h; const r = await fetch(q); if (r.ok || r.type === 'opaque') c.put(q, r.clone()); return r; }));
});
