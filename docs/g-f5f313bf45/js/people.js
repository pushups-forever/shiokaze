// 人物の形・動き・街の通行人
import * as THREE from 'three';
import { loft, clamp, lerp, damp, smooth, angDiff, rand, pick, dist2, rgb } from './util.js';
import { game } from './state.js';
import { blockX, blockZ, G, SEA } from './world.js';
import { isBlock, CITIES, cityAt } from './grid.js';

const B = ['hips', 'spine', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'legR', 'shinR'], BI = Object.fromEntries(B.map((n, i) => [n, i]));
const POS = { hips: [0, .93, 0], spine: [0, 1.06, 0], head: [0, 1.46, 0], armL: [.205, 1.385, 0], foreL: [.235, 1.12, 0], armR: [-.205, 1.385, 0], foreR: [-.235, 1.12, 0], legL: [.095, .92, 0], shinL: [.1, .5, 0], legR: [-.095, .92, 0], shinR: [-.1, .5, 0] };
const PAR = { spine: 'hips', head: 'spine', armL: 'spine', foreL: 'armL', armR: 'spine', foreR: 'armR', legL: 'hips', shinL: 'legL', legR: 'hips', shinR: 'legR' };
let MAT;

export function humanGeo(L) {
  const P = [], N = [], C = [], SI = [], SW = [], I = [];
  const put = (g, color, wf, M) => {
    if (M) g.applyMatrix4(M); const p = g.attributes.position, n = g.attributes.normal, s = P.length / 3;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), c = rgb(typeof color === 'function' ? color(x, y, z) : color), [a, b, t] = typeof wf === 'function' ? wf(y) : [BI[wf], 0, 0]; P.push(x, y, z); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(...c); SI.push(a, b, 0, 0); SW.push(1 - t, t, 0, 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(s + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(s + i);
  };
  const joint = (up, lo, y, r) => Y => [BI[up], BI[lo], smooth(y + r, y - r, Y) || (Y < y - r ? 1 : 0)], T = (x, y, z, sx = 1, sy = sx, sz = sx, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(sx, sy, sz));
  const f = L.fem ? 1 : 0, sh = f ? .19 : .218, wa = f ? .125 : .15, hp = f ? .165 : .158, bulk = L.bulk || 1, open = L.jacket;
  const W = y => { const t = smooth(.98, 1.16, y); return [BI.hips, BI.spine, t]; };
  const sp = (x, y, z, r, c, sx = 1, sy = 1, sz = 1, w = 'head') => put(new THREE.SphereGeometry(r, 9, 7), c, w, T(x, y, z, sx, sy, sz));
  // 胴
  put(loft([[.84, hp * .86, .1], [.9, hp, .118], [.99, hp * .97, .115], [1.08, wa * bulk, .102 * bulk], [1.2, wa * 1.12 * bulk, .112 * bulk], [1.31, sh * .97 * bulk, .12 * bulk], [1.385, sh * .98, .1], [1.43, sh * .6, .075], [1.455, .062, .058]], 18), (x, y, z) => y < .985 ? L.bottom : (open && z > .06 && Math.abs(x) < .05) ? L.jacket : (L.stripe && y > 1.18 && y < 1.26) ? L.stripe : L.top, W);
  if (L.dots) for (let k = 0; k < 34; k++) { const y = 1.03 + (k % 6) * .062, a = k * 2.399, w = lerp(.15, .19, smooth(1.05, 1.3, y)) * bulk, d = .108 * bulk; if (Math.abs(Math.sin(a) * w) < .055 && Math.cos(a) > 0) continue; sp(Math.sin(a) * w * 1.0, y, Math.cos(a) * d, .019, ['#ffe08a', '#ffffff', '#5fae3d'][k % 3], 1, 1, .5, 'spine'); }
  put(loft([[.965, hp * 1.02, .122], [1.0, hp * 1.0, .12]], 18), L.belt || '#2b2622', 'hips');
  // 首と頭
  put(loft([[1.42, .055, .055], [1.53, .05, .052]], 12), L.skin, 'head');
  put(loft([[1.475, .03, .04, 0, .028], [1.49, .052, .066, 0, .018], [1.53, .071, .085, 0, .01], [1.58, .078, .095, 0, .002], [1.63, .08, .1, 0, -.003], [1.68, .073, .092, 0, -.005], [1.715, .05, .064, 0, -.008], [1.73, .015, .02, 0, -.01]], 18), L.skin, 'head');
  for (const s of [-1, 1]) { sp(s * .03, 1.6, .084, .0125, '#f8f6f0', 1.2, .8, .7); sp(s * .03, 1.6, .092, .0072, '#2a1a12', 1, 1, .6); put(new THREE.BoxGeometry(.03, .006, .012), L.hair, 'head', T(s * .031, 1.622, .092)); sp(s * .08, 1.59, 0, .018, L.skin, .5, 1.2, .9); }
  sp(0, 1.572, .099, .012, L.skin, .9, 1.4, 1.1); put(new THREE.BoxGeometry(.034, .007, .01), '#a4584c', 'head', T(0, 1.532, .09)); if (L.beard) sp(0, 1.505, .06, .05, L.hair, 1.1, .6, .8);
  // 髪・帽子
  const hs = L.hs || (f ? 'long' : 'short'), hl = (a, w = 'head') => put(loft(a, 12), L.hair, w), hid = L.hat === 'helmet';
  if (hs !== 'bald' && !hid) put(new THREE.SphereGeometry(.094, 18, 12, 0, 6.29, 0, 1.75), L.hair, 'head', T(0, 1.645, -.016, .97, 1.08, 1.12, -.28));
  if (hid); else if (hs === 'bob') hl([[1.5, .094, .07, 0, -.03], [1.56, .1, .086, 0, -.03], [1.68, .092, .085, 0, -.03]]); else if (hs === 'pony') { sp(0, 1.68, -.115, .032, '#c3141f'); hl([[1.36, .018, .016, 0, -.17], [1.46, .04, .034, 0, -.175], [1.6, .038, .036, 0, -.155], [1.69, .02, .022, 0, -.12]]); } else if (hs === 'twin') { for (const s of [-1, 1]) { sp(s * .1, 1.66, -.03, .024, '#e88f9c'); hl([[1.3, .014, .014, s * .155, -.03], [1.42, .034, .032, s * .15, -.03], [1.58, .034, .034, s * .135, -.03], [1.67, .016, .018, s * .1, -.03]]); } }
  else if (hs === 'bun') sp(0, 1.755, -.05, .05, L.hair); else if (hs === 'afro') { if (!L.hat) sp(0, 1.68, -.02, .165, L.hair, 1, .95, 1); sp(0, 1.62, -.045, .14, L.hair, 1.05, .9, .85); } else if (hs === 'mohawk') { if (!L.hat) for (let k = 0; k < 7; k++) { const a = -.5 + k * .38; put(new THREE.ConeGeometry(.028, .15, 5), L.hair, 'head', T(0, 1.65 + Math.cos(a) * .15, -.015 - Math.sin(a) * .15, .7, 1, 1.5, -a)); } }
  else if (hs === 'spiky') { if (!L.hat) for (let k = 0; k < 16; k++) { const a = k * 2.4, r = .02 + (k / 16) * .07; put(new THREE.ConeGeometry(.026, .1, 5), L.hair, 'head', T(Math.sin(a) * r, 1.735 - r * .5, -.02 + Math.cos(a) * r, 1, 1, 1, Math.cos(a) * .8)); } } else if (hs === 'top') { if (!L.hat) hl([[1.72, .02, .02, 0, -.05], [1.76, .03, .03, 0, -.055], [1.785, .018, .05, 0, -.03]]); }
  if (hs === 'long' && !hid) put(loft([[1.36, .075, .03, 0, -.075], [1.5, .088, .05, 0, -.062], [1.66, .085, .07, 0, -.04]], 12), L.hair, 'head'); if (L.bun) sp(0, 1.74, -.05, .045, L.hair);
  if (L.cap) { put(loft([[1.665, .097, .112, 0, -.008], [1.72, .102, .118, 0, -.01], [1.752, .06, .07, 0, -.012]], 16), L.cap, 'head'); put(loft([[1.668, .08, .075, 0, .078], [1.678, .076, .07, 0, .076]], 12), L.brim || L.cap, 'head'); if (L.badge) sp(0, 1.705, .11, .016, '#e8c04a', 1, 1, .5); }
  if (L.hat && L.hat !== 'cap') { const c = L.hatC, ring = (r, t, y, col, z = -.01) => put(new THREE.TorusGeometry(r, t, 8, 24), col, 'head', T(0, y, z, 1, 1, 1, Math.PI / 2)), cyl = (a, b, h, y, col) => put(new THREE.CylinderGeometry(a, b, h, 24), col, 'head', T(0, y, -.01, .92, 1, 1.05));
    ({ back() { put(loft([[1.665, .097, .112, 0, -.008], [1.72, .102, .118, 0, -.01], [1.752, .06, .07, 0, -.012]], 16), c, 'head'); put(loft([[1.668, .08, .075, 0, -.1], [1.678, .076, .07, 0, -.098]], 12), c, 'head'); }, beanie() { put(loft([[1.655, .1, .116, 0, -.012], [1.69, .104, .12, 0, -.012], [1.69, .098, .113, 0, -.012], [1.75, .082, .095, 0, -.016], [1.79, .02, .022, 0, -.02]], 18), c, 'head'); sp(0, 1.805, -.02, .03, '#ffffff'); }, straw() { cyl(.215, .22, .012, 1.682, c); cyl(.085, .108, .09, 1.735, c); cyl(.106, .11, .022, 1.7, '#8c1c2b'); }, cowboy() { put(new THREE.CylinderGeometry(.2, .19, .012, 24), c, 'head', T(0, 1.684, -.01, .82, 1, 1.12)); cyl(.075, .108, .12, 1.745, c); cyl(.107, .111, .024, 1.7, '#1b1512'); }, tophat() { cyl(.155, .155, .012, 1.684, c); cyl(.108, .1, .2, 1.785, c); cyl(.104, .104, .03, 1.71, '#c3141f'); }, phones() { put(new THREE.TorusGeometry(.105, .013, 8, 20, Math.PI), c, 'head', T(0, 1.635, -.01, 1, 1.2, 1)); for (const s of [-1, 1]) { sp(s * .1, 1.6, -.005, .042, c, .55, 1.1, 1); sp(s * .115, 1.6, -.005, .026, '#e8e8e8', .5, 1, 1); } },
      helmet() { put(new THREE.SphereGeometry(.142, 22, 16), c, 'head', T(0, 1.62, 0, .92, 1.08, 1.06)); put(new THREE.SphereGeometry(.1435, 18, 6, .3, 2.54, 1.27, .5), '#0c0e10', 'head', T(0, 1.625, .002, .92, 1.08, 1.06)); put(new THREE.SphereGeometry(.1428, 4, 14, 1.35, .44, 0, 1.24), '#ffffff', 'head', T(0, 1.62, 0, .92, 1.08, 1.06)); }, crown() { ring(.1, .012, 1.69, '#e8c04a'); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; put(new THREE.ConeGeometry(.022, .075, 5), '#e8c04a', 'head', T(Math.sin(a) * .1, 1.735, -.01 + Math.cos(a) * .1)); sp(Math.sin(a) * .1, 1.778, -.01 + Math.cos(a) * .1, .01, k % 2 ? '#e0526a' : '#8fe0ff'); } } })[L.hat]?.(); }
  if (L.face) { const c = L.faceC; if (L.face === 'visor') put(new THREE.CylinderGeometry(.089, .089, .036, 20, 1, true, -1.25, 2.5), c, 'head', T(0, 1.602, .012, 1, 1, 1.05)); else { for (const s of [-1, 1]) { if (L.face === 'round') put(new THREE.TorusGeometry(.024, .0035, 6, 18), c, 'head', T(s * .032, 1.6, .104)); else put(new THREE.BoxGeometry(.052, .034, .008), c, 'head', T(s * .031, 1.6, .103)); put(new THREE.BoxGeometry(.004, .006, .1), c, 'head', T(s * .078, 1.607, .05)); } put(new THREE.BoxGeometry(.02, .005, .006), c, 'head', T(0, 1.605, .106)); } }
  if (L.hood) put(loft([[1.36, .1, .045, 0, -.085], [1.42, .125, .07, 0, -.07], [1.475, .11, .06, 0, -.075], [1.49, .07, .035, 0, -.075]], 14), L.top, 'spine'); if (L.tie) { put(new THREE.BoxGeometry(.034, .2, .008), L.tie, 'spine', T(0, 1.3, .121)); put(new THREE.BoxGeometry(.04, .03, .02), L.tie, 'spine', T(0, 1.412, .088)); }
  if (L.coat) put(loft([[.42, .235, .19], [.7, .205, .16], [.98, hp * 1.1, .128]], 18, false), L.top, 'hips');
  if (L.acc === 'chain') { put(new THREE.TorusGeometry(.085, .008, 6, 24), '#e8c04a', 'spine', T(0, 1.385, .05, 1, 1.15, 1, -.42)); put(new THREE.CylinderGeometry(.026, .026, .01, 16), '#e8c04a', 'spine', T(0, 1.29, .127, 1, 1, 1, Math.PI / 2)); } if (L.acc === 'scarf') { put(loft([[1.42, .1, .088], [1.45, .108, .098], [1.49, .09, .085]], 16), L.accC, 'spine'); put(loft([[1.12, .035, .012, .06, .135], [1.3, .035, .014, .055, .14], [1.44, .03, .02, .045, .105]], 8), L.accC, 'spine'); }
  if (L.acc === 'cape') { put(loft([[.3, .3, .03, 0, -.2], [.8, .27, .03, 0, -.17], [1.3, .23, .03, 0, -.125], [1.41, .15, .03, 0, -.075]], 14), L.accC, 'spine'); sp(.09, 1.4, .07, .018, '#e8c04a'); sp(-.09, 1.4, .07, .018, '#e8c04a'); }
  // 腕・脚
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
    const ax = s * .195, lx = s * .097;
    put(loft([[1.42, .03, .035, ax * .93], [1.4, .056, .062, ax], [1.33, .058, .062, s * .208], [1.245, .053, .057, s * .222], ...(L.short || L.arm2 ? [[1.236, .048, .051, s * .223]] : []), [1.12, .042, .044, s * .235], [1.02, .042, .042, s * .24], [.92, .032, .034, s * .243]], 12), (x, y) => L.short && (L.tank || y < 1.24) ? L.skin : L.arm2 && y < 1.24 ? L.arm2 : L.top, joint('arm' + k, 'fore' + k, 1.12, .06));
    put(loft([[.925, .024, .028, s * .243], [.88, .022, .042, s * .244, .004], [.83, .02, .038, s * .24, .008], [.79, .012, .02, s * .236, .01]], 10), L.glove || L.skin, 'fore' + k);
    if (L.skirt) put(loft([[.94, .085, .1, lx], [.72, .07, .075, lx], [.52, .05, .056, lx], [.38, .047, .054, lx], [.09, .032, .036, lx]], 12), (x, y) => L.tights || L.skin, joint('leg' + k, 'shin' + k, .5, .07));
    else put(loft([[.95, .078, .1, lx * .92], [.84, .088, .1, lx], [.7, .075, .082, lx], [.57, .061, .069, lx], ...(L.shorts ? [[.553, .056, .063, lx]] : []), [.52, .057, .064, lx], [.38, .058, .066, lx, -.006], [.22, .05, .056, lx, -.004], [.09, .05, .058, lx]].map(q => L.wide && q[0] < .8 ? [q[0], q[1] * L.wide, q[2] * L.wide, q[3], q[4]] : q), 12), (x, y) => L.side && Math.abs(x) > Math.abs(lx) + .04 ? L.side : L.shorts && y < .56 ? L.skin : L.bottom, joint('leg' + k, 'shin' + k, .5, .07));
    put(loft([[0, .042, .125, lx, .045], [.035, .046, .13, lx, .045], [.075, .042, .095, lx, .025], [.12, .038, .048, lx, -.005]], 12), (x, y, z) => y < .02 ? L.sole || '#e9e6df' : L.sandal && (y > .05 || z > .09 && z < .13) ? L.skin : L.shoes, 'shin' + k); if (L.shaft) put(loft([[.06, .05, .062, lx, .004], [L.shaft * .6, .062, .07, lx], [L.shaft, .066, .074, lx]], 12), L.shoes, 'shin' + k);
  }
  if (L.skirt) put(loft([[.55, .2, .19], [.75, .185, .165], [.97, hp, .118]], 18, false), L.bottom, 'hips');
  if (L.pack) put(loft([[1.05, .12, .05, 0, -.15], [1.1, .135, .07, 0, -.155], [1.32, .13, .07, 0, -.15], [1.38, .09, .04, 0, -.14]], 12), L.pack, 'spine');
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(I); return g;
}
export class Human {
  constructor(geo, scale = 1) {
    MAT ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, side: THREE.DoubleSide }); this.root = new THREE.Group(); this.root.rotation.order = 'YXZ'; const m = this.mesh = new THREE.SkinnedMesh(geo, MAT); this.b = {}; const bones = B.map(n => { const b = new THREE.Bone(); this.b[n] = b; return b; });
    for (const n of B) { const p = POS[n], q = PAR[n] ? POS[PAR[n]] : [0, 0, 0]; this.b[n].position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); (PAR[n] ? this.b[PAR[n]] : m).add(this.b[n]); }
    m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones)); m.castShadow = true; m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.7); m.boundingBox = new THREE.Box3(new THREE.Vector3(-1, 0, -1), new THREE.Vector3(1, 2, 1)); m.scale.setScalar(scale); this.root.add(m); this.ph = rand(6); this.t = rand(9); this.r = {}; for (const n of B) this.r[n] = [0, 0, 0];
  }
  pose(st, speed, dt, k = 12) {
    this.t += dt; const R = this.r, t = this.t; for (const n of B) R[n][0] = R[n][1] = R[n][2] = 0; let hy = 0, lean = 0;
    if (st === 'move') {
      const run = smooth(2.4, 5.2, speed), amp = clamp(speed / 1.6, 0, 1); this.ph += dt * (speed < .1 ? 0 : 3.1 + speed * 1.55); const p = this.ph, s = Math.sin(p), c = Math.cos(p), A = amp * lerp(.48, .95, run);
      R.legL[0] = -s * A - run * .22; R.legR[0] = s * A - run * .22; R.shinL[0] = amp * (.12 + Math.max(0, c) * lerp(.75, 1.75, run)); R.shinR[0] = amp * (.12 + Math.max(0, -c) * lerp(.75, 1.75, run));
      R.armL[0] = s * A * .85; R.armR[0] = -s * A * .85; R.foreL[0] = R.foreR[0] = -amp * lerp(.25, 1.55, run) - .1; R.armL[2] = .07 + run * .06; R.armR[2] = -.07 - run * .06; R.spine[1] = s * .13 * amp; R.hips[1] = -s * .1 * amp; R.spine[0] = run * .2 + .02; R.head[0] = -run * .14; hy = amp * (Math.abs(c) * lerp(.025, .07, run) - .03 - run * .03);
      if (amp < .3) { R.spine[0] += Math.sin(t * 1.7) * .015; R.armL[0] += Math.sin(t * 1.2) * .03; R.head[1] = Math.sin(t * .45) * .3 * (1 - amp * 3); }
    } else if (st === 'air') { R.legL[0] = -.7; R.shinL[0] = 1.1; R.legR[0] = .15; R.shinR[0] = .6; R.armL[2] = 1; R.armR[2] = -1; R.foreL[0] = R.foreR[0] = -.6; }
    else if (st === 'sit') { R.legL[0] = R.legR[0] = -1.45; R.shinL[0] = R.shinR[0] = 1.2; R.armL[0] = R.armR[0] = -.95; R.foreL[0] = R.foreR[0] = -.5; R.armL[2] = -.12; R.armR[2] = .12; R.spine[0] = -.1; hy = -.48; R.armL[0] += speed * .5; R.armR[0] -= speed * .5; }
    else if (st === 'ride') { R.legL[0] = R.legR[0] = -1.1; R.legL[2] = .24; R.legR[2] = -.24; R.shinL[0] = R.shinR[0] = 1.55; R.armL[0] = R.armR[0] = -1.15; R.foreL[0] = R.foreR[0] = -.25; R.armL[2] = .12; R.armR[2] = -.12; R.spine[0] = .42; R.head[0] = -.32; hy = -.12 - .35; }
    else if (st === 'chute') { R.armL[2] = 2.7; R.armR[2] = -2.7; R.legL[0] = -.3 + Math.sin(t * 2) * .15; R.legR[0] = -.1 - Math.sin(t * 2) * .15; R.shinL[0] = R.shinR[0] = .5; }
    else if (st === 'dive') { R.armL[2] = 1.3; R.armR[2] = -1.3; R.foreL[0] = R.foreR[0] = -.9; R.legL[0] = R.legR[0] = .4; R.shinL[0] = R.shinR[0] = .8; lean = 1.35; }
    else if (st === 'swim') { const q = this.sw = (this.sw || 0) + dt * (3 + speed * 1.1), s = Math.sin(q); lean = lerp(.7, 1.3, clamp(speed / 5, 0, 1)); const w = clamp(speed / 5, .3, 1); R.armL[0] = -1.75 + s * 1.35 * w; R.armR[0] = -1.75 - s * 1.35 * w; R.foreL[0] = -.3 - .6 * Math.max(0, Math.cos(q)); R.foreR[0] = -.3 - .6 * Math.max(0, -Math.cos(q)); R.spine[1] = s * .3 * w; R.legL[0] = Math.sin(q * 2.4) * .38; R.legR[0] = -Math.sin(q * 2.4) * .38; R.shinL[0] = R.shinR[0] = .2; R.head[0] = -.8; }
    else if (st === 'steal') { R.spine[0] = .35; R.armR[0] = -1.2 + Math.sin(t * 9) * .12; R.foreR[0] = -.4; R.armL[0] = -.9 + Math.sin(t * 7) * .12; R.foreL[0] = -.8; R.legL[0] = -.35; R.shinL[0] = .7; R.legR[0] = -.1; R.shinR[0] = .5; hy = -.09; }
    else if (st === 'hands') { R.armL[2] = 2.4; R.armR[2] = -2.4; R.foreL[2] = .5; R.foreR[2] = -.5; R.head[0] = .1; R.armL[0] = Math.sin(t * 14) * .05; }
    else if (st === 'fall') { const s = Math.sin(t * 11); R.armL[2] = 1.6 + s * .5; R.armR[2] = -1.6 + s * .5; R.legL[0] = -.5 + s * .4; R.legR[0] = -.2 - s * .4; R.shinL[0] = R.shinR[0] = .7; }
    else if (st === 'lie') { R.armL[2] = 1.1; R.armR[2] = -1.3; R.legL[2] = .25; R.legR[2] = -.2; R.shinR[0] = .5; }
    else if (st === 'relax') { R.armL[2] = 2.5; R.armR[2] = -2.5; R.foreL[2] = 1.5; R.foreR[2] = -1.5; R.legL[2] = .1; R.legR[2] = -.12; R.shinR[0] = .35; R.legR[0] = -.2; R.head[0] = .18 + Math.sin(t * .8) * .03; R.spine[0] = Math.sin(t * 1.1) * .02; }
    else if (st === 'angry') { R.armR[0] = -2.3 + Math.sin(t * 13) * .35; R.foreR[0] = -1; R.armL[2] = .5; R.foreL[0] = -1.3; R.foreL[2] = -.6; R.spine[0] = .1; R.head[1] = Math.sin(t * 6) * .12; }
    else if (st === 'grab') { R.armL[0] = R.armR[0] = -1.35; R.foreL[0] = R.foreR[0] = -.3; R.spine[0] = .25; const s = Math.sin(t * 9) * .3; R.legL[0] = s; R.legR[0] = -s; R.shinL[0] = R.shinR[0] = .3; }
    else if (st === 'choke') { const s = Math.sin(t * 8) * .06; R.armR[0] = -1.75 + s; R.armR[2] = .75; R.foreR[0] = -1.5; R.foreR[2] = .5; R.armL[0] = -1.55 - s; R.armL[2] = -.5; R.foreL[0] = -1.7; R.spine[0] = -.12 + s; R.legL[0] = -.35; R.shinL[0] = .3; R.legR[0] = .3; R.shinR[0] = .15; hy = -.06; }
    else if (st === 'choked') { const s = Math.sin(t * 17); R.armL[0] = -1.7 + s * .2; R.armR[0] = -1.7 - s * .2; R.foreL[0] = R.foreR[0] = -2.1; R.armL[2] = .35; R.armR[2] = -.35; R.head[0] = -.35; R.head[1] = s * .15; R.spine[0] = -.22; R.legL[0] = -.3 + s * .4; R.shinL[0] = .7; R.legR[0] = -.2 - s * .4; R.shinR[0] = .7; }
    if (this.aim) { const a = this.aim; R.armR[0] = -1.55 - a.p - R.spine[0]; R.armR[2] = .1; R.foreR[0] = -.02; R.armR[1] = 0; R.spine[1] = 0; R.hips[1] = 0; R.head[0] = -a.p * .5; R.head[1] = 0; if (a.two) { R.armL[0] = -1.4 - a.p - R.spine[0]; R.armL[2] = -.62; R.foreL[0] = -.25; } k = 22; } 
    if (this.guard || this.punching) { // ボクシングのかまえと、パンチ・キック。c: 1 左ジャブ、2 右ストレート、3 回しげり。u: 0→1 の進み
      const p = this.punching, c = p?.c || 0, u = p?.u ?? 1, still = 1 - smooth(.6, 2.4, speed), z = u < .2 ? -.3 * smooth(0, .2, u) : u < .42 ? lerp(-.3, 1, 1 - Math.pow(1 - (u - .2) / .22, 3)) : u < .58 ? 1 : 1 - smooth(.58, 1, u), e = Math.max(0, z), w = Math.min(0, z); k = c ? 55 : 14;
      let tw = -.32; if (c === 1) tw = -.32 - .42 * e - .3 * w; if (c === 2) tw = -.32 + .98 * e + .35 * w; if (c === 3) tw = -.32 + .75 * e;
      R.armL[0] = -.75; R.foreL[0] = -2.05; R.armL[2] = -.05; R.foreL[2] = -.12; R.armR[0] = -.55; R.foreR[0] = -2.25; R.armR[2] = .05; R.foreR[2] = .12; R.spine[0] = .14; R.spine[1] = tw; R.hips[1] = tw * .35 * still; R.head[0] = .02; R.head[1] = -tw * 1.2; const b = Math.sin(t * 7) * .02 * still;
      if (speed < 2.4) { R.legL[0] += (-.38) * still; R.shinL[0] += .34 * still; R.legR[0] += .26 * still; R.shinR[0] += .3 * still; R.legL[2] = .08; R.legR[2] = -.1; hy = -.055 * still + b; }
      if (c === 1) { R.armL[0] = lerp(-.75, -1.55, e) - w * -.9; R.armL[2] = lerp(-.05, -.12 - tw * 1.35, e); R.foreL[0] = lerp(-2.05, -.03, e); R.foreL[2] = lerp(-.12, 0, e); R.spine[0] = .14 + .08 * e; }
      else if (c === 2) { R.armR[0] = lerp(-.55, -1.55, e) - w * -1.2; R.armR[2] = lerp(.05, .12 - tw * 1.35, e); R.foreR[0] = lerp(-2.25, -.03, e); R.foreR[2] = lerp(.12, 0, e); R.spine[0] = .14 + .14 * e; if (speed < 2.4) { R.legR[0] = .26 + .2 * e; R.legL[0] = -.38 - .14 * e; } }
      else if (c === 3) { R.hips[1] = .9 * e; R.spine[1] = -.3 * e - .2; R.spine[0] = -.28 * e; R.spine[2] = .22 * e; R.legR[0] = w ? -.5 : lerp(-.2, -1.62, e); R.legR[2] = -.35 * e; R.shinR[0] = w ? 1.5 : lerp(1.5, .08, smooth(.3, 1, e)); R.legL[0] = .1; R.shinL[0] = .2; R.legL[1] = 0; R.armR[0] = -.2; R.armR[2] = -.7 * e; hy = -.02; }
    }
    const e = 1 - Math.exp(-k * dt); for (const n of B) { const b = this.b[n].rotation, q = R[n]; b.x += (q[0] - b.x) * e; b.y += (q[1] - b.y) * e; b.z += (q[2] - b.z) * e; }
    this.b.hips.position.y += (.93 + hy - this.b.hips.position.y) * e; this.lean = damp(this.lean || 0, lean, 8, dt);
  }
}
const skins = ['#e8b996', '#d9a47e', '#f0c8a8', '#c98f68', '#a87048'], hairs = ['#17120f', '#2b1c14', '#4a2f1d', '#7a5230', '#8d8d8d'];
const tops = ['#e9e4d8', '#2f5d8a', '#b8432f', '#394b3d', '#e0a92e', '#7a5c8e', '#23262b', '#c98a9a', '#5f8f8a', '#d9693a'], bots = ['#2b3547', '#3b3a38', '#7a6a50', '#1f2226', '#55606a', '#8d7f68'];
const rl = () => { const fem = Math.random() < .5; return { fem, skin: pick(skins), hair: pick(hairs), top: pick(tops), bottom: pick(bots), shoes: pick(['#e9e6df', '#2a2523', '#7a4a2c', '#b8432f']), short: Math.random() < .45, skirt: fem && Math.random() < .45, shorts: !fem && Math.random() < .2, jacket: Math.random() < .3 ? '#f2eee4' : 0, stripe: Math.random() < .2 ? pick(tops) : 0, bulk: rand(.92, fem ? 1.05 : 1.3), pack: Math.random() < .25 ? pick(tops) : 0, cap: Math.random() < .14 ? pick(tops) : 0, bun: fem && Math.random() < .3 }; };
let GEO = null;
export function looks() {
  return GEO ||= { peds: Array.from({ length: 18 }, () => humanGeo(rl())), hero: humanGeo({ skin: '#dba680', hair: '#1b1412', top: '#e2672d', bottom: '#2a3346', shoes: '#f1ede2', jacket: '#f3eee0', pack: '#1f7268', bulk: 1.03 }), cop: humanGeo({ skin: '#dfae88', hair: '#17120f', top: '#8fb3d4', bottom: '#1f2a44', shoes: '#15151a', cap: '#1f2a44', brim: '#101420', badge: 1, short: 1, belt: '#111', bulk: 1.1 }), guard: humanGeo({ skin: '#d9a47e', hair: '#17120f', top: '#262b33', jacket: '#f4f4f2', bottom: '#1b1d22', shoes: '#0d0d0f', cap: '#23262b', brim: '#0d0d0f', badge: 1, belt: '#c9a227', bulk: 1.28 }), clerk: humanGeo({ skin: '#e8b996', hair: '#2b1c14', top: '#0d7a6b', stripe: '#f08a24', bottom: '#2b2b2e', shoes: '#222' }), genzo: humanGeo({ skin: '#c98f68', hair: '#c9c9c9', top: '#3f5a78', bottom: '#3f5a78', shoes: '#2a2523', bulk: 1.35, beard: 1, cap: '#a8513a' }), pilot: humanGeo({ skin: '#dfae88', hair: '#2b1c14', top: '#f4f4f2', bottom: '#1d2436', shoes: '#111', cap: '#1d2436', badge: 1 }) };
}
const HURT = ['いたた…', '保険おりるかな', 'どこ見て運転してるの！', 'おニューの服が！', '腰が…', 'ナンバー覚えたぞ！', '今日の占い最下位だった…'], SCARE = ['うわっ！', 'なになに!?', '逃げろー！', 'ひえぇ！', '警察！警察！'], CHAT = ['今日の夕日、最高だな', '晩ごはん何にしよ', 'ナギマートの唐揚げ食べたい', '終電なくなっちゃう', '最近、車の盗難が多いって', '猫、見なかった？'];

