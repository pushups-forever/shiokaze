// たべもの: おなかゲージ、メニュー、持ち歩き、レストラン街
import { game } from './state.js';
import { yen, pick, clamp } from './util.js';
import { G } from './world.js';

// 店ごとのメニュー [名前, 値段, おなか, 体力]
export const MENU = {
  0: [['しょうゆラーメン', 900, 55, 25], ['チャーシューめん', 1300, 75, 35], ['ギョーザ', 450, 25, 10]],
  2: [['クリームソーダ', 650, 15, 20], ['ナポリタン', 950, 55, 20], ['ホットケーキ', 800, 45, 15]],
  3: [['特上カルビ', 2400, 80, 60], ['石焼ビビンバ', 1200, 65, 30], ['冷めん', 1000, 50, 20]],
  7: [['焼きたてメロンパン', 320, 25, 10], ['カツサンド', 580, 45, 20], ['あんぱん', 200, 20, 5]],
  11: [['おまかせ寿司', 3200, 85, 60], ['海鮮丼', 1800, 70, 40], ['かっぱ巻き', 400, 20, 5]],
  mart: [['おにぎり', 160, 18, 5, 1], ['ナギマートの唐揚げ', 280, 26, 10, 1], ['まぐろ弁当', 680, 50, 20, 1], ['スポーツドリンク', 170, 6, 15, 1]],
  kiosk: [['塩むすび', 170, 20, 5, 1], ['サンドイッチ', 320, 30, 10, 1], ['冷凍みかん', 250, 12, 15, 1], ['お茶', 150, 4, 12, 1]],
  vend: [['缶コーヒー', 140, 4, 10], ['コーンポタージュ', 160, 12, 20], ['おでん缶', 350, 24, 20]],
  fami: [['ハンバーグ定食', 1400, 80, 45], ['お子さまランチ', 700, 45, 25], ['チョコパフェ', 850, 30, 30], ['ドリンクバー', 350, 8, 15]],
  burger: [['岬バーガー', 520, 42, 15, 1], ['ダブル岬バーガー', 890, 65, 25, 1], ['ポテト', 330, 22, 5, 1]],
  sushi: [['まぐろづくし', 1500, 60, 40], ['うに・いくら', 2800, 70, 55], ['たまご', 220, 12, 5]],
  steak: [['牧場ステーキ', 4800, 100, 100], ['ガーリックライス', 900, 45, 15], ['コーンスープ', 400, 18, 15]],
  curry: [['灯台カツカレー', 1100, 75, 30], ['野菜カレー', 850, 60, 30], ['ラッシー', 350, 8, 20]],
  yatai: [['たこ焼き', 500, 30, 10, 1], ['焼きそば', 600, 42, 10, 1], ['りんごあめ', 400, 15, 10, 1]],
};
const YUM = ['うまい！', 'しみる〜！', 'おかわりしたい！', '生きててよかった！', 'ほっぺが落ちた！'];
export function eat([n, , f, h], quiet) { const P = game.player; if ((game.buffs?.bite || 0) > game.clock) f = Math.round(f * 1.5); game.food = Math.min(100, game.food + f); P.hp = Math.min(100, P.hp + h); P.sta = 1; game.sfx.okay(); game.starveT = 0; if (!quiet) game.ui.toast(`${n}、${pick(YUM)} おなか +${f}`, 'good'); }
// メニュー画面。[4] が 1 の品は、持ち帰って あとで食べられる
export function menu(title, key, more = []) {
  const L = MENU[key], buy = (q, bag) => { if (game.money < q[1]) { game.sfx.bad(); return game.ui.toast(`あと${yen(q[1] - game.money)}足りない`, 'bad'); } if (bag && game.bag.length >= 8) return game.ui.toast('カバンがいっぱい（8つまで）', 'bad'); game.money -= q[1]; game.sfx.cash(); if (bag) { game.bag.push(q); game.ui.toast(`${q[0]}をカバンに入れた（${game.bag.length}つ）。「食べる」ボタンで食べられる`, 'good'); } else eat(q); game.ui.wallet(); };
  game.ui.list(title, [...L.map(q => ({ name: q[0], sub: `おなか +${q[2]}　体力 +${q[3]}`, btn: yen(q[1]), fn: () => buy(q) })), ...L.filter(q => q[4]).slice(0, 3).map(q => ({ name: `${q[0]}（持ち帰り）`, sub: 'カバンに入れて、いつでも食べられる', btn: yen(q[1]), fn: () => buy(q, 1) })), ...more]);
}
export function snack() { const q = game.bag.shift(); if (!q) return game.ui.toast('カバンに食べものがない。ナギマートで買おう', 'bad'); eat(q); game.save(); }
// 1分でおよそ7へる。走ると早い。0になると体力がへっていく
export function hunger(dt) {
  const P = game.player; if (game.jail?.in || game.film) return; const run = !P.veh && P.sp > 5; const was = game.food; game.food = Math.max(0, game.food - dt * (run ? .17 : .105)); const f = game.food;
  for (const [n, s] of [[50, ''], [25, 'おなかがすいてきた。地図の「食」へ'], [10, 'はらぺこ！ 早く食べないと体力がへる']]) if (was > n && f <= n && s) { game.ui.toast(s, 'bad'); game.sfx.bad(); }
  if (f <= 0) { P.hp -= dt * (P.veh ? .9 : 1.5); game.starveT = (game.starveT || 0) - dt; if (game.starveT < 0) { game.starveT = 8; game.ui.toast('うえ死にしそう…！ 何か食べよう', 'bad'); game.ui.hurt(); } if (P.hp <= 0) { if (P.veh) P.leave(true); game.knocked('うえ死に'); } }
}
/* ---------- レストラン街「しおかぜ横丁」 ---------- */
export function foodBlock(W, x, z) {
  const b = W.b, i = W.bi, R = W.rng, S = (B, m, px, y, pz, w, h, d, c, o) => { B.box(m, px, G + y, pz, w, h, d, { color: c, ...o }); W.col.box(px, pz, w, d, G + y, G + y + h); };
  const shop = (cx, cz, w, d, sg, key, name, wall, trim, seat, floor) => {
    W.room(cx, cz, w, d, 4, { wall, floor, glassFront: true, doorW: 2.6, ceil: '#f6f1e6' }); const f = cz + d / 2, back = cz - d / 2; b.box('plain', cx, G + 4.1, cz, w + .8, 1.5, d + .8, { color: trim }); W.sign('signB', sg, cx, G + 4, f + .5, Math.min(w * .8, 14), Math.min(w * .8, 14) / 8); b.box('glow', cx, G + 3.85, f + .46, w * .86, .1, .1, { color: '#ffe2ad' });
    for (const s of [-1, 1]) i.box('glow', cx + s * w * .25, G + 3.9, cz, .4, .05, d * .6, { color: '#fff0d6' }); S(i, 'wood', cx, 0, back + 2.6, w * .55, 1.05, .7, '#7a4a2c'); i.box('plain', cx, G + 1.05, back + 2.6, w * .55 + .1, .05, .8, { color: '#f2ede2' }); i.box('metal', cx, G, back + .5, w * .7, 1.6, .7, { color: '#b9c0c2' }); W.col.box(cx, back + .5, w * .7, .7, 0, 2);
    for (let k = 0; k < 4; k++) { i.box('plain', cx - w * .24 + k * w * .16, G + 2.3, back + .2, w * .13, 1.1, .06, { color: ['#f6efdc', '#f0b429', '#e8f0e6', '#f3c9b0'][k] }); i.box('dark', cx - w * .24 + k * w * .16, G + 2.55, back + .24, w * .1, .1, .02, { color: '#2a1a12' }); }
    const n = Math.floor((w - 2) / 3.4); for (let k = 0; k < n; k++) for (const r of [0, 1]) { const a = cx - w / 2 + 1.9 + k * 3.4, c = f - 2.3 - r * 3; if (Math.abs(a - cx) < 1.5 || c < back + 4.6) continue; S(i, 'wood', a, .68, c, 1.3, .07, .85, '#9a6a3c'); i.box('metal', a, G, c, .12, .68, .12, { color: '#555' }); for (const s of [-1, 1]) { S(i, 'plain', a, 0, c + s * .95, 1.3, .44, .5, seat); i.box('plain', a, G + .44, c + s * 1.16, 1.3, .55, .12, { color: seat }); W.seats?.push({ x: a, z: c + s * .92, y: G + .44, h: s > 0 ? Math.PI : 0 }); } i.box('plain', a - .25, G + .75, c, .26, .08, .26, { color: '#f7f3e8' }); i.box('plain', a + .3, G + .75, c + .1, .1, .22, .1, { color: '#c3141f' }); }
    W.lights.push([cx, cz, G + 3.4, 40]); W.places.push({ x: cx, z: back + 3.9, y: G, kind: 'eat', menu: key, name, keeper: { x: cx, z: back + 1.6, h: 0 }, cd: 0, big: 1 });
  };
  shop(x - 14, z + 15, 26, 18, 48, 'fami', 'ファミレスひなた', '#f6e2b8', '#e2672d', '#c0452f', '#e8dcc4'); shop(x + 15.5, z + 15, 22, 18, 49, 'burger', 'バーガー岬', '#f7efe2', '#c3141f', '#f0b429', '#ffffff');
  shop(x - 18, z - 15, 19, 18, 50, 'sushi', '回転ずし うず潮', '#e6edf2', '#1f5fa8', '#1f5fa8', '#dfe6ea'); shop(x + 1, z - 15, 17, 18, 51, 'steak', 'ステーキ牧場', '#5b3a26', '#2a1a12', '#7a2f1a', '#8a6a4a'); shop(x + 19, z - 15, 17, 18, 52, 'curry', 'カレー灯台', '#f3d27a', '#7a3f12', '#3f7d5a', '#e6d3a8');
  // 真ん中の通りに屋台と ちょうちん
  for (let k = -3; k <= 3; k++) { for (const s of [-1, 1]) b.box('metal', x + k * 9, G, z + 2.6 + s * 2.9, .1, 3.6, .1, { color: '#3b4043' }); b.box('metal', x + k * 9, G + 3.6, z + 2.6, .06, .06, 5.8, { color: '#3b4043' }); for (const c of [-1.8, 0, 1.8]) b.box('glow', x + k * 9, G + 3, z + 2.6 + c, .42, .55, .42, { color: k % 2 ? '#ff6a3a' : '#ffd98a' }); }
  for (const [a, c] of [[-10, '#e2672d'], [6, '#1f7f9a']]) { S(b, 'wood', x + a, 0, z + 1.6, 3, 1, 1.2, '#8a5a34'); for (const s of [-1, 1]) b.box('wood', x + a + s * 1.45, G + 1, z + 1.6, .1, 1.4, .1, { color: '#5b3a26' }); b.box('plain', x + a, G + 2.4, z + 1.6, 3.6, .2, 2.2, { color: c }); b.box('plain', x + a, G + 1.95, z + 2.65, 3.4, .45, .05, { color: '#f6efdc' }); b.box('metal', x + a, G + 1, z + 1.6, 1.8, .12, .8, { color: '#2a2d30' }); W.places.push({ x: x + a, z: z + 3.1, y: G, kind: 'eat', menu: 'yatai', name: '屋台', keeper: { x: x + a, z: z + .5, h: 0 }, cd: 0 }); }
  W.sign('signB', 53, x, G + 4.4, z + 27.6, 9, 1.2, 0, true); for (const s of [-1, 1]) W.solid('metal', x + s * 4.2, G, z + 27.6, .3, 5.6, .3, { color: '#8f1f2e' }); W.foods.push({ x, z: z + 3 });
}
