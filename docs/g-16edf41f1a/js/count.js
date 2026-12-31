// 匿名の人数カウンター（公開版だけ）。送るのは、この端末で作ったランダムな番号だけ
const URL_ = 'https://bzwpksecgtbuxpfjxrfs.supabase.co/rest/v1/rpc/ping', KEY = 'sb_publishable_sFmljghb6C2GYYMZZIli4Q_M9ExLSEB'; // 公開してよいキー
const make = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
let id; try { id = localStorage.getItem('shiokaze-count'); if (!id) localStorage.setItem('shiokaze-count', id = make()); } catch { id ||= make(); }
let last = 0;
const ping = () => {
  if (document.hidden || !document.body.classList.contains('playing') || Date.now() - last < 60000) return; last = Date.now();
  fetch(URL_, { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ p: id }), credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => { });
};
if (!navigator.webdriver || window.countTest) setInterval(ping, 5000); // 自動テストは数えない
