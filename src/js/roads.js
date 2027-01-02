// 島めぐりハイウェイ: 4つの島と街をつなぐ海の上の道の形。地形を作る所から読むので、three は使わない
import { smooth } from './util.js';
export const RW = 7.4; // 道の横の半分
// p: 通る点と曲がり角の半径  a,b: 両はしの交差点  from: 分かれるもとの道  h: 高さ [道のり, 高さ]…（負の道のりはおわりから）  land: おわりから何mが島の地面の上か
const DEF = [
  { id: 'east', name: '金剛ベイ', p: [[1440, 571], [1440, 1194]], a: [22, 10], b: [22, 18], h: [[60, 14], [370, 6], [505, 6], [-14, 0]], c: '#7fd8f0' },
  { id: 'villa', name: '椰子ノ島', en: 'パラディーゾ', from: 'east', p: [[1433, 1040], [1150, 1040, 50], [1150, 930]], h: [[20, 6], [210, .2]], land: 150, c: '#ffb45a' },
  { id: 'west', name: '星浜市', back: '月見市', p: [[-720, 646], [-720, 1360, 70], [-566, 1360]], a: [-5, 11], b: [-3, 20], h: [[12, 0], [150, 10], [620, 10], [-14, 0]], c: '#7fd8f0' },
  { id: 'light', name: '灯台島', en: 'ソレイユ', from: 'west', p: [[-727, 1100], [-984, 1100, 50], [-984, 1014]], h: [[20, 10], [-80, .2]], land: 76, c: '#8fc7ff' },
  { id: 'taka', name: '宝島', en: 'エルドラド', from: 'west', p: [[-727, 1240], [-880, 1240, 80], [-880, 1520, 80], [-1300, 1520, 45], [-1300, 1466]], h: [[20, 10], [300, 10], [-275, 3.1]], land: 262, c: '#ffd34a' },
  { id: 'lost', name: '忘れ島', en: 'エメラルド', p: [[80, 1686], [80, 2285, 80], [-148, 2285, 45], [-148, 2222]], a: [5, 24], h: [[30, 0], [170, 12], [430, 12], [-100, .2]], land: 84, c: '#7affb0' },
];
// 中心線を、まっすぐな所 {x,z,dx,dz} と曲がり角 {cx,cz,r,a0,t} に分ける
function build(D) {
  const P = D.p, Q = []; let s = 0, [x, z] = P[0]; const line = (X, Z) => { const l = Math.hypot(X - x, Z - z); if (l > .01) { Q.push({ s, l, x, z, dx: (X - x) / l, dz: (Z - z) / l }); s += l; } x = X; z = Z; };
  for (let i = 1; i < P.length; i++) {
    const [X, Z, r] = P[i]; if (!r) { line(X, Z); continue; } const a = P[i - 1], b = P[i + 1], u = Math.hypot(X - a[0], Z - a[1]), v = Math.hypot(b[0] - X, b[1] - Z), dx = (X - a[0]) / u, dz = (Z - a[1]) / u, ex = (b[0] - X) / v, ez = (b[1] - Z) / v, t = Math.sign(dx * ez - dz * ex); // t: 右へ曲がるなら 1
    line(X - dx * r, Z - dz * r); Q.push({ s, l: r * Math.PI / 2, r, t, dx, dz, cx: x - dz * t * r, cz: z + dx * t * r }); s += r * Math.PI / 2; x = X + ex * r; z = Z + ez * r; } // 曲がり角はぜんぶ直角
  const L = { ...D, w: RW, len: s, Q, gaps: [] }; L.h = D.h.map(([k, y]) => [k < 0 ? s + k : k, y]); L.land = D.land ? s - D.land : 1e9; L.x0 = Math.min(...P.map(q => q[0])); L.x1 = Math.max(...P.map(q => q[0])); L.z0 = Math.min(...P.map(q => q[1])); L.z1 = Math.max(...P.map(q => q[1])); return L;
}
export const LINES = DEF.map(build), lineOf = id => LINES.find(L => L.id === id);
export const lineH = (L, s) => { const H = L.h; if (s <= H[0][0]) return H[0][1]; for (let i = 1; i < H.length; i++) if (s < H[i][0]) return H[i - 1][1] + (H[i][1] - H[i - 1][1]) * smooth(H[i - 1][0], H[i][0], s); return H.at(-1)[1]; };
export const lineW = (L, s) => L.w + (L.from || L.id === 'east' ? 5.4 * (1 - smooth(4, 60, s)) : 0); // 分かれ道の入口はラッパの形に広い
// 道のり s の場所。dx,dz は進む向き、nx,nz は進む向きの右
export function linePt(L, s) {
  const q = L.Q.findLast(q => q.s <= s) || L.Q[0], k = s - q.s; let x, z, dx = q.dx, dz = q.dz; if (q.r) { const a = k / q.r * q.t, c = Math.cos(a), n = Math.sin(a); dx = q.dx * c - q.dz * n; dz = q.dx * n + q.dz * c; x = q.cx + dz * q.t * q.r; z = q.cz - dx * q.t * q.r; } else { x = q.x + dx * k; z = q.z + dz * k; } return { x, z, y: lineH(L, s), dx, dz, nx: -dz, nz: dx };
}
// 道の上のいちばん近い点。s: 道のり、d: 右への横ずれ。m より離れていれば null
export function lineAt(L, x, z, m) {
  if (x < L.x0 - m || x > L.x1 + m || z < L.z0 - m || z > L.z1 + m) return null; let b = null; for (const q of L.Q) { let s, d; if (q.r) { const u = x - q.cx, v = z - q.cz, a = Math.atan2(u * q.dx + v * q.dz, (u * q.dz - v * q.dx) * q.t); if (a < 0 || a > Math.PI / 2) continue; s = q.s + a * q.r; d = (q.r - Math.hypot(u, v)) * q.t; } else { const u = x - q.x, v = z - q.z, k = u * q.dx + v * q.dz; if (k < 0 || k > q.l) continue; s = q.s + k; d = v * q.dx - u * q.dz; } if (Math.abs(d) <= m && (!b || Math.abs(d) < Math.abs(b.d))) b = { s, d, L }; } return b;
}
for (const L of LINES) if (L.from) { const P = lineOf(L.from), q = lineAt(P, L.p[0][0], L.p[0][1], 9); L.at = q.s; P.gaps.push({ s: q.s, side: Math.sign(q.d), L }); }
// 路面の高さ。道の上でなければ null
export function lineY(x, z) { for (const L of LINES) { const q = lineAt(L, x, z, 13.4); if (q && Math.abs(q.d) < lineW(L, q.s) + .6) return lineH(L, q.s); } return null; }
export const nearLine = (x, z, m) => LINES.some(L => lineAt(L, x, z, m));
export const walled = (L, s, side) => s < L.land && !L.gaps.some(g => g.side === side && Math.abs(g.s - s) < 12.9);
// 道のふちのかべ。中へ押しもどして、かべの向きを返す
export function linePush(p, r, y0, y1, air) {
  for (const L of LINES) { const q = lineAt(L, p.x, p.z, 15); if (!q || q.s < 1 || q.s > L.len - 3) continue; const k = Math.sign(q.d), w = lineW(L, q.s), h = lineH(L, q.s), o = Math.abs(q.d) - (w - r); if (o <= 0 || Math.abs(q.d) > w + (air ? 0 : 1.8) || y0 > h + 1.3 || y1 < h - 1 || !walled(L, q.s, k)) continue; const c = linePt(L, q.s); p.x -= c.nx * k * o; p.z -= c.nz * k * o; return { x: -c.nx * k, z: -c.nz * k }; } return null;
}
// 道のまわりの地形: 島の上では道の高さにならし、それより手前では道より低くけずる
export function carve(x, z, h) {
  for (const L of LINES) { const q = lineAt(L, x, z, 36); if (!q) continue; const y = lineH(L, q.s), k = smooth(L.w + 26, L.w + 11, Math.abs(q.d)), e = smooth(L.land - 24, L.land, q.s); h += (y - .16 - h) * k * (h > y - .16 ? 1 : e); } return h;
}
