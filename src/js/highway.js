// 潮風ハイウェイ: 潮風市と雪華市を結ぶ海の上の高速道路。途中の出口から超豪邸の島へおりられる
import * as THREE from 'three';
import { HW, hwY, VL, VLEN, volPt, volH, volW } from './grid.js';
import { ribbon } from './west.js';
import { board } from './station.js';
import { LINES } from './roads.js';
import { game } from './state.js';

// 道のかべの判定は、車がすり抜けないよう外へ4m厚くしてある。空を飛ぶ物には見た目どおりの厚さと高さを使う
const rail = (c, k, s, h) => { c.air = { ...c, y1: h + 1.1, [k + (s > 0 ? 1 : 0)]: s > 0 ? c[k + 0] + .55 : c[k + 1] - .55 }; };

export const GATES2 = [470, 1610], SX = LINES[0].p[0][0]; // SX: 金剛ベイ・椰子ノ島への出口
const exit = (x, s) => s < 0 ? Math.abs(x - HW.rx) < 13 || Math.abs(x - VL.x) < 13 : Math.abs(x - SX) < 13;
export function highway(W) {
  const b = W.b, Z = HW.z, C = '#cfd3d4', pts = [], X0 = HW.x0 + 4, X1 = HW.x1 - 4, rx = HW.rx; for (let x = X1; x >= X0; x -= 6) pts.push({ x, z: Z, y: hwY(x) }); ribbon(W, pts, 10.6, 'asphalt', .04);
  const L = 12; for (let x = HW.x0 + 6; x < HW.x1 - 6; x += L) { // 床板と防音かべ
    const m = x + L / 2, y0 = hwY(x), y1 = hwY(x + L), h = (y0 + y1) / 2, rz = Math.atan2(y1 - y0, L), l = Math.hypot(L, y1 - y0) + .1, at = (mat, dx, dy, z, w, hh, d, c) => b.at(mat, new THREE.BoxGeometry(w, hh, d), m + dx, h + dy, z, c, 0, 1, 1, 1, 0, rz);
    at('concrete', 0, -.75, Z, l, 1.4, 22.4, C); for (const s of [-1, 1]) { if (exit(m, s)) continue; at('plain', 0, .42, Z + s * 10.8, l, .9, .36, '#f1f2ef'); at('metal', 0, 1.02, Z + s * 10.8, l, .12, .16, '#3fa9c9'); rail(W.col.box(m, Z + s * 12.65, L + .2, 4, h - 2, h + 2.2), 'z', s, h); }
    if (!exit(m, -1) && !exit(m, 1)) { at('plain', 0, .3, Z, l, .62, .4, '#e8e6de'); W.col.box(m, Z, L + .2, .42, h - 1, h + .8); }
    for (const s of [-1, 1]) { at('mark', 0, .055, Z + s * 5.6, 5, .02, .18, '#f4f2ea'); at('mark', 0, .055, Z + s * 10.1, l, .02, .16, '#f4f2ea'); at('mark', 0, .055, Z + s * .7, l, .02, .16, '#ffd34a'); }
    const k = Math.round((x - HW.x0) / L); if (k % 3 === 0 && h > .5 && !exit(m, 1)) { b.box('metal', m, h, Z, .2, 9, .2, { color: '#8d9296' }); for (const s of [-1, 1]) { b.box('metal', m, h + 8.8, Z + s * 2, .12, .12, 4, { color: '#8d9296' }); b.box('glow', m, h + 8.66, Z + s * 3.6, .5, .12, 1.3, { color: '#ffe9c0' }); } }
    if (k % 6 === 2 && h > 2) { b.box('concrete', m, -14, Z, 3.4, 14 + h - 2.6, 5, { color: '#b9bec0' }); b.box('concrete', m, h - 2.8, Z, 4.4, 1.4, 19, { color: '#b9bec0' }); W.col.box(m, Z, 3.4, 5, -14, h - 2.6); }
  }
  // 島への出口
  const y = HW.h; { const p = []; for (let z = Z - 10; z >= HW.rz - 1; z -= 6) p.push({ x: rx, z, y }); ribbon(W, p, 7.6, 'asphalt', .045); const d = Z - 10.6 - HW.rz, zc = HW.rz + d / 2; b.box('concrete', rx, y - 1.4, zc, 16, 1.4, d, { color: C }); for (const s of [-1, 1]) { b.box('plain', rx + s * 7.8, y, zc, .36, .9, d, { color: '#f1f2ef' }); b.box('metal', rx + s * 7.8, y + .96, zc, .16, .12, d, { color: '#d8b45a' }); rail(W.col.box(rx + s * 9.65, zc, 4, d, y - 2, y + 2.2), 'x', s, y); for (let z = Z - 26; z > HW.rz; z -= 24) { b.box('metal', rx + s * 7.8, y, z, .14, 5, .14, { color: '#8d9296' }); b.box('glow', rx + s * 7.6, y + 5, z, .8, .12, .3, { color: '#ffe9c0' }); } W.col.box(rx + s * 10.4, Z - 10.9, 5.2, .5, y - 2, y + 2.2); b.box('plain', rx + s * 10.4, y, Z - 10.8, 5.2, .9, .36, { color: '#f1f2ef' }); } b.box('mark', rx, y + .05, zc, .18, .02, d, { color: '#f4f2ea' }); b.box('concrete', rx, -14, Z - 56, 5, 12 + y, 3.4, { color: '#b9bec0' }); }
  volcano(W);
  // 料金所
  for (const x of GATES2) { const h = hwY(x); b.box('plain', x, h + 5.6, Z, 9, .9, 25, { color: '#f4f5f4' }); b.box('metal', x, h + 5.3, Z, 9.2, .3, 25.2, { color: '#1f7f9a' }); for (const s of [-1, 1]) { b.box('glow', x, h + 5.24, Z + s * 5.4, 7, .05, 1.2, { color: '#fff6df' }); for (const c of [0, 5.6, 11.4]) { if (!c && s > 0) continue; W.solid('plain', x, h, Z + s * c, 5, 1, .6, { color: '#e8b71f' }); W.solid('metal', x, h + 1, Z + s * c, .5, 4.4, .4, { color: '#8d9296' }); } b.box('glass', x - 1.4, h + 1, Z + s * 5.6, 1.6, 1.7, 1, {}); const q = board('潮風ハイウェイ 料金所', 14, 1.5, '#12633f', '#fff', 'ETC専用  ¥300'); q.position.set(x + s * 4.8, h + 7.4, Z); q.rotation.y = s * Math.PI / 2; q.userData.skip = 1; W.group.add(q); } }
  // 頭の上の案内板
  const big = (x, s, t, u) => { const h = hwY(x); b.box('metal', x, h, Z + s * 11.4, .4, 8.6, .4, { color: '#9aa1a5' }); b.box('metal', x, h, Z, .4, 8.6, .3, { color: '#9aa1a5' }); b.box('metal', x, h + 8, Z + s * 5.7, .3, .3, 11.4, { color: '#9aa1a5' }); const q = board(t, 9.6, 2.7, '#12633f', '#fff', u); q.position.set(x + s * .3, h + 7.2, Z + s * 5.6); q.rotation.y = s * Math.PI / 2; q.userData.skip = 1; W.group.add(q); };
  for (const [x, t, u] of [[560, '雪華市 1.2km', '超豪邸島 出口 640m'], [770, 'ヴォルカノ 出口', '火の島・黒曜城へ　つぎの切れ目を左へ'], [1080, '超豪邸島 出口', 'つぎの切れ目を左へ'], [1310, '椰子ノ島・金剛ベイ 出口', 'つぎの切れ目を右へ'], [1420, '雪華市 340m', 'スピード注意（だれも守らない）']]) big(x, -1, t, u); for (const [x, t, u] of [[1570, '椰子ノ島・金剛ベイ 出口', 'つぎの切れ目を左へ'], [1520, '潮風市 1.2km', '超豪邸島 出口 320m'], [930, 'ヴォルカノ 出口', 'つぎの切れ目を右へ'], [640, '潮風市 320m', '空港・大豪邸はこの先']]) big(x, 1, t, u);
}
// ヴォルカノ線: 火の島の黒曜城の門まで、海の上を走る枝の道
function volcano(W) {
  const b = W.b, C = '#cfd3d4', w = VL.w, P = []; for (let k = 0; k <= 180; k++) { const p = volPt(k / 180 * VLEN); P.push({ x: p.x, z: p.z, y: p.y }); } ribbon(W, P, w, 'asphalt', .05); for (let k = 0; k < 14; k++) { const s = k * 4.4, a = volPt(s), e = volPt(s + 4.4); for (const q of [-1, 1]) { const h = (volW(s + 2.2) + .2 - w) / 2, d = q * (w + h); ribbon(W, [{ x: a.x + d, z: a.z, y: a.y }, { x: e.x + d, z: e.z, y: e.y }], h, 'asphalt', .05); } }
  const n = Math.round(VLEN / 6), L = VLEN / n, put = (mat, s, l, d, y, ww, h, c) => { const p = volPt(s), e = Math.atan2(volH(s + L / 2) - volH(s - L / 2), L); b.at(mat, new THREE.BoxGeometry(ww, h, l), p.x + p.nx * d, p.y + y, p.z + p.nz * d, c, -p.a, 1, 1, 1, e); };
  for (let k = 0; k < n; k++) { const s = (k + .5) * L, p = volPt(s), w = volW(s), hot = s > VLEN * .55; put('concrete', s, L + .5, 0, -.75, w * 2 + 1, 1.4, C); for (const q of [-1, 1]) { put('plain', s, L + .5, q * (w + .2), .42, .36, .9, hot ? '#3a3b40' : '#f1f2ef'); put('glow', s, L + .5, q * (w + .2), .93, .2, .1, hot ? '#ff6a2a' : '#7fd8f0'); put('mark', s, L + .3, q * (w - .6), .06, .16, .02, '#f4f2ea'); } if (k % 2) put('mark', s, 4, 0, .06, .18, .02, '#ffd34a');
    if (k % 5 === 2) for (const q of [-1, 1]) { const x = p.x + p.nx * q * (w + .2), z = p.z + p.nz * q * (w + .2); b.box('metal', x, p.y, z, .16, 6, .16, { color: hot ? '#2b2d33' : '#8d9296' }); b.box('glow', x - p.nx * q * .5, p.y + 6, z - p.nz * q * .5, .9, .12, .9, { color: hot ? '#ff9a4a' : '#ffe9c0' }); }
    if (k % 8 === 4 && p.y > 3.4) { b.box('concrete', p.x, -14, p.z, 4, 14 + p.y - 1.4, 4, { color: '#b9bec0' }); W.col.box(p.x, p.z, 4, 4, -14, p.y - 1.5); } }
  // 入口の両わきのかべ
  for (const s of [-1, 1]) { b.box('plain', VL.x + s * 13.4, HW.h, HW.z - 10.9, 1.2, .9, .8, { color: '#e8b71f' }); }
  // 黒い門。火の島の入口
  { const s = VLEN - 8, p = volPt(s), y = p.y; for (const q of [-1, 1]) { const x = p.x + q * 9.6; W.solid('onyx', x, y - 3, p.z, 2.6, 12, 2.6, { color: '#8b8d94' }); b.at('onyx', new THREE.ConeGeometry(1.9, 6, 6), x, y + 12, p.z, '#77797f'); b.box('glow', x, y + 1, p.z + 1.34, .3, 6.4, .06, { color: '#ff6a1f' }); b.box('glow', x, y + 1, p.z - 1.34, .3, 6.4, .06, { color: '#ff6a1f' }); } b.box('onyx', p.x, y + 7, p.z, 20, 2.2, 1.6, { color: '#8b8d94' }); b.box('glow', p.x, y + 6.9, p.z, 19, .12, 1.7, { color: '#ff6a1f' }); const q = board('黒曜城 ヴォルカノ', 12, 1.7, '#14161a', '#ffb13a', '私有地・スピード出してよし'); q.position.set(p.x, y + 8.1, p.z + .86); q.userData.skip = 1; W.group.add(q); const e = board('潮風ハイウェイ →', 12, 1.7, '#12633f', '#fff', '潮風市・雪華市'); e.position.set(p.x, y + 8.1, p.z - .86); e.rotation.y = Math.PI; e.userData.skip = 1; W.group.add(e); }
}
// 料金の自動支払い
export function tolls(dt, S) { const P = game.player, v = P.veh; if (!v || Math.abs(P.z - HW.z) > 12) { S.x = null; return; } if (S.x != null) for (const g of GATES2) if ((S.x - g) * (P.x - g) < 0 && P.y > hwY(g) - 2 && P.y < hwY(g) + 5) { const n = Math.min(300, game.money); game.money -= n; game.sfx.tone?.(1320, .12, 'sine', .15); game.sfx.tone?.(1760, .2, 'sine', .15, 0, .12); game.ui.toast(n ? 'ETC 通行料 ¥300' : 'お金がないので、ツケにしてもらった'); } S.x = P.x; }
