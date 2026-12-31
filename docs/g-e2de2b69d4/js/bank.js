// 銀行の中。大理石の床、金の手すり、窓口、ATMコーナー、奥に貸金庫と大金庫
import * as THREE from 'three';
import { G } from './world.js';
import { game } from './state.js';
import { yen } from './util.js';

export function bankHall(W, x, z, nm) {
  const b = W.b, y = G, B = (m, a, h, c, w, hh, d, col, o) => b.box(m, x + a, y + h, z + c, w, hh, d, { color: col, ...o }), S = (m, a, h, c, w, hh, d, col, o) => { B(m, a, h, c, w, hh, d, col, o); W.col.box(x + a, z + c, w, d, y + h, y + h + hh); }, cyl = (m, r, h, a, yy, c, col, r2 = r) => b.at(m, new THREE.CylinderGeometry(r, r2, h, 20), x + a, y + yy + h / 2, z + c, col), gold = '#d8b45a';
  // 床の飾り: 縁取り、市松、中央の紋章
  B('plain', 0, .012, 11, 27, .012, 17, '#f6f0e4', { faces: 'Y' }); for (let i = 0; i < 9; i++) for (let k = 0; k < 6; k++) if ((i + k) % 2) B('plain', -12 + i * 3, .02, 3.4 + k * 3, 3, .01, 3, '#d9cbb0', { faces: 'Y' }); for (const s of [-1, 1]) { B('metal', s * 13.4, .02, 11, .12, .014, 17, gold); B('metal', 0, .02, 11 + s * 8.5, 26.8, .014, .12, gold); }
  B('plain', 0, .034, 15.4, 3.4, .014, 10.6, '#8c1c2b', { faces: 'Y' }); for (const s of [-1, 1]) B('metal', s * 1.72, .036, 15.4, .08, .016, 10.6, gold); cyl('metal', 2.3, .03, 0, .02, 7.6, gold); cyl('plain', 2.1, .034, 0, .02, 7.6, '#12304f'); cyl('metal', 1.3, .038, 0, .02, 7.6, gold); cyl('plain', 1.15, .042, 0, .02, 7.6, '#f6f0e4'); for (let k = 0; k < 8; k++) b.at('metal', new THREE.BoxGeometry(.2, .05, 2.1), x, y + .05, z + 7.6, gold, k * Math.PI / 4);
  // 柱の金の飾り、天井の格子とシャンデリア
  for (const s of [-1, 1]) for (const k of [0, 1]) { cyl('metal', .72, .3, s * 8, 0, 2 + k * 11, gold); cyl('metal', .7, .34, s * 8, 5.02, 2 + k * 11, gold, .55); } for (let k = -4; k <= 4; k++) B('plain', k * 3.3, 5.24, 8, .2, .14, 25.4, '#e6dcc4'); for (let k = 0; k < 7; k++) B('plain', 0, 5.22, -3 + k * 3.7, 29.4, .14, .2, '#e6dcc4');
  for (const c of [8, 15]) { cyl('metal', .05, .7, 0, 4.6, c, gold); for (const [r, h, n] of [[1.5, 4.2, 14], [.95, 4.5, 9]]) { b.at('metal', new THREE.TorusGeometry(r, .06, 8, 32).rotateX(Math.PI / 2), x, y + h, z + c, gold); for (let k = 0; k < n; k++) { const a = k / n * 6.283; b.at('glow', new THREE.SphereGeometry(.1, 8, 6), x + Math.cos(a) * r, y + h + .16, z + c + Math.sin(a) * r, '#fff0cf'); b.at('glass', new THREE.ConeGeometry(.06, .3, 5), x + Math.cos(a) * r, y + h - .2, z + c + Math.sin(a) * r, '#ffffff'); } } }
  // 窓口。ガラス、番号、行員
  for (const s of [-1, 1]) { B('plain', s * 8.6, 1.1, 1, 11.1, .06, .95, '#f6f0e4'); B('metal', s * 8.6, .12, 1.42, 11, .1, .03, gold); B('metal', s * 8.6, .9, 1.42, 11, .06, .03, gold); B('metal', s * 8.6, 3.0, 1, 11, .5, .16, '#12304f'); B('metal', s * 8.6, 2.98, 1.1, 11, .05, .04, gold); for (let k = 0; k <= 4; k++) { const a = s * 8.6 - 5.4 + k * 2.7; B('metal', a, 1.1, 1, .12, 1.9, .3, gold); if (k < 4) { const c = a + 1.35, n = (s < 0 ? 1 : 5) + k; B('glass', c, 1.45, 1, 2.5, 1.55, .04, '#fff'); B('glow', c, 3.1, 1.1, .7, .3, .03, n % 3 ? '#7dffb0' : '#ffd34a'); B('plain', c, 1.16, .8, .5, .03, .35, '#ffffff'); B('dark', c + .7, 1.16, .7, .5, .38, .06, '#20262a'); } } }
  // 記帳台、待合ソファ、行列のポール、観葉植物、時計
  for (const s of [-1, 1]) { S('wood', s * 6, 0, 7.6, 1, 1.05, 2.6, '#6d3f26'); B('plain', s * 6, 1.05, 7.6, 1.15, .05, 2.75, '#f6f0e4'); for (const k of [-.7, 0, .7]) { B('plain', s * 6, 1.1, 7.6 + k, .3, .012, .22, '#ffffff'); B('metal', s * 6 + .25, 1.1, 7.6 + k, .03, .16, .03, gold); }
    for (const k of [0, 1]) { const c = 12.4 + k * 3.4; S('plain', s * 11.6, 0, c, .95, .43, 2.8, '#6a1f2b'); B('plain', s * 12.05, .43, c, .22, .5, 2.8, '#6a1f2b'); for (const e of [-.8, .1, 1]) W.seats.push({ x: x + s * 11.5, z: z + c + e - .1, y: y + .43, h: -s * Math.PI / 2 }); } S('wood', s * 9.9, 0, 14.1, .9, .42, 1.8, '#5b3a26');
    for (const c of [5, 7.2, 9.4]) { cyl('metal', .04, .95, s * 3, 0, c, gold); cyl('metal', .2, .03, s * 3, 0, c, gold); if (c < 9) for (let k = 0; k < 6; k++) { const u = (k + .5) / 6; B('plain', s * 3, .86 - Math.sin(u * 3.14) * .2, c + u * 2.2, .06, .06, .4, '#8c1c2b'); } } for (const c of [19.6, 3.2]) { S('plain', s * 13.6, 0, c, .8, .7, .8, '#efe8d8'); for (let k = 0; k < 9; k++) b.at('plain', new THREE.ConeGeometry(.13, 1.7, 5), x + s * 13.6 + Math.sin(k * .7) * .2, y + 1.4, z + c + Math.cos(k * .7) * .2, k % 2 ? '#3f6d38' : '#5a8a45', k * .7, 1, 1, 1, .4); } }
  b.at('metal', new THREE.CylinderGeometry(.75, .75, .12, 28).rotateX(Math.PI / 2), x, y + 4.4, z - 1.2, gold); b.at('plain', new THREE.CylinderGeometry(.65, .65, .14, 28).rotateX(Math.PI / 2), x, y + 4.4, z - 1.2, '#fffdf4'); B('dark', 0, 4.4, -1.11, .05, .45, .02, '#111'); B('dark', .14, 4.38, -1.11, .32, .05, .02, '#111'); S('plain', 0, 3.6, -1.6, 7.4, 1.8, .3, '#c4bba6');
  // ATMコーナー
  for (let k = 0; k < 3; k++) { const c = 5.6 + k * 1.3; S('metal', 14.2, 0, c, .8, 1.9, 1.1, '#e6ebee'); B('glow', 13.78, 1.05, c, .03, .45, .6, '#5ac8ff'); B('metal', 13.78, 1.62, c, .05, .2, 1.1, '#12304f'); B('dark', 13.78, .82, c, .04, .06, .5, '#15181a'); }
  // 奥の貸金庫の間。金の延べ棒が見える
  for (const s of [-1, 1]) { S('metal', s * 3.35, 0, -3.1, .2, 3.6, 2.8, '#8f989d'); for (let r = 0; r < 6; r++) for (let k = 0; k < 5; k++) { B('metal', s * 3.22, .25 + r * .54, -4.2 + k * .5, .06, .48, .44, '#c9ced1'); B('metal', s * 3.18, .47 + r * .54, -4.2 + k * .5, .03, .06, .06, gold); } S('metal', s * 2.75, 0, -4.1, .8, .5, .8, '#4b545a'); for (let r = 0; r < 4; r++) for (let k = 0; k < 4 - r; k++) B('metal', s * 2.75 + (k - (3 - r) / 2) * .19, .5 + r * .1, -4.1, .17, .09, .5, '#ffcf3f'); for (let k = 0; k < 6; k++) B('metal', s * (2 + k * .22), 0, -1.6, .05, 3.6, .05, '#aab3b8'); }
  for (const a of [-1, 1]) W.places.push({ x: x + a * 8.6, z: z + 2.6, y, kind: 'teller', name: nm, cd: 0, keeper: { x: x + a * 8.6 + .35, z: z - .3, h: 0 } }); W.places.push({ x: x + 12.9, z: z + 6.9, y, kind: 'atm2', name: nm });
}

