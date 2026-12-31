// 南の新しい街「星浜市」と大橋、海に浮かぶ4つの島
import * as THREE from 'three';
import { fbm, smooth, noise, seeded } from './util.js';
import { G } from './world.js';
import { SJ0, SJ1, ZB, bridgeY } from './grid.js';
import { ribbon, bush } from './west.js';
import { flight, H } from './skytower.js';
import { isleLot } from './homes.js';
import { SITES, siteH, onSite } from './sites.js';
import { shores, ISLE_IDS } from './islands.js';

/* ---------- 島の形 ---------- */
const dist = (q, x, z) => Math.hypot(x - q.x, z - q.z), wob = (x, z) => (noise(x * .02 + 3, z * .02 + 8) - .5) * 26;
const flatIsle = (q, R) => (x, z) => { const d = dist(q, x, z) + wob(x, z) * smooth(R * .7, R, dist(q, x, z)); return Math.max(d < R ? .1 : .1 - (d - R) * .045 - Math.max(0, d - R - 45) * .2, -14); };
const CORAL = { name: '椰子ノ島', x: 1150, z: 900, r: 320, s: 8, R: 165 }, FIRE = { name: '火の島', x: 1290, z: -420, r: 344, s: 8 }, LIGHT = { name: '灯台島', x: -860, z: 960, r: 128, s: 6, R: 42 }, LOST = { name: '忘れ島', x: -300, z: 2160, r: 208, s: 8, R: 88 };
for (const q of [CORAL, LIGHT, LOST]) { q.h = flatIsle(q, q.R); q.sand = (x, z, h, n) => Math.max(smooth(q.R * .82, q.R * .96, dist(q, x, z) + n * 8), h < 0 ? 1 : 0); q.grass = (x, z) => dist(q, x, z) < q.R * .8 && !q.no?.(x, z); }
CORAL.no = (x, z) => Math.abs(dist(CORAL, x, z) - 112) < 6 || Math.abs(x - CORAL.x) < 30 && z > CORAL.z && z < CORAL.z + 110 || Math.abs(x - CORAL.x) < 3 && z < CORAL.z - 60 || Math.hypot(x - CORAL.x - 62, z - CORAL.z) < 14; LOST.no = (x, z) => Math.abs(x - LOST.x) < 40 && Math.abs(z - LOST.z) < 36;
FIRE.h = (x, z) => { const d = dist(FIRE, x, z), a = Math.atan2(z - FIRE.z, x - FIRE.x), e = d + (noise(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9) - .5) * 50 * smooth(60, 200, d); let h = e < 215 ? 2.2 + 104 * Math.pow(Math.max(0, 1 - e / 200), 1.35) : 2.2 - (e - 215) * .13; if (d < 46) h = Math.min(h, 60 + (d - 20) * .95); if (d < 21) h = 60; if (h > 4 && d > 40) h += (fbm(x * .03, z * .03) - .5) * 9 * smooth(4, 18, h); const s = Math.hypot(x - FIRE.x, z - FIRE.z - 176); return Math.max(s < 60 ? h + (2.4 - h) * smooth(60, 34, s) : h, -14); };
FIRE.sand = (x, z, h) => h < 1.6 ? 1 : 0; FIRE.paint = (c, t, x, z, h) => { if (h > 1.6) c.lerp(t.set(h > 62 ? '#3a2f2c' : '#5a4a40'), smooth(16, 60, h) * .92); if (h < 2 && h > -3) c.lerp(t.set('#4b4440'), .7); }; FIRE.grass = (x, z, h) => h > 2.6 && h < 22 && Math.hypot(x - FIRE.x, z - FIRE.z - 176) > 32;
// 豪邸の土地: 島の形に陸地と丘を足す。px〜nz は地形の範囲
Object.assign(FIRE, { px: 882, pz0: -764, nx: 94, nz: 86 }); Object.assign(LIGHT, { s: 8, px: -1144, pz0: 824, nx: 53, nz: 34 }); Object.assign(LOST, { px: -508, pz0: 1952, nx: 70, nz: 54 });
for (const [q, id] of [[CORAL, 'villa'], [FIRE, 'fire'], [LIGHT, 'light'], [LOST, 'lost']]) { const s = SITES[id], h = q.h, g = q.grass, f = q.sand, rim = (x, z) => s.R ? Math.hypot(x - s.x, z - s.z - 6) / s.R : 9; q.site = s; q.h = (x, z) => siteH(s, x, z, h(x, z)); q.grass = (x, z, y) => !onSite(x, z) && (g(x, z, y) || rim(x, z) < .8); q.sand = (x, z, y, n) => y > 1.2 && rim(x, z) < 1.1 ? 0 : Math.min(f(x, z, y, n), s.y < 1 ? smooth(.82, .97, rim(x, z) + n * .06) + (y < 0 ? 1 : 0) : 1); }
CORAL.pz = 670; FIRE.pz = -166; LIGHT.pz = LIGHT.z + 90; LOST.pz = LOST.z - 144; // 桟橋の位置
export const ISLES = [CORAL, FIRE, LIGHT, LOST];
export const isleAt = (x, z) => ISLES.find(q => dist(q, x, z) < q.r || Math.hypot(x - q.site.x, z - q.site.z) < 130) || null;

