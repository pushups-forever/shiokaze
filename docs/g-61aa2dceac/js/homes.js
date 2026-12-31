// 買える家。土地には「売地」の看板だけが立ち、買った瞬間に家がドンと建つ
import { chefAt } from './chef.js';
import * as THREE from 'three';
import { Builder, clamp, yen } from './util.js';
import { G } from './world.js';
import { game } from './state.js';
import { FLOORS } from './skytower.js';
import { E, FL, BAYS, TURN } from './estate.js';
import { villa, GIFT } from './villa.js';
import { T as SKY, DOCK, GIFT_T, FLEET_T, skyRock, skyGarden, skyLift, amaterasu } from './tenku.js';
import { regalia, GIFT_R, FLEET_R } from './regalia.js';
import { FL as DEEP, GX, PF } from './sites.js';
import { shell, forSale, inside, siteOf, GIFT_I, FLEET_I, ISLE_IDS } from './islands.js';

export const HOMES = [
  { id: 'cottage', short: 'コテージ', name: '赤い屋根のコテージ', sub: '潮風市・実家のとなり。ベッドと弾の補充つき', price: 1500000 },
  { id: 'modern', short: 'モダンハウス', name: '屋上テラスのモダンハウス', sub: '潮風市。2階建て、隠れられるガレージつき', price: 6000000 },
  { id: 'sky', short: 'タワマンの部屋', name: 'タワマン最上階の部屋', sub: 'スカイタワー星浜 ' + FLOORS + '階。街ぜんぶが見える', price: 12000000 },
  { id: 'mansion', short: '大豪邸', name: 'プール付き大豪邸', sub: '潮風市。大きなプール、2階建て、スーパーカー1台つき', price: 20000000 },
  { id: 'estate', short: '天空の城', name: '超豪邸「天空の城」', sub: '高速道路の先の専用の島まるごと。地下ガレージに車12台、自家用ジェット、ヘリ、映画館、プール2つつき', price: 100000000 },
  { id: 'tenku', short: '浮遊宮アマテラス', name: '浮遊宮「アマテラス」', sub: '星浜市の北、雲の上に浮かぶ島ごと。カジノ、大水そう、ガラスの展望台、車4台と自家用ヘリつき', price: 300000000 },
  { id: 'regalia', short: 'レガリア', name: '超豪邸「レガリア」', sub: '夜桜市。5階建て＋ガレージ。スーパーカー18台、映画館、スパ、屋上プール、ヘリつき', price: 200000000 },
  { id: 'villa', short: 'パラディーゾ', name: '椰子ノ島「パラディーゾ」', sub: '椰子ノ島まるごと。すべり台つき大プール、スパ、地下ガレージに車14台、ヘリつき', price: 90000000 },
  { id: 'light', short: 'ソレイユ', name: 'マリンパレス「ソレイユ」', sub: '灯台島まるごと。船の形の宮殿。大水そう、屋上プール、地下ガレージに車14台、ヘリつき', price: 110000000 },
  { id: 'lost', short: 'エメラルド', name: '翠の宮「エメラルド」', sub: '忘れ島まるごと。ガラスドームの植物園と滝、地下ガレージに車14台、ヘリつき', price: 130000000 },
  { id: 'taka', short: 'エルドラド', name: '黄金宮「エルドラド」', sub: '宝島まるごと。金のピラミッドとカジノ、地下ガレージに車14台、ヘリつき', price: 180000000 },
  { id: 'fire', short: 'ヴォルカノ', name: '黒曜城「ヴォルカノ」', sub: '火の島まるごと。溶岩のお堀と黒い尖塔、映画館、地下ガレージに車14台、ヘリつき。高速道路から車で行ける', price: 220000000 },
  { id: 'palace', short: 'オーシャンパレス', name: '星浜オーシャンパレス', sub: '星浜市。黒い大豪邸。最高級車1台つき', price: 35000000 },
];
const cap = ['b', 'bi', 'group', 'places', 'lights', 'hides', 'baths', 'parking', 'lifts', 'seats'];
// fn の中で作った物をひとまとめにして、あとから出し入れできるようにする
function prefab(W, fn) {
  const old = {}; for (const k of cap) old[k] = W[k]; const g = new THREE.Group(), cols = [], add = W.col.add; W.b = W.bi = new Builder(W.mats, 0); W.group = g; for (const k of cap.slice(3)) W[k] = []; W.col.add = function (...a) { const c = add.apply(this, a); c.off = 1; cols.push(c); return c; };
  fn(); W.b.build(g, ['glow', 'glass', 'asphalt', 'pave', 'concrete', 'mark', 'water2', 'signB']); const got = {}; for (const k of cap.slice(3)) got[k] = W[k]; delete W.col.add; for (const k of cap) W[k] = old[k]; g.visible = false; g.userData.skip = 1; W.group.add(g);
  return { g, on: false, set(v) { if (this.on === v) return; this.on = v; g.visible = v; for (const c of cols) c.off = !v; for (const k of ['places', 'hides', 'baths', 'lights', 'lifts', 'seats']) for (const q of got[k]) { if (v) W[k].push(q); else W[k].splice(W[k].indexOf(q), 1); } if (game.rooms) for (const q of got.lights) { if (v) game.rooms.push(q); else game.rooms.splice(game.rooms.indexOf(q), 1); } } };
}
const lamp = (W, x, y, z) => { W.b.box('metal', x, y, z, .1, 1.5, .1, { color: '#3b4043' }); W.b.at('glow', new THREE.SphereGeometry(.2, 12, 8), x, y + 1.6, z, '#ffe9c0'); };
const palm = (W, x, z, s = 1) => { W.b.at('leaf', W.treeGeo('palm'), x, G, z, '#ffffff', x * 3, s); W.col.box(x, z, .5, .5, G, 7); };
const sofa = (W, x, y, z, w, c, back = 1) => { W.solid('plain', x, y, z, w, .42, 1, { color: c }); W.b.box('plain', x, y + .42, z + back * .38, w, .42, .24, { color: c }); const n = Math.floor(w / 1.05); for (let k = 0; k < n; k++) W.seats.push({ x: x + (k - (n - 1) / 2) * 1.05, y: y + .5, z, h: back > 0 ? Math.PI : 0 }); };
const bed = (W, x, y, z, id, c) => { W.solid('wood', x, y, z, 2.3, .4, 2.9, { color: '#5b3a26' }); W.b.box('plain', x, y + .4, z, 2.2, .2, 2.8, { color: '#f4f1ea' }); W.b.box('plain', x, y + .5, z + .5, 2.26, .14, 1.8, { color: c }); for (const s of [-1, 1]) W.b.box('plain', x + s * .55, y + .55, z - 1.1, .8, .16, .4, { color: '#fff' }); W.places.push({ x, z: z + 2.1, y, kind: 'bed', home: id, bx: x, bz: z, br: 3 }); W.seats.push({ x, y: y + .82, z: z + .3, h: 0, home: id, pose: 'relax' }); };
const kitchen = (W, x, y, z, w, c) => { W.solid('plain', x, y, z, w, .9, .7, { color: c }); W.b.box('metal', x, y + .9, z, w + .05, .04, .74, { color: '#d9dedf' }); W.b.box('dark', x - w * .25, y + .95, z, .7, .02, .5, { color: '#15181a' }); };
const tv = (W, x, y, z) => { W.solid('wood', x, y, z, 3, .45, .5, { color: '#3a2a20' }); W.b.box('dark', x, y + .55, z, 2.5, 1.35, .08, { color: '#15181a' }); W.b.box('glow', x, y + .6, z + .06, 2.4, 1.25, .02, { color: '#5a9ab5' }); };
const steps = (W, x, z0, n, w, y0, tread, dir, c) => { for (let k = 1; k <= n; k++) W.solid('concrete', x, y0, z0 + dir * (k - .5) * tread, w, k * .2, tread, { color: c }); };
const closet = (W, x, y, z, id) => { W.solid('wood', x, y, z, 1.8, 2.1, .6, { color: '#8a5a34' }); W.b.box('metal', x, y + .9, z + .32, .05, .4, .04, { color: '#d8b45a' }); W.places.push({ x, z: z + 1.2, y, kind: 'closet', home: id }); };
const stash = (W, x, y, z) => { W.solid('metal', x, y, z, 1.3, 1.2, .6, { color: '#55603f' }); W.b.box('metal', x, y + .8, z + .32, .5, .08, .04, { color: '#e8b71f' }); W.places.push({ x, z: z + 1.2, y, kind: 'stash', cd: 0 }); };
const shutter = (W, x, z, w) => { const d = new THREE.Mesh(new THREE.BoxGeometry(w, 3, .16), new THREE.MeshStandardMaterial({ color: '#c9cecf', roughness: .5, metalness: .4 })); d.position.set(x, G + 1.5, z); d.visible = false; W.group.add(d); return d; };
const wall = (W, x, z, w, d, c) => W.solid('plain', x, G, z, w, 1.3, d, { color: c });

