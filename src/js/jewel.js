// 宝石店。ガラスケースを割って宝石をうばえる。警備員が2人立っている
import * as THREE from 'three';
import { Builder } from './util.js';
import { G } from './world.js';

const SHOP = {
  jewel: { sign: 29, name: '宝石の真珠堂', wall: '#efe7ea', trim: '#2a2440', rug: '#5a2a4a', gems: ['#ff5a8a', '#f4f0ff', '#ffd86b', '#7ad0ff'] },
  jewel2: { sign: 30, name: 'ジュエリー月光', wall: '#2c2848', trim: '#d8b45a', rug: '#1f1b3a', gems: ['#ffe08a', '#b98aff', '#8affd8', '#ffffff'] },
  jewel3: { sign: 31, name: 'ダイヤ星雲', wall: '#e4eef2', trim: '#0f3a4a', rug: '#0f3a4a', gems: ['#ffffff', '#8adfff', '#5a8aff', '#5affa0'] },
};
export function jewel(W, x, z, t) {
  const o = SHOP[t], b = W.b, i = W.bi, y = G, zz = z + 7, R = W.rng; W.room(x, zz, 34, 22, 5.2, { wall: o.wall, floor: '#f4f0ea', glassFront: true, doorW: 3.2, ceil: '#f7f4ee' }); b.box('plain', x, y + 5.4, zz, 34.6, 1.7, 22.6, { color: o.trim }); W.sign('signB', o.sign, x, y + 5.3, zz + 11.4, 15, 1.9);
  for (const s of [-1, 1]) { b.box('plain', x + s * 17, y, zz + 11.1, .9, 5.4, .9, { color: o.trim }); b.box('glow', x + s * 2.6, y + 2, zz + 11.3, .2, .8, .12, { color: '#ffe9c0' }); i.box('glow', x + s * 7, y + 5.05, zz, .4, .05, 15, { color: '#fff4e2' }); i.box('plain', x + s * 7, y + .04, zz + 1.5, 9.5, .02, 14, { color: o.rug }); }
  i.box('plain', x, y + .045, zz + 3, 3, .02, 15, { color: '#8f1f2e' }); for (let k = 0; k < 16; k++) i.at('glow', new THREE.SphereGeometry(.09, 8, 6), x + Math.cos(k * .3927) * (k % 2 ? 1.1 : .7), y + 4.2 - (k % 2) * .25, zz + 1 + Math.sin(k * .3927) * (k % 2 ? 1.1 : .7), '#fff0cf'); i.box('metal', x, y + 4.3, zz + 1, .06, .8, .06, { color: '#d8b45a' });
  const add = (px, pz, w, big) => {
    W.solid('wood', px, y, pz, w, big ? 1.05 : .85, 1, { color: big ? '#3a2440' : '#4b3426' }); b.box('metal', px, y + (big ? 1.05 : .85), pz, w + .06, .05, 1.06, { color: '#d8b45a' }); const B = new Builder(W.mats, 0), g = new THREE.Group(), h = y + (big ? 1.1 : .9); B.box('glass', px, h, pz, w - .06, big ? .95 : .42, .92);
    if (big) { B.at('metal', new THREE.CylinderGeometry(.27, .24, .18, 20, 1, true), px, h + .32, pz, '#ffd86b'); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; B.at('metal', new THREE.ConeGeometry(.05, .2, 5), px + Math.cos(a) * .26, h + .5, pz + Math.sin(a) * .26, '#ffd86b'); B.at('glow', new THREE.OctahedronGeometry(.05), px + Math.cos(a) * .27, h + .32, pz + Math.sin(a) * .27, o.gems[k % 4]); } B.at('plain', new THREE.CylinderGeometry(.3, .34, .2, 20), px, h + .12, pz, '#6a1f3a'); }
    else for (let k = 0; k < 6; k++) { const a = px - w / 2 + .3 + k * (w - .6) / 5, c = pz + (k % 2 ? .18 : -.16); B.at('plain', new THREE.CylinderGeometry(.09, .11, .07, 10), a, h + .035, c, '#2b2430'); B.at('glow', new THREE.OctahedronGeometry(.075), a, h + .16, c, o.gems[k % 4], k); B.at('metal', new THREE.TorusGeometry(.055, .012, 6, 14), a, h + .1, c, '#ffd86b', k); }
    B.build(g, ['glow', 'glass', 'metal', 'plain']); g.visible = false; g.userData.skip = 1; W.group.add(g); W.cases.push({ x: px, z: pz, y, w, g, cd: 0, big, name: o.name });
  };
  for (const s of [-1, 1]) for (const [a, c] of [[5, 6], [11, 6], [5, .5], [11, .5]]) add(x + s * a, zz + c, 2.6); add(x, zz - 3.4, 1.2, 1);
  W.solid('wood', x, y, zz - 7.4, 9, 1.05, .8, { color: '#3a2a20' }); b.box('plain', x, y + 1.05, zz - 7.4, 9.1, .05, .9, { color: '#f2ede2' }); W.places.push({ x, z: zz - 6.2, y, kind: 'office', name: o.name, keeper: { x, z: zz - 8.6, h: 0 }, cd: 0, talk: ['いらっしゃいませ。どれも一点ものでございます', '奥のティアラは店の宝でして…', 'ケースには手をふれないでくださいね？', 'プレゼントですか？ すてきですね'] });
  for (const s of [-1, 1]) for (const c of [-6, 0, 6]) { i.box('metal', x + s * 16.8, y + 1.5, zz + c, .08, 2, 3.2, { color: '#d8b45a' }); i.box('dark', x + s * 16.76, y + 1.6, zz + c, .08, 1.8, 3, { color: o.trim }); i.box('glow', x + s * 16.7, y + 2.3, zz + c, .06, .4, .4, { color: o.gems[(c / 6 + 5) % 4] }); }
  W.lights.push([x - 8, zz, y + 4.4, 60], [x + 8, zz, y + 4.4, 60]); W.post(x, zz + 12.6, 3.2, 'jewel'); W.jewels.push({ x, z: zz }); W.tower(x - 14, z - 18, 24, 18, R.range(16, 36), 0, 'N'); W.tower(x + 14, z - 18, 24, 18, R.range(16, 36), 1, 'N');
}
