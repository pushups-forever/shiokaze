// 建物の1階: ガラスの入口、内装、エレベーター。住宅の部屋と家具もここで作る
import * as THREE from 'three';
import { G } from './world.js';
import { KIND, furnish } from './furnish.js';
import { stop, hut, DW, DH, DEEP } from './elevator.js';

// 看板の番号 → 店の種類と、カウンターでできること
export const SHOPKIND = ['eat', 'drug', 'eat', 'eat', 'office', 'book', 'flower', 'eat', 'office', 'office', 'elec', 'eat', 'gun', 'fish', 'cloth', 'office'];
const EAT = { 0: ['ラーメン', 900], 2: ['クリームソーダ', 650], 3: ['特上カルビ', 2400], 7: ['焼きたてメロンパン', 320], 11: ['おまかせ寿司', 3200] };
const GOODS = ['#d94f30', '#f0b429', '#2f7f6f', '#f3ede0', '#3a62a8', '#e88fa0', '#79502f', '#8fb06a'];
const FACE = { S: 0, x: 0, E: 1, N: 2, W: 3 };

export function frame(W, x, z, face) {
  const r = FACE[face], pt = (a, b) => r === 0 ? [x + a, z + b] : r === 1 ? [x + b, z - a] : r === 2 ? [x - a, z - b] : [x - b, z + a], sw = r % 2;
  const box = (B, mat, a, y, b, w, h, d, o = {}) => { const [X, Z] = pt(a, b); B.box(mat, X, G + y, Z, sw ? d : w, h, sw ? w : d, o); };
  const col = (a, y, b, w, h, d) => { const [X, Z] = pt(a, b); return W.col.box(X, Z, sw ? d : w, sw ? w : d, G + y, G + y + h); };
  return { r, ry: r * Math.PI / 2, pt, box, col, solid: (B, mat, a, y, b, w, h, d, o) => { box(B, mat, a, y, b, w, h, d, o); col(a, y, b, w, h, d); } };
}

