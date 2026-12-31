// 車のカスタム。色と仕上げ、ホイールのデザイン、タイヤのライン、内装、窓、下回りのネオンを1つずつ変える
import * as THREE from 'three';
import { Builder, canvasTex } from './util.js';
import { game } from './state.js';

export const FIN = [['', 'ツヤあり', 0], ['metal', 'メタリック', 12000], ['matte', 'つや消し', 18000], ['pearl', 'パール', 45000], ['chrome', '鏡メッキ', 150000]];
export const WHEELS = [['', '純正', 0], ['five', '太い5本スポーク', 48000], ['ten', '細い10本スポーク', 62000], ['mesh', 'メッシュ', 88000], ['star', 'ダブルスター', 74000], ['turbine', 'タービン', 96000], ['dish', 'ディープディッシュ', 128000], ['wire', 'ワイヤー', 110000], ['blade', '三枚ブレード', 180000], ['aero', 'エアロカバー', 145000], ['rally', 'ラリー', 58000], ['diamond', 'ダイヤカット', 380000]];
export const TYRES = [['', '黒', 0], ['#ffffff', '白ライン', 8000], ['#c3141f', '赤ライン', 9000], ['#f0b429', '黄ライン', 9000], ['#2f8fe0', '青ライン', 9000], ['#5fae3d', '緑ライン', 9000], ['#e88fb8', 'ピンクライン', 9000]];
export const TINT = [['', '純正', 0], ['clear', 'クリア', 4000], ['dark', 'まっ黒', 15000], ['blue', 'ブルーミラー', 32000], ['gold', 'ゴールドミラー', 48000], ['red', 'レッドミラー', 36000]];

