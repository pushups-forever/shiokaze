// 共通の道具箱: 乱数・数学・形を作る関数・まとめ描画・当たり判定
import * as THREE from 'three';

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const yen = n => '¥' + Math.round(n).toLocaleString('ja-JP');

export function seeded(s) {
  const f = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.range = (a, b) => a + f() * (b - a);
  f.pick = a => a[Math.floor(f() * a.length)];
  f.int = (a, b) => Math.floor(f.range(a, b + 1));
  return f;
}
const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
export const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2.1, y * 2.1) * .28 + noise(x * 4.3, y * 4.3) * .15 + noise(x * 9, y * 9) * .07;

export function canvasTex(w, h, draw, opt = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (opt.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (opt.repeat !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = opt.aniso ?? 8;
  return t;
}

const _c = new THREE.Color(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _nm = new THREE.Matrix3();
export const rgb = hex => { _c.set(hex); return [_c.r, _c.g, _c.b]; };

function freed() { this.array = null; } // GPUへ送ったら手元の控えは捨てて、スマホのメモリを空ける
// たくさんの箱や部品を、素材ごと・区画ごとに 1 つのメッシュへまとめる
export class Builder {
  constructor(mats, chunk = 160) { this.mats = mats; this.chunk = chunk; this.b = new Map(); }
  bucket(mat, x, z) {
    const k = this.chunk ? mat + '|' + Math.floor(x / this.chunk) + '|' + Math.floor(z / this.chunk) : mat;
    let b = this.b.get(k);
    if (!b) this.b.set(k, b = { mat, p: [], n: [], u: [], c: [], i: [] });
    return b;
  }
  // 箱。y は底面の高さ。o = {color, ry, u, v, ou, ov, faces, topMat}
  box(mat, x, y, z, w, h, d, o = {}) {
    const b = this.bucket(mat, x, z), col = rgb(o.color ?? '#fff'), cs = Math.cos(o.ry || 0), sn = Math.sin(o.ry || 0);
    const us = o.u ?? 1, vs = o.v ?? 1, ou = o.ou || 0, ov = o.ov || 0, faces = o.faces ?? 'xXzZyY';
    const X = w / 2, Z = d / 2;
    const quad = (P, n, W, H) => {
      const s = b.p.length / 3;
      for (const [px, py, pz] of P) b.p.push(x + px * cs + pz * sn, y + py, z - px * sn + pz * cs), b.n.push(n[0] * cs + n[2] * sn, n[1], -n[0] * sn + n[2] * cs), b.c.push(...col);
      b.u.push(ou, ov, ou + W * us, ov, ou + W * us, ov + H * vs, ou, ov + H * vs);
      b.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
    };
    if (faces.includes('Z')) quad([[-X, 0, Z], [X, 0, Z], [X, h, Z], [-X, h, Z]], [0, 0, 1], w, h);
    if (faces.includes('z')) quad([[X, 0, -Z], [-X, 0, -Z], [-X, h, -Z], [X, h, -Z]], [0, 0, -1], w, h);
    if (faces.includes('X')) quad([[X, 0, Z], [X, 0, -Z], [X, h, -Z], [X, h, Z]], [1, 0, 0], d, h);
    if (faces.includes('x')) quad([[-X, 0, -Z], [-X, 0, Z], [-X, h, Z], [-X, h, -Z]], [-1, 0, 0], d, h);
    if (faces.includes('Y')) quad([[-X, h, Z], [X, h, Z], [X, h, -Z], [-X, h, -Z]], [0, 1, 0], w, d);
    if (faces.includes('y')) quad([[-X, 0, -Z], [X, 0, -Z], [X, 0, Z], [-X, 0, Z]], [0, -1, 0], w, d);
  }
  geo(mat, g, m, color = '#fff') {
    const b = this.bucket(mat, m.elements[12], m.elements[14]), s = b.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, col = rgb(color);
    _nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(m); _n.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize();
      b.p.push(_v.x, _v.y, _v.z); b.n.push(_n.x, _n.y, _n.z); b.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      if (C) b.c.push(C.getX(i) * col[0], C.getY(i) * col[1], C.getZ(i) * col[2]); else b.c.push(...col);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) b.i.push(s + g.index.getX(i)); else for (let i = 0; i < P.count; i++) b.i.push(s + i);
  }
  at(mat, g, x, y, z, color, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) {
    this.geo(mat, g, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz)), color);
  }
  static toGeo(b) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    g.setIndex(b.i); return g;
  }
  build(parent, noShadow = []) {
    for (const b of this.b.values()) {
      const m = new THREE.Mesh(Builder.toGeo(b), this.mats[b.mat]);
      m.geometry.computeBoundingSphere(); for (const a of [...Object.values(m.geometry.attributes), m.geometry.index]) a.onUpload(freed); m.castShadow = !noShadow.includes(b.mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = b.mat; parent.add(m);
    }
    this.b.clear();
  }
}