/* ---------- 星浜市 ---------- */
const TYPE = { '3,16': 'bank5', '4,16': 'lux4', '4,18': 'park', '6,20': 'sky', '2,19': 'bank6', '7,17': 'bank7', '0,17': 'lux5', '7,21': 'lux6', '1,21': 'palace', '0,20': 'hideout', '8,19': 'hideout', '6,17': 'konbini', '2,17': 'konbini', '3,21': 'konbini', '8,21': 'konbini', '5,18': 'paint', '-1,19': 'paint', '8,16': 'park', '5,20': 'jewel', '2,21': 'jewel2', '-2,18': 'park', '-2,21': 'konbini', '9,21': 'hideout', '9,18': 'park', '2,20': 'food', '-1,17': 'lot' };
export function south(W) {
  for (let i = -3; i < 10; i++) for (let j = SJ0; j < SJ1; j++) { const c = i >= 1 && i <= 7 && j >= 17 && j <= 21, r = j === 23 || j === 22 && (i < 2 || i > 6) || i === -3 && j < 21, t = TYPE[i + ',' + j] || (r ? 'res' : c ? 'down' : 'mid'); if (t === 'res' || t === 'park') W.green.set(i + ',' + j, t); W.block(i, j, t, { res: r, tall: c && (i === 3 || i === 4 || i === 5), tree: 1, wire: i === -3 }); }
  span(W, ZB[0], '#eef1f2'); const R = W.rng; for (let x = -550; x < 480; x += 15) W.tree('palm', x + R.range(-3, 3), 1697 + R.range(-3, 3), R.range(.9, 1.3));
  for (let k = 0; k < 23; k++) { const x = -530 + k * 43, z = 1716 + R.range(-6, 6), y = W.ground(x, z); W.b.at('metal', new THREE.CylinderGeometry(.04, .04, 2.3, 6), x, y + 1.15, z, '#eee'); W.b.at('plain', new THREE.ConeGeometry(1.6, .6, 10), x, y + 2.3, z, R.pick(['#3aa6a0', '#f0b429', '#f3ede0', '#e2672d'])); W.b.box('plain', x + 1.5, y + .05, z, .9, .12, 2, { color: '#f7f2e6' }); }
  W.pier(200, 1706, 1816, 4); W.boats.push(['motor', 203.8, 1806, 0], ['jetski', 196.8, 1808, 0], ['fishing', 205, 1788, 0]);
}
// 潮風市と星浜市をつなぐ大橋。白い主塔から吊る
export function span(W, { x: X, z: Z0 }, c) {
  const o = Z0 - 640, b = W.b, y = z => bridgeY(X, z) ?? 0, pts = []; for (let z = o + 646; z <= o + 1034; z += 4) pts.push({ x: X, z, y: y(z) }); ribbon(W, pts, 7.4, 'asphalt', .03);
  for (let z = o + 649; z < o + 1031; z += 6) {
    const m = z + 3, h = y(m), rx = -Math.atan2(y(z + 6) - y(z), 6), L = 6.1, at = (mat, w, t, x, e, col) => b.at(mat, new THREE.BoxGeometry(w, t, L), X + x, h + e, m, col, 0, 1, 1, 1, rx);
    at('concrete', 16.6, 1, 0, -.55, '#cfd2d2'); for (const s of [-1, 1]) { at('plain', .3, .55, s * 7.9, .27, '#e9e6de'); at('metal', .12, .1, s * 7.9, 1.05, c); b.box('metal', X + s * 7.9, h + .4, z, .1, .7, .1, { color: c }); W.col.box(X + s * 7.9, m, .4, 6.2, h - 1.5, h + 1.6); }
    if (((z - o - 649) / 6) % 2) b.at('mark', new THREE.BoxGeometry(.18, .02, 4), X, h + .05, m, '#e6e4dc', 0, 1, 1, 1, rx); if (((z - o - 649) / 6) % 5 === 0 && h > 1) for (const s of [-1, 1]) { b.box('metal', X + s * 7.9, h, z, .14, 6, .14, { color: '#8d9296' }); b.box('glow', X + s * 7.4, h + 6, z, .9, .12, .3, { color: '#cfeaff' }); }
  }
  for (const z of [o + 772, o + 908]) for (const s of [-1, 1]) { b.box('plain', X + s * 9.4, -14, z, 2, 78, 2.6, { color: c }); W.col.box(X + s * 9.4, z, 2, 2.6, -14, 64); b.box('glow', X + s * 9.4, 64, z, .8, .8, .8, { color: '#ff4a38' }); for (const d of [-1, 1]) for (let k = 1; k <= 7; k++) { const e = d * k * 9.4, P = new THREE.Vector3(X + s * 9.2, 62 - k * 2.4, z), Q = new THREE.Vector3(X + s * 8.1, y(z + e) + .5, z + e), D = Q.clone().sub(P), l = D.length(); b.geo('plain', new THREE.BoxGeometry(.14, l, .14), new THREE.Matrix4().compose(P.add(Q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D.normalize()), new THREE.Vector3(1, 1, 1)), '#dfe8ee'); } if (s > 0) for (const h of [4.4, 34, 58]) b.box('plain', X, h, z, 19, 2, 2, { color: c }); }
  for (const z of [o + 710, o + 840, o + 970]) b.box('concrete', X, -14, z, 12, 14 + y(z) - 1, 4, { color: '#bfc2c0' });
}
/* ---------- 島の中身 ---------- */
export function isles(W) {
  const old = W.rng; for (let k = 0; k < 1967; k++) old(); W.rng = seeded(77); // 島の作りを変えても、ほかの街の形が変わらないようにする
  const b = W.b, R = W.rng, parasol = (x, z, c) => { b.at('metal', new THREE.CylinderGeometry(.04, .04, 2.3, 6), x, G + 1.1, z, '#eee'); b.at('plain', new THREE.ConeGeometry(1.7, .6, 10), x, G + 2.3, z, c); b.box('plain', x + 1.5, G, z, .9, .14, 2, { color: '#f7f2e6' }); };
  { // 椰子ノ島: リゾートホテルとプールヴィラ
    const { x, z } = CORAL, ring = []; for (let k = 0; k <= 72; k++) { const a = k / 72 * 6.2832; ring.push({ x: x + Math.cos(a) * 112, y: .1, z: z + Math.sin(a) * 112 }); } ribbon(W, ring, 4.4, 'asphalt', .03); W.flat('concrete', x, z - 86, 5, 50, .17, '#e4dccb', .4); W.flat('asphalt', x, z + 48, 13, 44, .15, '#fff', .4); W.konbini(x + 54, z + 66); for (let k = 0; k < 5; k++) parasol(x - 66 + k * 5, z + 62 + (k % 2) * 3, ['#e2672d', '#3aa6a0'][k % 2]);
    b.at('mark', new THREE.CircleGeometry(9, 32).rotateX(-Math.PI / 2), x + 62, .16, z, '#3c6f8a'); b.at('mark', new THREE.RingGeometry(7.6, 8.2, 32).rotateX(-Math.PI / 2), x + 62, .18, z, '#ffffff'); W.planes.push({ type: 'heli', x: x + 62, z, h: 0 });
    for (const [a, c, t] of [[-20, 82, 'coupe'], [-14, 82, 'bike'], [16, 82, 'kei'], [22, 82, 'suv']]) W.parking.push({ x: x + a, z: z + c, h: 0, type: t, show: 1 }); W.flat('asphalt', x, z + 88, 58, 40, .12, '#fff', .5);
    for (let k = 0; k < 120; k++) { const a = R() * 6.28, r = 52 + R() * 112, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (CORAL.no(px, pz) || onSite(px, pz) || Math.abs(px - x) < 34 && pz > z || Math.hypot(px - x - 54, pz - z - 66) < 15 || Math.hypot(px - x + 56, pz - z - 63) < 14 || Math.hypot(px - x + 76, pz - z - 40) < 22 || Math.abs(px - x) < 8) continue; W.tree('palm', px, pz, R.range(.9, 1.5)); } for (const [a, c] of [[70, 40], [66, -50], [-70, -40]]) bush(W, x + a, z + c); for (const k of [0, 1, 2, 3, 4, 5]) W.lamp(x + Math.cos(k * 1.05 + .5) * 106, z + Math.sin(k * 1.05 + .5) * 106, 0);
    W.pier(x, z - 236, z - 150, 4, .25); W.pier(x, z - 240, z - 236, 18, .25); W.boats.push(['motor', x + 3.8, z - 222, 0], ['jetski', x - 3.2, z - 226, 0], ['jetski', x - 3.2, z - 219, 0], ['fishing', x + 14, z - 233, 1.57]);
  }
  { // 火の島: 火山、火口の宝箱、温泉
    const { x, z } = FIRE, y = 60.5; b.at('glow', new THREE.CircleGeometry(20, 28).rotateX(-Math.PI / 2), x, y, z, '#ff6a1f'); for (let k = 0; k < 16; k++) { const a = k * 2.4, r = 3 + (k * 7) % 15; b.at('plain', new THREE.IcosahedronGeometry(1.4 + (k % 3) * .6, 0), x + Math.cos(a) * r, y - .3, z + Math.sin(a) * r, '#2a201d', k, 1, .35, 1); } W.lava = { x, z, r: 19, y: y + .4 };
    const cx = x + 44, cz = z + 4, cy = W.base(cx, cz); b.box('wood', cx, cy - .3, cz, 1.7, 1.1, 1.1, { color: '#7a4a24' }); for (const s of [-.6, .6]) b.box('metal', cx + s, cy - .3, cz, .14, 1.16, 1.16, { color: '#d8b45a' }); W.col.box(cx, cz, 1.7, 1.1, cy - 1, cy + .8); W.places.push({ x: cx, z: cz + 1.6, y: W.base(cx, cz + 1.6), kind: 'tchest', cd: 0 });
    const s = z + 176, h = W.base(x, s); for (const [a, c, r] of [[-7, 4, 5.4], [8, 0, 4.2]]) { for (let k = 0; k < 18; k++) { const q = k / 18 * 6.28; b.at('concrete', new THREE.IcosahedronGeometry(.75, 0), x + a + Math.cos(q) * r, h + .15, s + c + Math.sin(q) * r, '#7d766a', k); } b.at('water2', new THREE.CircleGeometry(r - .2, 24).rotateX(-Math.PI / 2), x + a, h + .3, s + c, '#d8f0ea'); W.places.push({ x: x + a, z: s + c, y: h, kind: 'onsen' }); } W.steam.push([x - 7, h + .4, s + 4], [x + 8, h + .4, s]);
    for (const q of [-1, 1]) W.solid('wood', x + q * 5, h - 1, s + 15, .4, 5.4, .4, { color: '#5b3a26' }); W.sign('signB', 28, x, h + 3.4, s + 15.2, 9.6, 1.3); W.pier(x, s + 28, s + 92, 4, .3); W.solid('wood', x, h - 2.4, s + 26, 4, 2.2, 5, { color: '#a88a66' }); W.boats.push(['motor', x + 3.8, s + 82, 0], ['jetski', x - 3.2, s + 82, 0]);
    for (let k = 0; k < 220; k++) { const a = R() * 6.28, r = 90 + R() * 115, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, g = W.base(px, pz); if (g < 2.4 || g > 34 || onSite(px, pz) || Math.hypot(px - x, pz - s) < 36) continue; W.tree(R() < .6 ? 'cedar' : 'palm', px, pz, R.range(.8, 1.5)); }
  }
  { // 灯台島: 階段で上がれる灯台
    const { x, z } = LIGHT, F = 7, put = f => (m, px, y, pz, w, hh, d, color, ghost) => { b.box(m, x + px, G + f * H + y, z + pz, w, hh, d, { color, u: .5, v: .5 }); if (!ghost) W.col.box(x + px, z + pz, w, d, G + f * H + y, G + f * H + y + hh); }, T = F * H;
    for (let f = 0; f < F; f++) { const P = put(f), c = f % 2 ? '#c8302a' : '#f7f5ef'; flight(P, 0, 2); if (f) P('concrete', 0, -.3, 2.8, 4.8, .3, 1.6, '#c9ccce'); for (const s of [-1, 1]) P('plain', s * 2.55, 0, 0, .3, H, 7.6, c); P('plain', 0, 0, -3.75, 5.4, H, .3, c); if (f) P('plain', 0, 0, 3.75, 5.4, H, .3, c); else { for (const s of [-1, 1]) P('plain', s * 1.75, 0, 3.75, 1.9, H, .3, c); P('plain', 0, 2.5, 3.75, 1.7, H - 2.5, .3, c); P('plain', 1.2, 0, 1.9, 2.2, 2.7, .15, '#e9e4da'); } P('glow', 2.36, 2.7, 2.8, .06, .3, .5, '#ffe9c0', 1); P('dark', 0, 1.4, 3.92, .8, 1.1, .04, f ? '#3d5560' : '#c8302a', 1); }
    const P = put(F); P('concrete', 0, -.3, 5, 11, .3, 6, '#dcdcd6'); for (const s of [-1, 1]) P('concrete', s * 4.05, -.3, -1.75, 2.9, .3, 7.5, '#dcdcd6'); P('concrete', 0, -.3, -4.75, 11, .3, 1.7, '#dcdcd6'); P('plain', 0, 0, -3.6, 5, 2.2, .2, '#f7f5ef'); for (const s of [-1, 1]) { P('plain', s * 2.45, 0, -.9, .2, 1.1, 5.6, '#f7f5ef'); P('metal', s * 5.4, 0, 1.2, .12, 1.05, 13.4, '#c8302a'); P('metal', 0, 0, s > 0 ? 7.9 : -5.5, 10.9, 1.05, .12, '#c8302a'); for (const q of [-1, 1]) P('metal', s * 1.9, 0, 5.6 + q * 1.6, .2, 3.6, .2, '#3b4043'); }
    P('plain', 0, 0, 5.6, 1.4, 1, 1.4, '#3b4043'); P('glow', 0, 1, 5.6, 1.1, 1.8, 1.1, '#ffe08a', 1); P('plain', 0, 3.6, 5.6, 5.2, .35, 4.6, '#c8302a'); W.beacon = { x, z: z + 5.6, y: G + T + 1.9 };
    W.pier(x, z + 34, z + 104, 4, .25); W.boats.push(['motor', x + 3.8, z + 94, 0], ['fishing', x - 5, z + 90, 0]); for (let k = 0; k < 14; k++) { const a = k * .45, r = 22 + (k * 7) % 14; if (Math.abs(Math.cos(a) * r) > 5) W.tree(k % 3 ? 'round' : 'palm', x + Math.cos(a) * r, z + Math.sin(a) * r, R.range(.7, 1.1)); }
  }
  { // 忘れ島: 密輸団の倉庫あと
    const { x, z } = LOST; W.flat('concrete', x, z, 66, 62, .14, '#a9a59c', .4); W.port(x, z); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.28, h = R.range(1.4, 5), px = x + Math.cos(a) * 58, pz = z + Math.sin(a) * 58; b.at('concrete', new THREE.CylinderGeometry(.7, .85, h, 10), px, G + h / 2, pz, '#a39c8c'); W.col.box(px, pz, 1.4, 1.4, 0, h); } W.planes.push({ type: 'heli', x: x + 6, z: z + 44, h: 1.2 });
    for (let k = 0; k < 90; k++) { const a = R() * 6.28, r = 46 + R() * 44, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (LOST.no(px, pz) || Math.hypot(px - x - 6, pz - z - 44) < 14 || Math.abs(px - x) < 5) continue; W.tree('palm', px, pz, R.range(.9, 1.5)); } bush(W, x - 44, z + 8); bush(W, x + 46, z - 12); W.pier(x, z - 158, z - 80, 4, .25); W.boats.push(['motor', x + 3.8, z - 146, 0], ['fishing', x - 5, z - 142, 0]);
  }
  shores(W); W.rng = old; for (const id of ISLE_IDS) isleLot(W, id);
}