export function lobby(W, x, z, w, d, base, face, kind, hk, top, tint) {
  const f = frame(W, x, z, face), sw = f.r % 2, w0 = sw ? d : w, d0 = sw ? w : d, X = w0 / 2 - .15, Z = d0 / 2 - .15, T = .22, b = W.b, i = W.bi, R = W.rng, dw = 2.4, H = base - .5, D = Math.min(d0 - 2.9, 12), bz = Z - D, ex = X - 2;
  const wall = { office: '#dfe0dc', eat: '#d9c19a', gun: '#8b8474', book: '#d8cdb4', elec: '#e6eaec', drug: '#eef3f0', flower: '#e7ecd9', cloth: '#e9dfd6', fish: '#b9ccd0', police: '#d3dade', hospital: '#eef4f4', airport: '#e6eaec' }[kind];
  // 外から見える側面と背面（内側は描かない）
  const out = { S: 'xXz', x: 'xXz', E: 'xzZ', N: 'xXZ', W: 'XzZ' }[face]; b.box('shop', x, G, z, w - .3, base, d - .3, { faces: out, u: 1 / 16, v: 1 / base });
  f.col(-X, 0, 0, T, base, d0 - .3); f.col(X, 0, 0, T, base, d0 - .3); { const q = DW + .05, back = bz - DEEP; f.col((ex - q - X) / 2, 0, (bz - Z) / 2, ex - q + X, base, bz + Z); f.col((ex + q + X) / 2, 0, (bz - Z) / 2, X - ex - q, base, bz + Z); f.col(ex, 0, (back - Z) / 2, q * 2, base, back + Z); f.col(ex, DH + .1, bz - 1, q * 2, base - DH - .1, DEEP); } f.col(0, H, 0, w0 - .3, top - H, d0 - .3);
  for (const s of [-1, 1]) f.box(i, 'plain', s * (X - .06), 0, Z - D / 2, .1, H, D, { color: wall }); f.box(i, 'plain', (ex - DW - X) / 2, 0, bz, ex - DW + X, H, .1, { color: wall }); f.box(i, 'plain', (ex + DW + X) / 2, 0, bz, X - ex - DW, H, .1, { color: wall }); f.box(i, 'plain', ex, DH, bz, DW * 2, H - DH, .1, { color: wall }); f.box(i, 'plain', 0, H - .09, Z - D / 2, X * 2, .05, D, { color: '#f1efe8' });
  f.box(i, kind === 'eat' || kind === 'book' || kind === 'cloth' ? 'wood' : 'concrete', 0, .015, Z - D / 2, X * 2, .03, D, { faces: 'Y', u: .4, v: .4, color: kind === 'eat' ? '#a97c52' : '#efece4' });
  // 入口
  const seg = (X - dw / 2); for (const s of [-1, 1]) { const c = s * (dw / 2 + seg / 2); f.box(b, 'glass', c, .35, Z, seg, H - .55, .06); f.col(c, 0, Z, seg, H, .12); f.box(b, 'plain', c, 0, Z, seg, .35, .2, { color: tint }); for (let k = 0, n = Math.max(1, Math.round(seg / 2.4)); k <= n; k++) f.box(b, 'metal', s * (dw / 2 + k * seg / n), 0, Z, .09, H, .16, { color: '#5c6266' }); }
  f.box(b, 'plain', 0, H - .2, Z, X * 2, .7, .24, { color: tint }); f.box(b, 'metal', 0, 2.75, Z, dw, .09, .16, { color: '#5c6266' }); f.box(i, 'plain', 0, .03, Z - 1, 2, .02, 1.2, { color: '#4b4f4c' });
  for (const s of [-.5, 0, .5]) f.box(i, 'glow', s * X * 1.1, H - .14, Z - D / 2, .35, .05, Math.min(5, D * .6), { color: '#fff3dc' });
  // 奥の角にエレベーター
  for (const s of [-1, 1]) f.box(i, 'metal', ex + s * (DW + .06), 0, bz + .06, .12, DH + .1, .1, { color: '#8f979b' }); f.box(i, 'metal', ex, DH, bz + .06, DW * 2 + .24, .12, .1, { color: '#8f979b' }); f.box(i, 'glow', ex - DW - .3, 1.15, bz + .08, .12, .22, .05, { color: '#ffe2a0' });
  { const n = Math.max(1, Math.round((top - base) / 3.4) + 1), e = f.pt(ex, bz + .05), r = f.pt(0, 1.4), lo = stop(W, e[0], e[1], G, f.ry), hi = stop(W, r[0], r[1], G + top, f.ry); lo.f = 0; hi.f = n; hut(W, f, G + top, 1.4); W.lifts.push({ n, stops: [lo, hi], mast: f.pt(0, 0) }); }
  W.lights.push([...f.pt(0, Z - D / 2), G + H - 1, 13]);
  const S = (m, a, y, c, ww, hh, dd, o) => f.solid(i, m, a, y, c, ww, hh, dd, o), P = (m, a, y, c, ww, hh, dd, o) => f.box(i, m, a, y, c, ww, hh, dd, o), left = -X + 1;
  const counter = (a, c, len, col) => { S('wood', a, 0, c, len, 1.05, .7, { color: col }); P('plain', a, 1.05, c, len + .1, .05, .8, { color: '#f2ede2' }); P('dark', a + len / 2 - .5, 1.1, c, .4, .36, .35, { color: '#23282a' }); };
  const shelf = (a, c, len, fill) => { S('plain', a, 0, c, len, 1.7, .5, { color: '#d9d4c8' }); for (let r = 0; r < 3; r++) for (let k = 0; k < len / .5 - 1; k++) for (const s of [-1, 1]) P('plain', a - len / 2 + .4 + k * .5, .2 + r * .5, c + s * .24, .34, fill || .34, .12, { color: R.pick(GOODS) }); };
  const place = (o, a, c, ka, kc) => { const [px, pz] = f.pt(a, c), [qx, qz] = f.pt(ka, kc); W.places.push({ x: px, z: pz, y: G, kind, keeper: { x: qx, z: qz, h: Math.atan2(px - qx, pz - qz) }, cd: 0, ...o }); };
  const seat = (a, c, h, y) => seatAt(W, f, a, c, h, y);
  const cw = Math.min(5, X), ca = -X + .6 + cw / 2, cc = bz + 2.2; const sell = o => { counter(ca, cc, cw, { gun: '#4b4236', eat: '#7a4a2c', cloth: '#b98a5a' }[kind] || '#6d7f78'); place(o, ca, cc + 1.1, ca, cc - .9); };
  if (kind === 'eat') { sell({ hk: EAT[hk] ? hk : 0, name: W.signNames[hk] }); for (let k = 0; k < Math.floor(X / 1.6); k++) for (const r of [0, 1]) { const a = left + .8 + k * 3, c = Z - 2.2 - r * 2.9; if (a > X - 1.2 || c < cc + 2 || Math.abs(a) < 1.5) continue; S('wood', a, .68, c, 1.2, .07, .8, { color: '#8a5a34' }); P('wood', a, 0, c, .14, .68, .14, { color: '#5b3a26' }); for (const s of [-1, 1]) { P('plain', a, 0, c + s * .75, .42, .45, .42, { color: '#b8432f' }); seat(a, c + s * .75, s > 0 ? Math.PI : 0); } P('plain', a - .2, .75, c, .24, .1, .24, { color: '#f7f3e8' }); P('plain', a + .3, .75, c + .1, .12, .2, .12, { color: '#d9a02b' }); } for (let k = 0; k < 5; k++) P('plain', left + k * .9, 2.2, bz + .12, .5, .9, .05, { color: ['#f6efdc', '#f0b429'][k % 2] }); }
  else if (kind === 'gun') { sell({ name: W.signNames[12] }); for (let k = 0; k < 9; k++) { const a = -X + 1 + (k % 5) * 1.3, y = 1.5 + Math.floor(k / 5) * .8; P('wood', a, y - .12, bz + .1, 1.15, .6, .06, { color: '#5b4028' }); P('metal', a, y + .1, bz + .18, .9, .09, .07, { color: '#2a2d30' }); P('wood', a - .35, y - .02, bz + .18, .3, .16, .07, { color: '#7a4a2c' }); } S('glass', -X + 2, 0, Z - 3, 2.4, 1, .8); S('plain', X - 1.6, 0, Z - 3, 1.4, 1.2, 1.4, { color: '#55603f' }); }
  else if (kind === 'office' || kind === 'police' || kind === 'hospital' || kind === 'airport') {
    counter(0, cc + .6, Math.min(7, X), kind === 'hospital' ? '#8fc0b8' : '#7d8a90'); place({ name: { police: '潮風警察署', hospital: '潮風病院', airport: '潮風空港' }[kind] || W.signNames[hk], hk }, 0, cc + 1.8, 0, cc - .4); const special = kind === 'office' && KIND[hk]; if (special) furnish(special, { P, S, seat, X, Z, bz, cc, i, f, G, H }); else for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { S('plain', s * (X - 1), .15, Z - 2.4 - k * 2.2, .8, .32, 1.8, { color: kind === 'hospital' ? '#7fb3aa' : '#46525c' }); seat(s * (X - 1.1), Z - 2.4 - k * 2.2, -s * Math.PI / 2, .47); P('plain', s * (X - .7), .45, Z - 2.4 - k * 2.2, .2, .5, 1.8, { color: '#39434b' }); }
    for (const s of [-1, 1]) { P('plain', s * (dw / 2 + 1), 0, Z - .8, .5, .5, .5, { color: '#a5532f' }); for (let k = 0; k < 7; k++) { const [px, pz] = f.pt(s * (dw / 2 + 1), Z - .8); i.at('plain', new THREE.ConeGeometry(.09, 1, 5), px, G + .9, pz, '#4a7a3c', k * .9, 1, 1, 1, .45); } }
    if (kind === 'police') { S('metal', -X + 1, 0, bz + .6, 1.6, 2, .6, { color: '#4d5a66' }); W.places.push({ ...xy(f.pt(-X + 1, bz + 1.7)), y: G, kind: 'locker', cd: 0 }); for (let k = 0; k < 12; k++) P('metal', X - 6 + k * .28, 0, bz + 2.4, .05, H, .05, { color: '#59636b' }); }
  } else if (kind === 'cloth') { sell({ name: W.signNames[14] }); for (let r = 0; r < 2; r++) for (const s of [-1, 1]) { const a = s * (X * .55), c = Z - 2.4 - r * 2.2; P('metal', a, 1.5, c, 2.6, .05, .05, { color: '#777' }); for (const q of [-1, 1]) P('metal', a + q * 1.3, 0, c, .05, 1.5, .05, { color: '#777' }); for (let k = 0; k < 12; k++) P('plain', a - 1.15 + k * .21, .65, c, .08, .85, .46, { color: R.pick(GOODS) }); } }
  else { sell({ name: W.signNames[hk] }); for (let r = 0; r < 3; r++) for (const s of [-1, 1]) { const len = Math.min(X - 2.6, 4), c = Z - 1.8 - r * 2; if (len > 1 && c > cc + 1.4) shelf(s * (1.6 + len / 2), c, len, kind === 'book' ? .42 : .3); } if (kind === 'elec') for (let k = 0; k < 4; k++) { P('dark', left + 6 + k * 1.3, 1.2, bz + .12, 1.1, .65, .06, { color: '#111' }); P('glow', left + 6 + k * 1.3, 1.24, bz + .16, 1, .56, .02, { color: ['#6fb3c9', '#e88f5a', '#8fc08a', '#d9c26a'][k] }); } }
}
const xy = ([x, z]) => ({ x, z });
const seatAt = (W, f, a, c, h, y = .44, o) => { const [x, z] = f.pt(a, c); W.seats.push({ x, z, y: G + y, h: h + f.ry, ...o }); };

