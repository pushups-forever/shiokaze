// 足元の草むら。主人公のまわりだけに生やす
import { onSite } from './sites.js';
import * as THREE from 'three';
import { canvasTex, seeded, fbm } from './util.js';
import { PATH, G } from './world.js';
import { cityAt, bridgeY } from './grid.js';
import { onTrack } from './west.js';
export class Grass {
  constructor(world, scene, n) {
    const tex = canvasTex(256, 128, g => { g.clearRect(0, 0, 256, 128); const R = seeded(4); for (let i = 0; i < 70; i++) { const x = 8 + R() * 240, h = 45 + R() * 78, l = (R() - .5) * 46, v = 130 + R() * 125; g.fillStyle = `rgb(${v},${v},${v * .8})`; g.beginPath(); g.moveTo(x - 4, 128); g.quadraticCurveTo(x + l * .3, 128 - h * .6, x + l, 128 - h); g.quadraticCurveTo(x + l * .3 + 5, 128 - h * .5, x + 4, 128); g.fill(); } }, { repeat: false });
    const p = [], u = [], nn = [], ix = []; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, c = Math.cos(a) * .55, s = Math.sin(a) * .55, o = k * 4; p.push(-c, 0, -s, c, 0, s, c, .42, s, -c, .42, -s); u.push(0, 0, 1, 0, 1, 1, 0, 1); for (let i = 0; i < 4; i++) nn.push(0, 1, 0); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .4, side: THREE.DoubleSide, roughness: 1 }); m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;'); }; this.m = new THREE.InstancedMesh(g, m, n); this.m.frustumCulled = false; this.m.receiveShadow = true; this.m.count = 0; scene.add(this.m); this.n = n; this.w = world; this.x = 1e9;
  }
  ok(x, z) {
    const W = this.w; if (bridgeY(x, z) !== null || x > 1640 && z < 940 || x > 688 && z > 1100 && !cityAt(x, z)) return -99;
    if (W.hole && (W.hole(x, z, 9) !== null || W.hole(x, z + 2.4, 9) !== null || W.hole(x, z + 4.4, 9) !== null)) return -99; if (cityAt(x, z)) { const i = Math.floor((x + 320) / 80), j = Math.floor((z + 240) / 80), k = W.green.get(i + ',' + j), u = ((x + 1600) % 80) - 40, v = ((z + 240) % 80) - 40; if (!k || Math.abs(u) > 28.4 || Math.abs(v) > 28.4 || k === 'park' && (Math.abs(u) < 2 || Math.abs(v) < 2 || Math.hypot(u, v) < 7)) return -99; for (const [a, b] of [[0, 0], [.5, 0], [-.5, 0], [0, .5], [0, -.5]]) if (W.col.top(x + a, z + b, 200) > G) return -99; return G; }
    const p = W.patch(x, z); if (!p || onSite(x, z)) return -99; const h = p.at(x, z); if (p.o.grass) return W.col.top(x, z, 200) > h - .5 ? -99 : p.o.grass(x, z, h) ? h : -99;
    if (p === W.southP) return -99; if (x < -560 && z < 900) return onTrack(x, z, 9.5) || W.col.top(x, z, 200) > 0 || h < -.1 ? -99 : h;
    if (x < -320 && x > -400 && z > -42 && z < 650 || z > 652 && x > -390 && x < 390 || x > 326 && x < 402 && Math.abs(z) < 9) return -99; if (x > 398 && x < 666 && (x > 614 || Math.abs(z) < 168 || x < 470 && Math.abs(z) < 200)) return -99; if (h < (z > 900 ? 2.7 : -.1)) return -99; if (x < -850 && Math.abs(z - 1560) < 14) return -99;
    if (z < -244 && z > -640 && Math.abs(x) < 110) for (const p of PATH) if ((p.x - x) ** 2 + (p.z - z) ** 2 < 25) return -99; if (Math.abs(x) < 9 && z < -574 && z > -612) return -99; return h;
  }
  update(P) {
    if (Math.hypot(P.x - this.x, P.z - this.z) < 5) return; this.x = P.x; this.z = P.z; let k = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), c = new THREE.Color(), s = .95, R = Math.floor(Math.sqrt(this.n / Math.PI) * 1); if (P.y > 130) { this.m.count = 0; return; }
    const ci = Math.round(P.x / s), cj = Math.round(P.z / s); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { if (i * i + j * j > R * R || k >= this.n) continue; const a = ci + i, b = cj + j, r = Math.abs(Math.sin(a * 12.9 + b * 78.2) * 43758.5) % 1, r2 = (r * 97.3) % 1; const x = (a + r) * s, z = (b + r2) * s, h = this.ok(x, z); if (h < -50) continue; const q = .65 + r * .75; this.m.setMatrixAt(k, M.compose(V.set(x, h - .02, z), Q.setFromAxisAngle(U, r * 6.3), S.set(q, q * (.45 + r2 * .55), q))); this.m.setColorAt(k++, c.setHSL(.21 + r2 * .05, .38, .3 + fbm(x * .03, z * .03) * .22)); }
    this.m.count = k; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
  }
}
