// 街の道路網: 交差点と区画の番号、橋の高さ、道順さがし
import { smooth } from './util.js';
export const NX = 9, NZ = 7, WI0 = -10, WI1 = -4, BJ = 1, SJ0 = 11, SJ1 = 18; // 潮風市 i=0..8 / 月見市 i=-10..-4 / 星浜市 j=11..18
export const CITIES = [{ name: '潮風市', i0: 0, i1: 8, j0: 0, j1: 6 }, { name: '月見市', i0: WI0, i1: WI1, j0: 0, j1: 6 }, { name: '星浜市', i0: -1, i1: 9, j0: SJ0, j1: SJ1 }];
export const nodeX = i => -320 + 80 * i, nodeZ = j => -240 + 80 * j;
export const blockX = i => -280 + 80 * i, blockZ = j => -200 + 80 * j;
for (const c of CITIES) Object.assign(c, { x0: nodeX(c.i0) - 7, x1: nodeX(c.i1) + 7, z0: nodeZ(c.j0) - 7, z1: nodeZ(c.j1) + 7 });
export const isBridge = (i, j) => j === BJ && i < 0 && i > WI1 || i === 4 && j >= NZ && j < SJ0;
export const isNode = (i, j) => CITIES.some(c => i >= c.i0 && i <= c.i1 && j >= c.j0 && j <= c.j1) || isBridge(i, j);
export const isBlock = (i, j) => CITIES.some(c => i >= c.i0 && i < c.i1 && j >= c.j0 && j < c.j1);
export const NODES = [], DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
for (let i = WI0; i <= 9; i++) for (let j = 0; j <= SJ1; j++) if (isNode(i, j)) NODES.push([i, j]);
// 橋の路面の高さ。橋の上でなければ null。西の月見大橋と、南の星浜大橋
export const bridgeY = (x, z) => x < -327 && x > -633 && Math.abs(z + 160) < 8 ? 9 * smooth(-338, -410, x) * smooth(-630, -558, x) : Math.abs(x) < 8 && z > 247 && z < 633 ? 9 * smooth(256, 330, z) * smooth(630, 558, z) : null;
// その場所にある街。m で外側に広げる
export const cityAt = (x, z, m = 0) => { for (const c of CITIES) if (x > c.x0 - m && x < c.x1 + m && z > c.z0 - m && z < c.z1 + m) return c; return null; };
export const inWest = (x, z, m = 0) => x > -1127 - m && x < -633 + m && Math.abs(z) < 247 + m;
export const onGrid = p => !!cityAt(p.x, p.z, 4) || bridgeY(p.x, p.z) !== null;
export function nearest(x, z) { let b = null, d = 1e9; for (const n of NODES) { const e = Math.hypot(nodeX(n[0]) - x, nodeZ(n[1]) - z); if (e < d) { d = e; b = n; } } return b; }
const cache = new Map(), key = (i, j) => i * 100 + j;
function table(t) { // 目的地からの歩数
  const k = key(...t); if (cache.has(k)) return cache.get(k); const m = new Map([[k, 0]]), q = [t];
  for (let h = 0; h < q.length; h++) for (const [a, b] of DIR) { const n = [q[h][0] + a, q[h][1] + b]; if (isNode(...n) && !m.has(key(...n))) { m.set(key(...n), m.get(key(...q[h])) + 1); q.push(n); } }
  cache.set(k, m); return m;
}
export function nextNode(from, to) { const m = table(to), d = m.get(key(...from)); if (!d) return from; const o = DIR.map(([a, b]) => [from[0] + a, from[1] + b]).filter(n => isNode(...n) && m.get(key(...n)) === d - 1); return o[Math.floor(Math.random() * o.length)]; }