// 楕円の輪を縦に重ねて滑らかな立体を作る。rings: [y, rx, rz, x中心, z中心]
export function loft(rings, seg = 12, caps = true) {
  const p = [], idx = [];
  for (const [y, rx, rz, cx = 0, cz = 0] of rings) for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2; p.push(cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz); }
  const up = rings[rings.length - 1][0] > rings[0][0];
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < seg; i++) {
    const a = r * seg + i, b = r * seg + (i + 1) % seg, c = a + seg, d = b + seg;
    if (up) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
  }
  if (caps) for (const [r, flip] of [[0, up], [rings.length - 1, !up]]) {
    const k = p.length / 3, R = rings[r]; p.push(R[3] || 0, R[0], R[4] || 0);
    for (let i = 0; i < seg; i++) { const a = r * seg + i, b = r * seg + (i + 1) % seg; flip ? idx.push(k, a, b) : idx.push(k, b, a); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// 動かない物の当たり判定（軸に平行な箱をマス目に登録）
const CELL = 16;
export class Colliders {
  constructor() { this.m = new Map(); this.stamp = 0; }
  key(i, j) { return i * 4096 + j; }
  add(x0, x1, z0, z1, y0 = 0, y1 = 10, tag) {
    const c = { x0, x1, z0, z1, y0, y1, tag, s: 0 };
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const k = this.key(i, j); let a = this.m.get(k); if (!a) this.m.set(k, a = []); a.push(c);
    }
    return c;
  }
  box(x, z, w, d, y0, y1, tag) { return this.add(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y0, y1, tag); }
  near(x0, x1, z0, z1, f) {
    const s = ++this.stamp;
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      const a = this.m.get(this.key(i, j)); if (a) for (const c of a) if (c.s !== s && !c.off) { c.s = s; f(c); }
    }
  }
  // 円柱を押し戻す。当たったら法線を返す
  push(p, r, y0, y1) {
    let hit = null;
    this.near(p.x - r, p.x + r, p.z - r, p.z + r, c => {
      if (y1 < c.y0 || y0 > c.y1) return;
      const qx = clamp(p.x, c.x0, c.x1), qz = clamp(p.z, c.z0, c.z1); let dx = p.x - qx, dz = p.z - qz, d = Math.hypot(dx, dz);
      if (d >= r) return;
      if (d < 1e-5) {
        const e = [p.x - c.x0, c.x1 - p.x, p.z - c.z0, c.z1 - p.z], m = Math.min(...e), k = e.indexOf(m);
        dx = k === 0 ? -1 : k === 1 ? 1 : 0; dz = k === 2 ? -1 : k === 3 ? 1 : 0; p.x += dx * (m + r); p.z += dz * (m + r);
      } else { dx /= d; dz /= d; p.x += dx * (r - d); p.z += dz * (r - d); }
      hit = { x: dx, z: dz, c };
    });
    return hit;
  }
  ray(ox, oy, oz, dx, dy, dz, max) {
    let best = max; const ex = ox + dx * max, ez = oz + dz * max;
    this.near(Math.min(ox, ex), Math.max(ox, ex), Math.min(oz, ez), Math.max(oz, ez), c => {
      let t0 = 0, t1 = best;
      for (const [o, d, a, b] of [[ox, dx, c.x0, c.x1], [oy, dy, c.y0, c.y1], [oz, dz, c.z0, c.z1]]) {
        if (Math.abs(d) < 1e-7) { if (o < a || o > b) return; continue; }
        let u = (a - o) / d, v = (b - o) / d; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) return;
      }
      if (t0 < best) best = t0;
    });
    return best;
  }
  top(x, z, y) { let b = -1e9; this.near(x, x, z, z, c => { if (x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1 && c.y1 <= y && c.y1 > b) b = c.y1; }); return b; }
}
