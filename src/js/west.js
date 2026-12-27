// 西の新しい街「月見市」: 大橋、サーキット、車屋さん、隠れ場所
import * as THREE from 'three';
import { Builder, canvasTex } from './util.js';
import { G } from './world.js';
import { WI0, WI1, NZ, XB, bridgeY } from './grid.js';

const LAP = new THREE.CatmullRomCurve3([[-900, -330], [-1040, -330], [-1105, -390], [-1060, -450], [-960, -432], [-930, -490], [-1040, -540], [-1030, -605], [-880, -600], [-740, -610], [-670, -550], [-720, -480], [-800, -500], [-830, -440], [-720, -410], [-665, -355], [-760, -328]].map(p => new THREE.Vector3(p[0], 0, p[1])), true, 'centripetal');
export const LAPS = LAP.getSpacedPoints(360), PAD = { x: -890, z: -379, w: 104, d: 46 };
export const onTrack = (x, z, r = 9) => { if (z > -250 || x > -560) return false; if (Math.abs(x - PAD.x) < PAD.w / 2 + r - 8 && Math.abs(z - PAD.z) < PAD.d / 2 + r - 8 || Math.abs(x + 880) < r - 1 && z > -372) return true; for (const p of LAPS) if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return true; return false; };

const TYPE = { '-6,1': 'lux', '-8,2': 'bank2', '-7,4': 'lot', '-9,1': 'park', '-9,3': 'hideout', '-5,4': 'hideout', '-6,5': 'paint', '-10,2': 'konbini', '-6,3': 'konbini', '-5,1': 'hideout', '-7,3': 'bank4', '-8,4': 'lux3', '-8,7': 'jewel3', '-7,6': 'park', '-10,8': 'konbini', '-5,8': 'konbini', '-11,6': 'hideout', '-6,9': 'hideout', '-9,9': 'paint', '-12,5': 'park', '-11,3': 'konbini', '-5,6': 'lot' };
export function west(W) {
  for (let i = WI0; i < WI1; i++) for (let j = 0; j < NZ - 1; j++) { const c = i >= -9 && i <= -6, r = j === 0 || j === 10 || i === -12 || i === -11 && j < 5, t = TYPE[i + ',' + j] || (r ? 'res' : c && (j >= 1 && j <= 4 || j >= 6 && j <= 8) ? 'down' : 'mid'); if (t === 'res' || t === 'park') W.green.set(i + ',' + j, t); W.block(i, j, t, { res: r, tall: c && (j === 2 || j === 3 || j === 7), tree: 1, wire: i <= -11 }); }
  bridge(W, XB[0], '#c9432f'); circuit(W); const R = W.rng;
  for (let k = 0; k < 420; k++) { const x = R.range(-1350, -596), z = R.range(-660, 726); if (x > -1302 && x < -616 && z > -262 && z < 662 || onTrack(x, z, 17) || Math.abs(z + 160) < 14 || W.base(x, z) < -.4) continue; W.tree(R() < .5 ? 'cedar' : 'round', x, z, R.range(.8, 1.6)); }
}
export const ribbon = (W, pts, half, mat, y, uv = .5) => { // 中心線にそった帯
  const p = [], n = [], u = [], c = [], I = []; pts.forEach((q, i) => { const a = pts[Math.max(0, i - 1)], e = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(e.x - a.x, e.z - a.z) || 1, nx = -(e.z - a.z) / l, nz = (e.x - a.x) / l; for (const k of [-1, 1]) { const x = q.x + nx * half * k, z = q.z + nz * half * k; p.push(x, q.y + y, z); n.push(0, 1, 0); u.push(x * uv, z * uv); c.push(1, 1, 1); } if (i) { const o = i * 2; I.push(o - 2, o - 1, o, o, o - 1, o + 1); } });
  const m = new THREE.Mesh(Builder.toGeo({ p, n, u, c, i: I }), W.mats[mat].clone()); m.material.side = THREE.DoubleSide; m.receiveShadow = true; W.group.add(m); if (mat === 'asphalt') W.wetMats.push(m.material); return m;
};
export function bridge(W, { x: X0, z: Z }, col) {
  const o = X0 + 320, b = W.b, y = x => bridgeY(x, Z) ?? 0, pts = []; for (let x = o - 326; x >= o - 634; x -= 4) pts.push({ x, z: Z, y: y(x) }); ribbon(W, pts, 7.4, 'asphalt', .03);
  for (let x = o - 329; x > o - 631; x -= 6) {
    const m = x - 3, h = y(m), a = Math.atan2(y(x - 6) - y(x), -6), L = 6.1, rz = Math.atan2(y(x) - y(x - 6), 6); void a;
    b.at('concrete', new THREE.BoxGeometry(L, 1, 16.6), m, h - .55, Z, '#cfd2d2', 0, 1, 1, 1, 0, rz); for (const s of [-1, 1]) { b.at('plain', new THREE.BoxGeometry(L, .55, .3), m, h + .27, Z + s * 7.9, '#e9e6de', 0, 1, 1, 1, 0, rz); b.at('metal', new THREE.BoxGeometry(L, .1, .12), m, h + 1.05, Z + s * 7.9, col, 0, 1, 1, 1, 0, rz); b.box('metal', x, h + .4, Z + s * 7.9, .1, .7, .1, { color: col }); W.col.box(m, Z + s * 7.9, 6.2, .4, h - 1.5, h + 1.6); }
    if (Math.round((x - o + 329) / 6) % 2) b.at('mark', new THREE.BoxGeometry(4, .02, .18), m, h + .05, Z, '#e6e4dc', 0, 1, 1, 1, 0, rz);
    if (Math.round((x - o + 329) / 6) % 5 === 0 && h > 1) for (const s of [-1, 1]) { b.box('metal', x, h, Z + s * 7.9, .14, 6, .14, { color: '#8d9296' }); b.box('glow', x, h + 6, Z + s * 7.4, .3, .12, .9, { color: '#ffe2ad' }); }
  }
  for (const x of [o - 420, o - 548]) { for (const s of [-1, 1]) { b.box('metal', x, -14, Z + s * 9.4, 2.6, 62, 2, { color: col }); W.col.box(x, Z + s * 9.4, 2.6, 2, -14, 48); b.box('glow', x, 48, Z + s * 9.4, .8, .8, .8, { color: '#ff4a38' }); for (const d of [-1, 1]) for (let k = 1; k <= 6; k++) { const e = d * k * 10, P = new THREE.Vector3(x, 46 - k * 2.2, Z + s * 9.2), Q = new THREE.Vector3(x + e, y(x + e) + .5, Z + s * 8.1), D = Q.clone().sub(P), l = D.length(); b.geo('plain', new THREE.BoxGeometry(.14, l, .14), new THREE.Matrix4().compose(P.add(Q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), new THREE.Vector3(1, 1, 1)), '#f0eee8'); } } for (const h of [4.4, 30, 44]) b.box('metal', x, h, Z, 2, 2, 19, { color: col }); }
  for (const x of [o - 385, o - 484, o - 585]) b.box('concrete', x, -14, Z, 4, 14 + y(x) - 1, 12, { color: '#bfc2c0' });
}
function circuit(W) {
  const b = W.b, R = W.rng, pts = LAPS.map(p => ({ x: p.x, y: 0, z: p.z })); ribbon(W, pts, 7.5, 'asphalt', .06); W.flat('asphalt', PAD.x, PAD.z, PAD.w, PAD.d, .05, '#fff', .5); W.flat('asphalt', -880, -298, 14, 104, .045, '#fff', .5);
  const n = pts.length - 1; for (let i = 0; i < n; i++) { const q = pts[i], e = pts[(i + 1) % n], l = Math.hypot(e.x - q.x, e.z - q.z) || 1, dx = (e.x - q.x) / l, dz = (e.z - q.z) / l, ry = Math.atan2(dx, dz); for (const s of [-1, 1]) { b.box('mark', q.x - dz * s * 7.7, .05, q.z + dx * s * 7.7, 1, .05, l + .15, { ry, color: i % 2 ? '#d2382a' : '#f3f0e8' }); if (i % 2 === 0) { const x = q.x - dz * s * 13, z = q.z + dx * s * 13; if (!onTrack(x, z, 12)) { b.box('plain', x, 0, z, .8, .8, l * 1.7, { ry, color: i % 4 ? '#f3f0e8' : '#2f6b9a' }); W.col.box(x, z, 1.5, 1.5, 0, .9); } } } }
  for (let k = 0; k < 14; k++) b.box('mark', -820 + (k % 2) * .9, .07, -335 + (k >> 1) * 2, .9, .02, 1, { color: k % 4 < 2 ? '#fff' : '#fff' }); const sx = -826; b.box('metal', sx, 0, -319, .4, 7, .4, { color: '#d9dcdd' }); b.box('metal', sx, 0, -339, .4, 7, .4, { color: '#d9dcdd' }); W.col.box(sx, -319, .6, .6, 0, 7); W.col.box(sx, -339, .6, .6, 0, 7); W.sign('signB', 14, sx, 6, -329, 18, 2, Math.PI / 2, true);
  for (let r = 0; r < 5; r++) W.solid('concrete', -770, 0, -303 + r * 2, 70, 1 + r * .9, 2, { color: r % 2 ? '#c9ccce' : '#b9bec2' }); b.box('metal', -770, 8.6, -297, 74, .3, 12, { color: '#e2672d' }); for (const k of [-1, 0, 1]) W.solid('metal', -770 + k * 32, 0, -292.5, .5, 8.6, .5, { color: '#8d9296' });
  for (let k = 0; k < 9; k++) W.prop('cone', PAD.x - 32 + k * 8, PAD.z + (k % 2 ? 6 : -6)); for (const [x, z] of [[-930, -362], [-850, -362], [-930, -398], [-850, -398], [-1000, -345], [-700, -340]]) W.lamp(x, z, 0);
  ['coupe', 'sports', 'coupe', 'super'].forEach((type, k) => W.parking.push({ x: -918 + k * 5, z: -300, h: Math.PI, type, show: 1 })); W.flat('asphalt', -910, -300, 46, 14, .044, '#fff', .5); void R;
}
/* ---------- 車屋さん ---------- */
export function showroom(W, x, z, o) {
  const b = W.b, R = W.rng, zz = z + 5, y = G; W.room(x, zz, 48, 20, 5.6, { wall: o.wall, floor: '#dfe2e4', glassFront: true, doorW: 12, ceil: '#f1f2f2' }); b.box('plain', x, y + 5.8, zz, 48.6, 1.7, 20.6, { color: o.color }); W.sign('signB', o.sign, x, y + 5.6, zz + 10.4, 20, 2.1);
  for (const s of [-1, 1]) for (const k of [8, 18]) { b.box('glow', x + s * k, y + 5.45, zz, .4, .06, 14, { color: '#fff' }); b.at('plain', new THREE.CylinderGeometry(3, 3, .04, 36), x + s * (k - 1), y + .04, zz + 1, o.color); } W.lights.push([x - 11, zz, y + 5, 60], [x + 11, zz, y + 5, 60]);
  o.cars.forEach((type, k) => W.parking.push({ x: x + [-17, -7, 7, 17][k], z: zz + 1, h: [.5, .35, -.35, -.5][k], type, color: o.paint?.[k], show: 1 })); for (let k = -2; k <= 2; k++) W.parking.push({ x: x + k * 6, z: z + 23, h: 0, type: o.out[(k + 2) % o.out.length], show: 1 });
  W.solid('wood', x, y, zz - 7, 5, 1.05, .8, { color: '#3c3f42' }); b.box('plain', x, y + 1.05, zz - 7, 5.1, .05, .9, { color: '#f2ede2' }); W.places.push({ x, z: zz - 5.8, y, kind: 'cars', name: o.name, list: o.list, keeper: { x, z: zz - 8.2, h: 0 }, cd: 0, out: { x: x + 24, z: z + 27.5, h: Math.PI / 2 } }); W.dealers.push({ x, z: zz });
  W.post(x, zz + 11.8, 8, 'cars'); W.tower(x - 14, z - 17, 24, 20, R.range(18, 40), 0, 'N'); W.tower(x + 14, z - 17, 24, 20, R.range(18, 40), 3, 'N');
}
export const SHOPS = {
  lux: { sign: 10, name: '黒潮オート', wall: '#767d84', color: '#15181b', cars: ['super', 'hyper', 'limo', 'super'], paint: ['#e0a81a', '#f2f3f3', '#101214', '#b3131f'], out: ['suv', 'limo', 'sports', 'suv', 'coupe'], list: ['suv', 'limo', 'super', 'hyper'] },
  lux2: { sign: 20, name: '白鯨モータース', wall: '#e8edf0', color: '#1b4a6b', cars: ['hyper', 'suv', 'limo', 'coupe'], paint: ['#f2f5f7', '#1b4a6b', '#eef0f2', '#6fb3c9'], out: ['suv', 'super', 'coupe', 'limo', 'suv'], list: ['coupe', 'suv', 'limo', 'super', 'hyper'] },
  lux3: { sign: 21, name: 'かぐや自動車', wall: '#cfc6dc', color: '#4a2f6b', cars: ['super', 'coupe', 'hyper', 'suv'], paint: ['#4a2f6b', '#f0d9a6', '#c9b8e6', '#1d1f24'], out: ['coupe', 'sports', 'super', 'suv', 'limo'], list: ['sports', 'coupe', 'suv', 'super', 'hyper'] },
  lux4: { sign: 22, name: '龍宮スーパーカーズ', wall: '#5d7f82', color: '#0e4d52', cars: ['hyper', 'super', 'super', 'hyper'], paint: ['#0e8a8a', '#ffd86b', '#e2672d', '#f2f3f3'], out: ['super', 'sports', 'hyper', 'sports', 'super'], list: ['sports', 'super', 'hyper'] },
  lux5: { sign: 23, name: '星浜インポート', wall: '#efe9e2', color: '#b3131f', cars: ['super', 'limo', 'suv', 'hyper'], paint: ['#b3131f', '#101214', '#2f5fa0', '#e9ebec'], out: ['limo', 'suv', 'coupe', 'suv', 'super'], list: ['suv', 'limo', 'coupe', 'super', 'hyper'] },
  lux6: { sign: 24, name: 'ロイヤル金剛', wall: '#3a3d42', color: '#15181b', cars: ['limo', 'hyper', 'hyper', 'limo'], paint: ['#101214', '#d8b45a', '#b9c0c6', '#f2f3f3'], out: ['limo', 'super', 'limo', 'hyper', 'limo'], list: ['limo', 'super', 'hyper'] },
  lux7: { sign: 36, name: 'のりもの王国', wall: '#f7e2b0', color: '#f0a51e', cars: ['monster', 'formula', 'buggy', 'kart'], out: ['buggy', 'chopper', 'kart', 'scooter', 'cycle'], list: ['cycle', 'scooter', 'kart', 'chopper', 'buggy', 'ambul', 'dozer', 'fire', 'deco', 'monster', 'formula'] },
  lux8: { sign: 45, name: '金剛モータース', wall: '#26282c', color: '#d8b45a', cars: ['open', 'hyper', 'super', 'open'], paint: ['#f5f6f6', '#d8b45a', '#101214', '#c3141f'], out: ['open', 'limo', 'hyper', 'super', 'open'], list: ['open', 'super', 'hyper', 'stretch', 'formula'] },
  lux9: { sign: 37, name: '夜桜オート', wall: '#3a2448', color: '#8f1f4a', cars: ['coupe', 'sports', 'open', 'coupe'], paint: ['#e88fb0', '#7a4fd0', '#f0b8d0', '#1b1d20'], out: ['chopper', 'coupe', 'sports', 'coupe', 'bike'], list: ['coupe', 'sports', 'chopper', 'open', 'deco'] },
  lux10: { sign: 38, name: '雪華モータース', wall: '#dfeaf0', color: '#1f5f8a', cars: ['suv', 'monster', 'limo', 'suv'], paint: ['#f2f6f8', '#2f6fd0', '#26303c', '#c3141f'], out: ['suv', 'buggy', 'suv', 'limo', 'truck'], list: ['truck', 'suv', 'buggy', 'limo', 'monster'] },
  lot: { sign: 11, name: 'カモメ中古車', wall: '#e9e4d4', color: '#1f7f9a', cars: ['coupe', 'sports', 'suv', 'coupe'], out: ['kei', 'sedan', 'coupe', 'truck', 'bike'], list: ['kei', 'sedan', 'coupe', 'sports', 'bike'] },
};
/* ---------- 隠れ場所 ---------- */
export function garage(W, x, z) {
  W.room(x, z, 13, 15, 4.8, { wall: '#5d6b70', floor: '#8f9294', doorW: 8, ceil: '#c9c9c4' }); W.sign('signB', 13, x, G + 4.9, z + 7.9, 12, 1.5); W.lights.push([x, z, G + 4, 28]); const d = new THREE.Mesh(new THREE.BoxGeometry(8, 3.2, .16), new THREE.MeshStandardMaterial({ color: '#aeb4b6', roughness: .5, metalness: .4, map: canvasTex(64, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 8; i++) g.fillRect(0, i * 8, 64, 2); }) })); d.position.set(x, G + 1.6, z + 7.4); d.visible = false; d.userData.skip = 1; W.group.add(d);
  W.solid('metal', x - 5.6, G, z - 6, 1, 1.7, 2, { color: '#b8432f' }); W.hides.push({ kind: 'garage', x, z, r: 5, door: d });
}
export function bin(W, x, z) { const b = W.b; W.solid('metal', x, G, z, 1.9, 1.15, 1.1, { color: '#3f6b57' }); b.at('plain', new THREE.BoxGeometry(2, .08, 1.2), x, G + 1.22, z, '#28332e', 0, 1, 1, 1, .07); for (const s of [-1, 1]) b.box('metal', x + s * .8, G + .5, z, .12, .12, 1.3, { color: '#2b2f2d' }); W.hides.push({ kind: 'bin', x, z, r: 2.1 }); }
export function bush(W, x, z) { W.trees.bush.push([x, W.ground(x, z), z, 1.25, (x * 7 + z) % 6, undefined]); W.trees.bush.push([x + 1.3, W.ground(x + 1.3, z + .6), z + .6, 1, (x + z) % 6, undefined]); W.hides.push({ kind: 'bush', x, z, r: 2 }); }