function cottage(W, x, z) {
  const y = G, b = W.b; W.flat('concrete', x, z + 8, 3, 38, G + .03, '#d8d3c8'); W.room(x, z - 8, 13, 10, 3.2, { wall: '#f3ead6', floorMat: 'wood', floor: '#e6c59c', doorW: 1.8, sideWin: true }); W.roof(x, y + 3.4, z - 8, 13, 10, 3, '#b8432f'); b.box('plain', x + 4, y + 4, z - 10, 1, 3.4, 1, { color: '#a5532f' });
  bed(W, x - 4.6, y, z - 10.8, 'cottage', '#2f7f6f'); tv(W, x + .4, y, z - 12.4); sofa(W, x + .4, y, z - 8.4, 2.8, '#c98a5a'); kitchen(W, x + 4.6, y, z - 12.3, 2.8, '#7fa88c'); chefAt(W, x + 4.6, y, z - 11.4, 0, 'cottage'); stash(W, x - 1.9, y, z - 12.3); W.lights.push([x, z - 8, y + 2.8, 14]);
  W.solid('wood', x, y, z - 1.6, 9, .16, 2.6, { color: '#a97c52' }); for (const s of [-1, 1]) { b.box('wood', x + s * 4.2, y, z - .5, .16, 2.5, .16, { color: '#f7f3e8' }); lamp(W, x + s * 2.4, y, z + 10); for (let k = 0; k < 8; k++) if (k % 7) b.box('wood', x + s * 7, y, z - 2 + k * 3.4, .12, .9, 2.6, { color: '#f7f3e8' }); } W.roof(x, y + 2.5, z - 1.2, 9.4, 3, .6, '#b8432f');
}
function modern(W, x, z) {
  const y = G, b = W.b, c = '#f4f4f1', y2 = G + 3.8; W.flat('concrete', x + 8, z + 13, 8, 30, G + .03, '#b9bcbd'); W.flat('concrete', x - 6, z + 13, 2.4, 30, G + .03, '#d8d3c8');
  W.room(x - 5, z - 10, 14, 14, 3.6, { wall: c, floorMat: 'wood', floor: '#d9b98c', glassFront: true, doorW: 2.4 }); W.room(x + 8, z - 7, 9, 12, 3.6, { wall: '#5a5f66', floor: '#b9bcbd', doorW: 7 }); W.hides.push({ kind: 'garage', x: x + 8, z: z - 7, r: 5, door: shutter(W, x + 8, z - 1.2, 7) });
  W.solid('plain', x - 5, y + 3.5, z - 10, 15, .3, 15, { color: '#2b2f33' }); sofa(W, x - 6, y, z - 8, 4, '#46525c'); tv(W, x - 6, y, z - 12.4 - 3.6); kitchen(W, x + .4, y, z - 16.2, 2.6, '#2b2f33'); chefAt(W, x + .3, y, z - 15.3, 0, 'modern', 1, 2.1); stash(W, x - 10.6, y, z - 16.2); W.solid('wood', x - .2, y, z - 11, 1.2, .74, 2.6, { color: '#8a5a34' });
  W.room(x - 7, z - 12, 9.6, 9.6, 3, { y: y2, wall: '#8a5a3c', floorMat: 'wood', floor: '#d9b98c', glassFront: true, doorW: 2 }); bed(W, x - 9.4, y2, z - 14.6, 'modern', '#2f5d8a'); closet(W, x - 5.4, y2, z - 16.2, 'modern'); W.lights.push([x - 5, z - 10, y + 3.1, 18], [x - 7, z - 12, y2 + 2.6, 14]);
  steps(W, x + 2.4, z + 5.6, 19, 1.7, y, .36, -1, '#d8d9d6'); W.solid('concrete', x + 2.2, y, z - 2.1, 2.2, 3.8, 1.7, { color: '#d8d9d6' }); W.solid('glass', x + 1.15, y2, z - 1.95, .08, .95, 1.4); W.solid('glass', x - 5.7, y2, z - 2.7, 13.4, .95, .08); W.solid('glass', x - 12.3, y2, z - 4.8, .08, .95, 4); for (const s of [-1, 1]) lamp(W, x - 6 + s * 2, y, z + 14); W.solid('wood', x - 9, y2, z - 5, 1.8, .4, .7, { color: '#a97c52' }); palm(W, x - 11, z + 8, .8);
}
function mansion(W, x, z, o) {
  const y = G, y2 = G + 4.5, b = W.b, c = o.wall, t = o.trim; W.flat('pave', x + 19, z + 12, 13, 34, G + .03, '#d9d4ca', .4); W.flat('pave', x - 7, z + 23, 3, 12, G + .03, '#e4dccb', .4); W.flat('concrete', x, z - 14, 56, 28, G + .02, '#cfcbc0', .3);
  // 塀と門
  wall(W, x, z - 27.6, 55.5, .3, c); for (const s of [-1, 1]) wall(W, x + s * 27.6, z, .3, 55.5, c); wall(W, x - 18.3, z + 27.6, 18.6, .3, c); wall(W, x + 3.2, z + 27.6, 16.4, .3, c); for (const [a, w] of [[-9.2, 1], [-4.8, 1], [11.6, 1], [26.6, 1.4]]) { W.solid('plain', x + a, y, z + 27.6, w * .9, 2.2, .9, { color: t }); b.at('glow', new THREE.SphereGeometry(.24, 12, 8), x + a, y + 2.45, z + 27.6, '#ffe9c0'); }
  // 1階の大広間
  W.room(x - 7, z - 14, 32, 18, 4.3, { wall: c, floor: '#f1ede4', glassFront: true, doorW: 4, ceil: '#f6f3ec' }); W.solid('plain', x - 7, y + 4.22, z - 13.4, 33.4, .28, 20.4, { color: t }); for (const k of [-14, -5, 5, 14]) W.solid('plain', x - 7 + k, y, z - 3.9, .5, 4.3, .5, { color: '#ffffff' });
  sofa(W, x - 13, y, z - 11, 5, '#e6dcc8'); sofa(W, x - 13, y, z - 17.6, 5, '#e6dcc8', -1); W.solid('wood', x - 13, y, z - 14.3, 2.4, .4, 1.3, { color: '#4b3426' }); b.box('plain', x - 13, y + .04, z - 14.3, 8, .02, 8, { color: '#7a2f3e' }); tv(W, x - 13, y, z - 22.4); kitchen(W, x + 4, y, z - 22.3, 8, '#2b2f33'); chefAt(W, x + 7.1, y, z - 21.3, 0, o.id); W.solid('plain', x + 3, y, z - 18.6, 5, 1, 1.3, { color: '#f7f6f2' }); for (let k = 0; k < 4; k++) W.solid('wood', x + 1.2 + k * 1.2, y, z - 17.2, .4, .66, .4, { color: '#a97c52' });
  W.solid('wood', x + 3, y, z - 11, 5.4, .75, 1.6, { color: '#6d4a2c' }); for (let k = 0; k < 4; k++) for (const s of [-1, 1]) W.solid('plain', x + 1 + k * 1.35, y, z - 11 + s * 1.4, .55, .5, .55, { color: '#e6dcc8' }); stash(W, x - 21, y, z - 22.3); b.at('metal', new THREE.TorusGeometry(1.3, .06, 8, 28).rotateX(Math.PI / 2), x - 5, y + 3.3, z - 14, '#d8b45a'); for (let k = 0; k < 10; k++) b.at('glow', new THREE.SphereGeometry(.12, 8, 6), x - 5 + Math.cos(k * .628) * 1.3, y + 3.4, z - 14 + Math.sin(k * .628) * 1.3, '#fff0cf');
  for (const [a, k] of [[-22.9, '#c98a5a'], [8.8, '#5a7fa8']]) { b.box('wood', x + a, y + 1.4, z - 15, .08, 1.9, 3, { color: '#d8b45a' }); b.box('plain', x + a + (a < 0 ? .05 : -.05), y + 1.55, z - 15, .06, 1.6, 2.7, { color: k }); } W.lights.push([x - 12, z - 14, y + 3.6, 34], [x + 2, z - 14, y + 3.6, 34]);
  // 2階の寝室とテラス
  W.room(x - 12, z - 16, 21, 13, 3.4, { y: y2, wall: c, floorMat: 'wood', floor: '#cfa877', glassFront: true, doorW: 2.6 }); b.box('plain', x - 12, y2 + 3.55, z - 15.4, 22.4, .28, 15, { color: t }); bed(W, x - 17, y2, z - 19.6, o.id, o.bed); closet(W, x - 12, y2, z - 21.9, o.id); W.solid('wood', x - 6, y2, z - 21.6, 3, .74, .8, { color: '#b98a5a' }); b.box('dark', x - 6, y2 + .8, z - 21.8, 1.2, .65, .05, { color: '#15181a' }); b.box('glow', x - 6, y2 + .84, z - 21.76, 1.12, .57, .02, { color: '#8fc08a' }); sofa(W, x - 5, y2, z - 14, 3, '#46525c'); W.lights.push([x - 12, z - 16, y2 + 2.9, 24]);
  W.solid('glass', x - 7, y2, z - 3.5, 33, .95, .08); W.solid('glass', x + 9.5, y2, z - 6.7, .08, .95, 6.2); W.solid('glass', x + 9.5, y2, z - 18.2, .08, .95, 9.6); for (const k of [0, 3]) { W.solid('wood', x + 3 + k, y2, z - 8, .8, .35, 2, { color: '#a97c52' }); b.box('plain', x + 3 + k, y2 + .35, z - 8, .8, .1, 2, { color: '#f7f2e6' }); }
  steps(W, x + 10.9, z - .6, 22, 2.2, y, .42, -1, '#e4e0d6'); W.solid('concrete', x + 10.9, y, z - 11.6, 2.4, 4.45, 3.6, { color: '#e4e0d6' }); W.solid('glass', x + 12.05, y2, z - 11.6, .08, .95, 3.6); W.solid('glass', x + 10.9, y2, z - 13.35, 2.4, .95, .08);
  // 車庫
  W.room(x + 19.4, z - 15, 13.6, 16, 3.9, { wall: c, floor: '#b9bcbd', doorW: 11, ceil: '#e4e4e0' }); b.box('plain', x + 19.4, y + 4.1, z - 14.6, 14.6, .28, 17.4, { color: t }); W.hides.push({ kind: 'garage', x: x + 19.4, z: z - 15, r: 5.5, door: shutter(W, x + 19.4, z - 7.1, 11) }); W.lights.push([x + 19.4, z - 15, y + 3.3, 24]);
  // プールとデッキ
  W.pool(x - 9, z + 10, 32, 17, y, '#c9b08a', 4); for (let k = 0; k < 4; k++) { const px = x - 21 + k * 3.2; W.solid('wood', px, y + 1.1, z + 3.3, .8, .3, 2, { color: '#a97c52' }); b.box('plain', px, y + 1.4, z + 3.3, .8, .1, 2, { color: '#f7f2e6' }); if (k % 2 === 0) { b.at('metal', new THREE.CylinderGeometry(.05, .05, 2.5, 6), px + 1.6, y + 2.3, z + 3, '#eee'); b.at('plain', new THREE.ConeGeometry(1.7, .6, 10), px + 1.6, y + 3.7, z + 3, o.sun); } }
  for (const [a, k, s] of [[-25.5, 23.5, 1.1], [9.6, 23.5, 1], [-25.6, -.5, .9], [9.4, 5, .9], [25.8, 24, 1], [12.4, 3, .8]]) palm(W, x + a, z + k, s); for (const [a, k] of [[-10, 24], [-4, 24], [12.6, 14], [12.6, 22], [25.4, 14]]) lamp(W, x + a, y, z + k);
}
const BUILD = {
  regalia, cottage, modern, mansion: (W, x, z) => mansion(W, x, z, { id: 'mansion', wall: '#f7f5ef', trim: '#3b4043', bed: '#7a2f3e', sun: '#e2672d' }), palace: (W, x, z) => mansion(W, x, z, { id: 'palace', wall: '#2f3337', trim: '#c9a45a', bed: '#c9a45a', sun: '#c9a45a' }),
};
export function lot(W, id, x, z, w = 56, d = 56) {
  const h = HOMES.find(q => q.id === id); W.flat('grass', x, z, w, d, G + .018, '#e4e6c8', .45);
  const sale = prefab(W, () => { const b = W.b; W.sign('signB', 26, x, G + 1.2, z + d / 2 - 4.5, Math.min(w * .4, 11), Math.min(w * .4, 11) / 7.4); for (const s of [-1, 1]) W.solid('wood', x + s * Math.min(w * .2, 5), G, z + d / 2 - 4.7, .2, 2.8, .2, { color: '#8a5a34' }); for (const s of [-1, 1]) for (let k = 0; k < Math.floor(d / 4); k++) b.box('wood', x + s * (w / 2 - .5), G, z - d / 2 + 2 + k * 4, .14, .8, .14, { color: '#e2672d' }); W.places.push({ x, z: z + d / 2 + 1, y: G, kind: 'lot', home: id }); });
  sale.set(true); W.lots.push({ ...h, x, z, w, d, sale, house: prefab(W, () => BUILD[id](W, x, z)) });
}
// 島の超豪邸。土地には、看板だけが立っている
export function estateLot(W) {
  const sale = prefab(W, () => { W.sign('signB', 26, E.x, E.y + 1.6, E.z + 6, 16, 2.2); for (const s of [-1, 1]) W.solid('wood', E.x + s * 7, E.y, E.z + 5.8, .4, 4, .4, { color: '#8a5a34' }); W.places.push({ x: E.x, z: E.z + 8, y: E.y, kind: 'lot', home: 'estate' }, { x: E.x, z: E.z + 226, y: E.y, kind: 'lot', home: 'estate' }); }); sale.set(true);
  W.lots.push({ ...HOMES.find(h => h.id === 'estate'), x: E.x, z: E.z, w: 404, d: 450, y: E.y, sale, house: prefab(W, () => villa(W)), gate: { x: E.x, z: E.z + 219 } });
}
// 雲の上の島。島と庭とリフトはいつでもあり、買うと宮殿が建つ
export function skyLot(W) {
  const rock = prefab(W, () => skyRock(W)), garden = prefab(W, () => { skyGarden(W); skyLift(W); }); rock.set(true); garden.set(true); W.skyParts = [rock, garden];
  const sale = prefab(W, () => { W.sign('signB', 26, SKY.x, SKY.y + 1.6, SKY.z - 22, 16, 2.2); W.sign('signB', 26, SKY.x + 12, 1.6, 1014, 7, .96); for (const s of [-1, 1]) { W.solid('wood', SKY.x + s * 7, SKY.y, SKY.z - 22.2, .4, 4, .4, { color: '#8a5a34' }); W.solid('wood', SKY.x + 12 + s * 3, 0, 1013.8, .3, 3, .3, { color: '#8a5a34' }); } W.places.push({ x: SKY.x, z: SKY.z - 20, y: SKY.y, kind: 'lot', home: 'tenku' }, { x: SKY.x + 10, z: 1016, y: 0, kind: 'lot', home: 'tenku' }); }); sale.set(true);
  W.lots.push({ ...HOMES.find(h => h.id === 'tenku'), x: SKY.x, z: SKY.z, w: 204, d: 199, y: SKY.y, high: 1, sale, house: prefab(W, () => amaterasu(W)), gate: { x: DOCK.x, z: 1012 }, start: { x: SKY.x, z: SKY.z + 60, y: SKY.y } });
}
// 島まるごとの豪邸。外側はいつも建っていて、買うと仕切りが消えて中身と車が入る
export function isleLot(W, id) {
  const O = siteOf(id), out = prefab(W, () => shell(W, id)), sale = prefab(W, () => forSale(W, id)); out.set(true); sale.set(true); W.lots.push({ ...HOMES.find(h => h.id === id), x: O.x, z: O.z + 12, w: 96, d: 104, y: O.y, isle: 1, out, sale, house: prefab(W, () => inside(W, id)), door: { x: O.x, z: O.z + 64, y: O.y } });
}
const inLot = (l, v) => Math.abs(v.x - l.x) < l.w / 2 && Math.abs(v.z - l.z) < l.d / 2 && (!l.high || v.y > l.y - 12);
// 自家用の飛行機をそろえる
const FLEET = { ...Object.fromEntries(ISLE_IDS.map(id => [id, [siteOf(id), FLEET_I[id]]])), tenku: [SKY, FLEET_T], regalia: [{ x: 2040, y: .15, z: 1560 }, FLEET_R], estate: [E, [['bizjet', -74, .06, -124, Math.PI], ['bizheli', 0, .06, -140, Math.PI], ['skycar', 36, .06, -140, Math.PI], ['heli', -38, 11.3, -2, 0]]] };
function fleet(l) { if (l.fleet) return; l.fleet = 1; const [O, L] = FLEET[l.id]; for (const [type, x, y, z, h] of L) { const p = { type, x: O.x + x, y: O.y + y, z: O.z + z, h, mine: 1 }; game.world.planes.push(p); const v = game.vehicles.add(type, p.x, p.z, h); v.y = p.y; v.keep = 1; v.stolen = 1; v.home = p; p.veh = v; } }
export class Homes {
  constructor() { this.own = new Set(); this.last = null; this.nav = null; this.been = new Set(); this.t = 0; this.up = []; this.n = 0; }
  has(id) { return this.own.has(id); }
  mine() { return HOMES.filter(h => this.has(h.id)); }
  // いま向かうべき場所。タワマンは入口、エレベーター、部屋の順に変わる
  at(id) {
    const P = game.player, W = game.world; if (id !== 'sky') { const l = W.lots.find(q => q.id === id); if (l.high) return P.y > l.y - 6 && inLot(l, P) ? { x: l.x, z: l.z - 5, y: l.y, end: 1, say: '宮殿の玄関' } : { ...l.gate, y: DOCK.y, say: '空飛ぶリフトの乗り場' }; if (l.door) return { ...l.door, end: 1, say: id === 'fire' ? '高速道路の「ヴォルカノ出口」の先' : '島の豪邸の正面' }; if (l.gate) { const ii = Math.abs(P.x - l.x) < l.w / 2 && Math.abs(P.z - l.z) < l.d / 2; return { x: l.x, z: ii ? l.z + 27 : l.gate.z, y: l.y, end: 1, say: ii ? '本館の玄関' : '高速道路の出口の先' }; } return { x: l.x, z: l.z + l.d / 2 + 1, y: G, end: 1, say: '' }; }
    const T = W.sky, S = W.lifts.find(l => l.n === FLOORS).stops, bed = W.places.find(p => p.kind === 'bed' && p.home === 'sky'), d = Math.hypot(P.x - T.x, P.z - T.z);
    if (d < 40 && Math.abs(P.y - bed.y) < 2) return { x: bed.x, z: bed.z, y: bed.y, end: 1, say: 'この奥の部屋' }; if (d < 40 && P.y > 3) { const s = S.reduce((a, b) => Math.abs(b.y - P.y) < Math.abs(a.y - P.y) ? b : a); return { x: s.x, z: s.z, y: s.y, say: `エレベーターで${FLOORS}階へ` }; }
    return Math.abs(P.x - T.x) < 20 && Math.abs(P.z - T.z) < 13 ? { x: S[0].x, z: S[0].z, y: G, say: `エレベーターで${FLOORS}階へ` } : { x: T.x, z: T.z + 13, y: G, say: `ビルの${FLOORS}階` };
  }
  guide(id) { const h = HOMES.find(q => q.id === id); this.nav = id; game.ui.toast(`${h.short}まで案内する。むらさきの「家」が目印`, 'good'); }
  // 案内中の家か、近くにある自分の家
  pin() { const P = game.player; if (this.nav) return { id: this.nav, ...this.at(this.nav) }; let r = null, m = 170; for (const h of this.mine()) { const l = game.world.lots.find(q => q.id === h.id); if (l && inLot(l, P)) continue; const q = this.at(h.id), d = Math.hypot(q.x - P.x, q.z - P.z) + Math.abs(q.y - P.y); if (d < m && d > 9) { m = d; r = { id: h.id, ...q }; } } return r; }
  buy(id) {
    const h = HOMES.find(q => q.id === id), P = game.player; if (this.has(id)) return; if (game.money < h.price) { game.sfx.bad(); return game.ui.toast(`あと${yen(h.price - game.money)}足りない`, 'bad'); }
    game.money -= h.price; game.sfx.cash(); this.own.add(id); this.last = id; game.ui.closeShop(); const l = game.world.lots.find(q => q.id === id); game.ui.title(h.name, 'ご購入ありがとうございます！'); game.sfx.fanfare();
    if (l) { this.stand(l); l.house.g.scale.y = .02; this.up.push({ l, t: 0 }); if (Math.hypot(P.x - l.x, P.z - l.z) < 90) { P.yaw = P.h = Math.atan2(l.x - P.x, l.z - P.z); P.pitch = .06; game.shake = .7; game.sfx.crash(.5); for (let k = 0; k < 40; k++) { const a = k / 40 * 6.28; if (Math.sin(a) < .75) game.fx.puff(l.x + Math.cos(a) * l.w * .5, G + 1, l.z + Math.sin(a) * l.d * .5, 2, '#d9cdb0', 1.2); } }  if (id === 'estate') GIFT.forEach(([t, c], k) => { const q = k < 2 ? [...TURN[k], k ? -.7 : .7] : BAYS[(k - 2) * 2 + 1], v = game.vehicles.add(t, E.x + q[0], E.z + q[1], q[2], c); v.y = E.y + FL + (k < 2 ? .16 : 0); v.stolen = v.keep = v.mine = 1; }); this.gift(l || { id }); const car = { mansion: 'super', palace: 'hyper' }[id]; if (car) { const v = game.vehicles.add(car, l.x + 19, l.z + 12, 0, '#e0a81a'); v.stolen = 1; v.keep = 1; v.locked = 0; } }
    this.guide(id); game.ui.tip(`場所：${h.sub.split('。')[0]}。画面と地図の、むらさきの「家」をたどろう`); game.save();
  }
  gift(l) { const id = l.id; const kit = { tenku: [SKY, GIFT_T], regalia: [{ x: l.x, y: G, z: l.z }, GIFT_R] }[id] || GIFT_I[id] && [siteOf(id), GIFT_I[id]]; if (kit) for (const [t, c, x, y, z, a] of kit[1]) { const v = game.vehicles.add(t, kit[0].x + x, kit[0].z + z, a, c); v.y = kit[0].y + y; v.stolen = v.keep = v.mine = 1; } }
  // 家の中に車や人が埋まらないようにしてから建てる
  stand(l) { for (const v of [...game.vehicles.list]) if (v !== game.player.veh && !v.T.plane && inLot(l, v)) { v.remove(); game.vehicles.list.splice(game.vehicles.list.indexOf(v), 1); } l.sale.set(false); l.house.set(true); if (FLEET[l.id]) fleet(l); }
  load(s) { if (s?.homes?.includes('kinryu')) { s.homes = s.homes.filter(q => q !== 'kinryu'); game.money += 150000000; setTimeout(() => game.ui.toast('金龍城はなくなったので、1億5000万円をお返しした', 'good'), 3500); } for (const id of s?.homes || []) { this.own.add(id); const l = game.world.lots.find(q => q.id === id); if (l) this.stand(l); } this.last = this.has(s?.home) ? s.home : null; this.been = new Set(s?.been || []); const lost = this.mine().find(h => !this.been.has(h.id)); if (lost) this.nav = lost.id; for (const c of s?.cars || []) { if (!s.ver && c.z > 600 && c.x > -480 && c.x < 480) c.z += 400; const v = game.vehicles.add(c.t, c.x, c.z, c.h, c.c); v.stolen = 1; v.keep = 1; v.locked = 0; v.mine = 1; if (c.y) v.y = c.y; if (s.isles !== 2) for (const q of ISLE_IDS) { const O = siteOf(q); if (this.has(q) && Math.abs(c.x - O.x) < GX && c.z - O.z > -23.5 && c.z - O.z < PF && (c.y || 0) < O.y + 2) v.y = O.y + DEEP + .12; } if (c.k) v.dress(c.k, c.c); } if (this.has('villa') && !s.isles) { this.gift({ id: 'villa' }); setTimeout(() => game.ui.toast('プールヴィラが、島まるごとの豪邸に生まれ変わった！', 'good'), 3500); } this.n = (s?.cars || []).length; }
  spawn() { const q = this.last && game.world.places.find(p => p.kind === 'bed' && p.home === this.last); return q && { x: q.x, z: q.z, y: q.y }; }
  cars() { return game.vehicles.list.filter(v => v.mine && !v.burnt && !v.dead && v !== game.player.veh).filter(v => !v.home).slice(0, 240).map(v => ({ t: v.type, y: v.y > 2 || v.y < -.6 ? +v.y.toFixed(1) : undefined, x: +v.x.toFixed(1), z: +v.z.toFixed(1), h: +v.h.toFixed(2), c: v.color, k: v.cus || undefined })); }
  seen() { const P = game.player; for (const l of game.world.lots) { const d = Math.hypot(l.x - P.x, l.z - P.z), v = d < (P.y > 40 || l.gate ? 1600 : 700); if (l.isle) { l.out.g.visible = d < (game.q < 2 ? 1100 : 2000) && P.y > -20; l.sale.g.visible = l.sale.on && d < 400; l.house.g.visible = l.house.on && d < 170; continue; } l.sale.g.visible = l.sale.on && v; l.house.g.visible = l.house.on && v; } const [r, g] = game.world.skyParts, d = Math.hypot(SKY.x - P.x, SKY.z - P.z, (P.y - SKY.y) * .5); r.g.visible = d < 2600 && P.y > -20; g.g.visible = d < 620 && P.y > -20; }
  update(dt) {
    const P = game.player; if (this.nav) { const q = this.at(this.nav); if (q.end && Math.hypot(q.x - P.x, q.z - P.z) < 7 && Math.abs(q.y - P.y) < 3) { const h = HOMES.find(q => q.id === this.nav); this.been.add(h.id); this.nav = null; game.ui.toast(`ここが${h.short}。わが家に到着！`, 'good'); game.sfx.good(); game.save(); } } for (const u of this.up) { u.t += dt; const k = clamp(u.t / .55, 0, 1); u.l.house.g.scale.y = k < 1 ? Math.max(.02, 1 + Math.pow(2, -8 * k) * Math.sin((k * 8 - .75) * 2.1) * -1.1 * (1 - k)) : 1; } this.up = this.up.filter(u => u.t < .55);
    this.seen();
    if ((this.t -= dt) > 0) return; this.t = 1; for (const v of game.vehicles.list) { if (!v.wh.length) continue; const m = v.stolen && v !== P.veh && !v.mission && game.world.lots.some(l => this.has(l.id) && inLot(l, v)) ? 1 : 0; if (m && !v.mine) { v.mine = v.keep = 1; if (Math.hypot(v.x - P.x, v.z - P.z) < 30) game.ui.toast(`${v.T.name}を家にとめた。ずっと残る`, 'good'); } else if (!m && v.mine) v.mine = v.keep = 0; }
    const n = this.cars().length; if (n !== this.n) { this.n = n; game.save(); }
  }
}
