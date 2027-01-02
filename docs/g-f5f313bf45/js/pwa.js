// ホーム画面への追加、オフライン、友達への共有（公開版だけで使う）
const $ = id => document.getElementById(id), nav = navigator, app = nav.standalone || ['fullscreen', 'standalone'].some(m => matchMedia(`(display-mode:${m})`).matches), ios = /iPhone|iPad|iPod/.test(nav.userAgent) || nav.platform === 'MacIntel' && nav.maxTouchPoints > 1;
if ('serviceWorker' in nav) {
  const ver = import.meta.url.match(/g-([0-9a-f]+)/)?.[1]; let done = 0;
  // 保存してあった古い版で開いていたら、新しい版が届いたときに読み直す（遊び始めていたらしない）
  nav.serviceWorker.addEventListener('controllerchange', async () => { const k = (await caches.keys()).filter(n => /^shiokaze-[0-9a-f]+$/.test(n)); if (!done && k.length && !k.includes('shiokaze-' + ver) && !document.body.classList.contains('playing')) { done = 1; location.reload(); } });
  addEventListener('load', () => nav.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { }));
}
const btn = (t, f) => { const b = document.createElement('button'); b.textContent = t; b.onclick = f; $('more').append(b); return b; };
const share = btn('友達に送る', async () => {
  const d = { title: 'シオカゼ大逃走', text: '海辺の街で大逃走。ログインなしですぐ遊べるよ', url: new URL('.', location.href).href };
  try { if (nav.share) await nav.share(d); else { await nav.clipboard.writeText(d.url); share.textContent = 'リンクをコピーしました'; setTimeout(() => { share.textContent = '友達に送る'; }, 2500); } } catch (e) { if (e.name !== 'AbortError') { share.textContent = d.url; } }
});
if (!app) {
  let ask = null; const p = document.createElement('div'); p.className = 'panel'; p.hidden = true;
  const step = ios ? ['画面の共有ボタン（四角から上向き矢印）を押す。見当たらないときは「…」の中にあります', '「ホーム画面に追加」を選ぶ', '「追加」を押す'] : /Android/.test(nav.userAgent) ? ['ブラウザのメニュー（⋮）を開く', '「ホーム画面に追加」か「アプリをインストール」を選ぶ', '「追加」か「インストール」を押す'] : ['Chrome か Edge で開く', 'アドレスバー右のインストールボタンを押す', 'アプリとして開けます'];
  p.innerHTML = `<section><h2>ホーム画面に追加</h2><img src="icons/icon-192.png" width="84" height="84" alt="" style="border-radius:20px"><ol style="margin:0;padding-left:1.4em;display:grid;gap:8px">${step.map(s => `<li>${s}</li>`).join('')}</ol><p style="font-size:14px">アイコンから開くと全画面で遊べます。${ios ? 'セーブはブラウザ版とは別になるので、先に追加してから始めるのがおすすめです。' : ''}</p><button class="main">とじる</button></section>`;
  p.querySelector('button').onclick = () => { p.hidden = true; }; document.body.append(p);
  const add = btn('ホーム画面に追加', async () => { if (!ask) { p.hidden = false; return; } const a = ask; ask = null; a.prompt(); if ((await a.userChoice).outcome === 'accepted') add.remove(); });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; }); addEventListener('appinstalled', () => add.remove());
}