// 住宅の1階。s: 正面の向き
export function houseRoom(W, x, z, w, d, H, s, wall) {
  const f = frame(W, x, z, s > 0 ? 'S' : 'N'), b = W.b, i = W.bi, R = W.rng, T = .2, X = w / 2, Z = d / 2, dx = s > 0 ? w * .24 : -w * .24, dw = 1.4, door = 2.3, wl = o => f.solid(b, 'plain', ...o, { color: wall });
  wl([0, 0, -Z + T / 2, w, H, T]); for (const q of [-1, 1]) wl([q * (X - T / 2), 0, 0, T, H, d]); const L = dx - dw / 2 + X, Rr = X - dx - dw / 2; wl([-X + L / 2, 0, Z - T / 2, L, H, T]); wl([X - Rr / 2, 0, Z - T / 2, Rr, H, T]); wl([dx, door, Z - T / 2, dw, H - door, T]);
  f.box(i, 'wood', 0, .02, 0, w - .3, .03, d - .3, { faces: 'Y', u: .35, v: .35, color: '#e6c59c' }); f.box(i, 'plain', 0, H - .06, 0, w - .3, .05, d - .3, { faces: 'y', color: '#f1ede2' }); f.box(b, 'wood', dx - dw / 2 + .04, 0, Z - .75, .07, door, 1.3, { color: '#7a4a2c' }); f.box(b, 'wood', dx, 0, Z + .35, dw, .1, .6, { color: '#8d8578' });
  const S = (m, a, y, c, ww, hh, dd, o) => f.solid(i, m, a, y, c, ww, hh, dd, o), P = (m, a, y, c, ww, hh, dd, o) => f.box(i, m, a, y, c, ww, hh, dd, o), k = dx > 0 ? -1 : 1;
  P('plain', k * 1.6, .03, -.3, 3, .02, 2.6, { color: R.pick(['#8a4a3a', '#4a6a7a', '#6d7a4a', '#b9a878']) }); S('wood', k * 1.6, 0, -.3, 1.4, .42, .9, { color: '#7a4e2e' }); P('plain', k * 1.4, .42, -.2, .16, .14, .16, { color: '#e2672d' });
  S('plain', k * (X - .9), 0, -.3, .9, .42, 2.1, { color: R.pick(['#5a6a6e', '#8a5a44', '#7a7a54']) }); P('plain', k * (X - .5), .42, -.3, .24, .45, 2.1, { color: '#56615f' }); for (const q of [-.6, .5]) seatAt(W, f, k * (X - 1), -.3 + q, -k * Math.PI / 2, .42);
  S('wood', k * .8, 0, -Z + .5, 1.8, .45, .45, { color: '#5b3a26' }); P('dark', k * .8, .5, -Z + .45, 1.4, .8, .06, { color: '#15181a' }); P('glow', k * .8, .55, -Z + .49, 1.3, .7, .02, { color: R.pick(['#5a9ab5', '#c98a5a', '#7aa86a']) });
  const tx = -k * (X - 1.2); S('wood', tx, 0, -Z + .5, 1.3, 1.25, .5, { color: '#8a5a34' }); for (let n = 0; n < 4; n++) P('metal', tx, .2 + n * .28, -Z + .77, .3, .03, .03, { color: '#d8b45a' }); S('plain', -k * (X - .55), 0, .2, .65, .88, 2.2, { color: '#dfe3e0' }); P('metal', -k * (X - .55), .88, .2, .67, .04, 2.22, { color: '#b9c0c2' });
  const [lx, lz] = f.pt(k * 1.6, -.3); i.at('glow', new THREE.SphereGeometry(.2, 12, 8), lx, G + H - .5, lz, '#ffe9c0'); W.places.push({ ...xy(f.pt(tx, -Z + 1.4)), y: G, kind: 'drawer', cd: 0 }); W.lights.push([lx, lz, G + H - .9, 5]);
}
