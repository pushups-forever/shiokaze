// 島の豪邸の場所と、まわりの丘の形。地形を作る所から読むので、ほかのファイルは読みこまない
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const PX = 36, PB = -36, PF = 16, PY = 6.2; // 丘の上の広場: 横の半分、奥、手前、高さ
// x,z は地形のます目（8m）に合わせてある。R があれば、島をその大きさの陸地でつぎ足す
export const SITES = {
  taka: { x: -1300, z: 1404, y: 3 }, villa: { x: 1150, z: 868, y: .1 }, fire: { x: 1042, z: -396, y: 2.2, R: 84 }, light: { x: -984, z: 952, y: .1, R: 82 }, lost: { x: -148, z: 2160, y: .1, R: 86 },
};
// 豪邸の敷地か（木や草を生やさない所）
export const onSite = (x, z) => Object.values(SITES).some(s => Math.abs(x - s.x) < 58 && z - s.z > -50 && z - s.z < 64);
export function siteH(s, x, z, h) {
  const a = x - s.x, b = z - s.z, d = Math.hypot(a, b - 6); if (s.R) h = Math.max(h, d < s.R ? s.y : s.y - (d - s.R) * (s.y > 1 ? .12 : .045) - Math.max(0, d - s.R - 45) * .2); if (d < 100) h = s.y + (h - s.y) * ss(70, 100, d);
  const ox = Math.max(0, Math.abs(a) - PX), oz = Math.max(0, PB - b); if (Math.abs(a) < PX - 9 && b > PB + 9) return Math.min(h, s.y); return Math.max(h, s.y + (PY - .5) * (1 - ss(-18, 12, b)) * (1 - ss(5, 22, Math.hypot(ox, oz))));
}
