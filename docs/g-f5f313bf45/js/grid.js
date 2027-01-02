// 街の道路網: 交差点と区画の番号、橋の高さ、道順さがし
import { smooth } from './util.js';
import { lineY } from './roads.js';
export const NX = 9, NZ = 12, WI0 = -12, WI1 = -4, BJ = 1, SJ0 = 16, SJ1 = 24; // 潮風市 i=0..8 / 月見市 i=-12..-4 / 星浜市 j=16..24 / 東の3つの街 i=14..34
export const CITIES = [{ name: '潮風市', i0: 0, i1: 8, j0: 0, j1: NZ - 1 }, { name: '月見市', i0: WI0, i1: WI1, j0: 0, j1: NZ - 1 }, { name: '星浜市', i0: -3, i1: 10, j0: SJ0, j1: SJ1 }, { name: '金剛ベイ', i0: 14, i1: 22, j0: 18, j1: 27 }, { name: '夜桜市', i0: 26, i1: 34, j0: 18, j1: 27 }, { name: '雪華市', i0: 26, i1: 34, j0: 4, j1: 13 }];
export const nodeX = i => -320 + 80 * i, nodeZ = j => -240 + 80 * j;
export const blockX = i => -280 + 80 * i, blockZ = j => -200 + 80 * j;
for (const c of CITIES) Object.assign(c, { x0: nodeX(c.i0) - 7, x1: nodeX(c.i1) + 7, z0: nodeZ(c.j0) - 7, z1: nodeZ(c.j1) + 7 });
// 大橋。XB は東西（東の端の x と z）、ZB は南北（x と北の端の z）
export const XB = [{ x: -320, z: -160, name: '月見大橋' }, { x: 800, z: 1360, name: '金剛大橋' }, { x: 1760, z: 1360, name: '夜桜大橋' }], ZB = [{ x: 0, z: 640, name: '星浜大橋' }, { x: 2080, z: 800, name: '雪華大橋' }];
// 潮風ハイウェイ。rx: 島への出口の x  rz: 出口の道のおわり  h: 路面の高さ
export const HW = { z: 560, x0: 320, x1: 1760, h: 14, rx: 1200, rz: 429 };
export const hwY = x => HW.h * smooth(HW.x0 + 20, HW.x0 + 130, x) * smooth(HW.x1 - 20, HW.x1 - 130, x);
// ヴォルカノ線: ハイウェイの途中から、北の火の島の黒曜城へのびる枝の道。まっすぐ、カーブ、まっすぐ、カーブ
export const VL = { x: 850, z0: HW.z - 11, zc: -196, r1: 80, z: -276, xc: 998, r2: 44, x1: 1042, z1: -320, y: 2.3, w: 7.4 };
const L1 = VL.z0 - VL.zc, L2 = L1 + VL.r1 * Math.PI / 2, L3 = L2 + VL.xc - VL.x - VL.r1; export const VLEN = L3 + VL.r2 * Math.PI / 2;
export function volPt(s) { // 入口からの道のり s の場所。nx,nz は進む向きの右
  let x = VL.x, z = VL.z0 - s, a = 0; if (s > L3) { a = Math.PI / 2 - (s - L3) / VL.r2; x = VL.xc + VL.r2 * Math.cos(a); z = VL.z1 + VL.r2 * Math.sin(a); } else if (s > L2) { x = VL.x + VL.r1 + s - L2; z = VL.z; a = Math.PI / 2; } else if (s > L1) { a = (s - L1) / VL.r1; x = VL.x + VL.r1 - VL.r1 * Math.cos(a); z = VL.zc - VL.r1 * Math.sin(a); } return { x, z, a, y: volH(s), nx: Math.cos(a), nz: Math.sin(a) };
}
export const volH = s => VL.y + (HW.h - VL.y) * (1 - smooth(L2 - 40, VLEN - 6, s));
// いちばん近い道の上の点。s: 道のり、d: 右への横ずれ。道から離れていれば null
export const volW = s => VL.w + 5.4 * (1 - smooth(4, 60, s)); // 道の横の半分。入口はラッパの形に広い
export function volAt(x, z, e) {
  const m = e ?? 14; if (x < VL.x - m || x > VL.x1 + m || z > VL.z0 || z < VL.z - m - 46) return null; let s, d; if (z > VL.zc && x < VL.x + 60) { s = VL.z0 - z; d = x - VL.x; } else if (x < VL.x + VL.r1) { const u = VL.x + VL.r1 - x, v = VL.zc - z; if (v < 0) return null; d = VL.r1 - Math.hypot(u, v); s = L1 + VL.r1 * Math.atan2(v, u); } else if (x < VL.xc) { s = L2 + x - VL.x - VL.r1; d = z - VL.z; } else { if (z < VL.z1) return null; const u = x - VL.xc, v = z - VL.z1; d = Math.hypot(u, v) - VL.r2; s = L3 + VL.r2 * Math.atan2(u, v); } return Math.abs(d) > (e ?? volW(s) + .6) ? null : { s, d };
}
// 道のふちのかべ。中へ押しもどして、かべの向きを返す
export function volPush(p, r, y0, y1, air) { // air: 空を飛ぶ物。外側からは引きこまない
  if (p.x < VL.x - 16 || p.x > VL.x1 + 12 || p.z > VL.z0 || p.z < VL.z1) return null; const q = volAt(p.x, p.z, 15); if (!q || Math.abs(q.d) > volW(q.s) + (air ? 0 : 1.8) || q.s < 1 || q.s > VLEN - 3) return null; const h = volH(q.s), o = Math.abs(q.d) - (volW(q.s) - r); if (o <= 0 || y0 > h + 1.3 || y1 < h - 1) return null; const c = volPt(q.s), k = Math.sign(q.d); p.x -= c.nx * k * o; p.z -= c.nz * k * o; return { x: -c.nx * k, z: -c.nz * k };
}
export const isBridge = (i, j) => j === BJ && i < 0 && i > WI1 || i === 4 && j >= NZ && j < SJ0 || j === 10 && i > 8 && i < 26 || j === 20 && (i > 10 && i < 14 || i > 22 && i < 26) || i === 30 && j > 13 && j < 18;
export const isNode = (i, j) => CITIES.some(c => i >= c.i0 && i <= c.i1 && j >= c.j0 && j <= c.j1) || isBridge(i, j);
export const isBlock = (i, j) => CITIES.some(c => i >= c.i0 && i < c.i1 && j >= c.j0 && j < c.j1);
export const NODES = [], DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
for (let i = WI0; i <= 34; i++) for (let j = 0; j <= 27; j++) if (isNode(i, j)) NODES.push([i, j]);
// 橋の路面の高さ。橋の上でなければ null
export const bridgeY = (x, z) => {
  if (z > HW.rz - 1 && z < HW.z + 11.5 && x > HW.x0 + 7 && x < HW.x1 - 7) { if (z > HW.z - 11.5) return hwY(x); if (Math.abs(x - HW.rx) < 8.2) return HW.h; }
  if (x > VL.x - 14 && x < VL.x1 + 9 && z <= VL.z0 && z > VL.z - 53) { const q = volAt(x, z); if (q) return volH(q.s); } const y = lineY(x, z); if (y !== null) return y;
  for (const b of XB) if (Math.abs(z - b.z) < 8) { const a = b.x - x; if (a > 7 && a < 313) return 9 * smooth(18, 90, a) * smooth(310, 238, a); }
  for (const b of ZB) if (Math.abs(x - b.x) < 8) { const a = z - b.z; if (a > 7 && a < 393) return 9 * smooth(16, 90, a) * smooth(390, 318, a); } return null;
};
// その場所にある街。m で外側に広げる
export const cityAt = (x, z, m = 0) => { for (const c of CITIES) if (x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m) return c; return null; };
export const onGrid = p => !!cityAt(p.x, p.z, 4) || bridgeY(p.x, p.z) !== null;
export function nearest(x, z) { let b = null, d = 1e9; for (const n of NODES) { const e = Math.hypot(nodeX(n[0]) - x, nodeZ(n[1]) - z); if (e < d) { d = e; b = n; } } return b; }
const cache = new Map(), key = (i, j) => i * 100 + j;
function table(t) { // 目的地からの歩数
  const k = key(...t); if (cache.has(k)) return cache.get(k); const m = new Map([[k, 0]]), q = [t];
  for (let h = 0; h < q.length; h++) for (const [a, b] of DIR) { const n = [q[h][0] + a, q[h][1] + b]; if (isNode(...n) && !m.has(key(...n))) { m.set(key(...n), m.get(key(...q[h])) + 1); q.push(n); } }
  cache.set(k, m); return m;
}
export const hops = (a, b) => table(b).get(key(...a)) ?? 999;
export function nextNode(from, to) { const m = table(to), d = m.get(key(...from)); if (!d) return from; const o = DIR.map(([a, b]) => [from[0] + a, from[1] + b]).filter(n => isNode(...n) && m.get(key(...n)) === d - 1); return o[Math.floor(Math.random() * o.length)]; }