export class Peds {
  constructor(n) { this.list = []; for (let i = 0; i < n; i++) { const h = new Human(pick(looks().peds), rand(.93, 1.05)); game.scene.add(h.root); this.list.push({ h, x: 0, y: 0, z: 0, hd: 0, st: 'off', v: rand(1.1, 1.7), sp: 0, t: 0, vx: 0, vy: 0, vz: 0, robbed: 0 }); } this.k = 0; }
  corner(p, c) { const s = [[1, 1], [-1, 1], [-1, -1], [1, -1]][c]; return { x: blockX(p.i) + s[0] * (31 + p.o), z: blockZ(p.j) + s[1] * (31 + p.o) }; }
  spawn(p, near, far) {
    const a = rand(6.28), r = rand(near, far), x = game.player.x + Math.cos(a) * r, z = game.player.z + Math.sin(a) * r, i = Math.round((x + 280) / 80), j = Math.round((z + 200) / 80); if (!isBlock(i, j)) { p.h.root.visible = false; p.st = 'off'; return; }
    p.i = i; p.j = j; p.o = rand(-1.7, .8); p.c = Math.floor(rand(4)); const A = this.corner(p, p.c), n = (p.c + 1) % 4, Bc = this.corner(p, n), t = Math.random(); p.x = lerp(A.x, Bc.x, t); p.z = lerp(A.z, Bc.z, t); p.c = n; p.tx = Bc.x; p.tz = Bc.z; if (Math.hypot(p.x - game.player.x, p.z - game.player.z) < near * .8) { p.st = 'off'; return; } p.y = G; p.st = 'walk'; p.hp = 60; p.robbed = 0; p.h.root.rotation.x = p.h.root.rotation.z = 0; p.h.mesh.geometry = pick(looks().peds);
  }
  say(p, s, t = 2.6) { game.ui.bubble(p, s, t); }
  scare(x, z, r = 22) { for (const p of this.list) if ((p.st === 'walk' || p.st === 'stand') && Math.hypot(p.x - x, p.z - z) < r) { p.st = 'flee'; p.t = rand(5, 8); p.hd = Math.atan2(p.x - x, p.z - z) + rand(-.4, .4); if (Math.random() < .35) this.say(p, pick(SCARE), 1.8); } }
  hit(p, vx, vz) { if (p.st === 'ko' || p.st === 'fall' || p.st === 'lie') return; const s = Math.hypot(vx, vz); p.st = 'fall'; p.vx = vx * .75 + rand(-1, 1); p.vz = vz * .75 + rand(-1, 1); p.vy = clamp(2.5 + s * .28, 3, 9); p.spin = rand(4, 8); game.sfx.bonk(); game.fx.puff(p.x, p.y + 1, p.z, 5, '#fff'); this.say(p, 'あーれー！', 1.2); }
  revive(p) { p.hp = 60; }
  witness(x, z, r) { const W = game.world; return this.list.some(p => { if (p.st !== 'walk' && p.st !== 'stand' && p.st !== 'angry' || p.held) return false; const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); return d < r && (d < 3 || W.col.ray(p.x, p.y + 1.6, p.z, dx / d, 0, dz / d, d) >= d - 2.4); }); }
  update(dt) {
    const P = game.player, W = game.world;
    for (const p of this.list) {
      const d = p.st === 'off' ? 1e9 : Math.hypot(p.x - P.x, p.z - P.z); if (d > 125) { this.spawn(p, p.st === 'off' && this.k < 60 ? 12 : 62, 115); this.k++; if (p.st === 'off') { p.h.root.visible = false; continue; } }
      let pose = 'move', sp = 0; p.t -= dt;
      if (p.held) pose = 'choked';
      else if (p.st === 'walk') {
        const dx = p.tx - p.x, dz = p.tz - p.z, l = Math.hypot(dx, dz);
        if (l < .5) {
          if (p.cross) { p.cross = 0; } const s = [[1, 1], [-1, 1], [-1, -1], [1, -1]][p.c]; let done = false;
          if (Math.random() < .4 && !p.waited) { const ax = Math.random() < .5; const i = p.i + (ax ? s[0] : 0), j = p.j + (ax ? 0 : s[1]); if (isBlock(i, j)) { p.want = { i, j, ax, c: ax ? [1, 0, 3, 2][p.c] : [3, 2, 1, 0][p.c] }; p.st = 'stand'; p.t = 14; done = true; } }
          if (!done) { p.waited = 0; p.c = (p.c + (p.rev ? 3 : 1)) % 4; const q = this.corner(p, p.c); p.tx = q.x; p.tz = q.z; }
        } else { p.hd += clamp(angDiff(p.hd, Math.atan2(dx, dz)), -5 * dt, 5 * dt); sp = p.v; }
        if (d < 3 && Math.random() < dt * .12) this.say(p, pick(CHAT)); if (game.vehicles.danger(p.x, p.z)) { p.st = 'flee'; p.t = 1.6; p.hd = game.vehicles.dodge; }
      } else if (p.st === 'stand') { // 信号待ち
        if (p.want) { const g = p.want.ax ? W.sx === 'g' && W.sigT < 4 : W.sz === 'g' && W.sigT < 16; if (g || p.t < 0) { if (g) { p.i = p.want.i; p.j = p.want.j; p.c = p.want.c; } const q = this.corner(p, p.c); p.tx = q.x; p.tz = q.z; p.st = 'walk'; p.waited = 1; p.want = 0; } } else if (p.t < 0) p.st = 'walk';
      } else if (p.st === 'flee') { sp = 4.8; if (p.t < 0) { p.st = 'walk'; const C = cityAt(p.x, p.z, 90) || CITIES[0]; p.i = clamp(Math.round((p.x + 280) / 80), C.i0, C.i1 - 1); p.j = clamp(Math.round((p.z + 200) / 80), C.j0, C.j1 - 1); let b = 1e9; for (let c = 0; c < 4; c++) { const q = this.corner(p, c), e = Math.hypot(q.x - p.x, q.z - p.z); if (e < b) { b = e; p.c = c; p.tx = q.x; p.tz = q.z; } } p.want = 0; } }
      else if (p.st === 'fall') { pose = 'fall'; p.vy -= 15 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; W.col.push(p, .3, p.y, p.y + 1); p.h.root.rotation.x -= p.spin * dt; const g = W.ground(p.x, p.z); if (p.y < g) { p.y = g; if (p.vy < -4) { p.vy *= -.32; p.vx *= .5; p.vz *= .5; } else { p.st = 'lie'; p.t = rand(1.6, 2.8); } } }
      else if (p.st === 'lie') { pose = 'lie'; p.h.root.rotation.x = damp(angDiff(0, p.h.root.rotation.x), -1.5, 14, dt); if (p.t < 0) { p.st = 'angry'; p.t = 2.6; this.say(p, pick(HURT)); } }
      else if (p.st === 'angry') { pose = 'angry'; p.h.root.rotation.x = damp(p.h.root.rotation.x, 0, 6, dt); p.hd += angDiff(p.hd, Math.atan2(P.x - p.x, P.z - p.z)) * dt * 5; if (p.t < 0) { p.st = 'flee'; p.t = .1; } }
      else if (p.st === 'ko') { pose = 'lie'; p.h.root.rotation.x = damp(angDiff(0, p.h.root.rotation.x), -1.5, 7, dt); if (p.t < 0) { p.st = 'off'; p.h.root.visible = false; this.spawn(p, 60, 110); continue; } }
      if (sp) { p.x += Math.sin(p.hd) * sp * dt; p.z += Math.cos(p.hd) * sp * dt; if (p.st === 'flee' && d < 60) { const h = W.col.push(p, .3, p.y + .1, p.y + 1.6); if (h) p.hd = Math.atan2(h.x, h.z) + rand(-1, 1); } }
      if (p.st !== 'fall' && !p.held) { const g = W.ground(p.x, p.z); p.y = damp(p.y, Math.max(g, SEA - .9), 14, dt); }
      p.sp = sp; const r = p.h.root; r.visible = d < 120 || p.st === 'off'; r.position.set(p.x, p.st === 'lie' || p.st === 'ko' ? p.y + .12 : p.y, p.z); r.rotation.y = p.hd; if (d < 80) p.h.pose(pose, sp, dt);
    }
  }
}
