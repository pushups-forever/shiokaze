// ビルの外がわのかざり: 柱、横の帯、張り出し、てっぺんの冠
import * as THREE from 'three';
import { G } from './world.js';

const F3 = 'xXzZ';
export function facade(W, x, z, w, d, h, tint) {
  if (h < 17) return; const b = h > 90 ? W.bt : W.b, k = Math.abs(Math.round(x * 7 + z * 13)), big = h > 70, y0 = G + 4.4, y1 = G + h, st = big ? k % 6 : k % 4, B = (m, a, y, c, ww, hh, dd, col, f = F3) => b.box(m, x + a, y, z + c, ww, hh, dd, { color: col, u: .3, v: .3, faces: f });
  const metal = ['#e9edf0', '#3a4148', '#c9b27a', '#aab8c2', '#5b4a3c', '#dfe3e0'][k % 6], glow = ['#7fd4ff', '#ffd9a0', '#ff9fd0', '#a8ffe0', '#ffffff', '#ffb46a'][(k >> 2) % 6];
  const ring = (y, o, hh, m, c, f = 'xXyYzZ') => { for (const s of [-1, 1]) { B(m, 0, y, s * (d / 2 + o / 2), w + o * 2, hh, o, c, f); B(m, s * (w / 2 + o / 2), y, 0, o, hh, d, c, f); } }, posts = (o, top, m = 'metal', c = metal, t = 1) => { for (const s of [-1, 1]) for (const q of [-1, 1]) B(m, s * (w / 2 + o - t / 2 + .1), y0, q * (d / 2 + o - t / 2 + .1), t, top - y0, t, c, 'xXyzZ'); };
  if (!big) { // 中くらいのビル
    if (st === 0) for (let y = y0 + 6.8; y < y1 - 2; y += 6.8) ring(y - .2, .55, .4, 'plain', tint); else if (st === 1) { posts(.35, y1 + 1.4, 'plain', metal, .9); ring(y1 - .3, .5, .7, 'plain', metal); } else if (st === 2) { for (const s of [-1, 1]) { for (let a = -w / 2 + 3.2; a < w / 2 - 1; a += 6.4) B('plain', a, y0, s * (d / 2 + .25), .45, h - 3.6, .5, metal); for (let c = -d / 2 + 3.2; c < d / 2 - 1; c += 6.4) B('plain', s * (w / 2 + .25), y0, c, .5, h - 3.6, .45, metal); } } else { for (const s of [-1, 1]) for (let y = y0 + 6.8; y < y1 - 3; y += 3.4) { B('plain', 0, y - .14, s * (d / 2 + .6), w * .62, .2, 1.2, tint, 'xXyYzZ'); B('glass', 0, y, s * (d / 2 + 1.16), w * .62, .95, .05, '#fff'); } }
    return;
  }
  if (st === 0) { // たての細い柱が空までのびる
    const n = Math.max(3, Math.round(w / 4.4)), m = Math.max(3, Math.round(d / 4.4)); for (const s of [-1, 1]) { for (let i = 0; i <= n; i++) B('metal', -w / 2 + i * w / n, y0, s * (d / 2 + .4), .4, h - 4.4 + (i % 2 ? .6 : 1.1), .8, metal); for (let i = 1; i < m; i++) B('metal', s * (w / 2 + .4), y0, -d / 2 + i * d / m, .8, h - 4.4 + (i % 2 ? .6 : 1.1), .4, metal); } ring(y1 + .7, .9, .35, 'glow', glow);
  } else if (st === 1) { // 光の帯
    posts(.5, y1 + 3, 'metal', metal, 1.4); for (let y = y0 + 17; y < y1 - 6; y += 17) { ring(y, .7, .8, 'metal', metal); ring(y + .8, .72, .16, 'glow', glow); } ring(y1 + .9, 1, 1.4, 'metal', metal); ring(y1 + 2.3, 1.04, .22, 'glow', glow);
  } else if (st === 2) { // 段々に張り出すガラスの箱
    for (const [t0, t1, o, r] of [[.08, .93, 1.5, .62], [.2, .8, 2.4, .36]]) { const a = y0 + h * t0, hh = h * (t1 - t0), q = { color: '#cfe6f5', u: 1 / 25.6, v: 1 / 27.2, faces: F3 }; for (const s of [-1, 1]) { b.box('f4', x, a, z + s * (d / 2 + o / 2), w * r, hh, o, q); b.box('metal', x, a + hh, z + s * (d / 2 + o / 2), w * r + .3, .4, o + .3, { color: metal }); b.box('metal', x, a - .4, z + s * (d / 2 + o / 2), w * r + .3, .4, o + .3, { color: metal }); b.box('f4', x + s * (w / 2 + o / 2), a, z, o, hh, d * r, q); b.box('metal', x + s * (w / 2 + o / 2), a + hh, z, o + .3, .4, d * r + .3, { color: metal }); } } posts(.2, y1 + 1.2, 'metal', metal, .8);
  } else if (st === 3) { // 四すみの柱と、空に浮く冠
    const c = 13; posts(.8, y1 + c, 'metal', metal, 2); for (const y of [y1 + c - 1.4]) { ring(y, 1, 1.4, 'metal', metal); ring(y - .2, .9, .2, 'glow', glow); }
  } else if (st === 4) { // とがった王冠とアンテナ
    const H = Math.min(34, h * .22), P = new THREE.Vector3(x, y1 + H, z); posts(.3, y1 + 1.6, 'metal', metal, 1.1); for (let j = 1; j < 4; j++) { const t = 1 - j / 4; for (const s of [-1, 1]) { B('metal', 0, y1 + H * j / 4, s * d / 2 * t, w * t, .3, .3, metal, 'xXyYzZ'); B('metal', s * w / 2 * t, y1 + H * j / 4, 0, .3, .3, d * t, metal, 'xXyYzZ'); } } for (let i = 0; i < 16; i += 4) { const q = i % 4 / 4 * 2 - 1, f = i >> 2, p = new THREE.Vector3(x + [q, 1, -q, -1][f] * w / 2, y1 + 1, z + [-1, q, 1, -q][f] * d / 2), v = P.clone().sub(p), L = v.length(); b.geo('metal', new THREE.CylinderGeometry(.16, .3, L, 5, 1, true), new THREE.Matrix4().compose(p.clone().add(P).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()), new THREE.Vector3(1, 1, 1)), i % 4 ? metal : '#fff'); } b.at('metal', new THREE.CylinderGeometry(.1, .7, 22, 8), x, P.y + 10, z, '#e9edf0'); b.at('glow', new THREE.SphereGeometry(.6, 10, 8), x, P.y + 21.4, z, '#ff4a38'); for (const j of [1, 2]) b.at('glow', new THREE.TorusGeometry(1.2 - j * .3, .18, 6, 20).rotateX(Math.PI / 2), x, P.y + j * 5, z, glow);
  } else { // ななめの大きな骨組み
    const L = 26, n = Math.max(1, Math.round((h - 4.4) / L)), s1 = (h - 4.4) / n; posts(.55, y1 + 2, 'metal', metal, 1.3); for (let j = 0; j < n; j++) { const y = y0 + (j + .5) * s1, a = Math.atan2(s1, w), a2 = Math.atan2(s1, d), q = j % 2 ? 1 : -1; for (const s of [-1, 1]) { b.at('metal', new THREE.BoxGeometry(Math.hypot(w, s1), .7, .5), x, y, z + s * (d / 2 + .3), metal, 0, 1, 1, 1, 0, q * a); b.at('metal', new THREE.BoxGeometry(.5, .7, Math.hypot(d, s1)), x + s * (w / 2 + .3), y, z, metal, 0, 1, 1, 1, q * s * a2); } ring(y0 + (j + 1) * s1 - .3, .55, .6, 'metal', metal); } ring(y1 + 1.2, .8, .25, 'glow', glow);
  }
}
