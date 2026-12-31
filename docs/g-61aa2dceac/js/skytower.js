// 階段で屋上まで上がれるタワーマンション。同じ間取りの階を3つだけ用意し、主人公のいる高さへ動かして使う
import { chefAt } from './chef.js';
import * as THREE from 'three';
import { Builder, clamp } from './util.js';
import { G } from './world.js';
import { stop, DW, DH, DEEP } from './elevator.js';

export const H = 3.6, FLOORS = 70; const W0 = 40, D0 = 24, X = W0 / 2, Z = D0 / 2, SX = -4.7, EX = 3, Z0 = -6.2, Z1 = -10.2;

// 折り返し階段1階ぶん。put(素材, x, 底, z, 幅, 高さ, 奥行, 色, 当たり判定なし)
export function flight(put, x = SX, z0 = Z0, col = '#c9ccce') {
  const z1 = z0 - 4;
  for (let k = 1; k <= 8; k++) { put('concrete', x - 1.2, k * .2 - .3, z0 - (k - .5) * .5, 2.2, .3, .5, col); put('concrete', x + 1.2, 1.8 + k * .2 - .3, z1 + (k - .5) * .5, 2.2, .3, .5, col); put('metal', x - 1.2, k * .2, z0 - (k - 1) * .5 - .04, 2.2, .015, .06, '#e8b71f', 1); put('metal', x + 1.2, 1.8 + k * .2, z1 + (k - 1) * .5 + .04, 2.2, .015, .06, '#e8b71f', 1); }
  put('concrete', x, 1.5, z1 - .8, 4.6, .3, 1.6, col); put('plain', x, 0, (z0 + z1) / 2, .18, H, 4, '#e6e4dc');
  for (const [s, y0, y1] of [[-1, 0, 1.8], [1, 3.6, 1.8]]) for (let k = 0; k < 4; k++) put('metal', x + s * .14, y0 + (y1 - y0) * (k + .5) / 4 + .85, z0 - .5 - k, .06, .06, 1.02, '#7a5a3a', 1);
}
const shell = put => { put('plain', SX - 2.4, 0, -8.25, .2, H, 7.3, '#d9dcda'); put('plain', SX + 2.4, 0, -8.25, .2, H, 7.3, '#d9dcda'); put('glow', SX, H - .35, -11.7, 1.6, .06, .12, '#fff6df', 1); };
const slab = (put, col) => { put('concrete', 0, -.3, (Z + Z0) / 2, W0 - .1, .3, Z - Z0, col); put('concrete', (-X + SX - 2.4) / 2, -.3, (Z0 - Z) / 2, X + SX - 2.4, .3, Z + Z0, col); put('concrete', (X + SX + 2.4) / 2, -.3, (Z0 - Z) / 2, X - SX - 2.4, .3, Z + Z0, col); };
// エレベーターの穴をあけた厚い壁。a..b の幅で、手前の面が z1
const bay = (put, a, b, z0, z1, h, c) => { const l = EX - DW - .05, r = EX + DW + .05; put('plain', (a + l) / 2, 0, (z0 + z1) / 2, l - a, h, z1 - z0, c); put('plain', (r + b) / 2, 0, (z0 + z1) / 2, b - r, h, z1 - z0, c); put('plain', EX, 0, (z0 + z1 - DEEP) / 2, r - l, h, z1 - DEEP - z0, c); put('plain', EX, DH + .06, z1 - DEEP / 2, r - l, h - DH - .06, DEEP, c); for (const s of [-1, 1]) put('metal', EX + s * (DW + .08), 0, z1 + .03, .12, DH + .1, .08, '#8f979b', 1); put('metal', EX, DH, z1 + .03, DW * 2 + .28, .12, .08, '#8f979b', 1); };
const core = put => { // エレベーターと倉庫で埋まっている奥側
  const a = SX - 2.4, b = SX + 2.4; put('plain', (-X + a) / 2, 0, -8.3, X + a - .3, H, 7.2, '#e4e1d8'); bay(put, b, X - .3, -11.9, -4.7, H, '#e4e1d8');
  for (const x of [6.6]) { put('metal', x, 0, -4.66, 2.1, 2.6, .1, '#8f979b', 1); for (const s of [-1, 1]) put('metal', x + s * .44, .03, -4.6, .85, 2.4, .05, '#c9cfd2', 1); put('glow', x, 2.68, -4.6, .5, .2, .05, '#ffb347', 1); }
  put('plain', SX, 2.7, -4.7, 4.6, H - 2.7, .16, '#e4e1d8'); put('glow', SX, 2.8, -4.6, 1.5, .3, .04, '#3fae7a', 1);
};
function rooms(put) { // 住まいの階: 廊下と、入れる部屋が2つ
  const wall = '#efece4', V = (x, z, w, d, y = 0, h = H - .3) => put('plain', x, y, z, w, h, d, wall);
  put('wood', 0, .0, 5, W0 - .3, .02, 14.2, '#cfa877', 1); put('plain', 0, .0, -3.4, W0 - .3, .02, 2.3, '#6d4a55', 1); put('plain', 0, H - .33, 3.6, W0 - .2, .03, 16.6, '#f6f3ec', 1);
  for (const [a, b] of [[-X, -7.8], [-6.2, 6.2], [7.8, X]]) V((a + b) / 2, -2.2, b - a, .16); for (const s of [-1, 1]) { V(s * 7, -2.2, 1.6, .16, 2.3, H - 2.6); put('wood', s * 7 - .75, 0, -1.45, .07, 2.25, 1.4, '#6b4a30'); }
  V(0, 4.9, .16, 14.1);
  for (const s of [-1, 1]) { put('plain', s * (X - .12), 0, 3.6, .14, .75, 16.6, wall, 1); put('metal', s * (X - .12), .75, 3.6, .2, .06, 16.6, '#8d9296', 1); put('glow', s * 7, H - .36, 5, .5, .03, 6, '#fff3dc', 1); put('glow', s * 7, H - .36, -3.4, 2, .03, .2, '#fff3dc', 1); }
  put('plain', 0, 0, Z - .12, W0, .5, .14, wall, 1); put('metal', 0, .5, Z - .12, W0, .06, .2, '#8d9296', 1); for (let k = -9; k <= 9; k++) put('metal', k * 2.15, .5, Z - .1, .07, 2.8, .1, '#7c8387', 1);
  // 左: リビング
  put('plain', -7, .02, 7.2, 6.4, .02, 4.6, '#4a6a7a', 1); put('plain', -7, 0, 9.6, 4.6, .42, 1, '#d8cbb4'); put('plain', -7, .42, 10, 4.6, .45, .28, '#c4b69c', 1); put('plain', -10.2, 0, 7.6, 1, .42, 2.6, '#d8cbb4'); put('wood', -7, 0, 7.4, 2, .38, 1, '#5b3a26'); put('plain', -6.8, .38, 7.4, .3, .22, .3, '#e2672d', 1);
  put('wood', -7, 0, 3.9, 3.4, .45, .5, '#3a2a20'); put('dark', -7, .55, 3.8, 2.6, 1.4, .08, '#15181a'); put('glow', -7, .6, 3.86, 2.5, 1.3, .02, '#5a9ab5', 1);
  put('plain', -12.9, 0, .8, .7, .9, 4.4, '#e9ecea'); put('metal', -12.9, .9, .8, .74, .04, 4.44, '#3b4043', 1); put('plain', -10.6, 0, .8, .9, .95, 3, '#40524d'); put('plain', -10.6, .95, .8, 1.05, .05, 3.1, '#f2ede2', 1); for (const z of [0, .8, 1.6]) put('wood', -9.6, 0, z, .4, .65, .4, '#a97c52');
  // 左の奥: グランドピアノとダイニング、右の奥: ジムとバスタブ
  put('dark', -16.6, .75, 8.6, 1.7, .3, 2.2, '#121416'); for (const [a, c] of [[-.6, -.8], [.6, -.8], [0, .8]]) put('dark', -16.6 + a, 0, 8.6 + c, .12, .75, .12, '#121416', 1); put('plain', -16.6, .78, 7.35, 1.5, .1, .35, '#f7f5ef', 1); put('dark', -16.6, 0, 6.6, 1, .5, .4, '#1b1d20'); put('dark', -16.1, 1.05, 9, .9, .7, .05, '#121416', 1);
  put('wood', -16.4, 0, 1.6, 1.5, .76, 3.4, '#5b3a26'); for (const s of [-1, 1]) for (const c of [.6, 1.7, 2.8]) put('plain', -16.4 + s * 1.15, 0, c - .1, .5, .48, .5, '#d8cbb4'); put('glow', -16.4, 2.35, 1.6, .2, .12, 2.4, '#ffe2ad', 1); put('plain', -16.4, .76, 1.6, .3, .35, .3, '#c5566a', 1);
  put('plain', 16.6, 0, 9, 1.9, .62, 3.2, '#f7f8f8'); put('glow', 16.6, .56, 9, 1.5, .08, 2.8, '#9fe6f2', 1); put('metal', 16.6, .62, 10.4, .1, .5, .1, '#d8b45a', 1); put('metal', 16.8, 0, 3.6, .9, .25, 2.1, '#23262a'); put('metal', 16.8, .25, 4.5, .9, 1.1, .1, '#3b4043', 1); put('metal', 16.4, 0, .4, 1.6, .5, .5, '#7d868c');
  // 右: 寝室と仕事場
  put('plain', 9.4, 0, 9.6, 2.4, .45, 3, '#6d5238'); put('plain', 9.4, .45, 9.6, 2.3, .2, 2.9, '#f4f1ea', 1); put('plain', 9.4, .6, 9.1, 2.36, .14, 1.9, '#2f5d8a', 1); for (const s of [-1, 1]) put('plain', 9.4 + s * .55, .65, 10.7, .8, .16, .45, '#ffffff', 1); put('wood', 9.4, 0, 11.25, 2.7, 1.2, .14, '#4b3426');
  put('wood', 2.4, 0, 9, .8, .74, 3, '#b98a5a'); put('dark', 2.2, .8, 9, .06, .6, 1.1, '#15181a', 1); put('glow', 2.24, .83, 9, .02, .52, 1.02, '#8fc08a', 1); put('plain', 3.6, 0, 9, .55, .5, .55, '#2b2f33');
  put('wood', 13.3, 0, 2, .7, 2, 4, '#8a5a34'); for (let k = 0; k < 12; k++) put('plain', 12.94, .3 + (k % 3) * .6, .4 + (k >> 2) * 1.2 + (k % 4) * .24, .12, .4, .2, ['#c8302a', '#22335f', '#e2a11a', '#17695f'][k % 4], 1);
  put('wood', 5.2, 0, -1.7, 1.3, 1.25, .5, '#8a5a34'); for (let n = 0; n < 4; n++) put('metal', 5.2, .2 + n * .28, -1.43, .3, .03, .03, '#d8b45a', 1);
  for (const x of [-1.2, 1.2]) { put('plain', x, 0, 11.2, .5, .5, .5, '#a5532f'); put('leaf2', x, .5, 11.2, .9, 1.2, .9, '#4a7a3c', 1); }
}
export function skyTower(W, x, z) {
  const b = W.b, top = G + H * FLOORS, sky = W.sky = { x, z, top, n: 0, cells: [] };
  const on = (B, y0) => (m, px, y, pz, w, h, d, color, ghost) => { B.box(m === 'leaf2' ? 'plain' : m, x + px, G + y0 + y, z + pz, w, h, d, { color, u: .5, v: .5 }); if (!ghost) W.col.box(x + px, z + pz, w, d, G + y0 + y, G + y0 + y + h); };
  // 外観
  const f = W.bt; f.box('f4', x, G + H, z, W0, H * (FLOORS - 1), D0, { faces: 'xXzZ', color: '#dfeaf2', u: 1 / (5 * 8), v: 1 / (H * 8) });
  for (let n = 1; n <= FLOORS; n++) (n % 10 ? b : f).box(n % 10 ? 'plain' : 'metal', x, G + n * H - .34, z, W0 + (n % 10 ? 1 : 2.4), n % 10 ? .28 : .7, D0 + (n % 10 ? 1 : 2.4), { color: n % 10 ? '#f7f8f8' : '#d8b45a', faces: 'xXzZyY'.slice(0, 5) });
  for (const s of [-1, 1]) for (const t of [-1, 1]) { f.box('plain', x + s * (X + .1), G, z + t * (Z + .1), 1.6, H * FLOORS + 9, 1.6, { color: '#23404f' }); f.box('glow', x + s * (X + 1), G + 6, z + t * (Z + 1), .3, H * FLOORS + 5, .3, { color: '#9fd8ff' }); for (let k = 1; k <= 5; k++) f.box('metal', x + s * (X + .1), top + 9 + k * 2.4 - 2.4, z + t * (Z + .1), 1.5 - k * .24, 2.4, 1.5 - k * .24, { color: '#d8b45a' }); f.box('glow', x + s * (X + .1), top + 21, z + t * (Z + .1), .7, .9, .7, { color: '#ff4a38' }); }
  for (const s of [-1, 1]) { f.box('glow', x + s * 6.6, G + H * 2, z + Z + .62, .35, H * (FLOORS - 3), .25, { color: '#ffe2ad' }); f.box('glow', x + s * 6.6, G + H * 2, z - Z - .62, .35, H * (FLOORS - 3), .25, { color: '#ffe2ad' }); f.box('glow', x, top + 1.2, z + s * (Z + .1), W0, .3, .5, { color: '#ffe2ad' }); f.box('glow', x + s * (X + .1), top + 1.2, z, .5, .3, D0, { color: '#ffe2ad' }); }
  // 外まわりの壁（どの階でも落ちない）
  const wall = (px, pz, w, d, y0, y1) => W.col.box(x + px, z + pz, w, d, G + y0, G + y1), T = H * FLOORS; wall(-X, 0, .3, D0, 0, T); wall(X, 0, .3, D0, 0, T); wall(0, -Z, W0, .3, 0, T); wall(0, Z, W0, .3, H - .4, T);
  // 1階ロビー
  const L = on(W.bi, 0), E = on(b, 0); flight(L); shell(L); core(L); L('concrete', 0, 0, 3.7, W0 - .3, .03, 16.6, '#e9e4da', 1); L('plain', 0, H - .32, 3.7, W0 - .2, .02, 16.6, '#f6f3ec', 1); L('concrete', SX, 0, -8.2, 4.6, .03, 7.2, '#c9ccce', 1);
  L('plain', SX + 1.2, 0, Z0 - .1, 2.2, H - .9, .15, '#d9dcda');
  for (const s of [-1, 1]) { E('glass', s * 11.1, .3, Z, 17.4, H - .8, .08, '#fff'); E('plain', s * 11.1, 0, Z, 17.4, .3, .24, '#2b4a5c'); for (let k = 0; k < 9; k++) E('metal', s * (2.5 + k * 2.16), 0, Z, .1, H - .4, .18, '#5c6266', 1); L('plain', s * (X - .2), 0, 3.6, .1, H - .3, 16.6, '#d6cdbb', 1); L('plain', s * 8, 0, 8, 3.6, .42, 1.1, '#46525c'); L('plain', s * 8, .42, 8.4, 3.6, .4, .26, '#39434b', 1); L('plain', s * 3.2, 0, 10.6, .7, .6, .7, '#a5532f'); L('plain', s * 3.2, .6, 10.6, 1.1, 1.3, 1.1, '#4a7a3c', 1); L('glow', s * 6, H - .36, 4, .5, .04, 10, '#fff3dc', 1); b.box('plain', x + s * (X - .1), G, z, .1, H, D0, { color: '#d9dcda', faces: 'xX' }); }
  b.box('plain', x, G, z - Z + .05, W0, H, .1, { color: '#d9dcda' }); E('plain', 0, H - .5, Z + 1.6, 9, .3, 3.4, '#2b4a5c'); W.sign('signB', 25, x, G + H + .5, z + Z + .7, 15, 1.9); L('wood', 9.5, 0, -1.4, 5, 1.1, .8, '#4b3426'); L('plain', 9.5, 1.1, -1.4, 5.1, .05, .9, '#f2ede2', 1);
  // 豪華なロビー: 大理石の柱、シャンデリア、赤じゅうたん、車寄せの噴水
  L('plain', 0, .03, 4, 3, .02, 15.6, '#8f1f2e', 1); for (const s of [-1, 1]) for (const c of [-1, 5]) { L('plain', s * 5.2, 0, c, .9, H - .3, .9, '#f1ece0'); L('metal', s * 5.2, 0, c, 1.1, .3, 1.1, '#d8b45a', 1); L('metal', s * 5.2, H - .7, c, 1.1, .3, 1.1, '#d8b45a', 1); }
  for (let k = 0; k < 20; k++) W.bi.at('glow', new THREE.SphereGeometry(.08, 8, 6), x + Math.cos(k * .628) * (k % 2 ? 1.3 : .7), G + H - .9 + (k % 2) * .25, z + 4 + Math.sin(k * .628) * (k % 2 ? 1.3 : .7), '#fff0cf'); L('metal', 0, H - .6, 4, 2.4, .06, 2.4, '#d8b45a', 1);
  for (const s of [-1, 1]) { L('plain', s * 15.5, 0, 3, 3.4, .42, 1.1, '#6a2f3a'); L('plain', s * 15.5, 0, 9, 1.1, .5, 1.1, '#d8b45a'); L('plain', s * 15.5, .5, 9, .7, 1.7, .7, '#f7f5ef', 1); }
  b.at('concrete', new THREE.CylinderGeometry(5, 5.2, .6, 32), x, G + .3, z + 23, '#e9e4da'); b.at('water2', new THREE.CircleGeometry(4.5, 32).rotateX(-Math.PI / 2), x, G + .62, z + 23, '#c8f6ff'); b.at('metal', new THREE.CylinderGeometry(.3, .9, 3, 16), x, G + 1.5, z + 23, '#d8b45a'); b.at('glow', new THREE.SphereGeometry(.7, 20, 14), x, G + 3.4, z + 23, '#ffe9c0'); W.col.box(x, z + 23, 9, 9, 0, 1); W.spouts.push([x, G + 3.6, z + 23]);
  for (const s of [-1, 1]) { for (const c of [17, 28]) W.tree('palm', x + s * 13, z + c, 1.2); W.solid('concrete', x + s * 25, G, z + 4, 6, .5, 36, { color: '#d9d4c8' }); W.flat('grass', x + s * 25, z + 4, 5.4, 35.4, G + .52, '#e4e6c8', .45); for (const c of [-8, 4, 16]) W.tree('round', x + s * 25, z + c, 1.1); W.parking.push({ x: x + s * 17, z: z + 22, h: 0, type: s > 0 ? 'open' : 'stretch', show: 1 }); }
  W.places.push({ x: x + 9.5, z: z + .2, y: G, kind: 'office', name: 'スカイタワー星浜', keeper: { x: x + 9.5, z: z - 2.5, h: 0 }, cd: 0, talk: [`${FLOORS}階まで階段でどうぞ。いい運動です`, 'エレベーターもございますよ', '最上階のお部屋、まだ空いております', '屋上からパラシュートはご遠慮ください'] }); W.lights.push([x, z + 4, G + 2.9, 26]);
  // 動かして使う階
  const src = []; { const B = new Builder(W.mats, 0), cols = [], put = (m, px, y, pz, w, h, d, color, ghost) => { B.box(m === 'leaf2' ? 'plain' : m, px, y, pz, w, h, d, { color, u: .5, v: .5 }); if (!ghost) cols.push([px, pz, w, d, y, y + h]); }; slab(put, '#dcd8ce'); flight(put); shell(put); core(put); rooms(put); const g = new THREE.Group(); B.build(g, Object.keys(W.mats)); src.push(g, cols); }
  for (let k = 0; k < 3; k++) { const g = k ? src[0].clone() : src[0]; g.userData.skip = 1; g.visible = false; W.group.add(g); sky.cells.push({ g, f: -1, c: src[1].map(q => { const c = W.col.box(x + q[0], z + q[1], q[2], q[3], q[4], q[5]); c.b = [q[4], q[5]]; return c; }) }); }
  sky.room = [x, z + 3, G + 3, 22]; W.lights.push(sky.room);
  sky.sync = y => { const n = clamp(Math.floor((y + .4 - G) / H), 0, FLOORS); if (n === sky.n && sky.cells[0].f > 0) return; sky.n = n; sky.room[2] = G + n * H + 2.9; const a = clamp(n - 1, 1, FLOORS - 3); for (let f = a; f < a + 3; f++) { const s = sky.cells[f % 3]; if (s.f === f) continue; s.f = f; s.g.position.set(x, G + f * H, z); for (const c of s.c) { c.y0 = G + f * H + c.b[0]; c.y1 = G + f * H + c.b[1]; } } };
  sky.sync(0); sky.show = (px, py, pz) => { const v = Math.abs(px - x) < 60 && Math.abs(pz - z) < 60 && py > 1.2; for (const s of sky.cells) s.g.visible = v; };
  for (let f = 0; f <= FLOORS; f++) { if (f && f < FLOORS - 1) W.places.push({ x: x + 5.2, z: z - .6, y: G + f * H, kind: 'drawer', cd: 0 }); }
  W.places.push({ x: x + 8.4, z: z + 7.4, y: G + (FLOORS - 1) * H, kind: 'bed', home: 'sky', bx: x + 9.4, bz: z + 9.6, br: 3.2 }, { x: x + 12.3, z: z + 2, y: G + (FLOORS - 1) * H, kind: 'closet', home: 'sky' }, { x: x + 5.2, z: z - .6, y: G + (FLOORS - 1) * H, kind: 'stash', home: 'sky', cd: 0 }); chefAt(W, x - 11.8, G + (FLOORS - 1) * H, z + .8, Math.PI / 2, 'sky', 0, 3);
  // 屋上: 階段の出口、展望デッキ、プール、ヘリポート
  { const S = Array.from({ length: FLOORS + 1 }, (_, f) => Object.assign(stop(W, x + EX, z + (f < FLOORS ? -4.7 : -5.6), G + f * H, 0), { f })); W.lifts.push({ n: FLOORS, stops: S }); }
  const R = on(b, T), RC = '#b9bcbd'; slab(R, RC); shell(R); R('plain', SX, 0, -11.95, 5, H, .2, '#d9dcda'); R('plain', SX, H, -8.2, 5.4, .25, 7.8, '#2b4a5c'); R('plain', SX, 2.5, -4.6, 4.6, H - 2.5, .2, '#d9dcda'); bay(R, -1, 13, -11.6, -5.6, 3.2, '#c9ccce');
  for (const s of [-1, 1]) { R('plain', s * (X - .1), 0, 0, .3, 1.15, D0, '#f7f8f8'); R('plain', 0, 0, s * (Z - .1), W0, 1.15, .3, '#f7f8f8'); W.rail(x + s * (X - .1), z, .3, D0, top, 1.15); W.rail(x, z + s * (Z - .1), W0, .3, top, 1.15); }
  b.at('mark', new THREE.CircleGeometry(5.6, 32).rotateX(-Math.PI / 2), x + 12, top + .03, z + 4, '#3c6f8a'); b.at('mark', new THREE.RingGeometry(4.8, 5.2, 32).rotateX(-Math.PI / 2), x + 12, top + .05, z + 4, '#ffffff'); W.planes.push({ type: 'heli', x: x + 12, z: z + 4, h: 0, y: top }); W.pool(x - 11, z + 4, 14, 10, top, '#e9ecea'); for (const c of [-3.4, -5.6]) for (const a of [-17, -14, -11]) { R('plain', a, 0, c, .8, .35, 1.7, '#f7f2e6'); } R('wood', 3, 0, 7, 3.6, 1.1, .7, '#5b3a26'); R('plain', 3, 2.6, 7.4, 4.4, .12, 2.6, '#2b4a5c'); for (const s of [-1, 1]) R('metal', 3 + s * 2, 0, 8.4, .1, 2.6, .1, '#d8b45a'); R('glow', 3, 2.5, 7.4, 3.6, .06, .12, '#ffe2ad', 1);
  for (const s of [-1, 1]) { b.at('metal', new THREE.CylinderGeometry(.08, .16, 14, 6), x + 9 + s * 2, top + 10, z - 8.6, '#c8442f'); b.box('glow', x + 9 + s * 2, top + 17, z - 8.6, .4, .4, .4, { color: '#ff4a38' }); }
  return sky;
}
