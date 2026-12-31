// 煙・水しぶき・お札・タイヤ痕・雨
import * as THREE from 'three';
import { rand, rgb } from './util.js';
import { game } from './state.js';
const N = 700, SK = 500;
export class Fx {
  constructor(scene) {
    this.p = Array.from({ length: N }, () => ({ l: 0 })); this.i = 0; const g = this.g = new THREE.BufferGeometry(); this.P = new Float32Array(N * 3); this.C = new Float32Array(N * 4); this.S = new Float32Array(N); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.C, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.S, 1));
    this.mat = new THREE.ShaderMaterial({ uniforms: { h: { value: 800 } }, vertexShader: 'attribute float size;attribute vec4 color;varying vec4 c;uniform float h;void main(){c=color;vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=size*h/max(.1,-m.z);}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c.rgb,c.a*smoothstep(.5,.15,d));\n#include <colorspace_fragment>\n}', transparent: true, depthWrite: false }); const m = new THREE.Points(g, this.mat); m.frustumCulled = false; scene.add(m);
    this.sg = new THREE.BufferGeometry(); this.sp = new Float32Array(SK * 12); const idx = []; for (let i = 0; i < SK; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); this.sg.setAttribute('position', new THREE.BufferAttribute(this.sp, 3)); this.sg.setIndex(idx); const sm = new THREE.Mesh(this.sg, new THREE.MeshBasicMaterial({ color: '#0c0c0d', transparent: true, opacity: .45, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); sm.frustumCulled = false; scene.add(sm); this.si = 0;
    const R = 1400, a = new Float32Array(R * 6); for (let i = 0; i < R; i++) { const x = rand(-22, 22), y = rand(-6, 16), z = rand(-22, 22); a.set([x, y, z, x + .03, y + .75, z], i * 6); } const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(a, 3)); this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#c5d6de', transparent: true, opacity: .32 })); this.rain.frustumCulled = false; this.rain.visible = false; scene.add(this.rain); this.ry = 0;
  }
  add(x, y, z, vx, vy, vz, life, s0, s1, col, a = .6, grav = 0) { const q = this.p[this.i = (this.i + 1) % N]; Object.assign(q, { x, y, z, vx, vy, vz, l: life, L: life, s0, s1, c: rgb(col), a, g: grav }); }
  puff(x, y, z, n = 6, col = '#ddd', s = .5) { for (let i = 0; i < n; i++) this.add(x, y, z, rand(-2, 2), rand(.5, 2.5), rand(-2, 2), rand(.4, .9), s * .5, s * 2.2, col, .5); }
  spark(x, y, z, n = 8) { for (let i = 0; i < n; i++) this.add(x, y, z, rand(-5, 5), rand(1, 5), rand(-5, 5), rand(.2, .5), .09, .03, '#ffc65a', 1, 12); }
  smoke(x, y, z, col = '#999', s = 1, a = .35) { this.add(x + rand(-.2, .2), y, z + rand(-.2, .2), rand(-.4, .4), rand(.6, 1.6) * s, rand(-.4, .4), rand(.9, 1.8), .4 * s, 2 * s, col, a); }
  splash(x, y, z, n = 24) { for (let i = 0; i < n; i++) this.add(x, y, z, rand(-4, 4), rand(3, 9), rand(-4, 4), rand(.6, 1.2), .3, .7, '#e6f4f6', .7, 12); }
  cash(x, y, z, n = 12) { for (let i = 0; i < n; i++) this.add(x, y, z, rand(-2, 2), rand(2, 5), rand(-2, 2), rand(.6, 1.2), .16, .12, i % 3 ? '#8fc08a' : '#ffd86b', 1, 7); }
  skid(x0, z0, x1, z1, y, w = .11) { const l = Math.hypot(x1 - x0, z1 - z0); if (l < .05 || l > 3) return; const nx = -(z1 - z0) / l * w, nz = (x1 - x0) / l * w, i = this.si = (this.si + 1) % SK; this.sp.set([x0 + nx, y, z0 + nz, x0 - nx, y, z0 - nz, x1 - nx, y, z1 - nz, x1 + nx, y, z1 + nz], i * 12); this.sg.attributes.position.needsUpdate = true; }
  update(dt, cam) {
    for (let i = 0; i < N; i++) { const q = this.p[i]; if (q.l > 0) { q.l -= dt; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const t = 1 - q.l / q.L; this.P.set([q.x, q.y, q.z], i * 3); this.C.set([...q.c, q.a * (1 - t) * (q.g ? 1 : .45 + .55 * (1 - game.night * .6))], i * 4); this.S[i] = q.s0 + (q.s1 - q.s0) * t; } else this.S[i] = 0; }
    for (const k of ['position', 'color', 'size']) this.g.attributes[k].needsUpdate = true;
    this.rain.visible = game.wet > .25 && !game.indoor; if (this.rain.visible) { this.ry = (this.ry + dt * 17) % 7; this.rain.position.set(cam.position.x, cam.position.y - this.ry + 2, cam.position.z); this.rain.material.opacity = .4 * game.wet; }
  }
}
