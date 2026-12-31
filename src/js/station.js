// 駅のつくり。地下鉄は、街の入口の階段 → 通路 → 券売機と改札 → ホームまで、歩いてつながっている
// 通路の途中で、街の下と地下の駅が入れかわる。同じ形の通路が両方にあるので、つなぎ目は見えない
import * as THREE from 'three';
import { Builder, canvasTex, yen } from './util.js';
import { game } from './state.js';
import { Human, looks } from './people.js';

export const O = { x: -1500, y: -40, z: -2000 }, TOP = .15, DEEP = -4.05, FY = 4.2, U = { x: O.x - 1, y: O.y + FY - DEEP, z: O.z + 26.2 };
const HP = Math.PI / 2;
// 入口から見た場所（u: 右、v: 奥）の床の高さ。穴の外なら null
export function shaft(u, v, y) {
  if (u < -2.6 || u > 13.4 || v < -2.4 || v > 10.4) return null;
  if (Math.abs(u) < 2.15 && v < 4.6) return v < 3.1 || y < -1 ? TOP - (v + 2.4) * .6 : null;
  if (y > -1) return null; if (v >= 4.6 && v < 7.9) return DEEP; return u > 9.8 && v < 4.7 && v > 1.6 ? DEEP : null;
}
// 地面・道路・海に、入口の穴をあける
const HOLE = { value: new THREE.Vector3(1e6, 0, 0) };
export function setHole(x, z) { HOLE.value.set(x, z, 0); }
export function pierce(m) {
  if (m.userData.hole || m.isShaderMaterial || m.isMeshBasicMaterial && !m.map) return; m.userData.hole = 1; const old = m.onBeforeCompile;
  m.onBeforeCompile = function (q, r) { old?.call(this, q, r); q.uniforms.uHole = HOLE; q.vertexShader = 'varying vec3 vHW;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n{ vec4 hw = vec4( transformed, 1. );\n#ifdef USE_INSTANCING\nhw = instanceMatrix * hw;\n#endif\nvHW = ( modelMatrix * hw ).xyz; }'); q.fragmentShader = 'uniform vec3 uHole; varying vec3 vHW;\n' + q.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n{ vec2 q = vHW.xz - uHole.xy; if ( ( vHW.y < .24 && abs( q.x ) < 2.16 && q.y > -2.4 && q.y < 3.16 ) || ( vHW.y < -.9 && q.x > -2.6 && q.x < 13.4 && q.y > -2.4 && q.y < 8.1 ) ) discard; }'); }; m.needsUpdate = true;
}
// 文字の看板
const BC = {}; export function board(text, w, h, bg = '#1f6fb5', fg = '#ffffff', sub) {
  const m = BC[text + bg + w] ||= (() => { const c = document.createElement('canvas'), H = 96; c.height = H; c.width = Math.min(1024, Math.round(H * w / h)); const g = c.getContext('2d'), W = c.width; g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${sub ? 44 : 56}px "Dela Gothic One",sans-serif`; g.fillText(text, W / 2, sub ? 36 : 50, W - 24); if (sub) { g.font = '800 24px "M PLUS Rounded 1c",sans-serif'; g.fillText(sub, W / 2, 76, W - 24); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t, }); })();
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}
// 駅のかべのタイル
export function tiles(M) { if (M.stile) return; const t = canvasTex(256, 256, g => { g.fillStyle = '#c4ccd0'; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { const v = 236 + Math.random() * 18; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 64 + (j % 2) * 32 + 1.5, j * 32 + 1.5, 61, 29); if (j % 2) g.fillRect(i * 64 - 32 + 1.5, j * 32 + 1.5, 61, 29); } }); M.stile = new THREE.MeshStandardMaterial({ map: t, vertexColors: true, roughness: .35 }); }
let FLAT; const flat = () => { if (FLAT) return FLAT; const M = game.world.mats, B = k => new THREE.MeshBasicMaterial({ vertexColors: true, map: M[k]?.map || null }); return FLAT = { stile: B('stile'), pave: B('pave'), concrete: B('concrete'), plain: B('_'), glow: B('_') }; };
// 階段・踊り場・通路。明るさは色で決めておき、街の下でも地下でも同じに見せる
export function shaftMesh(under) {
  const b = new Builder(flat(), 0), g = new THREE.Group(), P = (m, x, y, z, w, h, d, c, o) => b.box(m, x, y, z, w, h, d, { color: c, u: .4, v: .4, ...o }), H = 2.95, C = DEEP + H;
  for (let k = 0; k < 14; k++) { const y = TOP - .3 * (k + 1), z = -2.15 + k * .5; P('concrete', 0, y - .3, z, 4.3, .3, .5, k % 2 ? '#c2c6c8' : '#cfd3d5'); P('plain', 0, y + .001, z - .2, 4.3, .012, .08, '#e8b820'); }
  for (const s of [-1, 1]) { P('stile', s * 2.25, DEEP, 1.1, .2, 4.18, 7.1, s > 0 ? '#aebcc4' : '#c3d0d6'); P('plain', s * 2.12, DEEP + 1.05, 6, .04, .3, 3, s < 0 ? '#1f6fb5' : '#c3d0d6', { faces: s < 0 ? 'X' : '' }); for (let k = 0; k < 8; k++) P('plain', s * 2.08, TOP - (k + .5) * .55 + .82, -2.4 + (k + .5) * .9, .05, .06, .98, '#e6ecef'); }
  P('plain', 0, -.16, 3.9, 4.5, .1, 1.6, '#dfe3e4'); P('stile', 0, C, 4.7, 4.5, 1, .1, '#c9d5da'); P('pave', 5.3, DEEP - .2, 6.25, 15.4, .2, 3.3, '#cfcdc6'); P('plain', 5.3, C, 6.25, 15.4, .1, 3.3, '#e2e5e5'); P('stile', 5.3, DEEP, 7.95, 15.4, H, .2, '#b9c8cf'); P('stile', 6, DEEP, 4.65, 7.6, H, .2, '#c6d3d9'); P('stile', -2.35, DEEP, 6.25, .2, H, 3.3, '#b2c0c7'); P('stile', 12.95, DEEP, under ? 6.3 : 5, .2, H, under ? 3.4 : 6.2, '#aab9c1');
  if (under) { P('glow', 0, DEEP + 4.1, -2.5, 4.4, 3.4, .05, '#cfe8f6'); P('plain', 0, DEEP + 7.3, 1, 4.6, .1, 7.2, '#dfe3e4'); for (const s of [-1, 1]) P('stile', s * 2.3, TOP, 1, .2, 3.2, 7.2, '#c3d0d6'); } else P('pave', 11.35, DEEP - .2, 3.1, 3.3, .2, 3.2, '#cfcdc6'); if (!under) { P('plain', 11.35, C, 3.1, 3.3, .1, 3.2, '#e2e5e5'); P('stile', 9.75, DEEP, 3.1, .1, H, 3.1, '#c6d3d9'); P('stile', 11.35, DEEP, 1.5, 3.3, H, .1, '#c6d3d9'); } P('plain', 5.3, DEEP + .006, 6.25, 15, .012, .3, '#e8b820'); P('plain', 11.35, DEEP + .006, 3.6, .3, .012, 5.2, '#e8b820'); P('plain', 5.3, DEEP + 1.05, 7.83, 15.4, .3, .04, '#1f6fb5');
  for (const x of [1, 4.4, 7.8, 11.2]) P('glow', x, C - .04, 6.25, 1.8, .05, .3, '#ffffff'); for (const [x, c, d] of [[3.2, '#e2672d', '#ffd34a'], [6, '#1fa0a8', '#eafcff'], [8.6, '#7a4a8c', '#ffd8f0']]) { P('plain', x, DEEP + 1.45, 7.82, 1.5, 1.1, .05, '#30383d'); P('glow', x, DEEP + 1.5, 7.79, 1.4, 1, .04, c); P('glow', x - .25, DEEP + 1.75, 7.76, .55, .5, .03, d); P('glow', x + .4, DEEP + 1.65, 7.76, .3, .12, .03, '#ffffff'); }
  b.build(g, Object.keys(FLAT)); for (const c of g.children) { c.receiveShadow = false; } const s = board('改札・きっぷうりば →', 3.2, .5); s.position.set(1.4, C - .32, 6.6); s.rotation.y = -HP; g.add(s); const e = board('← 出口', 2, .5, '#ffd34a', '#1b1510'); e.position.set(5, C - .32, 5.4); e.rotation.y = HP; g.add(e); g.userData.skip = 1; return g;
}
export function shaftCol(col, x, dy, z, under) { // 当たり判定。dy: 街の下なら0
  const C = (u, v, w, d, y0, y1) => col.box(x + u, z + v, w, d, dy + y0, dy + y1); for (const s of [-1, 1]) C(s * 2.3, 1.1, .3, 7.2, DEEP - .3, -.02); C(0, 4.0, 4.6, 1.7, -.2, -.05); C(5.3, 6.25, 15.4, 3.3, DEEP + 2.95, DEEP + 3.2); C(5.3, 8, 15.4, .3, DEEP - .3, DEEP + 2.95); C(6, 4.6, 7.4, .3, DEEP - .3, DEEP + 2.95); C(-2.4, 6.25, .3, 3.4, DEEP - .3, DEEP + 2.95); if (under) { C(13, 6.4, .3, 3.4, DEEP - .3, DEEP + 2.95); C(0, -2.6, 4.6, .3, DEEP, 4); for (const s of [-1, 1]) C(s * 2.3, 1.1, .3, 7.2, 0, 4); C(5.3, 6.25, 15.4, 3.3, DEEP - .4, DEEP); } else { C(13, 5, .3, 6.4, DEEP - .3, DEEP + 2.95); C(9.7, 3.1, .3, 3.1, DEEP - .3, DEEP + 2.95); C(11.35, 3.1, 3.3, 3.2, DEEP + 2.95, DEEP + 3.2); C(11.35, 1.5, 3.3, .3, DEEP, DEEP + 2.95); }
}
export const GATES = [21.6, 23.3, 25, 26.7, 28.4];
// 改札のある広い部屋。原点は地下の駅の O、床の高さは FY
export function concourse(M, col, fin) {
  const b = new Builder(M, 0), P = (m, x, y, z, w, h, d, c, o) => b.box(m, x, FY + y, z, w, h, d, { color: c, u: .4, v: .4, ...o }), H = 3.5, C = (x, z, w, d, y0, y1) => col.box(O.x + x, O.z + z, w, d, O.y + y0, O.y + y1), S = (m, x, y, z, w, h, d, c, o) => { P(m, x, y, z, w, h, d, c, o); C(x, z, w, d, FY + y, FY + y + h); };
  // 床、天井、かべ。ホームへの階段の上は開いている
  P('pave', 16.5, -.3, 23.9, 29.4, .3, 14.4, '#f3f1ea'); C(16.5, 23.8, 29.4, 14.6, FY - .4, FY); C(27, 9.6, 6.2, .8, -.4, 0); b.box('pave', 27, -.3, 9.6, 6.2, .3, .6, { color: '#f3f1ea', u: .4, v: .4 }); P('plain', 16.5, H, 20.2, 29.4, .2, 22, '#eef0ee'); C(16.5, 20.2, 29.4, 22, FY + H, FY + H + .3); for (const s of [0, 1]) S('stile', s ? 31.1 : 1.9, -.3, 24, .3, H + .3, 14.4, '#dfe9ee'); S('stile', 12.8, -.3, 16.9, 22, H + .3, .3, '#dfe9ee'); S('stile', 30.7, -.3, 16.9, 1, H + .3, .3, '#dfe9ee'); S('stile', 5.4, -.3, 31.05, 6.7, H + .3, .3, '#dfe9ee'); S('stile', 21.6, -.3, 31.05, 19, H + .3, .3, '#dfe9ee'); P('metal', 21.6, 2.75, 30.86, 19, .3, .08, '#1f6fb5');
  for (let k = 0; k < 14; k++) { const y = .3 * (k + 1), z = 9.95 + k * .5; b.box('concrete', 27, y - .3, z, 6.2, .3, .5, { color: '#c9cccd', u: .4, v: .4 }); b.box('plain', 27, y + .001, z - .2, 6.2, .012, .08, { color: '#e8b820' }); C(27, z, 6.2, .5, y - .5, y); } for (const s of [-1, 1]) { b.box('stile', 27 + s * 3.2, -.2, 13.3, .3, 8, 7.4, { color: '#d3dfe5', u: .4, v: .4 }); C(27 + s * 3.2, 13.3, .3, 7.4, -.3, 8); } for (const s of [-3, 0, 3]) for (let k = 0; k < 8; k++) b.box('metal', 27 + s, (k + .5) * .525 + .8, 9.7 + (k + .5) * .875, .06, .06, 1.03, { color: '#d9dee0' }); C(27, 13.3, .1, 7, 0, 5); for (const z of [11.5, 15]) b.box('glow', 27, 7.62, z, 4.4, .06, .3, { color: '#ffffff' });
  // 改札機と仕切り
  const gz = 22.6; this_gates(b, P, S, C, gz);
  // 券売機
  for (let k = 0; k < 5; k++) { const x = 15 + k * 1.5; S('plain', x, 0, 30.55, 1.35, 2.1, .7, '#e6eaec'); P('metal', x, 1.95, 30.2, 1.35, .16, .1, '#e2672d'); P('glow', x - .15, 1.15, 30.19, .75, .55, .03, '#7ad0ff'); for (let i = 0; i < 6; i++) P('glow', x - .4 + (i % 3) * .25, 1.24 + Math.floor(i / 3) * .22, 30.165, .19, .14, .02, i % 2 ? '#ffffff' : '#ffd34a'); P('dark', x + .45, 1.2, 30.19, .2, .4, .03, '#15181a'); P('dark', x, .8, 30.19, .5, .12, .04, '#15181a'); }
  // 駅員室と売店
  S('plain', 4.4, 0, 22.2, 4.6, 1.05, 3, '#dfe6e9'); P('glass', 4.4, 1.05, 23.68, 4.6, 1.5, .06, '#fff'); P('glass', 6.68, 1.05, 22.2, .06, 1.5, 3, '#fff'); P('metal', 4.4, 2.55, 22.2, 4.7, .5, 3.1, '#1f6fb5'); C(4.4, 22.2, 4.6, 3, FY + 1, FY + 3);
  S('wood', 28.6, 0, 27.4, 4.2, 1, .8, '#b98a5a'); P('plain', 28.6, 1, 27.4, 4.3, .06, .9, '#f7f3e8'); for (let k = 0; k < 14; k++) P('plain', 26.9 + (k % 7) * .56, 1.06, 27.2 + Math.floor(k / 7) * .35, .34, .16 + (k * 7 % 3) * .06, .24, ['#d94f30', '#f0b429', '#2f7f6f', '#3a62a8', '#e88fa0'][k % 5]); for (let r = 0; r < 3; r++) { P('wood', 29.1, .5 + r * .6, 30.6, 3.4, .05, .5, '#8a5a34'); for (let k = 0; k < 10; k++) P('plain', 27.7 + k * .32, .55 + r * .6, 30.6, .24, .36, .3, ['#e0526a', '#ffd34a', '#5fae3d', '#2f8fe0', '#ffffff'][(k + r * 2) % 5]); } P('metal', 28.6, 2.5, 27.2, 4.6, .55, .1, '#2f7f6f'); for (const s of [-1, 1]) P('metal', 28.6 + s * 2.25, 0, 27.2, .1, 2.6, .1, '#e6eaec');
  // 柱、ベンチ、照明、点字ブロック
  for (const [x, z] of [[9.5, 26.5], [17.5, 26.5], [24, 26.5], [12, 19.6], [20, 19.6]]) { S('stile', x, 0, z, .8, H, .8, '#cddbe2'); P('glow', x, 1.4, z - .42, .6, 1, .03, ['#ff9a5a', '#6fd0ff', '#ffd34a', '#b79ae6', '#7dffb0'][(x * 2) % 5 | 0]); P('glow', x, 1.4, z + .42, .6, 1, .03, ['#6fd0ff', '#ffd34a', '#ff9a5a'][(x | 0) % 3]); } for (const x of [12.8, 9]) { P('wood', x, .4, 25.2, 2.4, .1, .6, '#b98a5a'); C(x, 25.2, 2.4, .6, FY, FY + .48); for (const s of [-1, 1]) P('metal', x + s, 0, 25.2, .1, .42, .5, '#3b4043'); }
  for (let x = 5; x < 31; x += 6) for (const z of [19.5, 25, 29]) P('glow', x, H - .06, z, 3.4, .06, .35, '#ffffff'); P('plain', 11, .005, 28, .4, .01, 6, '#e8b820'); P('plain', 18, .005, 25.2, 14.4, .01, .4, '#e8b820'); P('plain', 25, .005, 21.2, .4, .01, 8, '#e8b820');
  const g = fin(b); for (const [t, w, h, x, y, z, ry, bg, fg, sub] of [['きっぷうりば', 5, .7, 18, 2.62, 30.4, Math.PI, '#e2672d', '#ffffff'], ['改札口', 6, .7, 25, 2.75, 23.3, 0, '#1f6fb5', '#ffffff', 'TICKET GATES'], ['出口', 3, .6, 10.4, 2.75, 30.7, Math.PI, '#ffd34a', '#1b1510', 'EXIT'], ['ホームへ', 4.4, .6, 27, 2.85, 17.3, 0, '#1f6fb5', '#ffffff', '↓ 全方面のりば'], ['売店ナギ', 3.6, .46, 28.6, 2.78, 27.13, Math.PI, '#2f7f6f', '#ffffff'], ['駅員室', 2.6, .42, 4.4, 2.8, 23.78, 0, '#1f6fb5', '#ffffff'], ['出口', 2.6, .5, 25, 2.75, 21.9, Math.PI, '#ffd34a', '#1b1510']]) { const q = board(t, w, h, bg, fg, sub); q.position.set(x, FY + y, z); q.rotation.y = ry; g.add(q); }
  return g;
}
function this_gates(b, P, S, C, z) {
  for (let k = 0; k <= GATES.length; k++) { const x = GATES[0] - .85 + k * 1.7; S('plain', x, 0, z, .42, 1, 1.9, '#dfe4e7'); P('metal', x, 1, z, .44, .06, 1.92, '#2b3438'); P('glow', x - .1, 1.06, z + .7, .18, .02, .24, '#2f8fe0'); P('glow', x + .1, 1.06, z - .7, .18, .02, .24, '#2f8fe0'); } const a = GATES[0] - 1.05, c = GATES.at(-1) + 1.05; S('metal', (6.7 + a) / 2, .95, z, a - 6.7, .1, .1, '#c9d2d8'); S('glass', (6.7 + a) / 2, 0, z, a - 6.7, .95, .06, '#fff'); S('metal', (31 + c) / 2, 0, z, 31 - c, 1.05, .1, '#c9d2d8');
}
// 改札を通る人、並ぶ人、駅員さん
export function folk(g) {
  const G = looks().peds, L = []; const put = (geo, x, z, h, path) => { const u = new Human(geo, .97); u.root.position.set(x, FY, z); u.root.rotation.y = h; g.add(u.root); L.push(Object.assign(u, { path, k: 0, spd: 0 })); return u; };
  put(looks().cop, 4.4, 22.6, 0).root.position.y = FY; put(looks().clerk, 28.6, 28.5, Math.PI); put(G[2], 16.5, 29.4, 0); put(G[7], 21, 29.4, 0); put(G[11], 12.4, 27, 2); put(G[4], 11, 30, 0, [[11, 29], [11, 25.4], [21.6, 24.4], [21.6, 20], [14, 18.6], [21.6, 20], [21.6, 24.4], [11, 25.4]]); put(G[9], 26.7, 18.6, 0, [[26.7, 18.4], [26.7, 25], [19, 25.4], [19, 29], [19, 25.4], [26.7, 25]]); put(G[14], 14, 24, 0, [[14, 24], [22, 28.4], [8, 27.6]]); return L;
}
export function stroll(L, dt) { const P = game.player; for (const u of L) { if (!u.path) { u.pose('move', 0, dt); continue; } const p = u.root.position, [x, z] = u.path[u.k], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), px = P.x - O.x - p.x, pz = P.z - O.z - p.z, wait = Math.hypot(px, pz) < 1.1 && px * dx + pz * dz > 0; if (d < .15) u.k = (u.k + 1) % u.path.length; const v = wait ? 0 : 1.35; if (d > .01) { p.x += dx / d * v * dt; p.z += dz / d * v * dt; let a = Math.atan2(dx, dz) - u.root.rotation.y; a = Math.atan2(Math.sin(a), Math.cos(a)); u.root.rotation.y += a * Math.min(1, 6 * dt); } u.pose('move', v, dt); } }
export const flaps = (n, zs, y, M) => { const m = new THREE.MeshStandardMaterial({ color: '#ff8a3a', roughness: .4 }), r = []; void M; void zs; for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(.58, .5, .05).translate(-s * .29, 0, 0), m); q.userData = { k, s }; r.push(q); } return r; };
export const fare = (a, b) => Math.max(180, Math.round(Math.hypot(a.x - b.x, a.z - b.z) / 90) * 10 + 170);
export const machine = (title, L, here, now, buy, sub) => game.ui.list(title, L.filter(s => s !== here).map(s => { const n = fare(here, s), has = now?.to === s; return { name: s.name, sub: sub || s.city, btn: has ? 'もっている' : yen(n), off: has, fn: () => { if (game.money < n) { game.sfx.bad(); return game.ui.toast('お金が足りない', 'bad'); } game.money -= n; game.sfx.cash(); buy(s); game.ui.closeShop(); game.ui.toast(`${s.name}までのきっぷを買った。改札へ進もう`, 'good'); } }; }));
