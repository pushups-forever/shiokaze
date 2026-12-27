// 版ごとに全ファイルをまとめて保存し、いつも同じ版のファイルだけで動かす
const V = 'shiokaze-36848f8deb', FONT = 'shiokaze-fonts', FILES = ["./", "g-36848f8deb/js/audio.js", "g-36848f8deb/js/fx.js", "g-36848f8deb/js/grid.js", "g-36848f8deb/js/interior.js", "g-36848f8deb/js/main.js", "g-36848f8deb/js/missions.js", "g-36848f8deb/js/nature.js", "g-36848f8deb/js/people.js", "g-36848f8deb/js/player.js", "g-36848f8deb/js/police.js", "g-36848f8deb/js/pwa.js", "g-36848f8deb/js/state.js", "g-36848f8deb/js/ui.js", "g-36848f8deb/js/util.js", "g-36848f8deb/js/vehicles.js", "g-36848f8deb/js/view.js", "g-36848f8deb/js/weapons.js", "g-36848f8deb/js/west.js", "g-36848f8deb/js/world.js", "g-36848f8deb/style.css", "icons/apple-touch-icon.png", "icons/favicon-48.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-192.png", "icons/maskable-512.png", "manifest.webmanifest", "vendor/build/three.core.js", "vendor/build/three.module.js", "vendor/jsm/math/SimplexNoise.js", "vendor/jsm/postprocessing/EffectComposer.js", "vendor/jsm/postprocessing/GTAOPass.js", "vendor/jsm/postprocessing/MaskPass.js", "vendor/jsm/postprocessing/OutputPass.js", "vendor/jsm/postprocessing/Pass.js", "vendor/jsm/postprocessing/RenderPass.js", "vendor/jsm/postprocessing/ShaderPass.js", "vendor/jsm/postprocessing/UnrealBloomPass.js", "vendor/jsm/shaders/CopyShader.js", "vendor/jsm/shaders/GTAOShader.js", "vendor/jsm/shaders/LuminosityHighPassShader.js", "vendor/jsm/shaders/OutputShader.js", "vendor/jsm/shaders/PoissonDenoiseShader.js"];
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
