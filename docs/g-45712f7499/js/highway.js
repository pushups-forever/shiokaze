// 潮風ハイウェイ: 潮風市と雪華市を結ぶ海の上の高速道路。途中の出口から超豪邸の島へおりられる
import * as THREE from 'three';
import { HW, hwY } from './grid.js';
import { ribbon } from './west.js';
import { board } from './station.js';
import { game } from './state.js';

export const GATES2 = [470, 1610];
export function highway(W) {
  const b = W.b, Z = HW.z, C = '#cfd3d4', pts = [], X0 = HW.x0 + 4, X1 = HW.x1 - 4, rx = HW.rx; for (let x = X1; x >= X0; x -= 6) pts.push({ x, z: Z, y: hwY(x) }); ribbon(W, pts, 10.6, 'asphalt', .04);
  const L = 12; for (let x = HW.x0 + 6; x < HW.x1 - 6; x += L) { // 床板と防音かべ
    const m = x + L / 2, y0 = hwY(x), y1 = hwY(x + L), h = (y0 + y1) / 2, rz = Math.atan2(y1 - y0, L), l = Math.hypot(L, y1 - y0) + .1, at = (mat, dx, dy, z, w, hh, d, c) => b.at(mat, new THREE.BoxGeometry(w, hh, d), m + dx, h + dy, z, c, 0, 1, 1, 1, 0, rz);
    at('concrete', 0, -.75, Z, l, 1.4, 22.4, C); for (const s of [-1, 1]) { if (s < 0 && Math.abs(m - rx) < 13) continue; at('plain', 0, .42, Z + s * 10.8, l, .9, .36, '#f1f2ef'); at('metal', 0, 1.02, Z + s * 10.8, l, .12, .16, '#3fa9c9'); W.col.box(m, Z + s * 12.65, L + .2, 4, h - 2, h + 2.2); }
    if (Math.abs(m - rx) > 13) { at('plain', 0, .3, Z, l, .62, .4, '#e8e6de'); W.col.box(m, Z, L + .2, .42, h - 1, h + .8); }
    for (const s of [-1, 1]) { at('mark', 0, .055, Z + s * 5.6, 5, .02, .18, '#f4f2ea'); at('mark', 0, .055, Z + s * 10.1, l, .02, .16, '#f4f2ea'); at('mark', 0, .055, Z + s * .7, l, .02, .16, '#ffd34a'); }
    const k = Math.round((x - HW.x0) / L); if (k % 3 === 0 && h > .5) { b.box('metal', m, h, Z, .2, 9, .2, { color: '#8d9296' }); for (const s of [-1, 1]) { b.box('metal', m, h + 8.8, Z + s * 2, .12, .12, 4, { color: '#8d9296' }); b.box('glow', m, h + 8.66, Z + s * 3.6, .5, .12, 1.3, { color: '#ffe9c0' }); } }
    if (k % 6 === 2 && h > 2) { b.box('concrete', m, -14, Z, 3.4, 14 + h - 2.6, 5, { color: '#b9bec0' }); b.box('concrete', m, h - 2.8, Z, 4.4, 1.4, 19, { color: '#b9bec0' }); W.col.box(m, Z, 3.4, 5, -14, h - 2.6); }
  }
  // 島への出口
  const y = HW.h; { const p = []; for (let z = Z - 10; z >= HW.rz - 1; z -= 6) p.push({ x: rx, z, y }); ribbon(W, p, 7.6, 'asphalt', .045); const d = Z - 10.6 - HW.rz, zc = HW.rz + d / 2; b.box('concrete', rx, y - 1.4, zc, 16, 1.4, d, { color: C }); for (const s of [-1, 1]) { b.box('plain', rx + s * 7.8, y, zc, .36, .9, d, { color: '#f1f2ef' }); b.box('metal', rx + s * 7.8, y + .96, zc, .16, .12, d, { color: '#d8b45a' }); W.col.box(rx + s * 9.65, zc, 4, d, y - 2, y + 2.2); for (let z = Z - 26; z > HW.rz; z -= 24) { b.box('metal', rx + s * 7.8, y, z, .14, 5, .14, { color: '#8d9296' }); b.box('glow', rx + s * 7.6, y + 5, z, .8, .12, .3, { color: '#ffe9c0' }); } W.col.box(rx + s * 10.4, Z - 10.9, 5.2, .5, y - 2, y + 2.2); b.box('plain', rx + s * 10.4, y, Z - 10.8, 5.2, .9, .36, { color: '#f1f2ef' }); } b.box('mark', rx, y + .05, zc, .18, .02, d, { color: '#f4f2ea' }); b.box('concrete', rx, -14, Z - 56, 5, 12 + y, 3.4, { color: '#b9bec0' }); }
  // 料金所
  for (const x of GATES2) { const h = hwY(x); b.box('plain', x, h + 5.6, Z, 9, .9, 25, { color: '#f4f5f4' }); b.box('metal', x, h + 5.3, Z, 9.2, .3, 25.2, { color: '#1f7f9a' }); for (const s of [-1, 1]) { b.box('glow', x, h + 5.24, Z + s * 5.4, 7, .05, 1.2, { color: '#fff6df' }); for (const c of [0, 5.6, 11.4]) { if (!c && s > 0) continue; W.solid('plain', x, h, Z + s * c, 5, 1, .6, { color: '#e8b71f' }); W.solid('metal', x, h + 1, Z + s * c, .5, 4.4, .4, { color: '#8d9296' }); } b.box('glass', x - 1.4, h + 1, Z + s * 5.6, 1.6, 1.7, 1, {}); const q = board('潮風ハイウェイ 料金所', 14, 1.5, '#12633f', '#fff', 'ETC専用  ¥300'); q.position.set(x + s * 4.8, h + 7.4, Z); q.rotation.y = s * Math.PI / 2; q.userData.skip = 1; W.group.add(q); } }
  // 頭の上の案内板
  const big = (x, s, t, u) => { const h = hwY(x); b.box('metal', x, h, Z + s * 11.4, .4, 8.6, .4, { color: '#9aa1a5' }); b.box('metal', x, h, Z, .4, 8.6, .3, { color: '#9aa1a5' }); b.box('metal', x, h + 8, Z + s * 5.7, .3, .3, 11.4, { color: '#9aa1a5' }); const q = board(t, 9.6, 2.7, '#12633f', '#fff', u); q.position.set(x + s * .3, h + 7.2, Z + s * 5.6); q.rotation.y = s * Math.PI / 2; q.userData.skip = 1; W.group.add(q); };
  for (const [x, t, u] of [[560, '雪華市 1.2km', '超豪邸島 出口 640m'], [1080, '超豪邸島 出口', 'つぎの切れ目を左へ'], [1420, '雪華市 340m', 'スピード注意（だれも守らない）']]) big(x, -1, t, u); for (const [x, t, u] of [[1520, '潮風市 1.2km', '超豪邸島 出口 320m'], [700, '潮風市 380m', '空港・大豪邸はこの先']]) big(x, 1, t, u);
}
// 料金の自動支払い
export function tolls(dt, S) { const P = game.player, v = P.veh; if (!v || Math.abs(P.z - HW.z) > 12) { S.x = null; return; } if (S.x != null) for (const g of GATES2) if ((S.x - g) * (P.x - g) < 0 && P.y > hwY(g) - 2 && P.y < hwY(g) + 5) { const n = Math.min(300, game.money); game.money -= n; game.sfx.tone?.(1320, .12, 'sine', .15); game.sfx.tone?.(1760, .2, 'sine', .15, 0, .12); game.ui.toast(n ? 'ETC 通行料 ¥300' : 'お金がないので、ツケにしてもらった'); } S.x = P.x; }
