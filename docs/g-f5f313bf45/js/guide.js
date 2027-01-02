// 道案内: 目的地までの最短ルートを、道路の矢印と地図の線で見せる。車の名札もここ
import * as THREE from 'three';
import { clamp, yen } from './util.js';
import { game } from './state.js';
import { inEstate } from './estate.js';
import { PATH, SEA } from './world.js';
import { NODES, nodeX, nodeZ, isNode, bridgeY, cityAt, HW, VL, VLEN, volPt, volAt } from './grid.js';
import { SITES } from './sites.js';
import { LINES, linePt, lineAt, lineOf } from './roads.js';

const N = 46, GAP = 6.5, D = [[1, 0], [0, 1], [-1, 0], [0, -1]], $ = id => document.getElementById(id);
// 街の外へのびる道。[入口の交差点, 途中の点…]
const VIA = [0, .2, .4, .6, .68, .72, .76, .8, .86, .9, .93, .96, 1].map(k => volPt(k * VLEN)), F0 = SITES.fire, TOVOL = { n: [14, 10], via: [{ x: VL.x, z: HW.z - 4 }, ...VIA, { x: F0.x, z: F0.z + 52 }] };
const outside = p => { if (volAt(p.x, p.z, 12) || Math.hypot(p.x - F0.x, p.z - F0.z - 6) < 80) return TOVOL; if (inEstate(p.x, p.z, 4) && bridgeY(p.x, p.z) === null) return { n: [19, 10], via: [{ x: 1200, z: 548 }, { x: 1200, z: 424 }] }; if (cityAt(p.x, p.z, 45) || bridgeY(p.x, p.z) !== null) return null; if (p.x > 330 && p.x < 800 && p.z > -460 && p.z < 460) return { n: [8, 3], via: [{ x: 402, z: 0 }] }; if (p.z < -245 && p.z > -660 && p.x > -260 && p.x < 260) { let k = 0, e = 1e9; PATH.forEach((q, i) => { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < e) { e = d; k = i; } }); return { n: [4, 0], via: PATH.slice(0, k + 1).filter((q, i) => i % 5 === 0 || i === k) }; } if (p.x < -560 && p.z < -245 && p.z > -760) return { n: [-7, 0], via: [{ x: -880, z: -330 }] }; if (p.x > -420 && p.x < -320 && p.z > -60 && p.z < 660) { const j = clamp(Math.round((p.z + 240) / 80), 2, 11); return { n: [0, j], via: [] }; } return { sea: 1 }; };
// 島めぐりハイウェイ。道の上か島の上なら [道, 道のり] を返す
const AREA = { villa: [1150, 900, 215], light: [-930, 955, 175], taka: [-1300, 1500, 285], lost: [-225, 2160, 230] };
function onLine(p) {
  if (cityAt(p.x, p.z)) return null; let b = null; for (const L of LINES) { const q = lineAt(L, p.x, p.z, 12); if (q && (!b || Math.abs(q.d) < Math.abs(b.d))) b = q; } if (b) return [b.L, b.s];
  for (const k in AREA) { const [x, z, r] = AREA[k]; if (flat(x, z, p.x, p.z) > r) continue; const L = lineOf(k); let m = 1e9, s = L.len; for (let i = L.land; i <= L.len; i += 6) { const q = linePt(L, i), d = flat(q.x, q.z, p.x, p.z); if (d <= m) { m = d; s = i; } } return [L, m > flat(linePt(L, L.len).x, linePt(L, L.len).z, p.x, p.z) - 6 ? L.len : s]; } return null;
}
const along = (L, a, b) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / 14)), o = []; for (let i = 0; i <= n; i++) { const q = linePt(L, a + (b - a) * i / n); o.push({ x: q.x, z: q.z }); } return o; };
// 道の上の点から、両はしの交差点まで
const exits = (L, s) => L.from ? exits(lineOf(L.from), L.at).map(e => ({ n: e.n, c: e.c + s, pts: [...along(L, s, 0), ...e.pts] })) : [[L.a, 0], [L.b, L.len]].filter(e => e[0]).map(([n, k]) => ({ n, c: Math.abs(k - s) + 8, pts: along(L, s, k) }));
// 街を通らずに、道だけでつながるなら、その道すじ
function direct([L, s], [M, t]) { if (L === M) return along(L, s, t); if (L.from && (M.from !== L.id)) { const r = direct([lineOf(L.from), L.at], [M, t]); return r && [...along(L, s, 0), ...r]; } if (M.from) { const r = direct([L, s], [lineOf(M.from), M.at]); return r && [...r, ...along(M, 0, t)]; } return null; }
const LINK = LINES.filter(L => L.a && L.b), jump = (p, q) => { for (const L of LINK) for (const [a, b, s, t] of [[L.a, L.b, 0, L.len], [L.b, L.a, L.len, 0]]) if (a[0] === p[0] && a[1] === p[1] && b[0] === q[0] && b[1] === q[1]) return along(L, s, t); return []; };
// 道路のうえの、いちばん近い点。[交差点1, 交差点2, 点, 道までの距離]
function snap(p) {
  let b = null, m = 1e9; for (const n of NODES) { const x = nodeX(n[0]), z = nodeZ(n[1]); if (Math.abs(x - p.x) > 210 || Math.abs(z - p.z) > 210) continue; for (const [a, c] of [[1, 0], [0, 1]]) { const e = [n[0] + a, n[1] + c]; if (!isNode(...e)) continue; const q = { x: clamp(p.x, x, x + a * 80), z: clamp(p.z, z, z + c * 80) }, d = Math.hypot(q.x - p.x, q.z - p.z); if (d < m) { m = d; b = { ends: [n, e], q, d }; } } } return b;
}
const flat = (x0, z0, x1, z1) => Math.hypot(x1 - x0, z1 - z0), id = n => n[0] * 100 + n[1];
// 出発・到着のしかた: 道のとちゅうから、どちらの交差点へ行くか
function gates(p, face) {
  const w = onLine(p); if (w) return { way: w, L: exits(...w) };
  const o = outside(p); if (o?.sea) { let m = 1e9, n = null; for (const q of NODES) { const d = flat(nodeX(q[0]), nodeZ(q[1]), p.x, p.z); if (d < m) { m = d; n = q; } } return { sea: 1, L: [{ n, c: m, pts: [] }] }; }
  if (o?.n) { // 街の外の道。道のとちゅうにいるなら、そこから
    const n = { x: nodeX(o.n[0]), z: nodeZ(o.n[1]) }, V = [n, ...o.via]; let m = 1e9, k = V.length - 1, q = V[k]; for (let i = 0; i < V.length - 1; i++) { const a = V[i], b = V[i + 1], l = (b.x - a.x) ** 2 + (b.z - a.z) ** 2 || 1, t = clamp(((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / l, 0, 1), c = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, d = flat(c.x, c.z, p.x, p.z); if (d < m) { m = d; k = i; q = c; } }
    const pts = [q, ...V.slice(1, k + 1).reverse()]; let c = 0, e = q; for (const v of [...pts.slice(1), n]) { c += flat(e.x, e.z, v.x, v.z); e = v; } return { out: id(o.n), L: [{ n: o.n, c, pts }] };
  }
  const s = snap(p); if (!s) return null; return { edge: s, L: s.ends.map(n => { const x = nodeX(n[0]) - s.q.x, z = nodeZ(n[1]) - s.q.z, l = Math.hypot(x, z); return { n, c: l + (face !== undefined && l > 6 && (x * Math.sin(face) + z * Math.cos(face)) / l < -.4 ? 45 : 0), pts: [{ ...s.q, node: 1 }] }; }) };
}
// 道に沿った最短距離（ダイクストラ法）。曲がり角が少ない方を選び、うしろへ引き返す道は少し損にする
export function route(a, b, face) {
  const P0 = { x: a.x, z: a.z, off: 1 }, P1 = { x: b.x, z: b.z }; if (flat(a.x, a.z, b.x, b.z) < 34) return [P0, P1]; const A = gates(a, face), B = gates(b); if (!A || !B || A.sea && B.sea || A.sea && !B.sea && flat(a.x, a.z, b.x, b.z) < 200 || A.out && A.out === B.out) return [P0, P1];
  if (A.way && B.way) { const r = direct(A.way, B.way); if (r) { r[r.length - 1].off = 1; return [P0, ...r, P1]; } }
  if (A.edge && B.edge) { const h = A.edge.ends, k = B.edge.ends, same = id(h[0]) === id(k[0]) && id(h[1]) === id(k[1]); if (same) return [P0, { ...A.edge.q, node: 1 }, { ...B.edge.q, node: 1, off: 1 }, P1]; }
  const best = new Map(), from = new Map(), Q = [], push = (n, d, c, prev) => { const k = id(n) * 5 + d; if (c < (best.get(k) ?? 1e9)) { best.set(k, c); from.set(k, prev); let i = Q.length; Q.push([c, k, n, d]); while (i) { const u = i - 1 >> 1; if (Q[u][0] <= Q[i][0]) break; [Q[u], Q[i]] = [Q[i], Q[u]]; i = u; } } }, pop = () => { const t = Q[0], e = Q.pop(); if (Q.length) { Q[0] = e; let i = 0; for (;;) { let u = i * 2 + 1; if (u >= Q.length) break; if (u + 1 < Q.length && Q[u + 1][0] < Q[u][0]) u++; if (Q[i][0] <= Q[u][0]) break; [Q[u], Q[i]] = [Q[i], Q[u]]; i = u; } } return t; };
  for (const g of A.L) { const q = g.pts[0], x = q ? nodeX(g.n[0]) - q.x : 0, z = q ? nodeZ(g.n[1]) - q.z : 0; push(g.n, A.edge && Math.abs(x) + Math.abs(z) > 1 ? Math.abs(x) > Math.abs(z) ? x > 0 ? 0 : 2 : z > 0 ? 1 : 3 : 4, g.c, g); }
  let end = 1e9, last = null, gate = null; while (Q.length) { const [c, k, n, d] = pop(); if (c > best.get(k)) continue; if (c >= end) break; for (const g of B.L) if (id(g.n) === id(n) && c + g.c < end) { end = c + g.c; last = k; gate = g; } for (let i = 0; i < 4; i++) { if (d < 4 && i === (d + 2) % 4) continue; const m = [n[0] + D[i][0], n[1] + D[i][1]]; if (isNode(...m)) push(m, i, c + 80 + (d < 4 && i !== d ? 6 : 0), k); } for (const L of LINK) { const m = id(L.a) === id(n) ? L.b : id(L.b) === id(n) ? L.a : null; if (m) push(m, 4, c + L.len + 16, k); } }
  if (last === null) return [P0, P1]; const N0 = []; let k = last, g = null, near = null; while (g === null) { const n = Math.floor(k / 5), i = Math.round(n / 100), j = n - i * 100; if (near) N0.push(...jump([i, j], near).reverse()); near = [i, j]; N0.push({ x: nodeX(i), z: nodeZ(j), node: 1 }); const f = from.get(k); if (typeof f === 'number') k = f; else g = f; }
  const raw = [P0, ...g.pts, ...N0.reverse(), ...[...gate.pts].reverse(), P1]; if (A.sea) raw[0].sea = 1; raw[raw.length - 2].off = 1; if (B.sea) raw[raw.length - 2].sea = 1;
  const out = []; for (const q of raw) { const e = out.at(-1), f = out.at(-2); if (e && !e.off && !q.off && flat(e.x, e.z, q.x, q.z) < .5) { out[out.length - 1] = q; continue; } if (e && f && f.node && e.node && q.node && !e.off && !f.off && Math.abs((e.x - f.x) * (q.z - e.z) - (e.z - f.z) * (q.x - e.x)) < 1) out.pop(); out.push({ ...q }); } return out;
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
    if ((this.t -= dt) < 0) { this.t = .5; this.path = route(P, q, P.veh ? P.veh.h : undefined); this.color = q.c; let l = 0; for (let i = 1; i < this.path.length; i++) l += Math.hypot(this.path[i].x - this.path[i - 1].x, this.path[i].z - this.path[i - 1].z); this.len = l; this.mat.color.set(q.c); }
    const L = this.path, sea = P.veh?.T.boat || P.veh?.T.plane; this.im.visible = d > 16 && !sea && L && !L[0].sea && !(L.length === 2 && d > 200); if (!this.im.visible) return;
    // 道路の左がわの車線に、矢印をならべて流す
    let i = 0, along = GAP + (game.clock * 5 % GAP) + (P.veh ? 5 : 0), k = 0; const o = this.o, W = game.world, W2 = 3.4; let used = 0; while (i < L.length - 1 && k < N) { const a = L[i], b = L[i + 1], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz); if (l < .1) { i++; continue; } if (a.sea) break; const ux = dx / l, uz = dz / l, side = a.node && b.node ? W2 : 0; while (along - used < l && k < N) { const t = along - used, x = a.x + ux * t + uz * side, z = a.z + uz * t - ux * side, y = bridgeY(x, z) ?? W.base(x, z); if (y > SEA) { o.position.set(x, y + .1, z); o.rotation.set(0, Math.atan2(ux, uz), 0); o.scale.setScalar(clamp((N - k) / 12, .3, 1) * (P.veh ? 1 : .62)); o.updateMatrix(); this.im.setMatrixAt(k++, o.matrix); } along += GAP; } used += l; i++; }
    this.im.count = k; this.im.instanceMatrix.needsUpdate = true;
  }
  // 地図の上の線。scale は 1px あたりの太さ合わせ
  draw(g, w) {
    const L = this.path; if (!L) return; g.lineJoin = g.lineCap = 'round'; const seg = off => { g.beginPath(); let on = 0; for (let i = 0; i < L.length - 1; i++) { if (!!(L[i].off || L[i].sea) !== off) { on = 0; continue; } if (!on) g.moveTo(L[i].x, L[i].z); g.lineTo(L[i + 1].x, L[i + 1].z); on = 1; } };
    for (const [c, k] of [['#ffffff', 1.7], [this.color, 1]]) { g.strokeStyle = c; g.lineWidth = w * k; seg(false); g.stroke(); g.lineWidth = w * k * .6; g.setLineDash([w * .1, w * 1.9]); seg(true); g.stroke(); g.setLineDash([]); }
  }
  // 見ている車の名前・最高速度・値段
  plate(dt) {
    const e = $('vinfo'), P = game.player, cam = game.camera; if ((this.pt = (this.pt || 0) - dt) < 0) { this.pt = .12; let b = null, m = .34; if (P.st === 'foot' && !game.film && !P.hidden) for (const v of game.vehicles.list) { if (v.burnt || v.dead) continue; const dx = v.x - cam.position.x, dz = v.z - cam.position.z, d = Math.hypot(dx, dz), r = Math.hypot(v.x - P.x, v.z - P.z) - v.T.L / 2; if (r > 13 || Math.abs(v.y - P.y) > 5) continue; const a = Math.acos(clamp((dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) / (d || 1), -1, 1)) - Math.min(.3, v.T.L / 2 / d) * .5 + Math.max(0, r) * .008; if (a < m) { m = a; b = v; } }
      if (b !== this.see) { this.see = b; if (b) { const T = b.T, km = Math.round(T.max * (T.plane ? 3.2 : 3)); $('vi1').textContent = T.name; $('vi2').textContent = `最高 ${km} km/h`; $('vi3').textContent = T.price ? yen(T.price) : '非売品'; $('vi4').style.width = clamp(km / 420, .06, 1) * 100 + '%'; } } }
    const b = this.see; e.hidden = !b; if (!b) return; const v = this.v.set(b.x, b.y + Math.min(b.T.H, 5) + .5, b.z).project(cam); if (v.z > 1) { e.hidden = true; return; } e.style.transform = `translate(-50%,-100%) translate(${((clamp(v.x, game.input.touch ? -.2 : -.62, game.input.touch ? .02 : .62) + 1) / 2 * window.view.w).toFixed(0)}px,${((1 - clamp(v.y, -.5, .5)) / 2 * window.view.h).toFixed(0)}px)`;
  }
}
