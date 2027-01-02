// 島めぐりハイウェイの見た目: 床板、かべ、橋げた、案内板、島の入口の門
import * as THREE from 'three';
import { ribbon } from './west.js';
import { board } from './station.js';
import { LINES, linePt, lineH, lineW, lineOf, walled, lineAt } from './roads.js';

const WHITE = '#f1f2ef', DECK = '#cfd3d4';
export function isleLines(W) { for (const L of LINES) road(W, L); for (const L of LINES) signs(W, L); }
function road(W, L) {
  const b = W.b, n = Math.round(L.len / 6), l = L.len / n, P = []; for (let k = 0; k <= n * 2; k++) P.push(linePt(L, k * l / 2)); for (let k = 0; k < P.length - 1; k += 60) ribbon(W, P.slice(k, k + 61), L.w, 'asphalt', .05);
  if (lineW(L, 0) > L.w) for (let s = 0; s < 61; s += 4.4) { const a = linePt(L, s), e = linePt(L, s + 4.4), h = (lineW(L, s + 2.2) + .2 - L.w) / 2; for (const q of [-1, 1]) { const d = q * (L.w + h); ribbon(W, [a, e].map(p => ({ x: p.x + p.nx * d, z: p.z + p.nz * d, y: p.y })), h, 'asphalt', .05); } }
  const put = (mat, s, len, d, y, w, h, c) => { const p = linePt(L, s), e = -Math.atan2(lineH(L, s + l / 2) - lineH(L, s - l / 2), l); b.at(mat, new THREE.BoxGeometry(w, h, len), p.x + p.nx * d, p.y + y, p.z + p.nz * d, c, Math.atan2(p.dx, p.dz), 1, 1, 1, e); };
  for (let k = 0; k < n; k++) {
    const s = (k + .5) * l, p = linePt(L, s), w = lineW(L, s), land = s > L.land; if (!land) put('concrete', s, l + .5, 0, -.75, w * 2 + 1, 1.4, DECK); if (k % 2) put('mark', s, 4, 0, .06, .18, .02, '#ffd34a');
    for (const q of [-1, 1]) {
      put('mark', s, l + .3, q * (L.w - .6), .06, .16, .02, '#f4f2ea'); if (land) { put('glow', s, 2.4, q * (w - .1), .06, .14, .03, L.c); continue; } if (!walled(L, s, q)) continue;
      put('plain', s, l + .5, q * (w + .2), .42, .36, .9, WHITE); put('glow', s, l + .5, q * (w + .2), .93, .2, .1, L.c);
      if (k % 6 === 2) { const x = p.x + p.nx * q * (w + .2), z = p.z + p.nz * q * (w + .2); b.box('metal', x, p.y, z, .16, 6, .16, { color: '#8d9296' }); b.box('glow', x - p.nx * q * .5, p.y + 6, z - p.nz * q * .5, .9, .12, .9, { color: '#ffe9c0' }); }
    }
    if (k % 8 === 4 && p.y > 3.2 && !LINES.some(o => o !== L && lineAt(o, p.x, p.z, 11))) { b.box('concrete', p.x, -14, p.z, 4, 14 + p.y - 1.4, 4, { color: '#b9bec0' }); W.col.box(p.x, p.z, 4, 4, -14, p.y - 1.5); }
  }
}
// 道の左半分の上にわたす案内板。v: 1 なら進む向き、-1 なら反対向きに走る車から見える
function over(W, L, s, v, t, u) {
  const b = W.b, p = linePt(L, s), w = lineW(L, s), ry = Math.atan2(-p.dx * v, -p.dz * v), at = d => [p.x - p.nx * v * d, p.z - p.nz * v * d], [x, z] = at(w + .9), [X, Z] = at(w / 2 + .4);
  b.box('metal', x, p.y - 1.4, z, .4, 10, .4, { color: '#9aa1a5' }); b.at('metal', new THREE.BoxGeometry(w + 1.4, .3, .3), X, p.y + 8.1, Z, '#9aa1a5', ry); const q = board(t, 8.6, 2.5, '#12633f', '#fff', u); q.position.set(X + Math.sin(ry) * .3, p.y + 7.2, Z + Math.cos(ry) * .3); q.rotation.y = ry; q.userData.skip = 1; W.group.add(q);
}
function signs(W, L) {
  if (L.from) { const M = lineOf(L.from), r = L.at; for (const v of [1, -1]) { const side = M.gaps.find(g => g.L === L).side * v > 0 ? '右' : '左'; over(W, M, r - v * 46, v, `${L.name} 出口`, `${L.en}へ　つぎの切れ目を${side}へ`); } const m = lineOf(L.from); over(W, L, 30, -1, `← ${m.id === 'east' ? '潮風・雪華' : m.name}`, `${m.id === 'east' ? '金剛ベイ' : m.back}は反対方向 →`); }
  if (L.b) { over(W, L, 90, 1, L.name, L.id === 'east' ? '椰子ノ島 出口 380m' : '灯台島・宝島 出口はこの先'); over(W, L, L.len - 60, -1, L.back || '潮風ハイウェイ', L.id === 'east' ? '椰子ノ島 出口はこの先' : '宝島・灯台島 出口はこの先'); }
  if (L.id === 'lost') { over(W, L, 60, 1, '忘れ島', '海の上の一本道'); over(W, L, L.len - 170, -1, '星浜市', '街へもどる'); }
  if (!L.en) return; // 島の入口の門
  const b = W.b, s = L.land - 10, p = linePt(L, s), ry = Math.atan2(p.dx, p.dz), w = lineW(L, s) + 1.7; for (const q of [-1, 1]) { const x = p.x + p.nx * q * w, z = p.z + p.nz * q * w; b.at('marble', new THREE.BoxGeometry(2, 15, 2), x, p.y + 1.5, z, '#fff', ry); b.at('glow', new THREE.BoxGeometry(.3, 7, 2.1), x, p.y + 4.4, z, L.c, ry); b.at('glow', new THREE.SphereGeometry(.8, 16, 10), x, p.y + 9.8, z, L.c); W.col.box(x, z, 2, 2, p.y - 6, p.y + 9); }
  b.at('marble', new THREE.BoxGeometry(w * 2 + 2, 2.2, 1.4), p.x, p.y + 8, p.z, '#fff', ry); b.at('glow', new THREE.BoxGeometry(w * 2, .12, 1.5), p.x, p.y + 6.9, p.z, L.c, ry); for (const v of [1, -1]) { const q = board(v > 0 ? `${L.name} ${L.en}` : '島めぐりハイウェイ', 12, 1.7, v > 0 ? '#14161a' : '#12633f', v > 0 ? '#ffe2a0' : '#fff', v > 0 ? 'ようこそ' : '街へもどる道'); q.position.set(p.x - p.dx * v * .76, p.y + 8, p.z - p.dz * v * .76); q.rotation.y = Math.atan2(-p.dx * v, -p.dz * v); q.userData.skip = 1; W.group.add(q); }
}
