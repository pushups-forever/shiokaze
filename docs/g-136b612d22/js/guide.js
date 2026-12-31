// 道案内: 目的地までの最短ルートを、道路の矢印と地図の線で見せる。車の名札もここ
import * as THREE from 'three';
import { clamp, yen } from './util.js';
import { game } from './state.js';
import { inEstate } from './estate.js';
import { PATH, SEA } from './world.js';
import { NODES, nodeX, nodeZ, hops, isNode, bridgeY, onGrid, cityAt } from './grid.js';

const N = 46, GAP = 6.5, D = [[1, 0], [0, 1], [-1, 0], [0, -1]], $ = id => document.getElementById(id);
const near = (x, z, r = 130) => NODES.filter(n => Math.abs(nodeX(n[0]) - x) < r && Math.abs(nodeZ(n[1]) - z) < r);
// 街の外へのびる道。[入口の交差点, 途中の点…]
const outside = p => { if (inEstate(p.x, p.z, 4) && bridgeY(p.x, p.z) === null) return { n: [19, 10], via: [{ x: 1200, z: 548 }, { x: 1200, z: 424 }] }; if (cityAt(p.x, p.z, 45) || bridgeY(p.x, p.z) !== null) return null; if (p.x > 330 && p.x < 800 && p.z > -460 && p.z < 460) return { n: [8, 3], via: [{ x: 402, z: 0 }] }; if (p.z < -245 && p.z > -660 && p.x > -260 && p.x < 260) { let k = 0, e = 1e9; PATH.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < e) { e = d; k = i; } }); return { n: [4, 0], via: PATH.slice(0, k + 1).filter((q, i) => i % 5 === 0 || i === k) }; } if (p.x < -560 && p.z < -245 && p.z > -760) return { n: [-7, 0], via: [{ x: -880, z: -330 }] }; if (p.x > -420 && p.x < -320 && p.z > -60 && p.z < 660) { const j = clamp(Math.round((p.z + 240) / 80), 2, 11); return { n: [0, j], via: [] }; } return { sea: 1 }; };
export function route(a, b) {
  const A = outside(a), B = outside(b), P0 = { x: a.x, z: a.z }, P1 = { x: b.x, z: b.z }; if (Math.hypot(a.x - b.x, a.z - b.z) < 60 || A?.sea || B?.sea || A && B && A.n?.[0] === B.n?.[0]) return [P0, P1];
  const S = A?.n ? [A.n] : near(a.x, a.z), E = B?.n ? [B.n] : near(b.x, b.z); if (!S.length || !E.length) return [P0, P1]; let best = 1e9, s, e; const da = n => A?.n ? 0 : Math.abs(nodeX(n[0]) - a.x) + Math.abs(nodeZ(n[1]) - a.z), db = n => B?.n ? 0 : Math.abs(nodeX(n[0]) - b.x) + Math.abs(nodeZ(n[1]) - b.z);
  for (const m of E) for (const n of S) { const c = hops(n, m) * 80 + da(n) + db(m); if (c < best) { best = c; s = n; e = m; } }
  const out = [P0]; if (A?.n) out.push(...[...A.via].reverse().map(q => ({ x: q.x, z: q.z }))); let n = s, d = -1; const add = n => out.push({ x: nodeX(n[0]), z: nodeZ(n[1]), node: 1 }); add(n); let k = 0; while (hops(n, e) > 0 && k++ < 200) { const h = hops(n, e), o = D.map((v, i) => [i, [n[0] + v[0], n[1] + v[1]]]).filter(([, m]) => isNode(...m) && hops(m, e) === h - 1); const c = o.find(q => q[0] === d) || o[0]; if (!c) break; if (c[0] === d) out.pop(); d = c[0]; n = c[1]; add(n); }
  if (B?.n) out.push(...B.via.map(q => ({ x: q.x, z: q.z }))); out.push(P1); return out;
}
export class Guide {
  constructor(scene) {
    this.dest = null; this.path = null; this.t = 0; this.len = 0; const s = new THREE.Shape([[0, 1.5], [1.7, -.3], [1.7, -1.4], [0, .35], [-1.7, -1.4], [-1.7, -.3]].map(p => new THREE.Vector2(...p))), g = new THREE.ShapeGeometry(s); g.rotateX(Math.PI / 2); g.scale(1, 1, 1);
    this.mat = new THREE.MeshBasicMaterial({ color: '#23c4ff', transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, toneMapped: false, fog: false }); this.im = new THREE.InstancedMesh(g, this.mat, N); this.im.frustumCulled = false; this.im.visible = false; this.im.renderOrder = 2; scene.add(this.im); this.o = new THREE.Object3D(); this.v = new THREE.Vector3();
  }
  set(x, z, name) { this.dest = { x, z, name }; this.t = -1; game.homes.nav = null; }
  clear() { this.dest = null; this.path = null; this.im.visible = false; }
  // いまの行き先。自分で決めた場所 → 家への案内 → ミッションの順
  goal() { if (this.dest) return { ...this.dest, c: '#23c4ff', mine: 1 }; const H = game.homes; if (H.nav) { const q = H.at(H.nav); return { x: q.x, z: q.z, c: '#b88aff' }; } const m = game.missions.target; return m ? { x: m.x, z: m.z, c: '#ffa02e' } : null; }
  update(dt) {
    const P = game.player, q = this.goal(), hide = !q || P.y < -20 || game.jail?.in; if (hide) { this.path = null; this.im.visible = false; return; }
    const d = Math.hypot(q.x - P.x, q.z - P.z); if (q.mine && d < (P.veh ? 13 : 6)) { game.ui.toast(`${q.name || '目的地'}に到着！`, 'good'); game.sfx.good(); return this.clear(); }
    if ((this.t -= dt) < 0) { this.t = .5; this.path = route(P, q); this.color = q.c; let l = 0; for (let i = 1; i < this.path.length; i++) l += Math.hypot(this.path[i].x - this.path[i - 1].x, this.path[i].z - this.path[i - 1].z); this.len = l; this.mat.color.set(q.c); }
    const L = this.path, sea = P.veh?.T.boat || P.veh?.T.plane; this.im.visible = d > 16 && !sea && L && (onGrid(P) || P.x > 320 || P.z < -240) && !(L.length === 2 && d > 200); if (!this.im.visible) return;
    // 道路の左がわの車線に、矢印をならべて流す
    let i = 0, along = GAP + (game.clock * 5 % GAP) + (P.veh ? 5 : 0), k = 0; const o = this.o, W = game.world, W2 = 3.4; let used = 0; while (i < L.length - 1 && k < N) { const a = L[i], b = L[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < .1) { i++; continue; } const ux = dx / l, uz = dz / l, side = a.node && b.node ? W2 : 0; while (along - used < l && k < N) { const t = along - used, x = a.x + ux * t + uz * side, z = a.z + uz * t - ux * side, y = bridgeY(x, z) ?? W.base(x, z); if (y > SEA) { o.position.set(x, y + .1, z); o.rotation.set(0, Math.atan2(ux, uz), 0); o.scale.setScalar(clamp((N - k) / 12, .3, 1) * (P.veh ? 1 : .62)); o.updateMatrix(); this.im.setMatrixAt(k++, o.matrix); } along += GAP; } used += l; i++; }
    this.im.count = k; this.im.instanceMatrix.needsUpdate = true;
  }
  // 地図の上の線。scale は 1px あたりの太さ合わせ
  draw(g, w) { const L = this.path; if (!L) return; g.lineJoin = g.lineCap = 'round'; for (const [c, k] of [['#ffffff', 1.7], [this.color, 1]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); L.forEach((p, i) => i ? g.lineTo(p.x, p.z) : g.moveTo(p.x, p.z)); g.stroke(); } }
  // 見ている車の名前・最高速度・値段
  plate(dt) {
    const e = $('vinfo'), P = game.player, cam = game.camera; if ((this.pt = (this.pt || 0) - dt) < 0) { this.pt = .12; let b = null, m = .34; if (P.st === 'foot' && !game.film && !P.hidden) for (const v of game.vehicles.list) { if (v.burnt || v.dead) continue; const dx = v.x - cam.position.x, dz = v.z - cam.position.z, d = Math.hypot(dx, dz), r = Math.hypot(v.x - P.x, v.z - P.z) - v.T.L / 2; if (r > 13 || Math.abs(v.y - P.y) > 5) continue; const a = Math.acos(clamp((dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) / (d || 1), -1, 1)) - Math.min(.3, v.T.L / 2 / d) * .5 + Math.max(0, r) * .008; if (a < m) { m = a; b = v; } }
      if (b !== this.see) { this.see = b; if (b) { const T = b.T, km = Math.round(T.max * (T.plane ? 3.2 : 3)); $('vi1').textContent = T.name; $('vi2').textContent = `最高 ${km} km/h`; $('vi3').textContent = T.price ? yen(T.price) : '非売品'; $('vi4').style.width = clamp(km / 420, .06, 1) * 100 + '%'; } } }
    const b = this.see; e.hidden = !b; if (!b) return; const v = this.v.set(b.x, b.y + Math.min(b.T.H, 5) + .5, b.z).project(cam); if (v.z > 1) { e.hidden = true; return; } e.style.transform = `translate(-50%,-100%) translate(${((clamp(v.x, -.62, .62) + 1) / 2 * window.view.w).toFixed(0)}px,${((1 - clamp(v.y, -.5, .5)) / 2 * window.view.h).toFixed(0)}px)`;
  }
}
