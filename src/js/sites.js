// 島の豪邸の場所と、まわりの丘の形。地形を作る所から読むので、ほかのファイルは読みこまない
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const PX = 36, PB = -36, PF = 16, PY = 6.2; // 丘の上の広場: 横の半分、奥、手前、高さ
// x,z は地形のます目（8m）に合わせてある。R があれば、島をその大きさの陸地でつぎ足す
export const SITES = {
  taka: { x: -1300, z: 1404, y: 3 }, villa: { x: 1150, z: 868, y: .1 }, fire: { x: 1042, z: -396, y: 2.2, R: 84 }, light: { x: -984, z: 952, y: .1, R: 82 }, lost: { x: -148, z: 2160, y: .1, R: 86 },
};
// 地下ガレージ: 床の深さ、天井、坂道の横の半分とおわりの z。高さは敷地の面から
export const FL = -6.6, CE = -1, RX = 6, RE = 46, GX = 23.5;
// 地下ガレージの床と、坂道の面の高さ。そこでなければ null
export function pitY(x, z, y = 1e9) {
  for (const k in SITES) { const s = SITES[k], a = Math.abs(x - s.x), b = z - s.z; if (a > GX + .2 || b < -24 || b > RE) continue; const o = s.y + .05; if (b > PF - .8) return a < RX + .05 ? o + .06 + FL * Math.min(1, (RE - b) / (RE - PF)) : null; return y < o - .85 ? o + FL + .06 : null; } return null;
}
// 豪邸の敷地か（木や草を生やさない所）
export const onSite = (x, z) => Object.values(SITES).some(s => Math.abs(x - s.x) < 58 && z - s.z > -50 && z - s.z < 64) || Math.abs(x - SITES.fire.x) < 10 && Math.abs(z - SITES.fire.z - 70) < 12;
export function siteH(s, x, z, h) {
  const a = x - s.x, b = z - s.z, d = Math.hypot(a, b - 6); if (s.R) h = Math.max(h, d < s.R ? s.y : s.y - (d - s.R) * (s.y > 1 ? .12 : .045) - Math.max(0, d - s.R - 45) * .2); if (d < 100) h = s.y + (h - s.y) * ss(70, 100, d);
  const ox = Math.max(0, Math.abs(a) - PX), oz = Math.max(0, PB - b); if (Math.abs(a) < PX - 9 && b > PB + 9) return Math.min(h, s.y); const k = (1 - ss(-18, 12, b)) * (1 - ss(5, 22, Math.hypot(ox, oz))); return k > 0 ? Math.max(h, s.y + (PY - .5) * k) : h;
}