const HP = Math.PI / 2, WC = {}, PC = {}, GC = {};
export function wheelGeo(r, w, id, rc = '#c4c9cc', tc = '') {
  return WC[[r, w, id, rc, tc]] ||= (() => {
    const b = new Builder({}, 0), cyl = (r0, h, c, n = 28) => b.at('w', new THREE.CylinderGeometry(r0, r0, h, n).rotateZ(HP), 0, 0, 0, c), R = r * .7, dark = '#1c1e20', bar = (t, len, wd, a, x = 0, c = rc, off = 0) => { const g = new THREE.BoxGeometry(wd, len, t); g.translate(0, off, 0); b.at('w', g, x, 0, 0, c, 0, 1, 1, 1, a); };
    cyl(r, w, '#131313'); if (tc) { cyl(r * .93, w + .008, tc); cyl(r * .85, w + .012, '#131313'); } cyl(R, w + .016, rc); cyl(R * .9, w + .02, id === 'dish' ? '#8d9498' : dark);
    const W = w + .036, N = n => [...Array(n).keys()].map(k => k / n * 6.2832), L = R * .92, one = (n, t, wd = W, c, sk = 0) => { for (const a of N(n)) bar(t, L, wd, a + sk, 0, c, L / 2); };
    ({ five: () => one(5, r * .2), ten: () => one(10, r * .06), mesh: () => { for (const a of N(12)) for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(W, L * .98, r * .04); g.rotateX(s * .32); g.translate(0, L * .52, 0); b.at('w', g, 0, 0, 0, rc, 0, 1, 1, 1, a); } }, star: () => { for (const a of N(5)) for (const s of [-1, 1]) bar(r * .07, L, W, a + s * .16, 0, rc, L / 2); },
      turbine: () => { for (const a of N(14)) { const g = new THREE.BoxGeometry(W, L * .85, r * .09); g.rotateX(.45); g.translate(0, L * .5, L * .16); b.at('w', g, 0, 0, 0, rc, 0, 1, 1, 1, a); } }, dish: () => { cyl(R * .55, w + .03, rc); one(6, r * .09, w + .034, '#5c6266'); }, wire: () => { for (const a of N(24)) bar(r * .018, L, W, a + (a * 7 % .2), 0, rc, L / 2); }, blade: () => { for (const a of N(3)) { const g = new THREE.BoxGeometry(W, L, r * .34); g.rotateX(.22); g.translate(0, L * .48, 0); b.at('w', g, 0, 0, 0, rc, 0, 1, 1, 1, a); } },
      aero: () => { cyl(R * .86, W, rc); for (const a of N(10)) bar(r * .05, L * .3, W + .01, a, 0, dark, L * .7); }, rally: () => { cyl(R * .86, W - .006, rc); for (const a of N(8)) { const g = new THREE.CylinderGeometry(r * .085, r * .085, W + .008, 12).rotateZ(HP); g.translate(0, L * .62, 0); b.at('w', g, 0, 0, 0, dark, 0, 1, 1, 1, a); } }, diamond: () => { one(7, r * .1); one(7, r * .035, W + .012, '#ffffff'); for (const a of N(14)) { const g = new THREE.OctahedronGeometry(r * .05); g.scale(1, 1, 1); g.translate(0, L * .93, 0); b.at('w', g, W / 2, 0, 0, '#e8fbff', 0, 1, 1, 1, a); b.at('w', g, -W / 2, 0, 0, '#e8fbff', 0, 1, 1, 1, a); } } })[id]();
    cyl(r * .14, W + .02, rc, 14); cyl(r * .07, W + .03, '#23272a', 10); return Builder.toGeo(b.b.get('w'));
  })();
}
export function coat(c, fin) {
  return PC[c + fin] ||= new THREE.MeshPhysicalMaterial({ color: c, vertexColors: true, envMapIntensity: 1.2, ...{ metal: { roughness: .28, metalness: .78, clearcoat: 1, clearcoatRoughness: .05 }, matte: { roughness: .82, metalness: .1, clearcoat: 0 }, pearl: { roughness: .22, metalness: .4, clearcoat: 1, clearcoatRoughness: .03, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420 }, chrome: { roughness: .04, metalness: 1, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 1.7 } }[fin] });
}
const glass = id => GC[id] ||= new THREE.MeshStandardMaterial({ transparent: true, roughness: .05, envMapIntensity: 1.7, ...{ clear: { color: '#9fc0c8', metalness: .2, opacity: .28 }, dark: { color: '#030405', metalness: .5, opacity: .97 }, blue: { color: '#1f6fd0', metalness: .95, opacity: .9 }, gold: { color: '#d8a030', metalness: .95, opacity: .92 }, red: { color: '#b0182a', metalness: .95, opacity: .9 } }[id] });
let NT; const neonGeo = new THREE.PlaneGeometry(1, 1).rotateX(-HP);
// v.cus = { fin, w, rc, tc, inn, tint, neon }
export function apply(v, paint) {
  const c = v.cus || {}, T = v.T; if (v.burnt) return; v.pm.material = c.fin ? coat(v.color, c.fin) : paint(v.color, T.shine);
  if (v.glassMesh) { v.glass0 ||= v.glassMesh.material; v.glassMesh.material = c.tint ? glass(c.tint) : v.glass0; }
  if (!T.bike && v.wh.length) for (const w of v.wh) { w.userData.g0 ||= w.geometry; w.geometry = c.w || c.tc || c.rc ? wheelGeo(T.r, T.rw || .21, c.w || 'five', c.rc || '#c4c9cc', c.tc || '') : w.userData.g0; }
  v.inn = c.inn || null; if (v.innM) { v.body.remove(v.innM); v.innM.geometry.dispose(); v.innM = null; }
  if (c.inn && !T.bike && !T.cust && !T.bus) { const b = new Builder({}, 0), W = T.W / 2, B = (x, y, z, w, h, d) => b.box('w', x, y, z, w, h, d, { color: '#fff' }), z = T.truck ? .55 : -.35; B(0, .49, z + .01, W * 1.52, Math.min(.77, T.H - .64), .17); for (const s of [-1, 1]) { B(s * W * .45, T.belt, z - .02, .32, Math.min(.34, T.H - T.belt - .11), .15); B(s * W * .45, T.belt - .34, z + .35, .5, .14, .6); } B(0, T.belt - .1, z + 1.15, W * 1.6, .1, .3); v.innM = new THREE.Mesh(Builder.toGeo(b.b.get('w')), new THREE.MeshStandardMaterial({ vertexColors: true, color: c.inn, roughness: .7 })); v.body.add(v.innM); }
  if (v.neonM) { v.g.remove(v.neonM); v.neonM = null; } if (c.neon) { NT ||= canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 6, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.55, '#999'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }, { repeat: false }); const m = v.neonM = new THREE.Mesh(neonGeo, new THREE.MeshBasicMaterial({ map: NT, color: c.neon, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.scale.set(T.W * 2.1, 1, T.L * 1.45); m.position.y = .06; m.renderOrder = 3; v.g.add(m); }
}