// 預けたお金は、気絶しても、つかまってもへらない
export function bankDesk(q, rob) {
  const L = () => { const B = game.bank || 0, go = (n, d) => { if (n <= 0) return game.sfx.bad(); game.money -= n * d; game.bank = B + n * d; game.sfx.cash(); game.save(); game.ui.toast(d > 0 ? `${yen(n)}を預けた` : `${yen(n)}をおろした`, 'good'); L(); }, m = game.money;
    game.ui.list(`${q.name}　預金 ${yen(B)}`, [{ name: 'ぜんぶ預ける', sub: '預けたお金は、気絶してもつかまっても へらない', btn: yen(m), off: !m, fn: () => go(m, 1) }, { name: '半分預ける', sub: '残りは持ち歩く', btn: yen(Math.floor(m / 2)), off: m < 2, fn: () => go(Math.floor(m / 2), 1) }, ...[1e5, 1e6, 1e7, 1e8].filter(n => n < B).map(n => ({ name: `${yen(n)} おろす`, sub: '', btn: 'おろす', fn: () => go(n, -1) })), { name: 'ぜんぶおろす', sub: '1日ごとに1%の利息がつく（上限 100万円）', btn: yen(B), off: !B, fn: () => go(B, -1) }, ...(rob ? [{ name: '窓口のお金をうばう', sub: '銀行強盗。警報が鳴って、警察が来る', btn: 'やる', fn: () => { game.ui.closeShop(); rob(); } }] : [])]); };
  L();
}
export function interest() { if (game.bank > 100) { const n = Math.min(1e6, Math.floor(game.bank * .01)); game.bank += n; game.ui.toast(`銀行の利息 +${yen(n)}`, 'good'); } }
